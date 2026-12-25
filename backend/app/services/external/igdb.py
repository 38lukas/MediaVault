"""IGDB cover lookup via Twitch client-credentials OAuth."""

from __future__ import annotations

import logging
import os
import threading
import time
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from typing import Any, Optional

import httpx

from app.services.external.title_match import (
    DIGIT_TO_ROMAN,
    EXACT,
    FEW_RESULTS,
    MAX_WORDS,
    NO_MATCH,
    ROMAN_TO_DIGIT,
    fold,
    match_title,
    raw_words,
    spacing_variants,
)

logger = logging.getLogger(__name__)

TWITCH_TOKEN_URL = "https://id.twitch.tv/oauth2/token"
IGDB_GAMES_URL = "https://api.igdb.com/v4/games"
IGDB_EXTERNAL_GAMES_URL = "https://api.igdb.com/v4/external_games"
STEAM_SOURCE_ID = 1  # external_game_sources id of Steam.
EXTERNAL_LOOKUP_CHUNK = 200
COVER_URL_TEMPLATE = "https://images.igdb.com/igdb/image/upload/t_cover_big/{image_id}.jpg"
SEARCH_RESULT_LIMIT = 100
REQUESTS_PER_SECOND = 4  # IGDB answers 429 above this.
KNOWN_GAME_RATINGS = 5  # Games with fewer ratings don't count as proof that the spelling was right.

# Cached Twitch access token (module-level; fine for a single-process uvicorn).
_access_token: Optional[str] = None
_token_expires_at: float = 0.0


def _require_credentials() -> tuple[str, str]:
    """Load Twitch client credentials from environment variables."""
    client_id = os.getenv("TWITCH_CLIENT_ID")
    client_secret = os.getenv("TWITCH_CLIENT_SECRET")
    if not client_id or not client_secret:
        raise ValueError(
            "Missing TWITCH_CLIENT_ID or TWITCH_CLIENT_SECRET in root .env"
        )
    return client_id, client_secret


def get_access_token() -> str:
    """Return a valid Twitch app access token, refreshing when expired."""
    global _access_token, _token_expires_at

    if _access_token and time.time() < _token_expires_at - 60:
        return _access_token

    client_id, client_secret = _require_credentials()
    response = httpx.post(
        TWITCH_TOKEN_URL,
        # Not params: httpx puts the URL into its error texts, and those reach users and logs.
        data={
            "client_id": client_id,
            "client_secret": client_secret,
            "grant_type": "client_credentials",
        },
        timeout=15.0,
    )
    response.raise_for_status()
    data = response.json()
    _access_token = data["access_token"]
    _token_expires_at = time.time() + float(data.get("expires_in", 3600))
    return _access_token


def _query_igdb(query: str) -> list[dict[str, Any]]:
    """Run an Apicalypse query against the IGDB games endpoint."""
    return _query_endpoint(IGDB_GAMES_URL, query)


def _query_endpoint(url: str, query: str) -> list[dict[str, Any]]:
    """Run an Apicalypse query against an IGDB endpoint."""
    client_id, _ = _require_credentials()
    token = get_access_token()
    response = httpx.post(
        url,
        headers={
            "Client-ID": client_id,
            "Authorization": f"Bearer {token}",
            "Accept": "application/json",
        },
        content=query,
        timeout=15.0,
    )
    response.raise_for_status()
    return response.json()


def search_games_by_name(name: str, limit: int = SEARCH_RESULT_LIMIT) -> list[dict[str, Any]]:
    """Return lightweight IGDB matches for a game title."""
    trimmed = name.strip()
    if not trimmed:
        raise ValueError("Game name is required")

    # Escape quotes so titles like O'Reilly don't break the IGDB query body.
    safe_name = trimmed.replace("\\", "\\\\").replace('"', '\\"')
    capped = max(1, min(limit, SEARCH_RESULT_LIMIT))
    games = _query_igdb(
        f'search "{safe_name}"; fields id,name,first_release_date; limit {capped};'
    )
    return [
        {
            "id": game["id"],
            "name": game.get("name", trimmed),
            "first_release_date": game.get("first_release_date"),
        }
        for game in games
    ]


_LOOKUP_FIELDS = "fields id,name,cover.image_id,first_release_date,total_rating_count,hypes,alternative_names.name;"
_lookup_times: deque[float] = deque(maxlen=REQUESTS_PER_SECOND)
_lookup_lock = threading.Lock()


def _lookup_query(query: str) -> list[dict[str, Any]]:
    """Run one lookup request, waiting while the last second already used up the rate limit."""
    with _lookup_lock:
        if len(_lookup_times) == REQUESTS_PER_SECOND:
            time.sleep(max(0.0, _lookup_times[0] + 1 - time.monotonic()))
        _lookup_times.append(time.monotonic())
    return _query_igdb(query)


def _contains(word: str) -> str:
    """Filter for one query word or phrase; slugs have no accents or apostrophes and "-" for every space."""
    slug = fold(word).replace(" ", "-")
    slugs = [slug] if slug.replace("-", "").isascii() else []
    slugs += [other for other in (DIGIT_TO_ROMAN.get(slug), ROMAN_TO_DIGIT.get(slug)) if other]
    return "(" + " | ".join([f'slug ~ *"{slug}"*' for slug in slugs] + [f'name ~ *"{word}"*']) + ")"


def _popular_games(where: str) -> str:
    return f"{_LOOKUP_FIELDS} where {where}; sort total_rating_count desc; limit {SEARCH_RESULT_LIMIT};"


def _popularity(game: dict[str, Any]) -> int:
    return (game.get("total_rating_count") or 0) + (game.get("hypes") or 0)


def lookup_games(name: str) -> list[dict[str, Any]]:
    """Matches for a title that is still being typed: unfinished words and wrong spaces are fine."""
    trimmed = name.strip()
    if not trimmed:
        raise ValueError("Game name is required")
    get_access_token()  # Once up front, so the parallel requests don't both fetch one.

    safe_name = trimmed.replace("\\", "\\\\").replace('"', '\\"')
    queries = [f'search "{safe_name}"; {_LOOKUP_FIELDS} limit {SEARCH_RESULT_LIMIT};']
    words = [word for word in raw_words(trimmed) if word not in ("and", "und")][:MAX_WORDS]
    if len("".join(words)) > 2:
        queries.append(_popular_games(" & ".join(_contains(word) for word in words)))
    elif words:
        # One or two letters are inside almost every title, so only its beginning counts.
        queries.append(_popular_games(f'name ~ "{" ".join(words)}"*'))

    found: dict[int, tuple[int, dict[str, Any]]] = {}

    def add(games: list[dict[str, Any]], keep_unmatched: bool) -> None:
        for game in games:
            aliases = [alias.get("name") for alias in game.get("alternative_names") or [] if isinstance(alias, dict)]
            match = match_title(trimmed, [game.get("name"), *aliases])
            if match != NO_MATCH or keep_unmatched:
                found.setdefault(game["id"], (match, game))

    with ThreadPoolExecutor(max_workers=2) as executor:
        requests = [executor.submit(_lookup_query, query) for query in queries]
    errors = [request.exception() for request in requests]
    if all(errors):
        raise errors[0]
    for index, request in enumerate(requests):
        if errors[index]:
            logger.warning("IGDB lookup request failed: %s", errors[index])
        else:
            add(request.result(), keep_unmatched=index == 0)

    known = [match for match, game in found.values() if match != NO_MATCH and _popularity(game) >= KNOWN_GAME_RATINGS]
    variants = spacing_variants(words)
    if len(known) < FEW_RESULTS and EXACT not in known and variants:
        where = " | ".join("(" + " & ".join(_contains(part) for part in variant) + ")" for variant in variants)
        try:
            add(_lookup_query(_popular_games(where)), keep_unmatched=False)
        except httpx.HTTPError as error:
            logger.warning("IGDB lookup with other spaces failed: %s", error)

    # sorted() is stable: equally good and popular games keep IGDB's order.
    ranked = sorted(found.values(), key=lambda entry: (-entry[0], -_popularity(entry[1]) if entry[0] else 0))
    return [
        {
            "id": game["id"],
            "name": game.get("name", trimmed),
            "first_release_date": game.get("first_release_date"),
            "poster_path": _cover_url(game),
        }
        for _, game in ranked[:SEARCH_RESULT_LIMIT]
    ]


_DETAIL_FIELDS = (
    "fields id,name,cover.image_id,first_release_date,platforms.name,"
    "franchises.name,genres.name,involved_companies.developer,"
    "involved_companies.publisher,involved_companies.company.name;"
)
DETAILS_CHUNK = 100
EXACT_DAY_FORMAT = "YYYYMMMMDD"  # date_formats.format of release dates that name the day.


def fetch_game_by_id(game_id: int) -> dict[str, Any]:
    """Return a selected game's cover and display-ready metadata from IGDB."""
    if game_id < 1:
        raise ValueError("Game ID must be positive")

    games = _query_igdb(f"{_DETAIL_FIELDS} where id = {game_id}; limit 1;")

    if not games:
        raise LookupError(f"No IGDB game found with ID {game_id}")
    return _parse_game(games[0])


def fetch_games_by_ids(game_ids: list[int]) -> dict[int, dict[str, Any]]:
    """Details for many games in few requests (100 per request); unknown ids are left out."""
    wanted = sorted({game_id for game_id in game_ids if game_id >= 1})
    found: dict[int, dict[str, Any]] = {}
    for start in range(0, len(wanted), DETAILS_CHUNK):
        chunk = wanted[start:start + DETAILS_CHUNK]
        ids = ",".join(str(game_id) for game_id in chunk)
        for game in _query_igdb(f"{_DETAIL_FIELDS} where id = ({ids}); limit {DETAILS_CHUNK};"):
            found[game["id"]] = _parse_game(game)
    return found


def fetch_release_days(game_ids: list[int]) -> dict[int, date]:
    """First release day per game; games without an exact day are left out.

    IGDB also stores "Q4 2026" as a timestamp, so the day only counts when a release date with day precision has it.
    """
    found: dict[int, date] = {}
    for start in range(0, len(game_ids), DETAILS_CHUNK):
        ids = ",".join(str(game_id) for game_id in game_ids[start:start + DETAILS_CHUNK])
        for game in _query_igdb(
            "fields id,first_release_date,release_dates.date,release_dates.date_format.format; "
            f"where id = ({ids}); limit {DETAILS_CHUNK};"
        ):
            first = game.get("first_release_date")
            exact = {
                release.get("date")
                for release in game.get("release_dates") or []
                if (release.get("date_format") or {}).get("format") == EXACT_DAY_FORMAT
            }
            if first is not None and first in exact:
                found[game["id"]] = datetime.fromtimestamp(first, tz=timezone.utc).date()
    return found


def _cover_url(game: dict[str, Any]) -> str | None:
    image_id = (game.get("cover") or {}).get("image_id")
    return COVER_URL_TEMPLATE.format(image_id=image_id) if image_id else None


def _parse_game(game: dict[str, Any]) -> dict[str, Any]:
    """Display-ready metadata from one IGDB game row."""
    game_id = game["id"]
    companies = game.get("involved_companies") or []
    developers = [
        item["company"]["name"]
        for item in companies
        if item.get("developer") and item.get("company", {}).get("name")
    ]
    publishers = [
        item["company"]["name"]
        for item in companies
        if item.get("publisher") and item.get("company", {}).get("name")
    ]
    franchises = [
        item["name"]
        for item in game.get("franchises") or []
        if isinstance(item, dict) and item.get("name")
    ]

    return {
        "name": game.get("name") or f"IGDB game {game_id}",
        "external_id": f"igdb_{game['id']}",
        "poster_path": _cover_url(game),
        "first_release_date": game.get("first_release_date"),
        "platforms": [platform["name"] for platform in game.get("platforms", [])],
        "franchises": franchises,
        "genres": [genre["name"] for genre in game.get("genres", [])],
        "developers": developers,
        "publishers": publishers
    }


def game_ids_for_steam_apps(app_ids: list[str]) -> dict[str, int]:
    """Map Steam app ids to IGDB game ids; apps IGDB doesn't know are left out."""
    wanted = sorted({str(app_id) for app_id in app_ids if str(app_id).isdigit()})
    found: dict[str, int] = {}
    for start in range(0, len(wanted), EXTERNAL_LOOKUP_CHUNK):
        chunk = wanted[start:start + EXTERNAL_LOOKUP_CHUNK]
        uids = ",".join(f'"{uid}"' for uid in chunk)
        rows = _query_endpoint(
            IGDB_EXTERNAL_GAMES_URL,
            f"fields game,uid; where external_game_source = {STEAM_SOURCE_ID} & uid = ({uids}); "
            f"limit {EXTERNAL_LOOKUP_CHUNK * 2};",
        )
        for row in rows:
            uid, game = row.get("uid"), row.get("game")
            if isinstance(game, int) and uid in chunk:
                found.setdefault(uid, game)
    return found


def steam_apps_for_games(game_ids: list[int]) -> dict[int, list[int]]:
    """Steam app ids per IGDB game, lowest first (usually the game itself); games not on Steam are left out."""
    found: dict[int, set[int]] = {}
    for start in range(0, len(game_ids), DETAILS_CHUNK):
        ids = ",".join(str(game_id) for game_id in game_ids[start:start + DETAILS_CHUNK])
        for row in _query_endpoint(
            IGDB_EXTERNAL_GAMES_URL,
            f"fields game,uid; where external_game_source = {STEAM_SOURCE_ID} & game = ({ids}); limit 500;",
        ):
            uid, game = str(row.get("uid")), row.get("game")
            if isinstance(game, int) and uid.isdigit():
                found.setdefault(game, set()).add(int(uid))
    return {game: sorted(apps) for game, apps in found.items()}


def fetch_cover_by_name(name: str) -> dict[str, Any]:
    """Keep the legacy title lookup while returning the full selected game data."""
    matches = search_games_by_name(name, limit=1)
    if not matches:
        raise LookupError(f'No IGDB game found for "{name.strip()}"')
    return fetch_game_by_id(matches[0]["id"])
