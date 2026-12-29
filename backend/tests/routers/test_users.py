from sqlalchemy.exc import IntegrityError

from app import models
from app.core.security import verify_password
from app.routers import users as users_router
from tests.fakes import add_entry, add_user, headers

ALICE = headers("alice")


def test_get_settings_returns_defaults(client, db):
    add_user(db, "alice")
    body = client.get("/api/users/me", headers=ALICE).json()
    assert body["username"] == "alice"
    assert (body["default_sort_field"], body["default_card_size"], body["default_type_filter"]) == ("status", 2, "All")
    assert "password" not in body


def test_partial_settings_update(client, db):
    user = add_user(db, "alice", default_card_size=3)
    response = client.patch(
        "/api/users/me/settings",
        json={"default_sort_field": "rating", "library_loaded_statuses": []},
        headers=ALICE,
    )
    assert response.status_code == 200
    assert user.default_sort_field == "rating"
    assert user.default_card_size == 3  # untouched
    assert user.library_loaded_statuses == []


def test_invalid_setting_is_rejected(client, db):
    user = add_user(db, "alice")
    response = client.patch("/api/users/me/settings", json={"default_type_filter": "DLC"}, headers=ALICE)
    assert response.status_code == 422
    assert user.default_type_filter == "All"


def change_password(client, user, current, new):
    return client.patch(
        "/api/users/me/account",
        json={"current_password": current, "new_password": new},
        headers=headers(user),
    )


def test_password_change_needs_current_password(client, db):
    user = add_user(db, "alice", password="old-password")
    old_hash = user.password_hash
    for current in (None, "wrong"):
        assert change_password(client, user, current, "new-password").status_code == 401
    assert user.password_hash == old_hash
    assert change_password(client, user, "old-password", "new-password").status_code == 200
    assert verify_password("new-password", user.password_hash)


def test_new_password_must_follow_rules(client, db):
    user = add_user(db, "alice", password="legacy")
    response = change_password(client, user, "legacy", "short")
    assert response.status_code == 400
    assert verify_password("legacy", user.password_hash)


def test_rename_returns_a_token_for_the_new_name(client, db):
    user = add_user(db, "alice")
    response = client.patch("/api/users/me/account", json={"new_username": " alicia "}, headers=ALICE)
    assert response.status_code == 200
    assert response.json()["username"] == "alicia"
    assert user.username == "alicia"
    new_token = {"Authorization": f"Bearer {response.json()['access_token']}"}
    assert client.get("/api/users/me", headers=new_token).json()["username"] == "alicia"
    assert client.get("/api/users/me", headers=ALICE).status_code == 401  # old name


def test_password_change_logs_out_other_tokens(client, db):
    user = add_user(db, "alice", password="legacy-pw")
    old = headers(user)
    response = change_password(client, user, "legacy-pw", "new-password")
    new_token = {"Authorization": f"Bearer {response.json()['access_token']}"}
    assert client.get("/api/users/me", headers=old).status_code == 401
    assert client.get("/api/users/me", headers=new_token).status_code == 200


def test_rename_to_taken_name_conflicts(client, db):
    user = add_user(db, "alice")
    add_user(db, "bob")
    response = client.patch("/api/users/me/account", json={"new_username": "bob"}, headers=ALICE)
    assert response.status_code == 409
    assert user.username == "alice"


def test_integrity_error_on_rename_becomes_conflict(client, db):
    add_user(db, "alice")
    db.commit_error = IntegrityError("UPDATE", {}, Exception("unique violation"))
    response = client.patch("/api/users/me/account", json={"new_username": "racer"}, headers=ALICE)
    assert response.status_code == 409
    assert db.rollbacks == 1


def test_avatar_upload_stores_returned_url(client, db, monkeypatch):
    user = add_user(db, "alice", avatar_path="https://cdn/avatars/old.png")
    calls = []

    def fake_save_avatar(username, upload, previous_path):
        calls.append((username, upload.filename, previous_path))
        return "https://cdn/avatars/new.png"

    monkeypatch.setattr(users_router, "save_avatar", fake_save_avatar)
    response = client.post(
        "/api/users/me/avatar", files={"file": ("me.png", b"\x89PNG", "image/png")}, headers=ALICE
    )
    assert response.status_code == 200
    assert response.json()["avatar_path"] == "https://cdn/avatars/new.png"
    assert user.avatar_path == "https://cdn/avatars/new.png"
    assert calls == [("alice", "me.png", "https://cdn/avatars/old.png")]


def test_profile_background_is_saved_validated_and_shown_on_profile(client, db):
    add_user(db, "alice")
    assert client.patch("/api/users/me/settings", json={"profile_background": "forest"}, headers=ALICE).json()[
        "profile_background"
    ] == "forest"
    assert client.get("/api/profile/stats", headers=ALICE).json()["profile_background"] == "forest"
    assert client.patch("/api/users/me/settings", json={"profile_background": "lava"}, headers=ALICE).status_code == 422


def test_avatar_frame_is_saved_and_retired_ids_read_back_as_none(client, db):
    add_user(db, "alice", profile_background="synthwave")  # retired id still stored in the row
    body = client.patch("/api/users/me/settings", json={"profile_avatar_frame": "city"}, headers=ALICE).json()
    assert body["profile_avatar_frame"] == "city"
    assert body["profile_background"] is None
    stats = client.get("/api/profile/stats", headers=ALICE).json()
    assert (stats["profile_avatar_frame"], stats["profile_background"]) == ("city", None)
    assert client.patch("/api/users/me/settings", json={"profile_background": "synthwave"}, headers=ALICE).status_code == 422


def test_delete_account_needs_the_password(client, db):
    alice = add_user(db, "alice")
    add_entry(db, "alice")
    for body, code in (({"password": "wrong"}, 403), ({}, 422)):
        assert client.post("/api/users/me/delete", json=body, headers=headers(alice)).status_code == code
    assert client.post("/api/users/me/delete", json={"password": "pw"}).status_code == 401
    assert len(db.rows(models.User)) == len(db.rows(models.MediaEntry)) == 1


def test_delete_account_removes_only_the_own_data(client, db, monkeypatch):
    removed = []
    monkeypatch.setattr(users_router, "delete_avatar_file", removed.append)
    alice = add_user(db, "alice", avatar_path="https://cdn/alice.png")
    add_user(db, "bob")
    add_entry(db, "alice")
    add_entry(db, "bob")
    assert client.post("/api/users/me/delete", json={"password": "pw"}, headers=headers(alice)).status_code == 204
    assert [u.username for u in db.rows(models.User)] == [e.username for e in db.rows(models.MediaEntry)] == ["bob"]
    assert removed == ["https://cdn/alice.png"]
    assert client.get("/api/users/me", headers=headers(alice)).status_code == 401


def test_rename_may_change_only_the_case(client, db):
    user = add_user(db, "alice")
    add_user(db, "Bob")
    assert client.patch("/api/users/me/account", json={"new_username": "bob"}, headers=ALICE).status_code == 409
    assert client.patch("/api/users/me/account", json={"new_username": ".."}, headers=ALICE).status_code == 400
    assert client.patch("/api/users/me/account", json={"new_username": "Alice"}, headers=ALICE).status_code == 200
    assert user.username == "Alice"


def test_password_checks_while_logged_in_are_limited_together(client, db):
    user = add_user(db, "alice", password="old-password")
    codes = [change_password(client, user, "wrong", "new-password").status_code for _ in range(5)]
    codes += [client.post("/api/users/me/delete", json={"password": "wrong"}, headers=headers(user)).status_code for _ in range(6)]
    assert codes == [401] * 5 + [403] * 5 + [429]
    assert change_password(client, user, "old-password", "new-password").status_code == 429
    assert len(db.rows(models.User)) == 1


def test_new_settings_start_like_before_and_are_validated(client, db):
    add_user(db, "alice")
    patch = lambda body: client.patch("/api/users/me/settings", json=body, headers=ALICE)  # noqa: E731
    body = client.get("/api/users/me", headers=ALICE).json()
    defaults = {
        "hidden_from_others": None, "hidden_media_types": None, "fill_end_date": True, "streaming_services": None,
        "new_entry_status": "active", "title_language": "en", "rating_display": "stars",
        "show_own_ratings": True,
    }
    assert {name: body[name] for name in defaults} == defaults
    changed = {
        "visible_to": "nobody", "hidden_from_others": ["journal"], "hidden_media_types": ["Book"], "fill_end_date": False,
        "streaming_services": ["Netflix"], "new_entry_status": "planned", "title_language": "de", "rating_display": "points",
        "show_own_ratings": False,
    }
    assert patch(changed).status_code == 200
    body = client.get("/api/users/me/settings", headers=ALICE).json()  # Same as /users/me.
    assert {name: body[name] for name in changed} == changed
    every_type = ["Game/DLC", "Movie", "Series", "Anime", "Book"]
    for bad in ({"visible_to": "all"}, {"hidden_media_types": every_type}, {"streaming_services": [" "]},
                {"rating_display": "smileys"}, {"hidden_from_others": ["notes"]}, {"title_language": "fr"}):
        assert patch(bad).status_code == 422, bad


def test_unknown_stored_settings_never_break_reading_them(client, db):
    unknown = dict.fromkeys(("default_sort_field", "default_type_filter", "visible_to", "new_entry_status",
                             "title_language", "rating_display"), "retired")
    lists = {name: ["retired", known] for name, known in (
        ("library_loaded_statuses", "Active"), ("profile_hidden_sections", "rating"),
        ("hidden_from_others", "lists"), ("hidden_media_types", "Book"))}
    add_user(db, "alice", default_card_size=9, **unknown, **lists)
    body = client.get("/api/users/me", headers=ALICE).json()
    assert (body["default_card_size"], body["default_sort_field"], body["title_language"]) == (2, "status", "en")
    assert body["visible_to"] == "nobody"  # The closed one, like the check itself.
    assert {name: body[name] for name in lists} == {name: [known] for name, (_, known) in lists.items()}


def test_rarity_is_only_a_way_to_show_ratings(client, db):
    add_user(db, "alice")
    entry = add_entry(db, "alice", external_id="1", rating=9)
    for display in ("rarity", "points", "stars", "rarity"):
        response = client.patch("/api/users/me/settings", json={"rating_display": display}, headers=ALICE)
        assert (response.status_code, response.json()["rating_display"], entry.rating) == (200, display, 9)


def test_remove_avatar_deletes_the_file(client, db, monkeypatch):
    removed = []
    monkeypatch.setattr(users_router, "delete_avatar_file", removed.append)
    user = add_user(db, "alice", avatar_path="https://cdn/avatars/old.png")
    response = client.delete("/api/users/me/avatar", headers=ALICE)
    assert (response.status_code, response.json()["avatar_path"], user.avatar_path) == (200, None, None)
    assert client.delete("/api/users/me/avatar", headers=ALICE).status_code == 200
    assert removed == ["https://cdn/avatars/old.png", None]


def test_reading_pace_changes_the_hours_on_the_profile(client, db):
    add_user(db, "alice")
    add_entry(db, "alice", media_type="Book", status="Read", external_id="manual_1", number_of_pages=200)
    minutes = lambda: client.get("/api/profile/stats", headers=ALICE).json()["highlights"]["consumed"]["book"]  # noqa: E731
    assert minutes() == 300
    patch = lambda body: client.patch("/api/users/me/settings", json=body, headers=ALICE).status_code  # noqa: E731
    assert (patch({"book_page_seconds": 60}), patch({"book_page_seconds": 7})) == (200, 422)
    assert minutes() == 200
