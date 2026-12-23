from datetime import date, datetime, timedelta, timezone

import pytest

from app import models
from app.routers import notifications as router
from tests.fakes import add_entry, add_user, headers

ALICE = headers("alice")


@pytest.fixture(autouse=True)
def checks(monkeypatch):
    started = []
    monkeypatch.setattr(router, "check_for_news", started.append)
    monkeypatch.setattr(router, "refresh_details", lambda: None)
    return started


def notify(db, entry, day, read=False):
    db.add(models.Notification(
        username=entry.username, entry_id=entry.id, kind="release", event_key=f"release:{entry.id}",
        event_date=day, read=read,
    ))


def test_lists_own_notifications_newest_first(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    old, new = add_entry(db, "alice", title="Old"), add_entry(db, "alice", title="New", poster_path="p.jpg")
    notify(db, old, date(2026, 12, 1), read=True)
    notify(db, new, date(2026, 12, 20))
    notify(db, add_entry(db, "bob", title="Secret"), date(2026, 12, 21))
    body = client.get("/api/notifications", headers=ALICE).json()
    assert [item["title"] for item in body["items"]] == ["New", "Old"]
    assert body["unread"] == 1
    assert body["items"][0]["poster_path"] == "p.jpg"


def test_starts_one_check_a_day(client, db, checks):
    add_user(db, "alice")
    assert client.get("/api/notifications", headers=ALICE).json()["checking"] is True
    assert client.get("/api/notifications", headers=ALICE).json()["checking"] is False
    assert checks == ["alice"]
    (settings,) = db.rows(models.NotificationSettings)
    settings.checked_at = datetime.now(timezone.utc) - timedelta(days=1)
    assert client.get("/api/notifications", headers=ALICE).json()["checking"] is True


def test_settings_default_to_on_and_do_not_block_the_first_check(client, db, checks):
    add_user(db, "alice")
    assert client.get("/api/notifications/settings", headers=ALICE).json() == {
        "releases": True, "seasons": True, "sales": True, "min_discount": 50,
    }
    changed = client.patch("/api/notifications/settings", json={"seasons": False}, headers=ALICE).json()
    assert changed == {"releases": True, "seasons": False, "sales": True, "min_discount": 50}
    client.get("/api/notifications", headers=ALICE)
    assert checks == ["alice"]


def test_changed_sale_settings_search_again(client, db, checks):
    add_user(db, "alice")
    client.get("/api/notifications", headers=ALICE)
    client.patch("/api/notifications/settings", json={"releases": False}, headers=ALICE)
    assert client.get("/api/notifications", headers=ALICE).json()["checking"] is False
    client.patch("/api/notifications/settings", json={"min_discount": 25}, headers=ALICE)
    assert client.get("/api/notifications", headers=ALICE).json()["checking"] is True
    assert client.patch("/api/notifications/settings", json={"min_discount": 0}, headers=ALICE).status_code == 422


def test_mark_all_read_only_touches_own(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    for name in ("alice", "bob"):
        notify(db, add_entry(db, name), date(2026, 12, 20))
    assert client.post("/api/notifications/read", headers=ALICE).status_code == 204
    assert [n.read for n in db.rows(models.Notification)] == [True, False]


def test_removes_one_or_all_but_only_own(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    for title in ("A", "B", "C"):
        notify(db, add_entry(db, "alice", title=title), date(2026, 12, 20))
    notify(db, add_entry(db, "bob"), date(2026, 12, 20))
    first, _, _, foreign = db.rows(models.Notification)

    def titles():
        body = client.get("/api/notifications", headers=ALICE).json()
        assert body["unread"] == len(body["items"])
        return {item["title"] for item in body["items"]}

    assert client.delete(f"/api/notifications/{first.id}", headers=ALICE).status_code == 204
    assert client.delete(f"/api/notifications/{foreign.id}", headers=ALICE).status_code == 204
    assert titles() == {"B", "C"}
    assert client.delete("/api/notifications", headers=ALICE).status_code == 204
    assert titles() == set()
    assert foreign.dismissed is False


def test_check_sales_reports_the_count_or_the_failure(client, db, monkeypatch):
    add_user(db, "alice")
    monkeypatch.setattr(router, "check_sales", lambda _db, username: 3 if username == "alice" else 0)
    assert client.post("/api/notifications/check-sales", headers=ALICE).json() == {"count": 3}
    monkeypatch.setattr(router, "check_sales", lambda *_: None)
    assert client.post("/api/notifications/check-sales", headers=ALICE).status_code == 502
    assert client.post("/api/notifications/check-sales").status_code == 401


def test_needs_a_login(client):
    assert client.get("/api/notifications").status_code == 401
