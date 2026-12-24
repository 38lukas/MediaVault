"""Static guard rails for the Alembic revisions; the SQL itself is checked against Neon by hand."""

import re

import pytest
from alembic.script import ScriptDirectory

from app.core import migrations
from app.enums import ALLOWED_STATUSES, MediaType
from app.core.security import hash_password, verify_password


class FakeResult:
    def __init__(self, rows):
        self.rows = rows

    def all(self):
        return self.rows


class RecordingConnection:
    def __init__(self, select_rows=()):
        self.statements: list[str] = []
        self.params: list[dict | None] = []
        self.select_rows = list(select_rows)

    def execute(self, statement, params=None):
        self.statements.append(str(statement))
        self.params.append(params)
        return FakeResult(self.select_rows if params is None else [])


def revisions():
    """Revision scripts from first to last."""
    script = ScriptDirectory.from_config(migrations.alembic_config())
    return list(reversed(list(script.walk_revisions())))


def run_upgrade(revision, monkeypatch, connection=None):
    connection = connection or RecordingConnection()
    monkeypatch.setattr(revision.module.op, "get_bind", lambda: connection, raising=False)
    revision.module.upgrade()
    return [" ".join(sql.split()).upper() for sql in connection.statements]


@pytest.fixture
def statements(monkeypatch):
    """SQL of every revision's upgrade, in order."""
    return [sql for revision in revisions() for sql in run_upgrade(revision, monkeypatch)]


def test_history_is_one_straight_line():
    script = ScriptDirectory.from_config(migrations.alembic_config())
    assert len(script.get_heads()) == 1
    chain = revisions()
    assert chain[0].revision == "0001_baseline" and chain[0].down_revision is None
    for previous, current in zip(chain, chain[1:]):
        assert current.down_revision == previous.revision


def test_run_migrations_upgrades_to_head(monkeypatch):
    calls = []
    monkeypatch.setattr(migrations.command, "upgrade", lambda config, target: calls.append(target))
    migrations.run_migrations()
    assert calls == ["head"]


def test_never_drops_a_table(statements):
    assert not any(re.search(r"\bDROP TABLE\b", sql) for sql in statements)


def test_top_level_drops_and_adds_are_guarded(statements):
    for sql in statements:
        if sql.startswith("DO $$"):
            continue
        if re.search(r"\bDROP (COLUMN|CONSTRAINT|INDEX)\b", sql):
            assert "IF EXISTS" in sql, sql
        if re.search(r"\b(ADD COLUMN|CREATE TABLE|CREATE (UNIQUE )?INDEX)\b", sql):
            assert "IF NOT EXISTS" in sql, sql


def test_do_blocks_check_before_changing_schema(statements):
    for sql in statements:
        if sql.startswith("DO $$") and re.search(r"\bDROP COLUMN\b(?! IF EXISTS)", sql):
            assert "IF EXISTS (" in sql, sql


def test_timestamps_do_not_backfill_existing_rows(monkeypatch):
    timestamps = next(r for r in revisions() if r.revision == "0002_entry_timestamps")
    sql = run_upgrade(timestamps, monkeypatch)
    adds = [s for s in sql if "ADD COLUMN" in s]
    assert len(adds) == 2 and not any("DEFAULT" in s for s in adds)
    assert sum("SET DEFAULT NOW()" in s for s in sql) == 2


def test_baseline_fills_missing_and_stale_hashes_only(monkeypatch):
    baseline = revisions()[0].module
    fast_salt = baseline.bcrypt.gensalt
    monkeypatch.setattr(baseline.bcrypt, "gensalt", lambda *args, **kwargs: fast_salt(rounds=4))
    rows = [
        ("alice", "secret", None),  # no hash yet
        ("bob", "new-pw", hash_password("old-pw")),  # stale hash
        ("carol", "same", hash_password("same")),  # already fine
        ("long", "x" * 73, None),  # too long for bcrypt
    ]
    connection = RecordingConnection(select_rows=rows)
    baseline._hash_plaintext_passwords(connection)
    updates = [(sql, params) for sql, params in zip(connection.statements, connection.params) if params]
    assert [params["username"] for _, params in updates] == ["alice", "bob"]
    assert verify_password("new-pw", updates[1][1]["hash"])
    assert all("SET password_hash" in sql and "password =" not in sql.replace("password_hash", "")
               for sql, _ in updates)


def latest(attribute):
    """The value from the newest revision that defines `attribute`."""
    return next(getattr(r.module, attribute) for r in reversed(revisions()) if hasattr(r.module, attribute))


def test_database_type_and_status_rules_match_enums():
    # Fails when app/enums.py changes: add a revision that replaces the CHECK constraints.
    assert set(latest("MEDIA_TYPES")) == {t.value for t in MediaType}
    in_db = {(t, s) for t, statuses in latest("ALLOWED_STATUSES").items() for s in statuses}
    in_enums = {(t.value, s.value) for t, statuses in ALLOWED_STATUSES.items() for s in statuses}
    assert in_db == in_enums


def test_entry_rules_are_guarded_and_unique_index_covers_whole_shows(monkeypatch):
    rules = next(r for r in revisions() if r.revision == "0003_entry_rules")
    sql = run_upgrade(rules, monkeypatch)
    adds = [s for s in sql if "ADD CONSTRAINT" in s]
    assert len(adds) == 5
    assert all(s.startswith("DO $$") and "IF NOT EXISTS (SELECT 1 FROM PG_CONSTRAINT" in s for s in adds)
    (index,) = [s for s in sql if "UNIQUE INDEX" in s]
    assert "(USERNAME, EXTERNAL_ID, SEASON_NUMBER) NULLS NOT DISTINCT" in index
    assert "RATING BETWEEN 1 AND 10" in " ".join(sql)


def test_no_revision_drops_a_column_that_a_later_one_adds(monkeypatch):
    # Re-running an old revision must not delete data of a column added later.
    dropped, added = [], []
    for revision in revisions():
        for sql in run_upgrade(revision, monkeypatch):
            if sql.startswith("DO $$"):
                continue
            dropped += [(revision.revision, c) for c in re.findall(r"DROP COLUMN IF EXISTS (\w+)", sql)]
            added += [(revision.revision, c) for c in re.findall(r"ADD COLUMN IF NOT EXISTS (\w+)", sql)]
    order = [r.revision for r in revisions()]
    for drop_rev, column in dropped:
        assert not any(c == column and order.index(add_rev) > order.index(drop_rev) for add_rev, c in added), column


def test_total_runtime_column_is_nullable_without_backfill(monkeypatch):
    revision = next(r for r in revisions() if r.revision == "0006_entry_total_runtime")
    sql = run_upgrade(revision, monkeypatch)
    (add,) = [s for s in sql if "ADD COLUMN" in s]
    assert "TOTAL_RUNTIME INTEGER" in add and "DEFAULT" not in add and "NOT NULL" not in add
    assert not any(s.startswith("UPDATE") for s in sql)
    (check,) = [s for s in sql if "ADD CONSTRAINT" in s]
    assert check.startswith("DO $$") and "IF NOT EXISTS (SELECT 1 FROM PG_CONSTRAINT" in check


def test_notes_column_is_nullable_without_backfill(monkeypatch):
    revision = next(r for r in revisions() if r.revision == "0007_entry_notes")
    sql = run_upgrade(revision, monkeypatch)
    (add,) = [s for s in sql if "ADD COLUMN" in s]
    assert "IF NOT EXISTS NOTES TEXT" in add and "DEFAULT" not in add and "NOT NULL" not in add
    assert not any(s.startswith("UPDATE") for s in sql)
    (check,) = [s for s in sql if "ADD CONSTRAINT" in s]
    assert check.startswith("DO $$") and "IF NOT EXISTS (SELECT 1 FROM PG_CONSTRAINT" in check


def test_playtime_providers_match_enum(monkeypatch):
    from app.enums import PlaytimeProvider

    assert set(latest("PROVIDERS")) == {p.value for p in PlaytimeProvider}
    revision = next(r for r in revisions() if r.revision == "0008_playtime_sync")
    sql = run_upgrade(revision, monkeypatch)
    tables = [s for s in sql if s.startswith("CREATE TABLE")]
    assert len(tables) == 2
    assert all(s.startswith("CREATE TABLE IF NOT EXISTS") and "ON DELETE CASCADE" in s for s in tables)


def test_steam_settings_only_add_columns_with_defaults(monkeypatch):
    revision = next(r for r in revisions() if r.revision == "0009_steam_sync_settings")
    sql = run_upgrade(revision, monkeypatch)
    adds = [s for s in sql if "ADD COLUMN" in s]
    assert len(adds) == 9
    assert all("NOT NULL" not in s or "DEFAULT" in s for s in adds)
    assert not any(s.startswith(("UPDATE", "DELETE")) for s in sql)
    assert "ALTER TABLE PLAYTIME_SOURCES ALTER COLUMN ENTRY_ID DROP NOT NULL" in sql


def test_add_games_mode_copies_without_touching_the_old_column(monkeypatch):
    from app.models.playtime import ADD_GAMES_MODES

    assert tuple(latest("ADD_GAMES_MODES")) == ADD_GAMES_MODES
    revision = next(r for r in revisions() if r.revision == "0010_steam_add_games_mode")
    sql = run_upgrade(revision, monkeypatch)
    (add,) = [s for s in sql if "ADD COLUMN" in s]
    assert "IF NOT EXISTS ADD_GAMES" in add and "DEFAULT 'NEW'" in add
    (update,) = [s for s in sql if s.startswith("UPDATE")]
    assert "SET ADD_GAMES = 'OFF'" in update and "AUTO_ADD_GAMES =" not in update.split("WHERE")[0]


def test_journal_mode_copies_without_touching_the_old_column(monkeypatch):
    revision = next(r for r in revisions() if r.revision == "0011_steam_journal_mode")
    sql = run_upgrade(revision, monkeypatch)
    (add,) = [s for s in sql if "ADD COLUMN" in s]
    assert "IF NOT EXISTS JOURNAL_MODE" in add and "DEFAULT 'NEW'" in add
    (update,) = [s for s in sql if s.startswith("UPDATE")]
    assert "SET JOURNAL_MODE = 'OFF'" in update and "ADD_JOURNAL_DAYS =" not in update.split("WHERE")[0]


def test_journal_minutes_column_is_nullable_without_backfill(monkeypatch):
    revision = next(r for r in revisions() if r.revision == "0013_journal_minutes")
    (add,) = run_upgrade(revision, monkeypatch)
    assert "ADD COLUMN IF NOT EXISTS PLAYED_MINUTES JSONB" in add and "DEFAULT" not in add and "NOT NULL" not in add


def test_steam_api_key_column_is_nullable_without_backfill(monkeypatch):
    revision = next(r for r in revisions() if r.revision == "0014_steam_user_api_key")
    (add,) = run_upgrade(revision, monkeypatch)
    assert "ADD COLUMN IF NOT EXISTS API_KEY VARCHAR" in add and "DEFAULT" not in add and "NOT NULL" not in add


def test_journal_episodes_columns_are_nullable_without_backfill(monkeypatch):
    revision = next(r for r in revisions() if r.revision == "0015_journal_episodes")
    episodes, adjustment = run_upgrade(revision, monkeypatch)
    assert "ADD COLUMN IF NOT EXISTS WATCHED_EPISODES JSONB" in episodes
    assert "ADD COLUMN IF NOT EXISTS EPISODES_ADJUSTMENT INTEGER" in adjustment
    assert all("DEFAULT" not in s and "NOT NULL" not in s for s in (episodes, adjustment))


def test_plaintext_passwords_are_cleared_then_dropped(monkeypatch):
    revision = next(r for r in revisions() if r.revision == "0016_drop_plaintext_password")
    _, clear, drop = run_upgrade(revision, monkeypatch)
    assert clear.startswith('UPDATE "USER" SET PASSWORD = NULL')
    assert drop == 'ALTER TABLE "USER" DROP COLUMN IF EXISTS PASSWORD'


def test_plaintext_passwords_stay_while_a_user_has_no_hash(monkeypatch):
    revision = next(r for r in revisions() if r.revision == "0016_drop_plaintext_password")
    connection = RecordingConnection(select_rows=[("long",)])
    with pytest.raises(RuntimeError, match="long"):
        run_upgrade(revision, monkeypatch, connection)
    assert len(connection.statements) == 1  # only the check ran


def test_notifications_only_add_tables(monkeypatch):
    from app.models.notification import NOTIFICATION_KINDS

    assert tuple(latest("NOTIFICATION_KINDS")) == NOTIFICATION_KINDS
    revision = next(r for r in revisions() if r.revision == "0017_notifications")
    sql = run_upgrade(revision, monkeypatch)
    assert all(s.startswith(("CREATE TABLE IF NOT EXISTS", "CREATE INDEX IF NOT EXISTS")) for s in sql)
    assert all("ON DELETE CASCADE" in s for s in sql if s.startswith("CREATE TABLE"))


def test_privacy_settings_keep_existing_accounts_as_they_were(monkeypatch):
    from app import models

    revision = next(r for r in revisions() if r.revision == "0024_user_privacy_settings")
    *adds, new_default = run_upgrade(revision, monkeypatch)
    assert all("ADD COLUMN IF NOT EXISTS" in s and ("NOT NULL" not in s or "DEFAULT" in s) for s in adds)
    assert "VISIBLE_TO VARCHAR NOT NULL DEFAULT 'EVERYONE'" in adds[0]
    assert new_default == "ALTER TABLE \"USER\" ALTER COLUMN VISIBLE_TO SET DEFAULT 'MUTUAL'"
    assert set(revision.module.COLUMNS) <= set(models.User.__table__.columns.keys())
