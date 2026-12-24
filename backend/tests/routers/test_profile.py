from datetime import date, datetime, timezone

from sqlalchemy.exc import IntegrityError

from app import models
from app.services.year_recap import reveal_today
from tests.fakes import add_entry, add_user, headers

ALICE = headers("alice")
THIS_YEAR = datetime.now(timezone.utc).year


# --- /profile/stats ---------------------------------------------------------------


def test_stats_only_use_own_entries(client, db):
    add_user(db, "alice", profile_hidden_sections=["achievements"])
    add_user(db, "bob")
    add_entry(db, "alice", status="Finished", rating=8,
              finished_at=datetime(THIS_YEAR, 1, 2, tzinfo=timezone.utc))
    add_entry(db, "alice", title="Up", media_type="Movie", status="Watchlist")
    add_entry(db, "bob", status="Finished", rating=3)
    body = client.get("/api/profile/stats", headers=ALICE).json()
    assert body["finished"]["total"] == 1
    assert body["finished_this_year"]["game"] == 1
    assert body["finished_year"] == THIS_YEAR
    assert body["finished_by_year"] == {str(THIS_YEAR): body["finished_this_year"]}
    assert {b["rating"]: b["count"] for b in body["rating_distribution"]}[8] == 1
    assert sum(b["count"] for b in body["rating_distribution"]) == 1
    assert body["unrated_count"] == 0
    assert body["hidden_sections"] == ["achievements"]
    assert [g["category"] for g in body["favorites"]] == ["All", "Game", "Movie", "Series", "Anime", "Book"]


def test_unrated_count_leaves_out_planned_titles(client, db):
    add_user(db, "alice")
    add_entry(db, "alice", status="Finished")
    for status in ("Backlog", "Wishlist"):
        add_entry(db, "alice", title=status, status=status)
    add_entry(db, "alice", title="Up", media_type="Movie", status="Watchlist")
    assert client.get("/api/profile/stats", headers=ALICE).json()["unrated_count"] == 1


def test_stored_zero_rating_counts_as_unrated(client, db):
    add_user(db, "alice")
    add_entry(db, "alice", rating=0)
    add_entry(db, "alice", rating=6)
    body = client.get("/api/profile/stats", headers=ALICE).json()
    assert body["unrated_count"] == 1
    assert sum(b["count"] for b in body["rating_distribution"]) == 1


def test_recent_activity_newest_first_capped_at_8(client, db):
    add_user(db, "alice")
    for day in range(1, 11):
        add_entry(db, "alice", title=f"Day {day}", played_dates=[date(2025, 1, day)])
    add_entry(db, "alice", title="No dates")
    body = client.get("/api/profile/stats", headers=ALICE).json()
    assert [e["title"] for e in body["recent_activity"]] == [f"Day {d}" for d in range(10, 2, -1)]


# --- /profile/favorites/{slot} ------------------------------------------------------

PICK = {"category": "Movie", "title": "Up", "media_type": "Movie", "external_id": "tmdb_movie_14160"}


def slots(body, category):
    return next(group["slots"] for group in body if group["category"] == category)


def test_set_and_clear_a_favorite(client, db):
    add_user(db, "alice")
    body = client.put("/api/profile/favorites/2", json=PICK, headers=ALICE).json()
    assert slots(body, "Movie")[2]["title"] == "Up"
    assert slots(body, "All")[2]["title"] is None
    body = client.put("/api/profile/favorites/2", json={"category": "Movie"}, headers=ALICE).json()
    assert slots(body, "Movie")[2]["title"] is None
    assert db.rows(models.ProfileFavorite) == []


def test_same_title_twice_in_one_list_conflicts(client, db):
    add_user(db, "alice")
    client.put("/api/profile/favorites/0", json=PICK, headers=ALICE)
    response = client.put("/api/profile/favorites/1", json=PICK, headers=ALICE)
    assert response.status_code == 409
    assert client.put("/api/profile/favorites/1", json={**PICK, "category": "All"}, headers=ALICE).status_code == 200


def test_number_one_moves_between_slots(client, db):
    add_user(db, "alice")
    client.put("/api/profile/favorites/0", json={**PICK, "is_number_one": True}, headers=ALICE)
    body = client.put(
        "/api/profile/favorites/1",
        json={**PICK, "external_id": "tmdb_movie_2", "title": "Two", "is_number_one": True},
        headers=ALICE,
    ).json()
    assert [s["is_number_one"] for s in slots(body, "Movie")[:2]] == [False, True]


def test_favorites_are_per_user(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    client.put("/api/profile/favorites/0", json=PICK, headers=headers("bob"))
    body = client.put("/api/profile/favorites/0", json={"category": "Movie"}, headers=ALICE).json()
    assert slots(body, "Movie")[0]["title"] is None
    assert [f.username for f in db.rows(models.ProfileFavorite)] == ["bob"]


def test_slot_out_of_range(client, db):
    add_user(db, "alice")
    assert client.put("/api/profile/favorites/5", json=PICK, headers=ALICE).status_code == 422


def test_integrity_error_becomes_conflict(client, db):
    add_user(db, "alice")
    db.commit_error = IntegrityError("INSERT", {}, Exception("unique violation"))
    response = client.put("/api/profile/favorites/0", json=PICK, headers=ALICE)
    assert response.status_code == 409
    assert db.rollbacks == 1


# --- /profile/recap ---------------------------------------------------------------


def test_recap_uses_own_entries_and_year(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    add_entry(db, "alice", status="Finished", finished_at=datetime(2024, 3, 1, tzinfo=timezone.utc))
    add_entry(db, "bob", status="Finished", finished_at=datetime(2024, 3, 2, tzinfo=timezone.utc))
    body = client.get("/api/profile/recap?year=2024", headers=ALICE).json()
    assert body["year"] == 2024
    assert body["finished"]["total"] == 1
    assert body["busiest_month"] == 3
    assert body["available_years"][-1] == 2024


def test_recap_defaults_to_last_year_and_locks_the_running_year(client, db):
    add_user(db, "alice")
    running = reveal_today().year
    assert client.get("/api/profile/recap", headers=ALICE).json()["year"] == running - 1
    response = client.get(f"/api/profile/recap?year={running}", headers=ALICE)
    assert response.status_code == 403
    assert response.json()["detail"] == f"The {running} recap unlocks on 1 January {running + 1}"
    assert client.get(f"/api/profile/recap?year={running + 1}", headers=ALICE).status_code == 403
    assert client.get("/api/profile/recap?year=99", headers=ALICE).status_code == 422
    assert client.get("/api/profile/recap").status_code == 401


def test_recap_friends_only_include_added_friends_who_show_their_recap(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    add_user(db, "carol", profile_hidden_sections=["replay"])
    add_user(db, "dave")  # not added by alice
    for name in ("bob", "carol"):
        db.add(models.Friendship(owner_username="alice", friend_username=name))
    for name in ("alice", "bob", "carol", "dave"):
        add_entry(db, name, played_dates=[date(2024, 4, 1)])
    body = client.get("/api/profile/recap?year=2024", headers=ALICE).json()
    assert [(f["username"], f["shared_count"]) for f in body["friends"]] == [("bob", 1)]


def test_stats_count_entries_per_status(client, db):
    add_entries(db, "alice", [{"status": "Playing"}, {"status": "Playing"}, {"status": "Backlog"}])
    add_entries(db, "bob", [{"status": "Dropped"}])
    counts = client.get("/api/profile/stats").json()["status_counts"]
    assert counts == {"Playing": 2, "Backlog": 1}

def test_stats_count_entries_per_status(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    add_entry(db, "alice", status="Playing")
    add_entry(db, "alice", title="Two", status="Playing")
    add_entry(db, "alice", title="Up", media_type="Movie", status="Watchlist")
    add_entry(db, "bob", status="Dropped")
    body = client.get("/api/profile/stats", headers=ALICE).json()
    assert body["status_counts"] == {"Playing": 2, "Watchlist": 1}


def test_old_replay_path_still_serves_the_recap(client, db):
    add_user(db, "alice")
    response = client.get("/api/profile/replay?year=2024", headers=ALICE)
    assert response.status_code == 200 and response.json()["year"] == 2024


def test_unlock_secret_is_idempotent_and_shows_in_stats(client, db):
    add_user(db, "alice")
    first = client.post("/api/profile/secrets/konami", headers=ALICE).json()
    again = client.post("/api/profile/secrets/konami", headers=ALICE).json()
    assert first == {"id": "konami", "new": True, "rarity": "Gold"} and again["new"] is False
    assert len(db.rows(models.AchievementUnlock)) == 1
    body = client.get("/api/profile/stats", headers=ALICE).json()
    assert {a["id"]: a for a in body["achievements"]}["konami"]["tiers"][0]["unlocked"]


def test_unlock_unknown_secret_is_404(client, db):
    add_user(db, "alice")
    assert client.post("/api/profile/secrets/free_xp", headers=ALICE).status_code == 404
    assert client.post("/api/profile/secrets/konami").status_code == 401


# --- /profile/all-stats -----------------------------------------------------------


def test_library_stats_use_own_entries_and_the_type_filter(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    add_entry(db, "alice", status="Finished", rating=8)
    add_entry(db, "alice", title="Up", media_type="Movie", status="Watchlist", external_id="tmdb_movie_1")
    add_entry(db, "bob", status="Finished", rating=3)
    db.add(models.GamePrice(igdb_id=1, cents=1999, checked_at=datetime(2020, 1, 1, tzinfo=timezone.utc)))
    db.add(models.MediaList(username="alice", name="Best"))
    db.add(models.MediaListItem(list_id=1, entry_id=1, position=0))

    def load(media_type):
        response = client.get("/api/profile/all-stats", params={"type": media_type}, headers=ALICE)
        body = response.json()
        return body, {f["key"]: f.get("value") for part in body["sections"] for f in part["figures"]}

    body, figures = load("All")
    assert (figures["titles"], figures["rating_average"], figures["lists"], figures["level"]) == (2, 8.0, 1, 1)
    # Stored prices are shown however old they are; looking up new ones is the library value's job.
    tables = {item["key"]: item["rows"] for part in body["sections"] for item in part["tables"]}
    assert tables["priciest"] == [{"name": "Some Game", "entry_id": 1, "values": [1999.0]}]
    assert body["show_library_value"] is True

    body, figures = load("Movie")
    assert (figures["titles"], figures["listed_titles"]) == (1, 0)
    assert "level" not in figures and "lists" not in figures and body["show_library_value"] is False
    assert load("Book")[0] == {"sections": [], "show_library_value": False}
    assert client.get("/api/profile/all-stats?type=Song", headers=ALICE).status_code == 422
