from datetime import date, datetime, timedelta, timezone

import pytest
from pydantic import TypeAdapter
from sqlalchemy.exc import IntegrityError

from app import models, schemas
from tests.fakes import add_entry, add_user, headers

NEW_ENTRY = {
    "title": "Hades",
    "media_type": "Game",
    "status": "Finished",
    "external_id": "igdb_113112",
    "rating": 9,
    "finished_at": "2025-04-02T00:00:00Z",
}


def setup_users(db):
    add_user(db, "alice")
    add_user(db, "bob")


def test_list_returns_only_own_entries(client, db):
    setup_users(db)
    add_entry(db, "alice", title="Mine")
    add_entry(db, "bob", title="Not mine")
    response = client.get("/api/entries", headers=headers("alice"))
    assert response.status_code == 200
    assert [e["title"] for e in response.json()] == ["Mine"]


def test_create_assigns_current_user(client, db):
    setup_users(db)
    response = client.post("/api/entries", json={**NEW_ENTRY, "username": "bob"}, headers=headers("alice"))
    assert response.status_code == 201
    body = response.json()
    assert body["username"] == "alice"
    assert body["played_dates"] == ["2025-04-02"]  # finish day joins the journal
    assert db.rows(models.MediaEntry)[0].username == "alice"


def test_played_minutes_round_trip(client, db):
    setup_users(db)
    payload = {**NEW_ENTRY, "played_minutes": {"2025-04-02": 90}}
    response = client.post("/api/entries", json=payload, headers=headers("alice"))
    assert response.json()["played_minutes"] == {"2025-04-02": 90}
    entry = db.rows(models.MediaEntry)[0]
    assert entry.played_minutes == {"2025-04-02": 90}
    client.put(f"/api/entries/{entry.id}", json=NEW_ENTRY, headers=headers("alice"))  # old client: field missing
    assert entry.played_minutes == {"2025-04-02": 90}
    client.put(f"/api/entries/{entry.id}", json={**payload, "played_minutes": {}}, headers=headers("alice"))
    assert entry.played_minutes is None


def test_watched_episodes_round_trip(client, db):
    setup_users(db)
    show = {**NEW_ENTRY, "media_type": "Series", "status": "Watched", "external_id": "tmdb_tv_1"}
    payload = {**show, "watched_episodes": {"2025-04-02": 3}, "episodes_adjustment": -1}
    response = client.post("/api/entries", json=payload, headers=headers("alice"))
    assert response.json()["watched_episodes"] == {"2025-04-02": 3}
    assert response.json()["episodes_adjustment"] == -1
    entry = db.rows(models.MediaEntry)[0]
    client.put(f"/api/entries/{entry.id}", json=show, headers=headers("alice"))  # old client: fields missing
    assert entry.watched_episodes == {"2025-04-02": 3} and entry.episodes_adjustment == -1
    cleared = {**show, "watched_episodes": {}, "episodes_adjustment": None}
    client.put(f"/api/entries/{entry.id}", json=cleared, headers=headers("alice"))
    assert entry.watched_episodes is None and entry.episodes_adjustment is None


def test_create_rejects_invalid_status(client, db):
    setup_users(db)
    response = client.post("/api/entries", json={**NEW_ENTRY, "status": "Watched"}, headers=headers("alice"))
    assert response.status_code == 422
    assert db.rows(models.MediaEntry) == []


def test_update_own_entry(client, db):
    setup_users(db)
    entry = add_entry(db, "alice")
    response = client.put(f"/api/entries/{entry.id}", json=NEW_ENTRY, headers=headers("alice"))
    assert response.status_code == 200
    assert entry.title == "Hades"
    assert entry.rating == 9


def test_cannot_update_someone_elses_entry(client, db):
    setup_users(db)
    entry = add_entry(db, "bob", title="Bob's")
    response = client.put(f"/api/entries/{entry.id}", json=NEW_ENTRY, headers=headers("alice"))
    assert response.status_code == 404
    assert entry.title == "Bob's"


def test_delete_own_entry(client, db):
    setup_users(db)
    entry = add_entry(db, "alice")
    assert client.delete(f"/api/entries/{entry.id}", headers=headers("alice")).status_code == 204
    assert db.rows(models.MediaEntry) == []


def test_cannot_delete_someone_elses_entry(client, db):
    setup_users(db)
    entry = add_entry(db, "bob")
    assert client.delete(f"/api/entries/{entry.id}", headers=headers("alice")).status_code == 404
    assert db.rows(models.MediaEntry) == [entry]


def test_stored_zero_rating_is_returned_as_unrated(client, db):
    setup_users(db)
    add_entry(db, "alice", rating=0)
    response = client.get("/api/entries", headers=headers("alice"))
    assert response.status_code == 200
    assert response.json()[0]["rating"] is None


def test_saving_zero_rating_stores_unrated(client, db):
    setup_users(db)
    client.post("/api/entries", json={**NEW_ENTRY, "rating": 0}, headers=headers("alice"))
    assert db.rows(models.MediaEntry)[0].rating is None


def unique_violation():
    return IntegrityError(
        "INSERT", {}, Exception('duplicate key value violates unique constraint "uq_media_entries_user_external_season"')
    )


def test_duplicate_title_is_a_conflict(client, db):
    setup_users(db)
    db.commit_error = unique_violation()
    response = client.post("/api/entries", json=NEW_ENTRY, headers=headers("alice"))
    assert response.status_code == 409
    assert response.json()["detail"] == "This title is already in your library"
    assert db.rollbacks == 1


def test_update_into_a_duplicate_is_a_conflict(client, db):
    setup_users(db)
    entry = add_entry(db, "alice")
    db.commit_error = unique_violation()
    assert client.put(f"/api/entries/{entry.id}", json=NEW_ENTRY, headers=headers("alice")).status_code == 409


def test_other_integrity_errors_are_not_hidden(client, db):
    setup_users(db)
    db.commit_error = IntegrityError("INSERT", {}, Exception("violates check constraint"))
    with pytest.raises(IntegrityError):
        client.post("/api/entries", json=NEW_ENTRY, headers=headers("alice"))


def test_notes_are_saved_and_cleared(client, db):
    setup_users(db)
    created = client.post("/api/entries", json={**NEW_ENTRY, "notes": "  Loved it  "}, headers=headers("alice"))
    assert created.json()["notes"] == "Loved it"
    entry = db.rows(models.MediaEntry)[0]
    client.put(f"/api/entries/{entry.id}", json={**NEW_ENTRY, "notes": "   "}, headers=headers("alice"))
    assert entry.notes is None


def test_update_refuses_stale_edits(client, db):
    setup_users(db)
    saved_at = datetime(2026, 11, 29, 12, 0, tzinfo=timezone.utc)
    entry = add_entry(db, "alice", updated_at=saved_at)
    stale = {**NEW_ENTRY, "expected_updated_at": "2026-11-29T11:00:00Z"}
    response = client.put(f"/api/entries/{entry.id}", json=stale, headers=headers("alice"))
    assert response.status_code == 412 and entry.title == "Some Game"
    fresh = {**NEW_ENTRY, "expected_updated_at": "2026-11-29T13:00:00+01:00"}  # Same moment, other zone.
    assert client.put(f"/api/entries/{entry.id}", json=fresh, headers=headers("alice")).status_code == 200
    assert client.put(f"/api/entries/{entry.id}", json=NEW_ENTRY, headers=headers("alice")).status_code == 200


def test_deleting_a_synced_game_ignores_it(client, db):
    setup_users(db)
    entry = add_entry(db, "alice")
    row = models.PlaytimeSource(
        username="alice", entry_id=entry.id, source="steam", source_game_id="620", minutes=90, ignored=False
    )
    db.add(row)
    assert client.delete(f"/api/entries/{entry.id}", headers=headers("alice")).status_code == 204
    assert (row.entry_id, row.ignored) == (None, True)


def test_changing_the_type_drops_values_it_does_not_allow(client, db):
    add_user(db, "alice")
    entry = add_entry(db, "alice", played_dates=[], played_minutes={"2026-01-01": 60})
    body = {"title": "Dune", "media_type": "Book", "status": "Reading", "external_id": "igdb_1"}
    assert client.put(f"/api/entries/{entry.id}", json=body, headers=headers("alice")).status_code == 200
    assert entry.played_minutes is None


def test_too_large_playtime_is_rejected(client, db):
    add_user(db, "alice")
    body = {"title": "A", "media_type": "Game", "status": "Playing", "external_id": "igdb_1", "playtime": 3_000_000_000}
    assert client.post("/api/entries", json=body, headers=headers("alice")).status_code == 422


def test_an_old_entry_over_the_limits_can_still_be_edited(client, db):
    setup_users(db)
    long_title = "x" * 3000
    entry = add_entry(db, "alice", title=long_title)
    assert client.get("/api/entries", headers=headers("alice")).status_code == 200
    body = {**NEW_ENTRY, "title": long_title}
    assert client.put(f"/api/entries/{entry.id}", json=body, headers=headers("alice")).status_code == 200
    body["title"] += "x"
    response = client.put(f"/api/entries/{entry.id}", json=body, headers=headers("alice"))
    assert (response.status_code, response.json()["detail"]) == (422, "Too long or out of range: title")


def test_library_answers_the_same_bytes_as_the_response_schema(client, db):
    """The library skips the schema for speed; a field added there must show up here too."""
    setup_users(db)
    day = date(2025, 4, 2)
    add_entry(
        db, "alice", rating=0, notes="  good ", genres=["RPG", "Ä"], played_dates=[date(2025, 4, 5), day],
        rewatch_dates=[date(2025, 4, 5), date(2025, 1, 1)], played_minutes={"2025-04-02": 90, "2025-01-01": 5},
        started_at=datetime(2025, 4, 1, tzinfo=timezone.utc), updated_at=datetime(2025, 4, 6, 1, 2, 3, 4, timezone.utc),
        is_favorite=True, hide_season_name=False,
    )
    add_entry(db, "alice", media_type="Book", status="Read", external_id="openlibrary_1", is_favorite=False, hide_season_name=False)
    schema = TypeAdapter(list[schemas.MediaEntryResponse])
    expected = schema.dump_json(schema.validate_python(db.rows(models.MediaEntry)))
    response = client.get("/api/entries", headers=headers("alice"))
    assert response.content == expected
    entry = response.json()[0]
    assert entry["played_dates"] == ["2025-04-01", "2025-04-02", "2025-04-05"]
    assert (entry["rating"], entry["notes"], entry["played_minutes"]) == (None, "good", {"2025-04-02": 90})


def test_one_odd_row_does_not_break_the_library(client, db):
    setup_users(db)
    odd = {"media_type": "Book", "status": "Read", "played_dates": [date(2025, 1, 1)]}
    add_entry(db, "alice", title="Fine")
    add_entry(db, "alice", **odd, number_of_rewatches=2, playtime=5, played_minutes={"2025-01-01": 9999, "soon": 1})
    assert client.get("/api/profile/stats", headers=headers("alice")).status_code == 200
    add_entry(db, "alice", **odd, watched_episodes=["?"], episodes_adjustment=10**6)
    response = client.get("/api/entries", headers=headers("alice"))
    assert response.status_code == 200
    assert [e["title"] for e in response.json()] == ["Fine", "Some Game", "Some Game"]
    # Writing the same values stays forbidden.
    body = {**NEW_ENTRY, "media_type": "Book", "status": "Read", "number_of_rewatches": 2}
    assert client.post("/api/entries", json=body, headers=headers("alice")).status_code == 422


def test_update_with_the_id_in_the_body(client, db):
    setup_users(db)
    mine, other = add_entry(db, "alice"), add_entry(db, "bob")
    response = client.put("/api/entries", json={**NEW_ENTRY, "id": mine.id}, headers=headers("alice"))
    assert response.status_code == 200 and response.json()["id"] == mine.id and mine.title == "Hades"
    assert client.put("/api/entries", json={**NEW_ENTRY, "id": other.id}, headers=headers("alice")).status_code == 404
    assert client.put("/api/entries", json=NEW_ENTRY, headers=headers("alice")).status_code == 422


def test_a_deleted_entry_can_be_restored_with_everything(client, db):
    setup_users(db)
    created = datetime(2025, 3, 1, 12, tzinfo=timezone.utc)
    entry = add_entry(
        db, "alice", rating=8, notes="Great", playtime=90, created_at=created,
        played_dates=[date(2025, 3, 2)], played_minutes={"2025-03-02": 60},
    )
    link = models.PlaytimeSource(
        username="alice", source="steam", source_game_id="1", entry_id=entry.id, minutes=90, ignored=False
    )
    mine = models.MediaList(username="alice", name="Best")
    db.add_all([link, mine])
    db.add(models.MediaListItem(list_id=mine.id, entry_id=entry.id, position=4))

    assert client.delete(f"/api/entries/{entry.id}", headers=headers("alice")).status_code == 204
    assert (link.entry_id, link.ignored) == (None, True)
    for item in db.rows(models.MediaListItem):  # The database does this by itself.
        db.delete(item)
    (deleted,) = client.get("/api/entries/deleted", headers=headers("alice")).json()
    assert deleted["title"] == "Some Game"
    assert client.get("/api/entries/deleted", headers=headers("bob")).json() == []
    address = f"/api/entries/deleted/{deleted['id']}/restore"
    assert client.post(address, headers=headers("bob")).status_code == 404

    saved = client.post(address, headers=headers("alice"))
    assert saved.status_code == 201
    body = saved.json()
    assert (body["rating"], body["notes"], body["playtime"]) == (8, "Great", 90)
    assert body["played_minutes"] == {"2025-03-02": 60}
    (back,) = db.rows(models.MediaEntry)
    assert (back.created_at, back.played_dates) == (created, [date(2025, 3, 2)])
    assert (link.entry_id, link.ignored) == (back.id, False)
    assert [(item.list_id, item.entry_id) for item in db.rows(models.MediaListItem)] == [(mine.id, back.id)]
    assert client.post(address, headers=headers("alice")).status_code == 404


def test_deleted_entries_are_kept_for_90_days(client, db):
    setup_users(db)
    for title in ("Old", "New"):
        entry = add_entry(db, "alice", title=title, external_id=title)
        client.delete(f"/api/entries/{entry.id}", headers=headers("alice"))
        if title == "Old":
            db.rows(models.DeletedEntry)[0].deleted_at -= timedelta(days=91)
            assert client.get("/api/entries/deleted", headers=headers("alice")).json() == []
    assert [row.entry["title"] for row in db.rows(models.DeletedEntry)] == ["New"]


def test_pages_are_saved_and_survive_a_client_that_does_not_know_them(client, db):
    add_user(db, "alice")
    book = add_entry(db, "alice", title="Book", media_type="Book", status="Read", external_id="manual_1")
    body = {"title": "Book", "media_type": "Book", "status": "Read", "external_id": "manual_1"}
    url = f"/api/entries/{book.id}"
    assert client.put(url, json={**body, "number_of_pages": 268}, headers=headers("alice")).json()["number_of_pages"] == 268
    assert client.put(url, json=body, headers=headers("alice")).json()["number_of_pages"] == 268
    assert client.put(url, json={**body, "number_of_pages": None}, headers=headers("alice")).json()["number_of_pages"] is None


def test_patch_changes_only_what_is_sent(client, db):
    setup_users(db)
    saved_at = datetime(2026, 11, 29, 12, 0, tzinfo=timezone.utc)
    show = add_entry(
        db, "alice", title="Show", media_type="Anime", status="Watching", external_id="tmdb_tv_1", notes="Private",
        genres=["Drama"], rating=8, played_dates=[date(2026, 11, 28)], watched_episodes={"2026-11-28": 2}, updated_at=saved_at,
    )
    body = {
        "played_dates": ["2026-11-28", "2026-11-29"],
        "watched_episodes": {"2026-11-28": 2, "2026-11-29": 1},
        "expected_updated_at": "2026-11-29T12:00:00Z",
    }
    response = client.patch(f"/api/entries/{show.id}", json=body, headers=headers("alice"))
    assert response.status_code == 200
    assert response.json()["watched_episodes"] == {"2026-11-28": 2, "2026-11-29": 1}
    assert show.played_dates == [date(2026, 11, 28), date(2026, 11, 29)]
    assert (show.title, show.notes, show.genres, show.rating, show.status) == ("Show", "Private", ["Drama"], 8, "Watching")
    client.patch(f"/api/entries/{show.id}", json={"rating": None}, headers=headers("alice"))
    assert show.rating is None and show.watched_episodes == {"2026-11-28": 2, "2026-11-29": 1}


def test_patch_refuses_stale_edits(client, db):
    setup_users(db)
    entry = add_entry(db, "alice", rating=5)
    url = f"/api/entries/{entry.id}"
    never_changed = {"rating": 6, "expected_updated_at": None}
    assert client.patch(url, json=never_changed, headers=headers("alice")).status_code == 200
    entry.updated_at = datetime(2026, 11, 29, 12, 0, tzinfo=timezone.utc)
    for expected in (None, "2026-11-29T11:00:00Z"):
        body = {"rating": 9, "expected_updated_at": expected}
        assert client.patch(url, json=body, headers=headers("alice")).status_code == 412
    assert entry.rating == 6


@pytest.mark.parametrize(
    "body",
    [
        {"status": "Watched"},
        {"status": None},
        {"rating": 11},
        {"watched_episodes": {"2026-01-01": 1}},
        {"played_dates": ["2026-01-01"], "played_minutes": {"2026-01-01": 1441}},
        {"titel": "typo"},
        {"title": "Not a value of the user"},
    ],
)
def test_patch_follows_the_rules_of_an_update(client, db, body):
    setup_users(db)
    entry = add_entry(db, "alice")
    assert client.patch(f"/api/entries/{entry.id}", json=body, headers=headers("alice")).status_code == 422
    assert (entry.title, entry.status, entry.rating) == ("Some Game", "Playing", None)


def test_cannot_patch_someone_elses_entry(client, db):
    setup_users(db)
    entry = add_entry(db, "bob")
    assert client.patch(f"/api/entries/{entry.id}", json={"rating": 1}, headers=headers("alice")).status_code == 404
    assert entry.rating is None
