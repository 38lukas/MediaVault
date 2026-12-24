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
from datetime import date, datetime, timedelta, timezone
from typing import Any, Literal, Optional

from sqlalchemy.orm import Session

from app import models
from app.enums import MediaStatus, MediaType
from app.services.library_repair import game_fields

# Statuses that mean "not started yet"; new playtime can move them to Playing.
NOT_STARTED = {MediaStatus.BACKLOG.value, MediaStatus.WISHLIST.value, MediaStatus.SHELVED.value}
_GAME_TYPES = {MediaType.GAME.value, MediaType.DLC.value}
PC_PLATFORM = "PC (Microsoft Windows)"  # IGDB's name for Windows PC.
MAX_NEW_ENTRIES_PER_SYNC = 100  # Most recently played first; the rest follow next time.
# New games last played within this window count as Playing, older ones as Played.
RECENTLY_PLAYED = timedelta(days=14)

ChangeKind = Literal["new_game", "playtime", "unmatched", "link"]
Decision = Literal["apply", "skip", "ignore"]
AddGamesMode = Literal["off", "new", "all"]  # new: first played after connecting; all: also before.
JournalMode = Literal["off", "new", "all"]  # new: only days after connecting; all: also older last-played days.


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
    add_games: AddGamesMode = "new"
    update_status: bool = True
    journal_mode: JournalMode = "new"
    adopt_steam_total: bool = True  # First match: take the source total if it's higher.
    min_minutes: int = 15  # New playtime needed before a game is added or moved to Playing.

    @classmethod
    def from_account(cls, account: models.LinkedAccount) -> "SyncSettings":
        return cls(
            add_games=account.add_games,
            update_status=account.update_status,
            journal_mode=account.journal_mode,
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
    session_day: Optional[date] = None  # Day the gained minutes go to (linked entries only).
    session_minutes: int = 0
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
    journal_days: int = 0
    status_changes: int = 0
    unmatched: list[str] = field(default_factory=list)  # Not found on IGDB.


def _played_since(game: SourceGame, moment: datetime) -> bool:
    return game.last_played_at is not None and game.last_played_at > moment


def _local_day(game: SourceGame, utc_offset: timedelta) -> date:
    return (game.last_played_at + utc_offset).date()


def _journal_allowed(settings: SyncSettings, game: SourceGame, played_since_link: bool) -> bool:
    """Whether the game's last-played day may go into the journal."""
    if game.last_played_at is None or settings.journal_mode == "off":
        return False
    return settings.journal_mode == "all" or played_since_link


def plan(
    db: Session,
    username: str,
    source: str,
    games: list[SourceGame],
    *,
    linked_at: datetime,
    settings: SyncSettings,
    now: Optional[datetime] = None,
    utc_offset: timedelta = timedelta(0),
    lock: bool = False,
) -> list[Change]:
    """Changes a sync would make for the user's entries, most recently played first. Writes nothing.

    @param lock: Hold the entries until the commit, for a plan that is applied right away: apply()
        writes absolute values, so an edit in between would be lost.
    """
    now = now or datetime.now(timezone.utc)
    oldest = datetime.min.replace(tzinfo=timezone.utc)
    games = sorted(games, key=lambda game: game.last_played_at or oldest, reverse=True)
    rows = {
        row.source_game_id: row
        for row in db.query(models.PlaytimeSource)
        .filter(models.PlaytimeSource.username == username, models.PlaytimeSource.source == source)
        .all()
    }
    query = db.query(models.MediaEntry).filter(models.MediaEntry.username == username)
    entries = (query.order_by(models.MediaEntry.id).with_for_update() if lock else query).all()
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

        if entry is not None and entry.media_type not in _GAME_TYPES:
            continue  # Changed to a movie, for example: playtime there would make the entry unreadable.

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
            allowed = settings.add_games == "all" or (settings.add_games == "new" and played_since_link)
            if not (allowed and gained >= min_gain):
                continue
            if game.igdb_id is None:
                changes.append(Change(game, "unmatched", row=row))
                continue
            if game.igdb_id in planned_new or len(planned_new) >= MAX_NEW_ENTRIES_PER_SYNC:
                continue  # Same IGDB game twice, or over the cap (picked up next time).
            planned_new.add(game.igdb_id)
            recent = game.last_played_at is not None and now - game.last_played_at <= RECENTLY_PLAYED
            changes.append(
                Change(
                    game,
                    "new_game",
                    row=row,
                    playtime_after=game.minutes,
                    status_after=(MediaStatus.PLAYING if played_since_link or recent else MediaStatus.PLAYED).value,
                    journal_day=(
                        _local_day(game, utc_offset) if _journal_allowed(settings, game, played_since_link) else None
                    ),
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
        # The last-played day, when it is new to this sync: more playtime, a first match, or a
        # changed last-played moment (cleared when the journal mode is switched to "all").
        last_played_changed = row is None or row.last_played_at != game.last_played_at
        journal_day = None
        if _journal_allowed(settings, game, played_since_link) and (
            after > before or first_match or last_played_changed
        ):
            day = _local_day(game, utc_offset)
            journal_day = None if day in (entry.played_dates or []) else day
        # Lifetime totals on a first match aren't a session, so only linked entries get minutes.
        session_day, session_minutes = None, 0
        if not first_match and gained > 0 and _journal_allowed(settings, game, played_since_link):
            session_day, session_minutes = _local_day(game, utc_offset), gained

        visible = after > before or status_after is not None or journal_day is not None
        if not visible and not first_match and not last_played_changed and row.minutes == game.minutes:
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
                session_day=session_day,
                session_minutes=session_minutes,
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


def _add_minutes(entry: models.MediaEntry, day: date, minutes: int) -> None:
    key = day.isoformat()
    total = min(1440, (entry.played_minutes or {}).get(key, 0) + minutes)
    entry.played_minutes = {**(entry.played_minutes or {}), key: total}  # New dict so SQLAlchemy sees it.
    _add_day(entry, day)


def new_game_ids(changes: list[Change], decisions: dict[str, Decision]) -> list[int]:
    """IGDB ids of the games that apply() will add."""
    return [
        change.game.igdb_id
        for change in changes
        if change.kind == "new_game" and decisions.get(change.game.source_game_id) == "apply"
    ]


def apply(
    db: Session,
    username: str,
    source: str,
    changes: list[Change],
    decisions: dict[str, Decision],
    *,
    details_by_id: dict[int, dict[str, Any]],
) -> SyncResult:
    """Carry out planned changes. `decisions` maps source game ids to a decision; reviewable
    changes without one are left untouched. `details_by_id`: IGDB details for new_game_ids()
    (missing ids count as not found); loaded before, so nothing waits while entries are locked. No commit."""
    result = SyncResult()
    for change in changes:
        game = change.game
        decision = "apply" if not change.needs_review else decisions.get(game.source_game_id)
        if decision is None:
            continue
        details = details_by_id.get(game.igdb_id) if change.kind == "new_game" else None
        if decision == "apply" and change.kind == "new_game" and details is None:
            result.unmatched.append(game.title)  # IGDB lookup failed; stays pending for the next sync.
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
            entry = _new_entry(username, change, details)
            db.add(entry)
            db.flush()  # Assigns entry.id.
            row.entry_id = entry.id
            result.created += 1
            result.journal_days += 1 if change.journal_day else 0
        else:  # playtime / link
            entry = change.entry
            row.entry_id = entry.id
            if change.playtime_after > change.playtime_before:
                entry.playtime = change.playtime_after
            if change.status_after is not None:
                entry.status = change.status_after
                result.status_changes += 1
            if change.journal_day is not None:
                _add_day(entry, change.journal_day)
                result.journal_days += 1
            if change.session_day is not None and change.session_minutes > 0:
                _add_minutes(entry, change.session_day, change.session_minutes)
            if change.kind == "playtime":
                result.updated += 1
            if change.first_match:
                result.linked += 1

        # A review left open while a newer sync ran: stepping back would count that playtime twice.
        outdated = (
            row.last_played_at is not None
            and game.last_played_at is not None
            and game.last_played_at < row.last_played_at
            and game.minutes <= (row.minutes or 0)
        )
        if not outdated:
            row.minutes = game.minutes
            row.last_played_at = game.last_played_at
        row.title = game.title
    return result
