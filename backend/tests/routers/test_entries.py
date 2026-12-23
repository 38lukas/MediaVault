from datetime import datetime, timezone

import pytest
from sqlalchemy.exc import IntegrityError

from app import models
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
