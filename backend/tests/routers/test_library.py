from app.services import library_repair
from tests.fakes import add_entry, add_user, headers


def setup(db):
    add_user(db, "alice")
    add_user(db, "bob")


def test_scan_lists_only_own_incomplete_entries_worst_first(client, db):
    setup(db)
    add_entry(db, "alice", title="B partial", poster_path="/p.jpg")
    add_entry(db, "alice", title="A empty", external_id="manual_1")
    add_entry(db, "bob", title="Not mine")
    response = client.get("/api/library/scan", headers=headers("alice"))
    assert response.status_code == 200
    body = response.json()
    assert [(i["title"], i["severity"], i["has_id"]) for i in body] == [
        ("A empty", "missing", False),
        ("B partial", "incomplete", True),
    ]


def test_preview_ignores_other_users_entries(client, db, monkeypatch):
    setup(db)
    mine = add_entry(db, "alice")
    theirs = add_entry(db, "bob")
    monkeypatch.setattr(library_repair, "preview_entry", lambda e, language: {"entry_id": e.id, "status": "nothing_new"})
    response = client.post(
        "/api/library/repair/preview", json={"entry_ids": [mine.id, theirs.id]}, headers=headers("alice")
    )
    assert response.status_code == 200
    assert {(i["entry_id"], i["status"]) for i in response.json()} == {
        (mine.id, "nothing_new"), (theirs.id, "error"),
    }


def test_preview_caps_batch_size(client, db):
    setup(db)
    response = client.post("/api/library/repair/preview", json={"entry_ids": list(range(11))}, headers=headers("alice"))
    assert response.status_code == 422


def test_apply_fills_empty_fields_and_skips_duplicates(client, db):
    setup(db)
    filled = add_entry(db, "alice", external_id="manual_1", genres=["Mine"])
    add_entry(db, "alice", external_id="igdb_5")
    dup = add_entry(db, "alice", external_id="manual_2")
    theirs = add_entry(db, "bob", external_id="manual_3")
    response = client.post(
        "/api/library/repair/apply",
        json={"items": [
            {"entry_id": filled.id, "external_id": "igdb_4", "fields": {"genres": ["New"], "platforms": ["PC"]}},
            {"entry_id": dup.id, "external_id": "igdb_5", "fields": {}},
            {"entry_id": theirs.id, "fields": {"platforms": ["PC"]}},
        ]},
        headers=headers("alice"),
    )
    assert response.status_code == 200
    assert response.json() == {
        "updated": 1,
        "skipped": [
            {"entry_id": dup.id, "reason": "duplicate_id"},
            {"entry_id": theirs.id, "reason": "not_found"},
        ],
    }
    assert filled.genres == ["Mine"] and filled.platforms == ["PC"] and filled.external_id == "igdb_4"
    assert dup.external_id == "manual_2" and theirs.platforms is None


def test_apply_rejects_values_out_of_range(client, db):
    setup(db)
    entry = add_entry(db, "alice")
    for item in ({"fields": {"runtime": 2**31}}, {"fields": {"genres": ["x"] * 501}}, {"external_id": "x" * 201}):
        body = {"items": [{"entry_id": entry.id, **item}]}
        assert client.post("/api/library/repair/apply", json=body, headers=headers("alice")).status_code == 422
