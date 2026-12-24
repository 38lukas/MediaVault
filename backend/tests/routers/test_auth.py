from app import models
from app.core import attempts
from app.core.security import verify_password
from tests.fakes import add_user


def post(client, path, username, password):
    return client.post(f"/api/auth/{path}", json={"username": username, "password": password})


# --- register ---------------------------------------------------------------------


def test_register_creates_hashed_account(client, db):
    response = post(client, "register", "  newbie ", "secret123")
    assert response.status_code == 201
    assert response.json()["username"] == "newbie"
    assert "password" not in response.json() and "password_hash" not in response.json()
    token = {"Authorization": f"Bearer {response.json()['access_token']}"}
    assert client.get("/api/users/me", headers=token).json()["username"] == "newbie"
    (user,) = db.rows(models.User)
    assert verify_password("secret123", user.password_hash)


def test_register_taken_username(client, db):
    add_user(db, "alice")
    assert post(client, "register", "alice", "secret123").status_code == 409
    assert len(db.rows(models.User)) == 1


def test_register_rejects_weak_or_blank_input(client, db):
    assert post(client, "register", "bob", "short").json()["detail"] == "Password must be at least 8 characters"
    assert post(client, "register", "   ", "secret123").status_code == 400
    assert db.rows(models.User) == []


# --- login ------------------------------------------------------------------------


def test_login_never_creates_accounts(client, db):
    response = post(client, "login", "typo", "secret123")
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid username or password"
    assert db.rows(models.User) == []


def test_login_with_hashed_password(client, db):
    add_user(db, "alice", password="secret123")
    response = post(client, "login", "alice", "secret123")
    assert response.status_code == 200
    assert "password" not in response.json()
    assert response.json()["token_type"] == "bearer"
    token = {"Authorization": f"Bearer {response.json()['access_token']}"}
    assert client.get("/api/users/me", headers=token).status_code == 200
    assert post(client, "login", "alice", "nope").status_code == 401


def test_wrong_password_and_unknown_user_look_the_same(client, db):
    add_user(db, "alice", password="secret")
    wrong = post(client, "login", "alice", "nope")
    unknown = post(client, "login", "ghost", "nope")
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_login_blank_credentials(client):
    assert post(client, "login", "   ", "secret").status_code == 400
    assert post(client, "login", "alice", "").status_code == 400


def test_register_rejects_unusable_usernames(client, db):
    for name in ("back/slash", ".", "..", "a\x00b", "x" * 33):
        response = client.post("/api/auth/register", json={"username": name, "password": "long-enough-1"})
        assert response.status_code == 400, name
    assert db.rows(models.User) == []


def test_wrong_passwords_are_limited(client, db):
    add_user(db, "alice", password="secret123")
    assert [post(client, "login", "alice", "nope").status_code for _ in range(11)] == [401] * 10 + [429]
    blocked = post(client, "login", "alice", "secret123")
    assert (blocked.status_code, blocked.json()["detail"]) == (429, attempts.TOO_MANY_PASSWORDS)


def test_sign_ups_are_limited(client, db):
    codes = [post(client, "register", f"user{number}", "secret123").status_code for number in range(11)]
    assert codes == [201] * 10 + [429]


def test_register_rejects_the_same_name_in_another_case(client, db):
    add_user(db, "Alice")
    assert post(client, "register", "aLICE", "secret123").status_code == 409


def test_old_names_that_break_todays_rules_still_log_in(client, db):
    for name in ("..", "Alice", "alice", "x" * 60):
        add_user(db, name, password="secret123")
        assert post(client, "login", name, "secret123").status_code == 200


def test_new_accounts_are_only_visible_to_people_they_added(client, db):
    assert client.post("/api/auth/register", json={"username": "newbie", "password": "long-enough-pw"}).status_code == 201
    assert db.rows(models.User)[-1].visible_to == "mutual"
