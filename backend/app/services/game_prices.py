"""Steam prices of IGDB games, and what a user's game library is worth."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone

import httpx
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models
from app.enums import MediaStatus, MediaType
from app.services.external import igdb, steam
from app.services.library_repair import parse_provider_id

logger = logging.getLogger(__name__)

MAX_AGE = timedelta(days=7)


def steam_prices(game_ids: set[int]) -> dict[int, tuple[int, steam.Price]]:
    """Steam app id and current price by IGDB game id; games without a price are left out."""
    apps = igdb.steam_apps_for_games(sorted(game_ids))
    prices = steam.fetch_prices(sorted({app_id for app_ids in apps.values() for app_id in app_ids}))
    found = {}
    for game_id, app_ids in apps.items():
        # A game can have several apps (old editions, demos); the first one with a price is the one sold.
        app_id = next((app_id for app_id in app_ids if app_id in prices), None)
        if app_id is not None:
            found[game_id] = app_id, prices[app_id]
    return found


def _regular_cents(db: Session, game_ids: set[int]) -> dict[int, int | None]:
    """Regular price by IGDB game id, from the cache where it is fresh; None without a price."""
    price = models.GamePrice
    now = datetime.now(timezone.utc)
    rows = db.query(price).filter(price.igdb_id.in_(game_ids)).all() if game_ids else []
    cents = {row.igdb_id: row.cents for row in rows}
    due = game_ids - {row.igdb_id for row in rows if row.checked_at > now - MAX_AGE}
    if not due:
        return cents

    # Hands the connection back to the pool; the lookups take seconds.
    db.commit()
    try:
        prices = steam_prices(due)
    except (httpx.HTTPError, ValueError) as error:
        logger.warning("Price lookup failed: %s", error)
        return cents
    found = {game_id: prices[game_id][1].regular_cents if game_id in prices else None for game_id in due}
    cents.update(found)

    known = {row.igdb_id: row for row in db.query(price).filter(price.igdb_id.in_(due)).all()}
    for game_id, value in found.items():
        row = known.get(game_id)
        if row is None:
            db.add(price(igdb_id=game_id, cents=value, checked_at=now))
        else:
            row.cents, row.checked_at = value, now
    try:
        db.commit()
    except IntegrityError:  # Another request stored the same game first.
        db.rollback()
    return cents


def library_value(db: Session, username: str) -> dict[str, int]:
    """Regular Steam prices of all games and DLCs that are not just wished for, each title counted once."""
    entry = models.MediaEntry
    rows = db.query(entry.media_type, entry.external_id).filter(
        entry.username == username,
        entry.media_type.in_([MediaType.GAME.value, MediaType.DLC.value]),
        entry.status != MediaStatus.WISHLIST.value,
    ).all()
    owned = set()
    for media_type, external_id in rows:
        parsed = parse_provider_id(MediaType(media_type), external_id)
        owned.add(parsed[0] if parsed else external_id)
    cents = _regular_cents(db, {game_id for game_id in owned if isinstance(game_id, int)})
    priced = [value for value in cents.values() if value]
    return {"cents": sum(priced), "priced": len(priced), "games": len(owned)}
