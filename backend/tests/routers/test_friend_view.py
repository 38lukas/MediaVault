from datetime import date, datetime, timezone

import pytest

from app import models
from tests.fakes import add_entry, add_user, headers

ALICE = headers("alice")
READ_PATHS = ["settings", "entries", "lists", "profile/stats", "profile/all-stats", "profile/library-value"]


def setup(db):
    add_user(db, "alice")
    add_user(db, "bob", avatar_path="https://cdn/bob.png")
    add_user(db, "carol")
    db.add(models.Friendship(owner_username="alice", friend_username="bob"))
    db.add(models.Friendship(owner_username="carol", friend_username="alice"))  # carol added alice
    add_entry(db, "bob", title="Bob's game")
    add_entry(db, "alice", title="Alice's game")
    db.add(models.MediaList(username="bob", name="Bob's list"))


def test_friend_data_is_readable(client, db):
    setup(db)
    assert client.get("/api/friends/bob/settings", headers=ALICE).json()["avatar_path"] == "https://cdn/bob.png"
    assert [e["title"] for e in client.get("/api/friends/bob/entries", headers=ALICE).json()] == ["Bob's game"]
    assert [row["name"] for row in client.get("/api/friends/bob/lists", headers=ALICE).json()] == ["Bob's list"]
    assert client.get("/api/friends/bob/profile/stats", headers=ALICE).json()["unrated_count"] == 1


def test_visitors_see_ratings_the_way_the_owner_does(client, db):
    setup(db)
    db.query(models.User).filter(models.User.username == "bob").first().rating_display = "rarity"
    assert client.get("/api/friends/bob/settings", headers=ALICE).json()["rating_display"] == "rarity"
    assert client.get("/api/users/me", headers=ALICE).json()["rating_display"] == "stars"


def test_own_ratings_switched_off_are_only_hidden_from_their_owner(client, db):
    setup(db)
    db.query(models.User).filter(models.User.username == "bob").first().show_own_ratings = False
    finished = datetime(2024, 5, 1, tzinfo=timezone.utc)
    entry = add_entry(db, "bob", external_id="rated", status="Finished", rating=9, finished_at=finished)
    bob = headers("bob")

    def rating_keys(path, user):
        sections = client.get(path, headers=user).json()["sections"]
        columns = {c["key"] for s in sections for t in s["tables"] for c in t["columns"]}
        gaps = {r["name"] for s in sections if s["id"] == "gaps" for t in s["tables"] for r in t["rows"]}
        return "ratings" in {s["id"] for s in sections}, "rating" in columns | gaps

    assert rating_keys("/api/profile/all-stats", bob) == (False, False)
    assert rating_keys("/api/friends/bob/profile/all-stats", ALICE) == (True, True)
    own = client.get("/api/profile/recap?year=2024", headers=bob).json()
    assert (own["average_rating"], own["rated_count"], own["top_rated"]) == (None, 0, [])
    seen = client.get("/api/friends/bob/profile/recap?year=2024", headers=ALICE).json()
    assert (seen["average_rating"], len(seen["top_rated"])) == (9, 1)
    # The library still sends them to their owner, or the next save would delete them.
    for path, user in (("/api/entries", bob), ("/api/friends/bob/entries", ALICE)):
        assert 9 in [e["rating"] for e in client.get(path, headers=user).json()]
    assert client.get("/api/friends/entries?external_id=rated", headers=ALICE).json()[0]["rating"] == 9
    assert "show_own_ratings" not in client.get("/api/friends/bob/settings", headers=ALICE).json()
    assert entry.rating == 9


@pytest.mark.parametrize("path", READ_PATHS)
def test_strangers_are_not_viewable(client, db, path):
    setup(db)
    # alice never added carol (carol only added alice), and nobody added "ghost".
    for name in ("carol", "ghost"):
        response = client.get(f"/api/friends/{name}/{path}", headers=ALICE)
        assert response.status_code == 404
        assert response.json()["detail"] == "That user is not in your friends list"


@pytest.mark.parametrize("path", READ_PATHS)
def test_needs_login(client, db, path):
    setup(db)
    assert client.get(f"/api/friends/bob/{path}").status_code == 401


def test_friend_view_is_read_only(client, db):
    setup(db)
    assert client.post("/api/friends/bob/entries", json={}, headers=ALICE).status_code == 405
    assert client.delete("/api/friends/bob/lists", headers=ALICE).status_code == 405


def test_hidden_sections_are_reported_to_friends(client, db):
    setup(db)
    db.rows(models.User)[1].profile_hidden_sections = ["achievements"]
    body = client.get("/api/friends/bob/profile/stats", headers=ALICE).json()
    assert body["hidden_sections"] == ["achievements"]


def test_friend_recap_respects_hidden_section(client, db):
    setup(db)
    assert client.get("/api/friends/bob/profile/recap", headers=ALICE).status_code == 200
    # bob's own friends never show up in his recap for someone else.
    db.add(models.Friendship(owner_username="bob", friend_username="alice"))
    for row in db.rows(models.MediaEntry):
        row.played_dates = [date(2024, 5, 1)]
    body = client.get("/api/friends/bob/profile/recap?year=2024", headers=ALICE).json()
    assert body["active_total"] == 1 and body["friends"] == []
    assert client.get("/api/friends/carol/profile/recap", headers=ALICE).status_code == 404
    db.rows(models.User)[1].profile_hidden_sections = ["replay"]
    response = client.get("/api/friends/bob/profile/recap", headers=ALICE)
    assert response.status_code == 404
    assert response.json()["detail"] == "This user hid their year recap"


def test_friend_view_hides_private_notes(client, db):
    setup(db)
    secret = add_entry(db, "bob", title="Secret", external_id="igdb_9", notes="private", played_dates=[date(2025, 1, 2)])
    bobs_list = db.rows(models.MediaList)[0]
    db.add(models.MediaListItem(list_id=bobs_list.id, entry_id=secret.id, position=0))
    entries = client.get("/api/friends/bob/entries", headers=ALICE).json()
    assert {e["title"]: e["notes"] for e in entries}["Secret"] is None
    lists = client.get("/api/friends/bob/lists", headers=ALICE).json()
    assert [item["entry"]["notes"] for item in lists[0]["items"]] == [None]
    stats = client.get("/api/friends/bob/profile/stats", headers=ALICE).json()
    assert [e["notes"] for e in stats["recent_activity"]] == [None]
    assert secret.notes == "private"  # the stored entry is untouched


def test_friend_secrets_stay_masked_until_the_viewer_finds_them(client, db):
    setup(db)
    for secret in ("konami", "mirror"):
        db.add(models.AchievementUnlock(username="bob", achievement_id=secret, unlocked_at=datetime(2026, 11, 1)))
    db.add(models.AchievementUnlock(username="alice", achievement_id="mirror", unlocked_at=datetime(2026, 11, 2)))
    body = client.get("/api/friends/bob/profile/stats", headers=ALICE).json()
    by_id = {a["id"]: a for a in body["achievements"]}
    assert by_id["konami"]["masked"] and by_id["konami"]["tiers"][0]["unlocked"]
    assert not by_id["mirror"]["masked"]  # alice found it herself
    assert not by_id["streak"]["masked"]  # only secrets are masked
    own = client.get("/api/profile/stats", headers=ALICE).json()
    assert not any(a["masked"] for a in own["achievements"])


def test_friend_recap_leaves_out_secrets_the_viewer_has_not_found(client, db):
    setup(db)
    for secret in ("konami", "mirror"):
        db.add(models.AchievementUnlock(username="bob", achievement_id=secret, unlocked_at=datetime(2025, 11, 1)))
    db.add(models.AchievementUnlock(username="alice", achievement_id="mirror", unlocked_at=datetime(2025, 11, 2)))
    path = "/api/friends/bob/profile/recap?year=2025"
    assert [t["id"] for t in client.get(path, headers=ALICE).json()["achievements"]["rarest"]] == ["mirror"]
    own = client.get("/api/profile/recap?year=2025", headers=headers("bob")).json()["achievements"]
    assert {t["id"] for t in own["rarest"]} == {"konami", "mirror"}
    db.rows(models.User)[1].profile_hidden_sections = ["achievements"]
    assert client.get(path, headers=ALICE).json()["achievements"] is None


def test_friend_statistics_leave_out_notes_and_hidden_sections(client, db):
    setup(db)
    add_entry(db, "bob", title="Rated", external_id="igdb_9", status="Finished", rating=9, notes="private")
    path = "/api/friends/bob/profile/all-stats"

    def figures(url, who):
        body = client.get(url, headers=who).json()
        return body, {f["key"]: f.get("value") for part in body["sections"] for f in part["figures"]}

    body, seen = figures(path, ALICE)
    assert (seen["titles"], seen["rating_average"]) == (2, 9.0)
    assert "notes" not in seen and "private" not in str(body) and body["show_library_value"] is True
    assert figures("/api/profile/all-stats", headers("bob"))[1]["notes"] == 1

    db.rows(models.User)[1].profile_hidden_sections = ["rating", "achievements", "avatar"]
    body, seen = figures(path, ALICE)
    assert not {"rating_average", "level", "joined"} & seen.keys() and body["show_library_value"] is False
    # The owner still sees everything.
    assert {"rating_average", "level", "joined"} <= figures("/api/profile/all-stats", headers("bob"))[1].keys()
