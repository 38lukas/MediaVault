from datetime import datetime, timedelta, timezone

import pytest

from app import models
from app.services.external import igdb, steam
from tests.fakes import add_entry, add_user, headers

STEAM_ID = "76561197960287930"
OTHER_ID = "76561197960287931"
NOW = datetime.now(timezone.utc)


@pytest.fixture
def fake_steam(monkeypatch):
    owned = [steam.OwnedGame("620", "Portal 2", 90, NOW)]
    monkeypatch.setattr(steam, "resolve_steam_id", lambda profile: OTHER_ID if profile == "other" else STEAM_ID)
    monkeypatch.setattr(steam, "fetch_display_name", lambda steam_id: "Gabe")
    monkeypatch.setattr(steam, "fetch_owned_games", lambda steam_id, api_key=None: owned)
    monkeypatch.setattr(igdb, "game_ids_for_steam_apps", lambda app_ids: {"620": 1})
    return owned


def private(*_):
    raise steam.SteamProfileError("Game details are private")


def link(db, username="alice", **settings):
    account = models.LinkedAccount(
        username=username,
        provider="steam",
        account_id=STEAM_ID,
        linked_at=NOW - timedelta(days=1),
        **settings,
    )
    db.add(account)
    return account


def add_row(db, entry_id=None, minutes=90, ignored=False, username="alice", game_id="620"):
    row = models.PlaytimeSource(
        username=username, entry_id=entry_id, source="steam", source_game_id=game_id,
        minutes=minutes, ignored=ignored, title="Portal 2",
    )
    db.add(row)
    return row


def test_link_steam_with_review_on_by_default(client, db, fake_steam):
    add_user(db, "alice")
    add_user(db, "bob")
    link(db, "bob")
    response = client.put("/api/integrations/steam", json={"profile": "gabe"}, headers=headers("alice"))
    assert response.status_code == 200
    body = response.json()
    assert (body["account_id"], body["display_name"], body["require_review"], body["min_minutes"]) == (
        STEAM_ID, "Gabe", True, 15,
    )
    listed = client.get("/api/integrations", headers=headers("alice")).json()
    assert [a["account_id"] for a in listed] == [STEAM_ID]


def test_private_profile_is_rejected(client, db, monkeypatch, fake_steam):
    add_user(db, "alice")
    monkeypatch.setattr(steam, "fetch_owned_games", private)
    response = client.put("/api/integrations/steam", json={"profile": "gabe"}, headers=headers("alice"))
    assert response.status_code == 400
    assert db.rows(models.LinkedAccount) == []


def test_switching_account_drops_old_rows_but_keeps_playtime(client, db, fake_steam):
    add_user(db, "alice")
    link(db)
    entry = add_entry(db, "alice", playtime=90)
    add_row(db, entry.id)
    response = client.put("/api/integrations/steam", json={"profile": "other"}, headers=headers("alice"))
    assert response.status_code == 200 and response.json()["account_id"] == OTHER_ID
    assert db.rows(models.PlaytimeSource) == [] and entry.playtime == 90


def test_update_settings_changes_only_sent_fields(client, db):
    add_user(db, "alice")
    account = link(db)
    response = client.patch(
        "/api/integrations/steam/settings", json={"require_review": False, "min_minutes": 30}, headers=headers("alice")
    )
    assert response.status_code == 200
    assert (account.require_review, account.min_minutes, account.auto_sync) == (False, 30, True)
    bad = client.patch("/api/integrations/steam/settings", json={"min_minutes": 9999}, headers=headers("alice"))
    assert bad.status_code == 422


def test_own_api_key_is_saved_used_and_never_returned(client, db, monkeypatch, fake_steam):
    add_user(db, "alice")
    account = link(db)
    auth = headers("alice")
    saved = client.patch("/api/integrations/steam/settings", json={"api_key": "  SECRET  "}, headers=auth)
    assert account.api_key == "SECRET"
    assert saved.json()["has_api_key"] is True and "SECRET" not in saved.text and "api_key" not in saved.json()
    assert "SECRET" not in client.get("/api/integrations", headers=auth).text

    client.patch("/api/integrations/steam/settings", json={"min_minutes": 30}, headers=auth)
    assert account.api_key == "SECRET"  # Left out: unchanged.

    used = []
    monkeypatch.setattr(steam, "fetch_owned_games", lambda steam_id, api_key=None: used.append(api_key) or fake_steam)
    assert client.post("/api/integrations/steam/sync", headers=auth).status_code == 200
    assert used == ["SECRET"]

    cleared = client.patch("/api/integrations/steam/settings", json={"api_key": None}, headers=auth)
    assert account.api_key is None and cleared.json()["has_api_key"] is False


def test_sync_with_review_returns_changes_without_applying(client, db, fake_steam):
    add_user(db, "alice")
    link(db)
    entry = add_entry(db, "alice", playtime=30, poster_path="/p.jpg")
    response = client.post("/api/integrations/steam/sync", headers=headers("alice"))
    assert response.status_code == 200
    body = response.json()
    assert body["applied"] is False
    (change,) = body["changes"]
    assert (change["kind"], change["entry_id"], change["playtime_before"], change["playtime_after"]) == (
        "playtime", entry.id, 30, 90,
    )
    assert change["poster_path"] == "/p.jpg"
    assert entry.playtime == 30

    item = {key: change[key] for key in ("source_game_id", "title", "minutes", "last_played_at", "igdb_id")}
    applied = client.post(
        "/api/integrations/steam/sync/apply", json={"items": [{**item, "decision": "apply"}]}, headers=headers("alice")
    )
    assert applied.status_code == 200
    assert (applied.json()["updated"], applied.json()["linked"], entry.playtime) == (1, 1, 90)


def test_sync_without_review_applies_and_respects_cooldown(client, db, fake_steam):
    add_user(db, "alice")
    account = link(db, require_review=False)
    entry = add_entry(db, "alice", playtime=30)
    response = client.post("/api/integrations/steam/sync", headers=headers("alice"))
    assert response.status_code == 200
    assert (response.json()["applied"], response.json()["result"]["linked"], entry.playtime) == (True, 1, 90)
    assert account.last_synced_at is not None
    assert client.post("/api/integrations/steam/sync", headers=headers("alice")).status_code == 429


def test_sync_records_errors(client, db, monkeypatch, fake_steam):
    add_user(db, "alice")
    account = link(db)
    monkeypatch.setattr(steam, "fetch_owned_games", private)
    response = client.post("/api/integrations/steam/sync", headers=headers("alice"))
    assert response.status_code == 400
    assert account.last_sync_error == "Game details are private"


def test_routes_need_own_linked_account(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    link(db, "bob")
    auth = headers("alice")
    assert client.post("/api/integrations/steam/sync", headers=auth).status_code == 404
    assert client.post("/api/integrations/steam/sync/apply", json={"items": []}, headers=auth).status_code == 404
    assert client.patch("/api/integrations/steam/settings", json={}, headers=auth).status_code == 404
    assert client.delete("/api/integrations/steam", headers=auth).status_code == 404


def test_ignored_list_and_unignore(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    link(db)
    add_row(db, ignored=True)
    add_row(db, game_id="400", ignored=False)
    add_row(db, username="bob", ignored=True)
    listed = client.get("/api/integrations/steam/ignored", headers=headers("alice")).json()
    assert [(g["source_game_id"], g["title"]) for g in listed] == [("620", "Portal 2")]
    assert client.delete("/api/integrations/steam/ignored/620", headers=headers("alice")).status_code == 204
    assert client.get("/api/integrations/steam/ignored", headers=headers("alice")).json() == []
    assert client.delete("/api/integrations/steam/ignored/620", headers=headers("alice")).status_code == 404


def test_unlink_keeps_entries(client, db):
    add_user(db, "alice")
    link(db)
    entry = add_entry(db, "alice", playtime=90)
    add_row(db, entry.id)
    assert client.delete("/api/integrations/steam", headers=headers("alice")).status_code == 204
    assert db.rows(models.LinkedAccount) == [] and db.rows(models.PlaytimeSource) == []
    assert db.rows(models.MediaEntry) == [entry]


def test_missing_server_key_is_503(client, db, monkeypatch):
    add_user(db, "alice")
    monkeypatch.delenv("STEAM_API_KEY")
    response = client.put("/api/integrations/steam", json={"profile": STEAM_ID}, headers=headers("alice"))
    assert response.status_code == 503


def test_switching_journal_mode_to_all_forgets_seen_last_played(client, db):
    add_user(db, "alice")
    account = link(db)
    row = add_row(db)
    row.last_played_at = NOW
    response = client.patch("/api/integrations/steam/settings", json={"journal_mode": "all"}, headers=headers("alice"))
    assert response.status_code == 200 and account.journal_mode == "all"
    assert row.last_played_at is None
    row.last_played_at = NOW
    client.patch("/api/integrations/steam/settings", json={"journal_mode": "all"}, headers=headers("alice"))
    assert row.last_played_at == NOW  # Only when it changes to "all".


def test_an_edit_while_igdb_answers_is_kept(client, db, monkeypatch, fake_steam):
    add_user(db, "alice")
    link(db, require_review=False, add_games="all")
    entry = add_entry(db, "alice", playtime=60)
    add_row(db, entry_id=entry.id, minutes=60)
    fake_steam.append(steam.OwnedGame("400", "Portal", 50, NOW))
    monkeypatch.setattr(igdb, "game_ids_for_steam_apps", lambda app_ids: {"620": 1, "400": 2})

    def slow_igdb(ids):
        entry.playtime = 600  # Saved in another tab meanwhile.
        return {2: {"name": "Portal", "external_id": "igdb_2"}}

    monkeypatch.setattr(igdb, "fetch_games_by_ids", slow_igdb)
    response = client.post("/api/integrations/steam/sync", headers=headers("alice"))
    assert (response.json()["result"]["created"], entry.playtime) == (1, 630)


@pytest.mark.parametrize("wrong", [
    {"last_played_at": "2026-01-01T00:00:00"}, {"last_played_at": "9999-12-31T23:59:59Z"}, {"minutes": 2**31},
])
def test_review_items_out_of_range_are_rejected(client, db, wrong):
    add_user(db, "alice")
    link(db)
    item = {"source_game_id": "620", "title": "Portal 2", "minutes": 9, "decision": "apply", **wrong}
    response = client.post("/api/integrations/steam/sync/apply", json={"items": [item]}, headers=headers("alice"))
    assert response.status_code == 422
