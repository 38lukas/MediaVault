"""Steam: resolve a profile, read its owned games with playtime, and look up store prices."""

from __future__ import annotations

import os
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Optional

import httpx

API_BASE = "https://api.steampowered.com"
STORE_DETAILS_URL = "https://store.steampowered.com/api/appdetails"
STORE_COUNTRY = "de"  # shortcut: euro prices for everyone, make it a setting when someone needs another currency
PRICES_CHUNK = 100
_STEAM_ID = re.compile(r"^7656119\d{10}$")
_PROFILE_URL = re.compile(r"steamcommunity\.com/profiles/(\d{17})", re.IGNORECASE)
_VANITY_URL = re.compile(r"steamcommunity\.com/id/([A-Za-z0-9_-]{2,32})", re.IGNORECASE)
_VANITY = re.compile(r"^[A-Za-z0-9_-]{2,32}$")


class SteamNotConfigured(RuntimeError):
    """Neither the user nor the server (STEAM_API_KEY) has an API key."""


class SteamProfileError(ValueError):
    """The profile can't be found or its game details are private; message is user-facing."""


@dataclass(frozen=True)
class OwnedGame:
    app_id: str
    name: str
    minutes: int  # Lifetime playtime on all devices.
    last_played_at: Optional[datetime]


@dataclass(frozen=True)
class Price:
    discount_percent: int
    cents: int
    regular_cents: int = 0  # Without the discount.


def _api_key(api_key: Optional[str] = None) -> str:
    """The user's own key if set, else the server's."""
    key = (api_key or "").strip() or os.getenv("STEAM_API_KEY", "").strip()
    if not key:
        raise SteamNotConfigured("Steam sync is not configured on the server")
    return key


def _get(path: str, api_key: Optional[str] = None, **params: Any) -> dict[str, Any]:
    response = httpx.get(f"{API_BASE}{path}", params={"key": _api_key(api_key), **params}, timeout=20.0)
    response.raise_for_status()
    return response.json().get("response") or {}


def parse_profile_input(value: str) -> tuple[str, str]:
    """('id', steamid64) or ('vanity', name) from an id, a profile URL or a custom URL name."""
    text = value.strip().rstrip("/")
    if _STEAM_ID.match(text):
        return "id", text
    if match := _PROFILE_URL.search(text):
        return "id", match.group(1)
    if match := _VANITY_URL.search(text):
        return "vanity", match.group(1)
    if _VANITY.match(text):
        return "vanity", text
    raise SteamProfileError("Enter a Steam profile URL, a SteamID64 or your custom URL name")


def resolve_steam_id(value: str) -> str:
    """SteamID64 for whatever the user typed."""
    kind, text = parse_profile_input(value)
    if kind == "id":
        return text
    data = _get("/ISteamUser/ResolveVanityURL/v1/", vanityurl=text)
    if data.get("success") != 1 or not data.get("steamid"):
        raise SteamProfileError("No Steam profile found with that name")
    return str(data["steamid"])


def fetch_display_name(steam_id: str) -> Optional[str]:
    """Steam persona name, or None if the profile doesn't exist."""
    players = _get("/ISteamUser/GetPlayerSummaries/v2/", steamids=steam_id).get("players") or []
    return players[0].get("personaname") if players else None


def parse_owned_games(data: dict[str, Any]) -> list[OwnedGame]:
    """Owned games from a GetOwnedGames response; an empty response means the details are private."""
    if "games" not in data:
        raise SteamProfileError(
            'Steam returned no games. Set "Game details" to Public in your Steam privacy settings.'
        )
    games = []
    for game in data["games"]:
        app_id = game.get("appid")
        if app_id is None:
            continue
        last = game.get("rtime_last_played") or 0
        games.append(
            OwnedGame(
                app_id=str(app_id),
                name=game.get("name") or f"Steam app {app_id}",
                minutes=max(0, int(game.get("playtime_forever") or 0)),
                last_played_at=datetime.fromtimestamp(last, tz=timezone.utc) if last > 0 else None,
            )
        )
    return games


def fetch_owned_games(steam_id: str, api_key: Optional[str] = None) -> list[OwnedGame]:
    """All games on the account, including played free-to-play titles. Steam only reports
    last-played times when the key belongs to this account, hence the user's own `api_key`."""
    data = _get(
        "/IPlayerService/GetOwnedGames/v1/",
        api_key,
        steamid=steam_id,
        include_appinfo=1,
        include_played_free_games=1,
    )
    return parse_owned_games(data)


def fetch_prices(app_ids: list[int]) -> dict[int, Price]:
    """Current store prices, no key needed; free, unknown and not yet priced apps are left out."""
    found: dict[int, Price] = {}
    for start in range(0, len(app_ids), PRICES_CHUNK):
        response = httpx.get(
            STORE_DETAILS_URL,
            params={
                "appids": ",".join(str(app_id) for app_id in app_ids[start:start + PRICES_CHUNK]),
                "cc": STORE_COUNTRY,
                "filters": "price_overview",  # Steam only takes several apps at once with this filter.
            },
            timeout=20.0,
        )
        response.raise_for_status()
        answer = response.json()
        if not isinstance(answer, dict):  # Steam answers "null" when it is overloaded.
            raise ValueError("Steam returned no prices")
        for app_id, details in answer.items():
            data = details.get("data")
            price = data.get("price_overview") if isinstance(data, dict) else None  # An empty list without a price.
            if price:
                found[int(app_id)] = Price(price["discount_percent"], price["final"], price["initial"])
    return found
