from datetime import datetime, timedelta, timezone

import httpx
import pytest

from app import models
from app.services import streaming
from app.services.external import tmdb
from tests.fakes import add_entry, add_user, headers

NETFLIX = {"id": 8, "name": "Netflix", "logo": None}


@pytest.fixture
def lookups(monkeypatch):
    """TMDB answers with Netflix, or raises what the test puts into errors; returns (calls, errors)."""
    calls, errors = [], {}

    def fetch(tmdb_id, is_movie):
        calls.append((tmdb_id, is_movie))
        if tmdb_id in errors:
            raise errors[tmdb_id]
        return {"services": [NETFLIX], "rentable": False, "link": None}

    monkeypatch.setattr(tmdb, "fetch_streaming", fetch)
    return calls, errors


def cached(db, key, age_days):
    db.add(models.StreamingTitle(
        key=key, services=[], rentable=True, link=None,
        checked_at=datetime.now(timezone.utc) - timedelta(days=age_days),
    ))


def test_title_key():
    assert streaming.title_key("Movie", "tmdb_movie_603") == "movie_603"
    assert streaming.title_key("Anime", "tmdb_tv_5_s2") == "tv_5"
    assert streaming.title_key("Series", "manual_1") is None
    assert streaming.title_key("Game", "igdb_1") is None


def test_library_looks_up_each_own_title_once(client, db, lookups):
    calls, _ = lookups
    add_user(db, "alice")
    add_user(db, "bob")
    add_entry(db, "alice", media_type="Series", external_id="tmdb_tv_5_s1", season_number=1)
    add_entry(db, "alice", media_type="Series", external_id="tmdb_tv_5_s2", season_number=2)
    add_entry(db, "alice", media_type="Game")
    add_entry(db, "bob", media_type="Movie", external_id="tmdb_movie_9")
    for _ in range(2):  # The second request is answered from the cache.
        body = client.get("/api/library/streaming", headers=headers("alice")).json()
        assert body["complete"] and body["titles"]["tv_5"]["services"] == [NETFLIX]
        assert list(body["titles"]) == ["tv_5"]
    assert calls == [(5, False)]


def test_old_answers_are_renewed_and_survive_a_failure(db, lookups):
    calls, errors = lookups
    cached(db, "movie_1", age_days=1)
    cached(db, "movie_2", age_days=9)
    cached(db, "movie_3", age_days=9)
    errors[3] = httpx.ConnectError("down")
    info, complete = streaming.streaming_info(db, {"movie_1", "movie_2", "movie_3"})
    assert complete and sorted(calls) == [(2, True), (3, True)]
    assert info["movie_2"]["services"] == [NETFLIX]
    assert info["movie_1"]["rentable"] and info["movie_3"]["rentable"]


def test_big_libraries_are_looked_up_in_parts(db, lookups, monkeypatch):
    _, errors = lookups
    monkeypatch.setattr(streaming, "LOOKUP_LIMIT", 2)
    keys = {"movie_1", "movie_2", "movie_3"}
    assert streaming.streaming_info(db, keys)[1] is False
    info, complete = streaming.streaming_info(db, keys)
    assert complete and set(info) == keys


def test_stops_asking_when_tmdb_is_down(db, lookups, monkeypatch):
    _, errors = lookups
    monkeypatch.setattr(streaming, "LOOKUP_LIMIT", 1)
    errors.update({1: httpx.ConnectError("down"), 2: httpx.ConnectError("down")})
    assert streaming.streaming_info(db, {"movie_1", "movie_2"}) == ({}, True)


def test_single_title(client, db, lookups):
    _, errors = lookups
    add_user(db, "alice")
    errors.update({7: LookupError("gone"), 8: httpx.ConnectError("down")})
    get = lambda path: client.get(f"/api/library/streaming/{path}", headers=headers("alice"))  # noqa: E731
    assert get("movie/1").json()["services"] == [NETFLIX]
    assert get("tv/7").json() == {"services": [], "rentable": False, "link": None}
    assert get("movie/8").status_code == 502
    assert get("book/1").status_code == 422
    assert client.get("/api/library/streaming/movie/1").status_code in (401, 403)


def test_friend_library_needs_friendship(client, db, lookups):
    add_user(db, "alice")
    add_user(db, "bob")
    add_entry(db, "bob", media_type="Movie", external_id="tmdb_movie_9")
    url = "/api/friends/bob/library/streaming"
    assert client.get(url, headers=headers("alice")).status_code == 404
    db.add(models.Friendship(owner_username="alice", friend_username="bob"))
    assert list(client.get(url, headers=headers("alice")).json()["titles"]) == ["movie_9"]


def test_channels_are_hidden_in_new_and_cached_answers(db, monkeypatch):
    channel = {"id": 99, "name": "RTL+ Max Amazon Channel", "logo": None}
    monkeypatch.setattr(
        tmdb, "fetch_streaming", lambda *_: {"services": [channel, NETFLIX], "rentable": False, "link": None}
    )
    for _ in range(2):
        assert streaming.streaming_info(db, {"movie_1"})[0]["movie_1"]["services"] == [NETFLIX]
