"""Who sees whom, and that hidden data is really not in any answer."""

from datetime import date, datetime, timezone

import pytest

from app import models
from tests.fakes import add_entry, add_user, headers

ALICE, BOB = headers("alice"), headers("bob")
PATHS = [
    "settings", "entries", "lists", "library/streaming", "profile/stats", "profile/all-stats",
    "profile/library-value", "profile/recap?year=2024",
]
JOURNAL_DAY = "2024-05-17"


def befriend(db, owner, friend):
    db.add(models.Friendship(owner_username=owner, friend_username=friend))


@pytest.fixture
def bob(db):
    """bob, added by alice, with one of everything; alice logged the same game."""
    add_user(db, "alice")
    user = add_user(db, "bob", avatar_path="https://cdn/bob.png")
    befriend(db, "alice", "bob")
    days = [date(2024, 5, 1), date.fromisoformat(JOURNAL_DAY), date(2024, 5, 30)]
    game = add_entry(
        db, "bob", title="Hades", status="Finished", rating=9, playtime=600, played_dates=days,
        started_at=datetime(2024, 5, 1, tzinfo=timezone.utc), finished_at=datetime(2024, 5, 30, tzinfo=timezone.utc),
        rewatch_dates=[days[1]], played_minutes={JOURNAL_DAY: 77}, notes="private",
        updated_at=datetime(2024, 5, 17, tzinfo=timezone.utc),
    )
    add_entry(
        db, "bob", title="Dark", media_type="Series", status="Watching", external_id="tmdb_tv_1",
        played_dates=[days[1]], watched_episodes={JOURNAL_DAY: 3}, episodes_adjustment=2,
    )
    db.add(models.MediaList(username="bob", name="Bob's list"))
    db.add(models.MediaListItem(list_id=db.rows(models.MediaList)[0].id, entry_id=game.id, position=0))
    add_entry(db, "alice", played_dates=[days[1]])
    return user


@pytest.fixture(autouse=True)
def no_lookups(monkeypatch):
    from app.routers import friend_view

    monkeypatch.setattr(friend_view, "library_streaming", lambda db, name: {"titles": {}, "complete": True})


def friends_seen(client):
    """Everything about bob outside his own friend routes, as alice gets it."""
    tab = client.get("/api/friends/entries?external_id=igdb_1", headers=ALICE).json()
    recap = client.get("/api/profile/recap?year=2024", headers=ALICE).json()
    return [e["username"] for e in tab], [f["username"] for f in recap["friends"]]


@pytest.mark.parametrize("visible_to, added_back, access", [
    ("everyone", False, "open"), ("everyone", True, "open"),
    ("mutual", False, "waiting"), ("mutual", True, "open"),
    ("nobody", False, "closed"), ("nobody", True, "closed"),
    ("retired", True, "closed"),
])
def test_every_place_asks_the_same_question(client, db, bob, visible_to, added_back, access):
    bob.visible_to = visible_to
    if added_back:
        befriend(db, "bob", "alice")
    (friend,) = client.get("/api/friends", headers=ALICE).json()
    is_open = access == "open"
    assert friend == {"username": "bob", "avatar_path": "https://cdn/bob.png" if is_open else None, "access": access}
    for path in PATHS:
        response = client.get(f"/api/friends/bob/{path}", headers=ALICE)
        assert response.status_code == (200 if is_open else 403), path
        assert is_open or set(response.json()) == {"detail"}
    assert friends_seen(client) == ((["bob"], ["bob"]) if is_open else ([], []))
    # bob himself always sees everything.
    assert len(client.get("/api/entries", headers=BOB).json()) == 2


def test_adding_works_before_being_added_back(client, db):
    add_user(db, "alice")
    bob = add_user(db, "bob", visible_to="mutual", avatar_path="https://cdn/bob.png")
    add = lambda who, name: client.post("/api/friends", json={"username": name}, headers=who)  # noqa: E731
    response = add(ALICE, "bob")
    assert (response.status_code, response.json()) == (201, {"username": "bob", "avatar_path": None, "access": "waiting"})
    detail = client.get("/api/friends/bob/entries", headers=ALICE).json()["detail"]
    assert detail == "This user has not added you yet"
    assert add(BOB, "alice").json()["access"] == "open"
    assert client.get("/api/friends/bob/entries", headers=ALICE).status_code == 200
    bob.visible_to = "nobody"
    assert client.get("/api/friends/bob/entries", headers=ALICE).json()["detail"] == "This user is private"


def test_somebody_private_looks_like_an_unknown_name(client, db):
    add_user(db, "alice")
    add_user(db, "bob", visible_to="nobody")
    add = lambda name: client.post("/api/friends", json={"username": name}, headers=ALICE)  # noqa: E731
    assert (add("bob").status_code, add("bob").json()) == (add("ghost").status_code, add("ghost").json())
    befriend(db, "bob", "alice")  # Now alice knows bob from her list of followers.
    assert add("bob").json()["access"] == "closed"


def test_followers(client, db):
    alice = add_user(db, "alice", visible_to="mutual")
    add_user(db, "bob", avatar_path="b.png")
    add_user(db, "carol", avatar_path="c.png", visible_to="nobody")
    add_user(db, "dave", avatar_path="d.png", visible_to="mutual")
    assert client.get("/api/friends/followers", headers=ALICE).json() == []
    for name in ("dave", "carol", "bob"):
        befriend(db, name, "alice")
    befriend(db, "alice", "bob")
    seen = client.get("/api/friends/followers", headers=ALICE).json()
    assert [tuple(row.values()) for row in seen] == [
        ("bob", "b.png", True, True), ("carol", None, False, False), ("dave", "d.png", False, False),
    ]
    alice.visible_to = "everyone"
    assert all(row["can_see_me"] for row in client.get("/api/friends/followers", headers=ALICE).json())

    assert client.delete("/api/friends/followers/dave", headers=ALICE).status_code == 204
    assert client.delete("/api/friends/followers/dave", headers=ALICE).status_code == 404
    # Only the friendship towards alice is gone, not her own towards bob.
    assert client.delete("/api/friends/followers/bob", headers=ALICE).status_code == 204
    assert [(f.owner_username, f.friend_username) for f in db.rows(models.Friendship)] == [
        ("carol", "alice"), ("alice", "bob")]


def answers(client):
    return {path: client.get(f"/api/friends/bob/{path}", headers=ALICE) for path in PATHS}


def test_hidden_journal_is_in_no_answer(client, db, bob):
    assert sum(JOURNAL_DAY in answer.text for answer in answers(client).values()) >= 4
    bob.hidden_from_others = ["journal"]
    seen = answers(client)
    assert not any(JOURNAL_DAY in answer.text for answer in seen.values())
    entries = seen["entries"].json() + [item["entry"] for item in seen["lists"].json()[0]["items"]]
    for entry in entries:
        for field in ("rewatch_dates", "played_minutes", "watched_episodes", "updated_at", "notes"):
            assert entry[field] is None, field
        # At most the start and end date, which stay part of the entry.
        assert set(entry["played_dates"] or []) <= {"2024-05-01", "2024-05-30"}
    assert entries[1]["episodes_adjustment"] == 5  # 3 from the journal and a correction of 2.
    stats = seen["profile/stats"].json()
    assert stats["highlights"]["active_days"] == stats["highlights"]["longest_streak"] == 0
    assert stats["highlights"]["playtime_minutes"] == 600
    assert stats["recent_activity"] == [] and {"recent_activity", "replay"} <= set(stats["hidden_sections"])
    assert not any(a["category"] == "dedication" or a["kind"] == "year_days" for a in stats["achievements"])
    assert stats["achievement_summary"]["xp_sources"]["journal"] == 0
    assert "journal" not in [s["id"] for s in seen["profile/all-stats"].json()["sections"]]
    assert seen["profile/recap?year=2024"].status_code == 404
    assert seen["settings"].json()["hidden_from_others"] == ["journal"]
    assert friends_seen(client) == (["bob"], [])
    # Nothing was changed for bob, neither in his answers nor in the stored rows.
    assert client.get("/api/profile/stats", headers=BOB).json()["highlights"]["active_days"] == 3
    assert db.rows(models.MediaEntry)[0].played_minutes == {JOURNAL_DAY: 77}


def test_hidden_lists_and_library_value(client, db, bob):
    bob.hidden_from_others = ["lists", "library_value"]
    seen = answers(client)
    assert (seen["lists"].status_code, seen["profile/library-value"].status_code) == (404, 404)
    assert not any("Bob's list" in answer.text for answer in seen.values())
    everything = seen["profile/all-stats"].json()
    assert everything["show_library_value"] is False and "listed_titles" not in seen["profile/all-stats"].text
    assert client.get("/api/lists", headers=BOB).json()[0]["name"] == "Bob's list"


EMPTY = {
    "avatar": lambda s: s["highlights"]["joined_date"] is None and s["highlights"]["consumed"]["total"] == 0,
    "rating": lambda s: s["rating_distribution"] == [] and s["unrated_count"] == 0,
    "achievements": lambda s: s["achievements"] == [] and s["achievement_summary"] is None,
    "finished_all_time": lambda s: s["finished"]["total"] == 0,
    "finished_year": lambda s: s["finished_this_year"]["total"] == 0 and s["finished_by_year"] == {},
    "favorites": lambda s: s["favorites"] == [],
    "recent_activity": lambda s: s["recent_activity"] == [],
    "statuses": lambda s: s["status_counts"] == {},
}


@pytest.mark.parametrize("section", EMPTY)
def test_hidden_profile_sections_come_back_empty(client, db, bob, section):
    is_empty = EMPTY[section]
    assert not is_empty(client.get("/api/friends/bob/profile/stats", headers=ALICE).json())
    bob.profile_hidden_sections = [section]
    stats = client.get("/api/friends/bob/profile/stats", headers=ALICE).json()
    assert is_empty(stats) and stats["hidden_sections"] == [section]
    assert not is_empty(client.get("/api/profile/stats", headers=BOB).json())


def test_hidden_avatar_block_takes_join_date_and_library_value_along(client, db, bob):
    bob.profile_hidden_sections = ["avatar"]
    assert client.get("/api/friends/bob/settings", headers=ALICE).json()["joined_date"] is None
    assert client.get("/api/friends/bob/profile/library-value", headers=ALICE).status_code == 404


def test_recap_leaves_out_hidden_ratings_and_finishes(client, db, bob):
    path = "/api/friends/bob/profile/recap?year=2024"
    assert client.get(path, headers=ALICE).json()["average_rating"] == 9
    bob.profile_hidden_sections = ["rating", "finished_year"]
    recap = client.get(path, headers=ALICE).json()
    assert (recap["average_rating"], recap["top_rated"], recap["finished"]["total"]) == (None, [], 0)
    assert not any(month["finished"] for month in recap["months"])


def test_friends_never_see_other_settings(client, db, bob):
    body = client.get("/api/friends/bob/settings", headers=ALICE).json()
    assert not {"visible_to", "streaming_services", "hidden_media_types", "new_entry_status"} & body.keys()
