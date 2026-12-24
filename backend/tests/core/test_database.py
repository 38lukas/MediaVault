import time
from types import SimpleNamespace

import pytest
from sqlalchemy.exc import InvalidatePoolError

from app.core import database


@pytest.fixture
def pings(monkeypatch):
    calls = []
    monkeypatch.setattr(database.engine.dialect, "do_ping", calls.append)
    return calls


def checkout(idle_seconds=None):
    info = {} if idle_seconds is None else {"idle_since": time.monotonic() - idle_seconds}
    database._ping_idle_connection("connection", SimpleNamespace(info=info), None)


def test_only_idle_connections_are_checked(pings):
    checkout()  # brand new
    checkout(1)
    assert pings == []
    checkout(database.PING_AFTER_SECONDS + 1)
    assert pings == ["connection"]


def test_a_dropped_connection_makes_the_pool_reconnect(monkeypatch):
    def dropped(_connection):
        raise database.engine.dialect.loaded_dbapi.OperationalError("server closed the connection unexpectedly")

    monkeypatch.setattr(database.engine.dialect, "do_ping", dropped)
    with pytest.raises(InvalidatePoolError):
        checkout(database.PING_AFTER_SECONDS + 1)


@pytest.mark.parametrize(("method", "level"), [("GET", "AUTOCOMMIT"), ("PUT", None)])
def test_only_reads_run_without_a_transaction(method, level):
    db = next(database.get_db(SimpleNamespace(method=method)))
    assert db.get_bind().get_execution_options().get("isolation_level") == level
