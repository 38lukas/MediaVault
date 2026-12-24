"""Changes the titles of movies, series and anime already in a library to another language."""

from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import httpx
from sqlalchemy.orm import Session

from app import models
from app.enums import MediaType
from app.services.external import tmdb
from app.services.library_repair import parse_provider_id

logger = logging.getLogger(__name__)

PARALLEL_REQUESTS = 4
_TMDB_TYPES = {MediaType.MOVIE.value, MediaType.SERIES.value, MediaType.ANIME.value}


def _key(entry: Any) -> tuple[bool, int] | None:
    """(is it a movie, TMDB id), or None for entries without one."""
    if entry.media_type not in _TMDB_TYPES:
        return None
    parsed = parse_provider_id(MediaType(entry.media_type), entry.external_id)
    return (entry.media_type == MediaType.MOVIE.value, parsed[0]) if parsed else None


def _fetch(key: tuple[bool, int], language: tmdb.Language) -> dict[str, Any] | None:
    is_movie, tmdb_id = key
    try:
        return tmdb.fetch_names(tmdb_id, is_movie, language)
    except (httpx.HTTPError, LookupError, ValueError) as error:
        logger.warning("Names of TMDB title %s failed: %s", tmdb_id, error)
        return None


def _plain(name: str) -> str:
    return " ".join(name.split()).casefold()


def _is_known(name: str, known: list[str]) -> bool:
    return _plain(name) in map(_plain, known)


def _preview(entry: Any, names: dict[str, Any] | None) -> dict[str, Any]:
    if names is None:
        return {"entry_id": entry.id, "status": "error"}
    title, season_name, edited = entry.title, entry.season_name, False
    if names["title"] and names["title"] != title:
        edited = not _is_known(title, names["known_titles"])
        title = names["title"]
    season = names["seasons"].get(entry.season_number)
    if season and season_name and season["name"] != season_name:
        edited = edited or not _is_known(season_name, season["known_names"])
        season_name = season["name"]
    if (title, season_name) == (entry.title, entry.season_name):
        return {"entry_id": entry.id, "status": "same"}
    return {
        "entry_id": entry.id, "status": "edited" if edited else "ok", "title": title, "season_name": season_name,
    }


def preview(entries: list[models.MediaEntry], language: tmdb.Language) -> list[dict[str, Any]]:
    """What each entry would be called. "edited": its name is not from TMDB, so the user probably chose it."""
    keys = {entry.id: _key(entry) for entry in entries}
    wanted = list({key for key in keys.values() if key})  # Seasons of one show share a lookup.
    with ThreadPoolExecutor(max_workers=PARALLEL_REQUESTS) as executor:
        names = dict(zip(wanted, executor.map(lambda key: _fetch(key, language), wanted)))
    return [_preview(entry, names.get(keys[entry.id])) for entry in entries]


def apply(db: Session, username: str, items: list[Any]) -> int:
    """Rename the user's own entries and the favorites that show the same title. No commit."""
    wanted = {item.entry_id: item for item in items}
    entries = (
        db.query(models.MediaEntry)
        .filter(models.MediaEntry.username == username, models.MediaEntry.id.in_(wanted))
        .with_for_update()
        .all()
    )
    favorites = db.query(models.ProfileFavorite).filter(models.ProfileFavorite.username == username).all()
    updated = 0
    for entry in entries:
        key, item = _key(entry), wanted[entry.id]
        if key is None or (entry.title, entry.season_name) == (item.title, item.season_name):
            continue
        for favorite in favorites:
            if _key(favorite) == key and favorite.title == entry.title:
                favorite.title = item.title
        entry.title = item.title
        if entry.season_name:
            entry.season_name = item.season_name
        updated += 1
    return updated
