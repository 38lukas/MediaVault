from datetime import datetime, timedelta, timezone

import httpx
import pytest

from app import models
from app.services.external import igdb, steam
from app.services.external.steam import Price
from tests.fakes import add_entry, add_user, headers

ALICE = headers("alice")


@pytest.fixture
def store(monkeypatch):
    """IGDB game n is Steam app n * 10, from 90 on it has none; returns the prices by app and the games asked for."""
    prices, asked = {}, []

    def apps(ids):
        asked.append(ids)
        return {i: [i * 10] for i in ids if i < 90}

    def fetch(app_ids):
        if "error" in prices:
            raise prices["error"]
        return {i: prices[i] for i in app_ids if i in prices}

    monkeypatch.setattr(igdb, "steam_apps_for_games", apps)
    monkeypatch.setattr(steam, "fetch_prices", fetch)
    return prices, asked


def value(client):
    response = client.get("/api/profile/library-value", headers=ALICE)
    assert response.status_code == 200
    return response.json()


def test_adds_up_regular_prices_of_owned_games(client, db, store):
    prices, asked = store
    prices.update({10: Price(50, 1000, 2000), 20: Price(0, 500, 500), 30: Price(0, 9900, 9900)})
    add_user(db, "alice")
    add_user(db, "bob")
    add_entry(db, "alice", media_type="Game", status="Finished", external_id="igdb_1")
    add_entry(db, "alice", media_type="Game", status="Playing", external_id="igdb_1")  # Same game again.
    add_entry(db, "alice", media_type="DLC", status="Backlog", external_id="igdb_2")
    add_entry(db, "alice", media_type="Game", status="Wishlist", external_id="igdb_3")
    add_entry(db, "alice", media_type="Game", status="Finished", external_id="igdb_4")  # No price.
    add_entry(db, "alice", media_type="Game", status="Finished", external_id="manual_5")
    add_entry(db, "alice", media_type="Movie", status="Watched", external_id="tmdb_movie_3")
    add_entry(db, "bob", media_type="Game", status="Finished", external_id="igdb_3")
    expected = {"cents": 2500, "priced": 2, "games": 4}
    assert value(client) == expected
    assert value(client) == expected
    assert asked == [[1, 2, 4]]


def test_keeps_old_prices_while_steam_is_down(client, db, store):
    prices, _ = store
    add_user(db, "alice")
    add_entry(db, "alice", media_type="Game", status="Finished", external_id="igdb_1")
    db.add(models.GamePrice(igdb_id=1, cents=700, checked_at=datetime.now(timezone.utc) - timedelta(days=8)))
    prices["error"] = httpx.ConnectError("down")
    assert value(client)["cents"] == 700
    del prices["error"]
    prices[10] = Price(0, 900, 900)
    assert value(client)["cents"] == 900


def test_empty_library_asks_nobody(client, db, store):
    add_user(db, "alice")
    assert value(client) == {"cents": 0, "priced": 0, "games": 0}
    assert store[1] == []
    assert client.get("/api/profile/library-value").status_code == 401


def test_lists_games_without_a_price_and_why(client, db, store):
    prices, asked = store
    prices[10] = Price(0, 900, 900)
    add_user(db, "alice")
    add_entry(db, "alice", media_type="Game", status="Finished", external_id="igdb_1")
    free = add_entry(db, "alice", media_type="Game", status="Finished", external_id="igdb_2")
    console = add_entry(db, "alice", media_type="Game", status="Finished", external_id="igdb_90")
    manual = add_entry(db, "alice", media_type="DLC", status="Finished", external_id="manual_1")
    add_entry(db, "alice", media_type="Game", status="Wishlist", external_id="manual_2")
    # Saved before the Steam app was, so it is looked up again.
    db.add(models.GamePrice(igdb_id=90, cents=None, checked_at=datetime.now(timezone.utc)))
    expected = [
        {"entry_id": free.id, "reason": "no_price", "steam_app_id": 20},
        {"entry_id": console.id, "reason": "no_steam_page", "steam_app_id": None},
        {"entry_id": manual.id, "reason": "no_id", "steam_app_id": None},
    ]
    for _ in range(2):
        assert client.get("/api/library/unpriced", headers=ALICE).json() == expected
    assert asked == [[1, 2, 90]]


def test_unpriced_reports_a_failed_lookup(client, db, store):
    store[0]["error"] = httpx.ConnectError("down")
    add_user(db, "alice")
    add_entry(db, "alice", media_type="Game", status="Finished", external_id="igdb_1")
    assert client.get("/api/library/unpriced", headers=ALICE).status_code == 502


def test_friends_see_the_value(client, db, store):
    store[0][10] = Price(0, 900, 900)
    add_user(db, "alice")
    add_user(db, "bob")
    db.add(models.Friendship(owner_username="alice", friend_username="bob"))
    add_entry(db, "bob", media_type="Game", status="Finished", external_id="igdb_1")
    response = client.get("/api/friends/bob/profile/library-value", headers=ALICE)
    assert response.json() == {"cents": 900, "priced": 1, "games": 1}
