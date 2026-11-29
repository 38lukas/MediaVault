"""Apply playtime from an outside source (Steam now, a desktop tracker later) to a user's entries.

Each source reports lifetime totals per game. playtime_sources keeps the last total per game,
so only the difference is added: playtime typed in by hand (e.g. from consoles) is kept, a
repeated sync changes nothing, and playtime never goes down.

Two steps, so changes can be reviewed first:
- plan(): what would change, without writing anything.
- apply(): carries out a plan with one decision per game: apply, skip (don't count this
  playtime; it isn't suggested again) or ignore (never sync this game). Games without a
  decision are left for later. Bookkeeping-only changes ("link") always apply.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any, Callable, Literal, Optional

from sqlalchemy.orm import Session

from app import models
from app.enums import MediaStatus, MediaType
from app.services.library_repair import game_fields

# Statuses that mean "not started yet"; new playtime can move them to Playing.
NOT_STARTED = {MediaStatus.BACKLOG.value, MediaStatus.WISHLIST.value, MediaStatus.SHELVED.value}
_GAME_TYPES = {MediaType.GAME.value, MediaType.DLC.value}
PC_PLATFORM = "PC (Microsoft Windows)"  # IGDB's name for Windows PC.
MAX_NEW_ENTRIES_PER_SYNC = 20  # Each new entry costs one IGDB request.

ChangeKind = Literal["new_game", "playtime", "unmatched", "link"]
Decision = Literal["apply", "skip", "ignore"]


@dataclass(frozen=True)
class SourceGame:
    """One game as a source reports it."""

    source_game_id: str  # Steam: app id.
    title: str
    minutes: int  # Lifetime total from this source.
    last_played_at: Optional[datetime]
    igdb_id: Optional[int]


@dataclass(frozen=True)
class SyncSettings:
    auto_add_games: bool = True
    update_status: bool = True
    add_journal_days: bool = True
    adopt_steam_total: bool = True  # First match: take the source total if it's higher.
    min_minutes: int = 15  # New playtime needed before a game is added or moved to Playing.

    @classmethod
    def from_account(cls, account: models.LinkedAccount) -> "SyncSettings":
        return cls(
            auto_add_games=account.auto_add_games,
            update_status=account.update_status,
            add_journal_days=account.add_journal_days,
            adopt_steam_total=account.adopt_steam_total,
            min_minutes=account.min_minutes,
        )


@dataclass
class Change:
    """What a sync would do for one game."""

    game: SourceGame
    kind: ChangeKind
    entry: Optional[models.MediaEntry] = None
    row: Optional[models.PlaytimeSource] = None
    playtime_before: int = 0
    playtime_after: int = 0
    status_before: Optional[str] = None
    status_after: Optional[str] = None
    journal_day: Optional[date] = None
    first_match: bool = False  # Existing entry linked to this game for the first time.

    @property
    def needs_review(self) -> bool:
        return self.kind != "link"


@dataclass
class SyncResult:
    updated: int = 0  # Existing entries changed.
    created: int = 0  # Entries added to the library.
    linked: int = 0  # Existing entries matched to a source game for the first time.
    skipped: int = 0
    ignored: int = 0
    unmatched: list[str] = field(default_factory=list)  # Not found on IGDB.


def _played_since(game: SourceGame, moment: datetime) -> bool:
    return game.last_played_at is not None and game.last_played_at > moment


def plan(
    db: Session,
    username: str,
    source: str,
    games: list[SourceGame],
    *,
    linked_at: datetime,
    settings: SyncSettings,
) -> list[Change]:
    """Changes a sync would make for the user's entries. Writes nothing."""
    rows = {
        row.source_game_id: row
        for row in db.query(models.PlaytimeSource)
        .filter(models.PlaytimeSource.username == username, models.PlaytimeSource.source == source)
        .all()
    }
    entries = db.query(models.MediaEntry).filter(models.MediaEntry.username == username).all()
    by_id = {entry.id: entry for entry in entries}
    by_external = {
        entry.external_id: entry
        for entry in entries
        if entry.season_number is None and entry.media_type in _GAME_TYPES
    }
    taken = {row.entry_id for row in rows.values() if row.entry_id in by_id}
    planned_new: set[int] = set()
    min_gain = max(1, settings.min_minutes)
    changes: list[Change] = []

    for game in games:
        if game.minutes <= 0:
            continue
        row = rows.get(game.source_game_id)
        if row is not None and row.ignored:
            continue
        gained = max(0, game.minutes - (row.minutes if row is not None else 0))
        played_since_link = _played_since(game, linked_at)
        entry = by_id.get(row.entry_id) if row is not None and row.entry_id is not None else None

        first_match = False
        if entry is None and game.igdb_id is not None:
            candidate = by_external.get(f"igdb_{game.igdb_id}")
            if candidate is not None:
                # Two source games (e.g. a game and its remaster) can map to one entry; first wins.
                if candidate.id in taken:
                    continue
                entry, first_match = candidate, True
                taken.add(candidate.id)

        if entry is None:
            if not (settings.auto_add_games and played_since_link and gained >= min_gain):
                continue
            if game.igdb_id is None:
                changes.append(Change(game, "unmatched", row=row))
                continue
            if game.igdb_id in planned_new or len(planned_new) >= MAX_NEW_ENTRIES_PER_SYNC:
                continue  # Same IGDB game twice, or over the cap (picked up next time).
            planned_new.add(game.igdb_id)
            changes.append(
                Change(
                    game,
                    "new_game",
                    row=row,
                    playtime_after=game.minutes,
                    status_after=MediaStatus.PLAYING.value,
                    journal_day=game.last_played_at.date() if settings.add_journal_days else None,
                )
            )
            continue

        before = entry.playtime or 0
        if first_match:
            after = max(before, game.minutes) if settings.adopt_steam_total else before
        else:
            after = before + gained
        status_after = None
        if settings.update_status and played_since_link and entry.status in NOT_STARTED and gained >= min_gain:
            status_after = MediaStatus.PLAYING.value
        journal_day = None
        # Only play after linking: an old last-played day would rewrite past journals and recaps.
        if settings.add_journal_days and after > before and played_since_link:
            day = game.last_played_at.date()
            journal_day = None if day in (entry.played_dates or []) else day

        visible = after > before or status_after is not None
        if not visible and not first_match and row is not None and row.minutes == game.minutes:
            continue  # Nothing at all to do.
        changes.append(
            Change(
                game,
                "playtime" if visible else "link",
                entry=entry,
                row=row,
                playtime_before=before,
                playtime_after=after,
                status_before=entry.status,
                status_after=status_after,
                journal_day=journal_day,
                first_match=first_match,
            )
        )
    return changes


def _new_entry(username: str, change: Change, details: dict[str, Any]) -> models.MediaEntry:
    fields = game_fields(details)
    platforms = fields.get("platforms") or []
    return models.MediaEntry(
        username=username,
        title=details.get("name") or change.game.title,
        media_type=MediaType.GAME.value,
        status=MediaStatus.PLAYING.value,
        external_id=details["external_id"],
        platform_played_on=PC_PLATFORM if PC_PLATFORM in platforms else None,
        playtime=change.playtime_after,
        played_dates=[change.journal_day] if change.journal_day else None,
        **fields,
    )


def _add_day(entry: models.MediaEntry, day: Optional[date]) -> None:
    if day is None:
        return
    entry.played_dates = sorted(set(entry.played_dates or []) | {day})  # New list so SQLAlchemy sees it.


def apply(
    db: Session,
    username: str,
    source: str,
    changes: list[Change],
    decisions: dict[str, Decision],
    *,
    fetch_game: Callable[[int], Optional[dict[str, Any]]],
) -> SyncResult:
    """Carry out planned changes. `decisions` maps source game ids to a decision; reviewable
    changes without one are left untouched. `fetch_game` returns IGDB details or None. No commit."""
    result = SyncResult()
    for change in changes:
        game = change.game
        decision = "apply" if not change.needs_review else decisions.get(game.source_game_id)
        if decision is None:
            continue
        row = change.row
        if row is None:
            row = models.PlaytimeSource(
                username=username, source=source, source_game_id=game.source_game_id, minutes=0, ignored=False
            )
            db.add(row)

        if decision == "ignore":
            row.ignored = True
            result.ignored += 1
        elif decision == "skip" or change.kind == "unmatched":
            if change.entry is not None:
                row.entry_id = change.entry.id  # Linked, but this playtime isn't counted.
            if change.kind == "unmatched":
                result.unmatched.append(game.title)
            else:
                result.skipped += 1
        elif change.kind == "new_game":
            details = fetch_game(game.igdb_id) if game.igdb_id is not None else None
            if details is None:
                result.unmatched.append(game.title)
            else:
                entry = _new_entry(username, change, details)
                db.add(entry)
                db.flush()  # Assigns entry.id.
                row.entry_id = entry.id
                result.created += 1
        else:  # playtime / link
            entry = change.entry
            row.entry_id = entry.id
            if change.playtime_after > change.playtime_before:
                entry.playtime = change.playtime_after
            if change.status_after is not None:
                entry.status = change.status_after
            _add_day(entry, change.journal_day)
            if change.kind == "playtime":
                result.updated += 1
            if change.first_match:
                result.linked += 1

        row.minutes = game.minutes
        row.last_played_at = game.last_played_at
        row.title = game.title
    return result
