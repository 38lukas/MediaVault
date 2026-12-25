"""Places in lists for titles that need not be in the library: they show the entry as soon as there is one."""

from __future__ import annotations

from typing import Iterable

from sqlalchemy.orm import Session

from app import models

MAX_SEASON = 60


def entries_by_external_id(
    db: Session, username: str, items: Iterable[models.MediaListItem]
) -> dict[str, models.MediaEntry]:
    """The user's entries for the places that only know an external id; the oldest one, if there are several.

    A whole show is also found by its first season in the library, because shows are mostly kept by season."""
    wanted = {item.external_id for item in items if item.entry_id is None}
    if not wanted:
        return {}
    seasons = {f"{show}_s{n}": show for show in wanted if show.startswith("tmdb_tv_") for n in range(1, MAX_SEASON + 1)}
    entry = models.MediaEntry
    rows = (
        db.query(entry)
        .filter(entry.username == username, entry.external_id.in_([*wanted, *seasons]))
        .order_by(entry.id.desc())
        .all()
    )
    found = {row.external_id: row for row in rows}
    for season, show in seasons.items():
        if season in found and show in wanted:
            found.setdefault(show, found[season])
    return found
