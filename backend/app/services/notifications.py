"""Looks for news about a user's library: titles that came out and new seasons."""

from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from typing import Any, Callable, NamedTuple

import httpx
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app import models
from app.core.database import SessionLocal
from app.enums import MediaStatus, MediaType
from app.services.external import igdb, tmdb
from app.services.library_repair import parse_provider_id

logger = logging.getLogger(__name__)

CHECK_EVERY = timedelta(hours=20)
# Days looked at again on every check: providers often add dates late. Also the reach of the first check.
OVERLAP = timedelta(days=7)
PARALLEL_REQUESTS = 8

_WAITING = {MediaStatus.WISHLIST.value, MediaStatus.BACKLOG.value, MediaStatus.WATCHLIST.value}
_GAMES = {MediaType.GAME.value, MediaType.DLC.value}
_SHOWS = {MediaType.SERIES.value, MediaType.ANIME.value}


class Entry(NamedTuple):
    id: int
    media_type: str
    status: str
    external_id: str
    season_number: int | None
    release_date: datetime | None
    created_at: datetime | None

    @property
    def provider_id(self) -> int | None:
        parsed = parse_provider_id(MediaType(self.media_type), self.external_id)
        return parsed[0] if parsed else None

    def added_before(self, day: date) -> bool:
        """Entries from before created_at existed count as old."""
        return self.created_at is None or self.created_at.astimezone(timezone.utc).date() < day

    @property
    def awaits_release(self) -> bool:
        """Planned, and not out yet when it was added; the saved date may be wrong or missing by now."""
        return self.status in _WAITING and (
            self.release_date is None or self.added_before(self.release_date.astimezone(timezone.utc).date())
        )


def claim_check(db: Session, username: str) -> bool:
    """True for the one request per CHECK_EVERY that should start a check."""
    settings = models.NotificationSettings
    now = datetime.now(timezone.utc)
    if db.query(settings).filter(settings.username == username).first() is None:
        db.add(settings(username=username, checked_at=now))
        try:
            db.commit()
        except IntegrityError:  # Another tab was faster.
            db.rollback()
            return False
        return True
    # One UPDATE, so two tabs opened together cannot both win. NULL: settings saved before the first check.
    claimed = 0
    for due in (settings.checked_at.is_(None), settings.checked_at < now - CHECK_EVERY):
        claimed = claimed or db.query(settings).filter(settings.username == username, due).update(
            {"checked_at": now}, synchronize_session=False
        )
    db.commit()
    return claimed > 0


def _fetch_all(fetch: Callable[[int], Any], ids: set[int]) -> tuple[dict[int, Any], bool]:
    """Results by id, and whether every request worked. Ids the provider deleted are left out."""
    found: dict[int, Any] = {}
    complete = True
    with ThreadPoolExecutor(max_workers=PARALLEL_REQUESTS) as executor:
        futures = {provider_id: executor.submit(fetch, provider_id) for provider_id in ids}
        for provider_id, future in futures.items():
            try:
                found[provider_id] = future.result()
            except LookupError:
                pass
            except (httpx.HTTPError, ValueError) as error:
                logger.warning("Notification lookup %s failed: %s", provider_id, error)
                complete = False
    return found, complete


def find_news(
    entries: list[Entry], since: date, today: date, releases: bool = True, seasons: bool = True
) -> tuple[list[dict[str, Any]], bool]:
    """Notification fields for everything that came out from since to today, and whether all lookups worked."""
    waiting = [e for e in entries if releases and e.awaits_release and e.provider_id]
    # A dropped show stays quiet unless another season of it is still in use.
    shows = [e for e in entries if e.media_type in _SHOWS and e.provider_id]
    followed = {e.provider_id for e in shows if seasons and e.status != MediaStatus.DROPPED.value}
    game_ids = {e.provider_id for e in waiting if e.media_type in _GAMES}
    movie_ids = {e.provider_id for e in waiting if e.media_type == MediaType.MOVIE.value}
    show_ids = followed | {e.provider_id for e in waiting if e.media_type in _SHOWS}

    complete = True
    games: dict[int, date] = {}
    if game_ids:
        try:
            games = igdb.fetch_release_days(sorted(game_ids))
        except (httpx.HTTPError, ValueError) as error:
            logger.warning("Notification lookup of games failed: %s", error)
            complete = False
    movies, movies_ok = _fetch_all(tmdb.fetch_movie_release_day, movie_ids)
    season_days, shows_ok = _fetch_all(tmdb.fetch_season_days, show_ids)

    def is_news(entry: Entry, day: date | None) -> bool:
        return day is not None and since <= day <= today and entry.added_before(day)

    news: list[dict[str, Any]] = []
    for entry in waiting:
        if entry.media_type in _GAMES:
            day = games.get(entry.provider_id)
        elif entry.media_type == MediaType.MOVIE.value:
            day = movies.get(entry.provider_id)
        else:
            day = season_days.get(entry.provider_id, {}).get(entry.season_number or 1)
        if is_news(entry, day):
            news.append({
                "entry_id": entry.id, "kind": "release", "event_key": f"release:{entry.id}",
                "season_number": entry.season_number, "event_date": day,
            })

    for show_id in sorted(followed):
        own = [e for e in shows if e.provider_id == show_id]
        tracked = {e.season_number for e in own}
        # The whole show, or else the latest season: that entry offers the next season.
        entry = max(own, key=lambda e: (e.season_number is None, e.season_number or 0))
        for number, day in season_days.get(show_id, {}).items():
            # Season 1 is the show's release; a season with its own entry is reported there.
            if number > 1 and number not in tracked and all(is_news(e, day) for e in own):
                news.append({
                    "entry_id": entry.id, "kind": "season", "event_key": f"season:{show_id}:{number}",
                    "season_number": number, "event_date": day,
                })
    return news, complete and movies_ok and shows_ok


def check_for_news(username: str) -> None:
    """Find and store a user's news. Runs after the response, so it uses its own session."""
    db = SessionLocal()
    try:
        entry, settings = models.MediaEntry, models.NotificationSettings
        choice = db.query(settings).filter(settings.username == username).first()
        if choice is None:
            return
        releases, seasons, covered_until = choice.releases, choice.seasons, choice.covered_until
        entries = [
            Entry(*row)
            for row in db.query(
                entry.id, entry.media_type, entry.status, entry.external_id,
                entry.season_number, entry.release_date, entry.created_at,
            ).filter(entry.username == username, entry.media_type != MediaType.BOOK.value).all()
        ]
        # Hands the connection back to the pool; the lookups take seconds.
        db.commit()

        today = datetime.now(timezone.utc).date()
        news, complete = find_news(entries, (covered_until or today) - OVERLAP, today, releases, seasons)

        notification = models.Notification
        reported = db.query(notification.id, notification.event_key).filter(notification.username == username).all()
        known = {event_key for _, event_key in reported}
        # Entries can be deleted while the lookups run.
        existing = {entry_id for entry_id, _ in db.query(entry.id, entry.title).filter(entry.username == username).all()}
        for item in news:
            if item["event_key"] not in known and item["entry_id"] in existing:
                db.add(notification(username=username, **item))
        if complete:
            db.query(settings).filter(settings.username == username).update(
                {"covered_until": today}, synchronize_session=False
            )
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        logger.exception("Notification check failed")
    finally:
        db.close()
