"""Streaming services of movies and shows, looked up at TMDB and cached in the database."""

from __future__ import annotations

import logging
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models
from app.enums import MediaType
from app.services.external import tmdb
from app.services.library_repair import parse_provider_id

logger = logging.getLogger(__name__)

MAX_AGE = timedelta(days=7)
# Small steps: the server has little CPU, and a big library must not slow down everything else.
LOOKUP_LIMIT = 40
PARALLEL_REQUESTS = 4

# Add-ons booked inside another service ("RTL+ Max Amazon Channel") and copies of one: too many to be useful.
_HIDDEN_SERVICE = re.compile(r" channel\s*$|^netflix kids$", re.IGNORECASE)

_FIELDS = ("services", "rentable", "link")
_NOWHERE: dict[str, Any] = {"services": [], "rentable": False, "link": None}


def title_key(media_type: str, external_id: str | None) -> str | None:
    """Cache key of an entry's title; every season of a show shares one. None without a TMDB id."""
    if media_type not in (MediaType.MOVIE.value, MediaType.SERIES.value, MediaType.ANIME.value):
        return None
    parsed = parse_provider_id(MediaType(media_type), external_id)
    return f"{'movie' if media_type == MediaType.MOVIE.value else 'tv'}_{parsed[0]}" if parsed else None


def _fetch(key: str) -> dict[str, Any] | None:
    """None when the lookup failed and should be tried again later."""
    kind, _, tmdb_id = key.partition("_")
    try:
        return tmdb.fetch_streaming(int(tmdb_id), kind == "movie")
    except LookupError:
        return _NOWHERE
    except (httpx.HTTPError, ValueError) as error:
        logger.warning("Streaming lookup %s failed: %s", key, error)
        return None


def _without_hidden(info: dict[str, Any]) -> dict[str, Any]:
    return {**info, "services": [s for s in info["services"] if not _HIDDEN_SERVICE.search(s["name"])]}


def streaming_info(db: Session, keys: set[str]) -> tuple[dict[str, dict[str, Any]], bool]:
    """Info by title key, and whether every title is up to date (or could not be loaded)."""
    title = models.StreamingTitle
    now = datetime.now(timezone.utc)
    rows = db.query(title).filter(title.key.in_(keys)).all() if keys else []
    info = {row.key: _without_hidden({field: getattr(row, field) for field in _FIELDS}) for row in rows}
    fresh = {row.key for row in rows if row.checked_at > now - MAX_AGE}
    # Titles never looked up come first.
    due = sorted(keys - fresh, key=lambda key: (key in info, key))
    batch = due[:LOOKUP_LIMIT]
    if not batch:
        return info, True

    # Hands the connection back to the pool; the lookups take seconds.
    db.commit()
    with ThreadPoolExecutor(max_workers=PARALLEL_REQUESTS) as executor:
        found = {key: result for key, result in zip(batch, executor.map(_fetch, batch)) if result is not None}
    info.update({key: _without_hidden(result) for key, result in found.items()})

    known = {row.key: row for row in db.query(title).filter(title.key.in_(batch)).all()}
    for key, result in found.items():
        row = known.get(key)
        if row is None:
            db.add(title(key=key, checked_at=now, **result))
            continue
        row.checked_at = now
        for field in _FIELDS:
            setattr(row, field, result[field])
    try:
        db.commit()
    except IntegrityError:  # Another request stored the same title first.
        db.rollback()
    # Without a single answer TMDB is down, so asking again right away is pointless.
    return info, len(due) <= LOOKUP_LIMIT or not found


def library_streaming(db: Session, username: str) -> dict[str, Any]:
    """Streaming info for every movie and show in a user's library."""
    entry = models.MediaEntry
    rows = db.query(entry.media_type, entry.external_id).filter(entry.username == username).all()
    titles, complete = streaming_info(db, {key for row in rows if (key := title_key(*row))})
    return {"titles": titles, "complete": complete}
