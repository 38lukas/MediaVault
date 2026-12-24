import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import DataError

from app.main import app
from tests.fakes import add_user, headers


def test_health_is_ok_without_database():
    response = TestClient(app).get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_ping_db_runs_a_query(client, db):
    response = client.get("/ping-db")
    assert response.status_code == 200
    assert len(db.executed) == 1


def test_ping_db_reports_failure(client, db, monkeypatch):
    def broken(statement):
        raise RuntimeError("connection refused")

    monkeypatch.setattr(db, "execute", broken)
    response = client.get("/ping-db")
    assert response.status_code == 500
    assert response.json()["detail"] == "Datenbankverbindung fehlgeschlagen"


@pytest.mark.parametrize("error", [DataError("INSERT", {}, Exception("NUL")), UnicodeEncodeError("utf-8", "x", 0, 1, "x")])
def test_values_the_database_refuses_are_a_400_without_details(client, db, error):
    add_user(db, "alice")
    db.commit_error = error
    response = client.post("/api/lists", json={"name": "secret"}, headers=headers("alice"))
    assert (response.status_code, response.json()) == (400, {"detail": "Invalid input"})


def test_first_permission_also_covers_saving():
    """The browser asks before its first GET; the answer must allow the headers and method of a save too."""
    asked = {"Origin": "https://site", "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization"}
    response = TestClient(app).options("/api/entries", headers=asked)
    assert response.status_code == 200
    assert "PUT" in response.headers["Access-Control-Allow-Methods"]
    assert {"Authorization", "Content-Type"} <= set(response.headers["Access-Control-Allow-Headers"].split(", "))
    assert int(response.headers["Access-Control-Max-Age"]) >= 7200


def test_answers_are_never_kept_by_shared_caches():
    assert TestClient(app).get("/health").headers["Cache-Control"] == "private, no-store"
