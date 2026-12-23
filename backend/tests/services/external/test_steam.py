from datetime import datetime, timezone

import pytest

from app.services.external import steam


@pytest.mark.parametrize(
    "text, expected",
    [
        ("76561197960287930", ("id", "76561197960287930")),
        ("https://steamcommunity.com/profiles/76561197960287930/", ("id", "76561197960287930")),
        ("https://steamcommunity.com/id/gabe_n", ("vanity", "gabe_n")),
        ("  gabe-n ", ("vanity", "gabe-n")),
    ],
)
def test_parse_profile_input(text, expected):
    assert steam.parse_profile_input(text) == expected


def test_parse_profile_input_rejects_garbage():
    with pytest.raises(steam.SteamProfileError):
        steam.parse_profile_input("not a profile!")


def test_resolve_vanity_without_match(monkeypatch):
    monkeypatch.setattr(steam, "_get", lambda path, **params: {"success": 42})
    with pytest.raises(steam.SteamProfileError):
        steam.resolve_steam_id("nobody")


def test_parse_owned_games():
    games = steam.parse_owned_games({
        "games": [
            {"appid": 620, "name": "Portal 2", "playtime_forever": 95, "rtime_last_played": 1700000000},
            {"appid": 400, "playtime_forever": 0, "rtime_last_played": 0},
            {"name": "no id"},
        ]
    })
    assert games == [
        steam.OwnedGame("620", "Portal 2", 95, datetime.fromtimestamp(1700000000, tz=timezone.utc)),
        steam.OwnedGame("400", "Steam app 400", 0, None),
    ]


def test_private_game_details_raise():
    with pytest.raises(steam.SteamProfileError):
        steam.parse_owned_games({})


def test_user_key_wins_over_server_key(monkeypatch):
    sent = []

    class Response:
        def raise_for_status(self):
            pass

        def json(self):
            return {"response": {"games": []}}

    monkeypatch.setattr(steam.httpx, "get", lambda url, params, timeout: sent.append(params["key"]) or Response())
    monkeypatch.setenv("STEAM_API_KEY", "server")
    steam.fetch_owned_games("76561197960287930", " mine ")
    steam.fetch_owned_games("76561197960287930")
    steam.fetch_owned_games("76561197960287930", "  ")
    assert sent == ["mine", "server", "server"]


def test_missing_api_key(monkeypatch):
    monkeypatch.delenv("STEAM_API_KEY")
    with pytest.raises(steam.SteamNotConfigured):
        steam.fetch_owned_games("76561197960287930")


def test_prices_in_chunks_without_unpriced_apps(monkeypatch):
    answer = {
        "10": {"success": True, "data": {"price_overview": {"currency": "EUR", "initial": 1399, "final": 839, "discount_percent": 40}}},
        "20": {"success": True, "data": []},
        "30": {"success": False},
    }
    sent = []

    class Response:
        def raise_for_status(self):
            pass

        def json(self):
            return answer

    monkeypatch.setattr(steam.httpx, "get", lambda url, params, timeout: sent.append(params["appids"]) or Response())
    assert steam.fetch_prices(list(range(1, 151))) == {10: steam.Price(40, 839, 1399)}
    assert [len(ids.split(",")) for ids in sent] == [100, 50]
    answer = None
    with pytest.raises(ValueError):
        steam.fetch_prices([10])
