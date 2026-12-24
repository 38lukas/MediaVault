"""Keeps the TMDB details saved in entries fresh: TMDB allows storing them for at most 6 months."""

from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
from sqlalchemy.exc import SQLAlchemyError

from app import models
from app.core.database import SessionLocal
from app.enums import MediaType
from app.services.library_repair import FILLABLE_FIELDS, fetch_details, is_empty
from app.services.streaming import title_key

logger = logging.getLogger(__name__)

# A month before the limit, because refreshes only run while somebody uses the app.
MAX_AGE = timedelta(days=150)
# Small steps: the server has little CPU.
BATCH = 40
PARALLEL_REQUESTS = 4

LANGUAGE = "title_language"  # Key in TmdbRefresh.details; no entry field has this name.

_TMDB_TYPES = [MediaType.MOVIE.value, MediaType.SERIES.value, MediaType.ANIME.value]


def _plain(value: Any) -> Any:
    """The value as it looks in JSON, so saved and fetched details can be compared."""
    return value.astimezone(timezone.utc).isoformat() if isinstance(value, datetime) else value


def _fetch(entry: Any, language: str) -> dict[str, Any] | None:
    """None when the lookup failed and should be tried again later."""
    media_type = MediaType(entry.media_type)
    try:
        fetched = fetch_details(entry, media_type, language)[2]
    except LookupError:  # TMDB deleted the title.
        return {}
    except (httpx.HTTPError, ValueError) as error:
        logger.warning("Refreshing entry %s failed: %s", entry.id, error)
        return None
    return {key: value for key, value in fetched.items() if key in FILLABLE_FIELDS[media_type] and not is_empty(value)}


def changes(entry: Any, fetched: dict[str, Any], previous: dict[str, Any]) -> dict[str, Any]:
    """New values for fields that are empty or still hold TMDB's previous answer; edited ones stay."""
    result = {}
    for field, value in fetched.items():
        saved = _plain(getattr(entry, field))
        if saved != _plain(value) and (is_empty(saved) or saved == previous.get(field)):
            result[field] = value
    return result


def refresh_details() -> None:
    """Refresh the oldest TMDB details of all users. Runs after the response, so it uses its own session."""
    db = SessionLocal()
    entry, refresh, title = models.MediaEntry, models.TmdbRefresh, models.StreamingTitle
    now = datetime.now(timezone.utc)
    try:
        # Cached streaming info of titles nobody has any more would otherwise stay forever.
        db.query(title).filter(title.checked_at < now - MAX_AGE).delete(synchronize_session=False)
        checked = dict(db.query(refresh.entry_id, refresh.checked_at).all())
        rows = db.query(
            entry.id, entry.title, entry.media_type, entry.external_id,
            entry.season_number, entry.release_date, entry.first_publish_date, entry.username,
        ).filter(entry.media_type.in_(_TMDB_TYPES)).all()
        never = datetime.min.replace(tzinfo=timezone.utc)
        due = [
            row for row in rows
            if title_key(row.media_type, row.external_id) and checked.get(row.id, never) < now - MAX_AGE
        ]
        batch = sorted(due, key=lambda row: checked.get(row.id, never))[:BATCH]
        # Asks in the language of the last answer: the title language counts for new entries only, and a changed
        # setting must not turn "Season 1" of an old entry into "Staffel 1".
        german_users = {user.username for user in db.query(models.User).filter(models.User.title_language == "de").all()}
        languages = {row.id: "de" if row.username in german_users else "en" for row in batch}
        for row in db.query(refresh).filter(refresh.entry_id.in_(languages)).all():
            languages[row.entry_id] = row.details.get(LANGUAGE, "en")
        # Hands the connection back to the pool; the lookups take seconds.
        db.commit()
        if not batch:
            return
        with ThreadPoolExecutor(max_workers=PARALLEL_REQUESTS) as executor:
            found = executor.map(lambda row: _fetch(row, languages[row.id]), batch)
            answers = {row.id: answer for row, answer in zip(batch, found) if answer is not None}

        fetched_for = {row.id: row.external_id for row in batch}
        known = {row.entry_id: row for row in db.query(refresh).filter(refresh.entry_id.in_(answers)).all()}
        for item in db.query(entry).filter(entry.id.in_(answers)).all():
            if item.external_id != fetched_for[item.id]:  # Linked to another title in the meantime.
                continue
            fetched, row = answers[item.id], known.get(item.id)
            new = changes(item, fetched, row.details if row else {})
            if new:
                # Keeps updated_at: this is no edit, and must not make an open entry dialog report a conflict.
                db.query(entry).filter(entry.id == item.id).update(
                    {**new, "updated_at": item.updated_at}, synchronize_session=False
                )
            details = {field: _plain(value) for field, value in fetched.items()}
            details[LANGUAGE] = languages[item.id]
            if row is None:
                db.add(refresh(entry_id=item.id, checked_at=now, details=details))
            else:
                row.checked_at, row.details = now, details
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        logger.exception("Refreshing TMDB details failed")
    finally:
        db.close()
