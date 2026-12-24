"""Steam prices of IGDB games, and what a user's game library is worth."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, NamedTuple

import httpx
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models
from app.enums import MediaStatus, MediaType
from app.services.external import igdb, steam
from app.services.library_repair import parse_provider_id

logger = logging.getLogger(__name__)

MAX_AGE = timedelta(days=7)


class SteamGame(NamedTuple):
    app_id: int
    price: steam.Price | None  # None: free, not out yet or no longer sold.


def steam_games(game_ids: set[int]) -> dict[int, SteamGame]:
    """Steam app and current price by IGDB game id; games without a Steam page are left out."""
    apps = igdb.steam_apps_for_games(sorted(game_ids))
    prices = steam.fetch_prices(sorted({app_id for app_ids in apps.values() for app_id in app_ids}))
    found = {}
    for game_id, app_ids in apps.items():
        # A game can have several apps (old editions, demos); the first one with a price is the one sold.
        app_id = next((app_id for app_id in app_ids if app_id in prices), app_ids[0])
        found[game_id] = SteamGame(app_id, prices.get(app_id))
    return found


class CachedPrice(NamedTuple):
    cents: int | None  # Regular price; None without one.
    app_id: int | None  # As in models.GamePrice.


def _cached_prices(db: Session, game_ids: set[int]) -> dict[int, CachedPrice]:
    """Price by IGDB game id, looked up where the cache is too old. Games that could not be looked up are left out."""
    price = models.GamePrice
    now = datetime.now(timezone.utc)
    rows = db.query(price).filter(price.igdb_id.in_(game_ids)).all() if game_ids else []
    cached = {row.igdb_id: CachedPrice(row.cents, row.steam_app_id) for row in rows}
    due = game_ids - {row.igdb_id for row in rows if row.checked_at > now - MAX_AGE and row.steam_app_id is not None}
    if not due:
        return cached

    # Hands the connection back to the pool; the lookups take seconds.
    db.commit()
    try:
        games = steam_games(due)
    except (httpx.HTTPError, ValueError) as error:
        logger.warning("Price lookup failed: %s", error)
        return cached
    found = {game_id: CachedPrice(None, 0) for game_id in due}
    for game_id, (app_id, current) in games.items():
        found[game_id] = CachedPrice(current.regular_cents if current else None, app_id)
    cached.update(found)

    known = {row.igdb_id: row for row in db.query(price).filter(price.igdb_id.in_(due)).all()}
    for game_id, value in found.items():
        row = known.get(game_id)
        if row is None:
            db.add(price(igdb_id=game_id, cents=value.cents, steam_app_id=value.app_id, checked_at=now))
        else:
            row.cents, row.steam_app_id, row.checked_at = value.cents, value.app_id, now
    try:
        db.commit()
    except IntegrityError:  # Another request stored the same game first.
        db.rollback()
    return cached


def _owned_games(db: Session, username: str) -> list[tuple[int, str, int | None]]:
    """Entry id, external id and IGDB id of all games and DLCs that are not just wished for."""
    entry = models.MediaEntry
    rows = db.query(entry.id, entry.media_type, entry.external_id).filter(
        entry.username == username,
        entry.media_type.in_([MediaType.GAME.value, MediaType.DLC.value]),
        entry.status != MediaStatus.WISHLIST.value,
    ).all()
    owned = []
    for entry_id, media_type, external_id in rows:
        parsed = parse_provider_id(MediaType(media_type), external_id)
        owned.append((entry_id, external_id, parsed[0] if parsed else None))
    return owned


def library_value(db: Session, username: str) -> dict[str, int]:
    """Regular Steam prices of the user's games, each title counted once."""
    owned = _owned_games(db, username)
    prices = _cached_prices(db, {game_id for _, _, game_id in owned if game_id})
    priced = [price.cents for price in prices.values() if price.cents]
    return {"cents": sum(priced), "priced": len(priced), "games": len({external_id for _, external_id, _ in owned})}


def stored_prices(db: Session, username: str) -> dict[int, int]:
    """Regular price per entry id as last looked up, without asking Steam for new ones."""
    owned = {game_id: entry_id for entry_id, _, game_id in _owned_games(db, username) if game_id}
    rows = db.query(models.GamePrice).filter(models.GamePrice.igdb_id.in_(owned)).all() if owned else []
    return {owned[row.igdb_id]: row.cents for row in rows if row.cents}


def unpriced_games(db: Session, username: str) -> tuple[list[dict[str, Any]], bool]:
    """Entries the library value leaves out and why, and whether every game could be looked up."""
    owned = _owned_games(db, username)
    prices = _cached_prices(db, {game_id for _, _, game_id in owned if game_id})
    items: list[dict[str, Any]] = []
    complete = True
    for entry_id, _, game_id in owned:
        if game_id is None:
            items.append({"entry_id": entry_id, "reason": "no_id", "steam_app_id": None})
            continue
        price = prices.get(game_id)
        if price is not None and price.cents:
            continue
        if price is None or price.app_id is None:
            complete = False
        elif price.app_id == 0:
            items.append({"entry_id": entry_id, "reason": "no_steam_page", "steam_app_id": None})
        else:
            items.append({"entry_id": entry_id, "reason": "no_price", "steam_app_id": price.app_id})
    return items, complete
