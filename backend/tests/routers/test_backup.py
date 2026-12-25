"""Restoring a backup file. That a dry run and a failed run leave nothing behind needs a real database;
the fake session cannot take changes back, so here only the rollback itself is checked."""

import json
from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo

from app import models
from app.services import backup_restore
from tests.fakes import add_entry, add_user, headers

ALICE = headers("alice")


def entry(number=1, **fields):
    return {
        "id": 1000 + number, "username": "somebody", "title": f"Game {number}", "media_type": "Game", "status": "Finished",
        "external_id": f"igdb_{number}", "created_at": "2025-03-01T10:00:00Z", **fields,
    }


def backup(**parts):
    return {"app": "MediaVault", "format_version": 1, "exported_at": "2026-12-01T10:00:00.000Z", "entries": [], **parts}


def restore(client, content, dry_run=False, **options):
    data = content if isinstance(content, bytes) else json.dumps(content).encode()
    return client.post(
        "/api/users/me/backup/restore", files={"file": ("backup.json", data, "application/json")},
        params={"dry_run": dry_run, **options}, headers=ALICE,
    )


def test_adds_only_what_is_missing_and_ignores_foreign_ids(client, db):
    add_user(db, "alice")
    theirs = add_entry(db, "bob", title="Bob's", external_id="igdb_1")
    mine = add_entry(db, "alice", title="Mine", external_id="igdb_2", rating=5, notes="new note")
    file = backup(
        # The ids of the file point at bob's row and at each other's.
        entries=[
            entry(1, id=theirs.id, notes="old", rating=7, played_minutes={"2025-01-02": 30}, played_dates=["2025-01-02"]),
            entry(2, id=mine.id + 5, rating=9),
            entry(3, id=77, created_at=None),
        ],
        lists=[{"id": 1, "name": "Best", "description": "Top", "entry_ids": [77, theirs.id, mine.id + 5, 77, 4711]}],
    )
    body = restore(client, file).json()
    assert body["applied"] is True and body["exported_at"].startswith("2026-12-01")
    assert body["entries"] == {"total": 3, "added": 2, "unchanged": 0, "different": 1, "overwritten": 0}
    assert body["different"] == [{"title": "Mine", "season_number": None, "fields": ["title", "status", "rating"]}]
    assert (mine.title, mine.rating, mine.notes) == ("Mine", 5, "new note")
    assert (theirs.title, theirs.username) == ("Bob's", "bob")
    added = {row.external_id: row for row in db.rows(models.MediaEntry) if row.username == "alice"}
    assert added["igdb_1"].played_minutes == {"2025-01-02": 30} and added["igdb_1"].notes == "old"
    assert added["igdb_1"].created_at == datetime(2025, 3, 1, 10, tzinfo=timezone.utc)
    assert added["igdb_3"].created_at is None
    items = sorted(db.rows(models.MediaListItem), key=lambda item: item.position)
    assert [item.entry_id for item in items] == [added["igdb_3"].id, added["igdb_1"].id, mine.id]
    assert db.rows(models.MediaList)[0].username == "alice"

    again = restore(client, file).json()  # Nothing left to do.
    assert again["entries"]["added"] == again["lists"]["added"] == again["lists"]["extended"] == 0
    assert again["lists"]["unchanged"] == 1


def test_dry_run_is_taken_back(client, db):
    add_user(db, "alice")
    body = restore(client, backup(entries=[entry()]), dry_run=True).json()
    assert (body["applied"], body["entries"]["added"]) == (False, 1)
    assert (db.commits, db.rollbacks) == (0, 1)
    default = client.post("/api/users/me/backup/restore", files={"file": ("b", json.dumps(backup()))}, headers=ALICE)
    assert default.json()["applied"] is False


def test_overwrite_uses_the_backup_but_keeps_fields_it_does_not_know(client, db):
    add_user(db, "alice")
    mine = add_entry(db, "alice", title="Mine", external_id="igdb_1", rating=5, notes="kept", playtime=99)
    body = restore(client, backup(entries=[entry(1, rating=9, playtime=None)]), overwrite=True).json()
    assert body["entries"]["overwritten"] == body["entries"]["different"] == 1
    assert (mine.title, mine.rating, mine.playtime, mine.notes) == ("Game 1", 9, None, "kept")
    assert len(db.rows(models.MediaEntry)) == 1


def test_an_exported_library_is_recognised_as_unchanged(client, db):
    add_user(db, "alice")
    add_entry(
        db, "alice", status="Finished", started_at=datetime(2025, 1, 1, tzinfo=timezone.utc), platforms=[],
        finished_at=datetime(2025, 1, 5, tzinfo=timezone.utc), played_dates=[date(2025, 1, 3)],
        rewatch_dates=[date(2025, 1, 3)], played_minutes={"2025-01-03": 5},
    )
    add_entry(db, "alice", media_type="Series", status="Watching", external_id="tmdb_tv_1_s2", season_number=2,
              watched_episodes={"2025-01-03": 5}, played_dates=[date(2025, 1, 3)], episodes_adjustment=-1)
    file = backup(entries=client.get("/api/entries", headers=ALICE).json(),
                  settings=client.get("/api/users/me", headers=ALICE).json())
    body = restore(client, file, overwrite=True, restore_settings=True).json()
    assert body["entries"] == {"total": 2, "added": 0, "unchanged": 2, "different": 0, "overwritten": 0}
    assert body["settings"] == [] and body["problem_count"] == 0


def test_same_moment_in_another_time_zone_is_no_difference(client, db):
    add_user(db, "alice")
    # Like the database returns it to a server in Berlin; 0:00 UTC is in the hour that exists twice.
    saved = datetime(2025, 10, 26, tzinfo=timezone.utc).astimezone(ZoneInfo("Europe/Berlin"))
    add_entry(db, "alice", release_date=saved)
    file = backup(entries=client.get("/api/entries", headers=ALICE).json())
    assert restore(client, file).json()["entries"]["unchanged"] == 1


def test_broken_parts_are_reported_and_the_rest_is_restored(client, db):
    add_user(db, "alice")
    file = backup(
        entries=[
            entry(1), entry(1, title="Twice"), entry(2, status="Reading"), entry(3, rating=11), entry(4, notes="x" * 5001),
            "text", None, {}, entry(5, playtime=2**40),
        ],
        lists=[{"name": ""}, {"name": "Good", "entry_ids": [1001, 1002]}, 5, {"name": "Bad", "entry_ids": "x"}],
        favorites=[{"category": "Movie", "slots": [{"slot": 0, "title": "G", "media_type": "Game", "external_id": "igdb_1"}]},
                   {"category": "All", "slots": [{"slot": 9, "title": "G", "media_type": "Game", "external_id": "igdb_1"}]},
                   {"slots": 3}, None],
        settings="nonsense",
    )
    body = restore(client, file).json()
    assert body["entries"]["added"] == 1 and body["lists"]["added"] == 1 and body["lists"]["added_items"] == 1
    kinds = [problem["kind"] for problem in body["problems"]]
    assert (kinds.count("entry"), kinds.count("list"), kinds.count("favorite")) == (8, 3, 2)
    assert body["problem_count"] == len(kinds)


def test_unusable_files_are_refused(client, db, monkeypatch):
    add_user(db, "alice")
    for content in (b"", b"{", b"[" * 100_000, b"[]", b'{"entries": []}', b"\xff\xfe", {**backup(), "app": "Other"},
                    {**backup(), "entries": {}}, backup(entries=[entry(title="a\0b")])):
        response = restore(client, content)
        assert (response.status_code, response.json()["detail"]) == (400, "This file was not exported from MediaVault")
    response = restore(client, {**backup(), "format_version": 2})
    assert response.json()["detail"] == "This file comes from a newer version of MediaVault"
    monkeypatch.setattr(backup_restore, "MAX_BYTES", 1024 * 1024)
    response = restore(client, b" " * (1024 * 1024 + 1))
    assert (response.status_code, response.json()["detail"]) == (413, "This file must be 1 MB or smaller")
    assert db.rows(models.MediaEntry) == [] and db.commits == 0


def test_lists_of_the_same_name_are_filled_up_and_reordered_only_on_request(client, db):
    add_user(db, "alice")
    first, second = add_entry(db, "alice", external_id="igdb_1"), add_entry(db, "alice", external_id="igdb_2")
    db.add(models.MediaList(username="alice", name="Best", description="mine"))
    row = db.rows(models.MediaList)[0]
    db.add(models.MediaListItem(list_id=row.id, entry_id=second.id, position=0))
    file = backup(entries=[entry(1), entry(2), entry(3)],
                  lists=[{"name": "Best", "description": "old", "entry_ids": [1003, 1001]}, {"name": "Best", "entry_ids": []}])

    def order():
        items = [i for i in db.rows(models.MediaListItem) if i.list_id == row.id]
        return [i.entry_id for i in sorted(items, key=lambda i: i.position)]

    body = restore(client, file).json()
    assert body["lists"] == {"total": 2, "added": 1, "extended": 1, "unchanged": 0, "added_items": 2, "found": 0, "missing": 0}
    third = next(e for e in db.rows(models.MediaEntry) if e.external_id == "igdb_3")
    assert order() == [second.id, third.id, first.id] and row.description == "mine"
    restore(client, file, overwrite=True)
    assert order() == [third.id, first.id, second.id] and row.description == "old"


def favorite(slot, number, **fields):
    return {"slot": slot, "title": f"Game {number}", "media_type": "Game", "external_id": f"igdb_{number}", **fields}


def test_lists_only_takes_the_lists_and_their_titles(client, db):
    add_user(db, "alice")
    mine = add_entry(db, "alice", title="Mine", external_id="igdb_1", rating=5)
    file = backup(
        entries=[entry(1, rating=9), entry(2), entry(3), "broken"],
        lists=[{"id": 1, "name": "Best", "entry_ids": [1002, 1001]}, {"id": 2, "name": "Odd", "entry_ids": 5}, 7],
        favorites=[{"category": "Game", "slots": [{"slot": 0, "title": "Game 1", "media_type": "Game", "external_id": "igdb_1"}]}],
        settings={"visible_to": "nobody"},
    )
    body = restore(client, file, lists_only=True, overwrite=True, restore_settings=True).json()
    assert body["entries"] == {"total": 2, "added": 1, "unchanged": 1, "different": 0, "overwritten": 0}
    assert (body["lists"]["added"], body["favorites"]["total"], body["settings"]) == (1, 0, [])
    assert [problem["kind"] for problem in body["problems"]] == ["list", "list"]
    assert (mine.title, mine.rating) == ("Mine", 5)
    assert {row.external_id for row in db.rows(models.MediaEntry)} == {"igdb_1", "igdb_2"}
    items = sorted(db.rows(models.MediaListItem), key=lambda item: item.position)
    assert [item.entry_id for item in items][1] == mine.id and len(items) == 2


def test_lists_keep_titles_that_are_not_in_the_library(client, db):
    add_user(db, "alice")
    mine = add_entry(db, "alice", external_id="igdb_1")
    title = lambda number, position: {  # noqa: E731
        "external_id": f"igdb_{number}", "title": f"Game {number}", "media_type": "Game", "position": position,
    }
    file = backup(
        entries=[entry(3)],
        lists=[{"id": 1, "name": "Series", "entry_ids": [1003], "missing": [title(2, 1), title(1, 0), title(4, 3)]}],
    )
    body = restore(client, file, lists_only=True).json()
    assert (body["lists"]["added"], body["lists"]["found"], body["lists"]["missing"]) == (1, 1, 2)
    items = sorted(db.rows(models.MediaListItem), key=lambda item: item.position)
    assert [item.external_id for item in items] == [None, "igdb_2", None, "igdb_4"]
    assert items[0].entry_id == mine.id and items[1].title == "Game 2"
    add_entry(db, "alice", external_id="igdb_2")  # Now in the library: still the same place.
    again = restore(client, file, lists_only=True).json()
    assert again["lists"]["unchanged"] == 1 and len(db.rows(models.MediaListItem)) == 4


def test_favorites_fill_free_places(client, db):
    add_user(db, "alice")
    for slot, number in ((0, 1), (1, 2)):
        db.add(models.ProfileFavorite(username="alice", category="All", is_number_one=slot == 0, **favorite(slot, number)))
    file = backup(favorites=[{"category": "All", "slots": [
        favorite(0, 2), favorite(1, 3, is_number_one=True), favorite(2, 4), {"slot": 3, "title": None},
    ]}])

    def places():
        return {row.slot: (row.external_id, row.is_number_one) for row in db.rows(models.ProfileFavorite)}

    body = restore(client, file).json()
    assert body["favorites"] == {"total": 3, "added": 1, "unchanged": 1, "skipped": 1, "overwritten": 0}
    assert places() == {0: ("igdb_1", True), 1: ("igdb_2", False), 2: ("igdb_4", False)}
    restore(client, file, overwrite=True)
    assert places() == {0: ("igdb_2", False), 1: ("igdb_3", True), 2: ("igdb_4", False)}


def test_settings_only_on_request_and_privacy_only_stricter(client, db):
    user = add_user(db, "alice", visible_to="mutual", hidden_from_others=["lists"], default_card_size=1)
    old = {"visible_to": "everyone", "hidden_from_others": ["journal"], "default_card_size": 0, "rating_display": "retired",
           "title_language": "de", "username": "bob", "avatar_path": "x", "profile_hidden_sections": None}
    body = restore(client, backup(settings=old)).json()
    assert sorted(body["settings"]) == ["default_card_size", "hidden_from_others", "title_language"]
    assert (user.default_card_size, user.title_language) == (1, "en")
    restore(client, backup(settings=old), restore_settings=True)
    assert (user.username, user.avatar_path, user.visible_to) == ("alice", None, "mutual")
    assert (user.default_card_size, user.title_language, user.rating_display) == (0, "de", "stars")
    assert user.hidden_from_others == ["lists", "journal"]
    restore(client, backup(settings={"visible_to": "nobody"}), restore_settings=True)
    assert user.visible_to == "nobody"
