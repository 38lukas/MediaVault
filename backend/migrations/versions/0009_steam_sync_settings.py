"""Steam sync settings, ignore list and declined games.

Revision ID: 0009_steam_sync_settings
Revises: 0008_playtime_sync
Create Date: 2026-11-29

- linked_accounts: per-account sync settings, all with defaults (existing rows get them).
- playtime_sources: entry_id becomes nullable (declined / unmatched / deleted games keep
  their last total without an entry), plus `ignored` and the Steam `title`.
No existing data is rewritten.
"""

from alembic import op
from sqlalchemy import text

revision = "0009_steam_sync_settings"
down_revision = "0008_playtime_sync"
branch_labels = None
depends_on = None

MIN_MINUTES_MAX = 600

_ACCOUNT_COLUMNS = [
    "require_review BOOLEAN NOT NULL DEFAULT TRUE",
    "auto_sync BOOLEAN NOT NULL DEFAULT TRUE",
    "auto_add_games BOOLEAN NOT NULL DEFAULT TRUE",
    "update_status BOOLEAN NOT NULL DEFAULT TRUE",
    "add_journal_days BOOLEAN NOT NULL DEFAULT TRUE",
    "adopt_steam_total BOOLEAN NOT NULL DEFAULT TRUE",
    "min_minutes INTEGER NOT NULL DEFAULT 15",
]


def upgrade() -> None:
    conn = op.get_bind()
    for column in _ACCOUNT_COLUMNS:
        conn.execute(text(f"ALTER TABLE linked_accounts ADD COLUMN IF NOT EXISTS {column}"))
    conn.execute(
        text(
            f"""
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_linked_accounts_min_minutes') THEN
                    ALTER TABLE linked_accounts ADD CONSTRAINT ck_linked_accounts_min_minutes
                        CHECK (min_minutes BETWEEN 0 AND {MIN_MINUTES_MAX});
                END IF;
            END $$;
            """
        )
    )
    conn.execute(text("ALTER TABLE playtime_sources ALTER COLUMN entry_id DROP NOT NULL"))
    conn.execute(text("ALTER TABLE playtime_sources ADD COLUMN IF NOT EXISTS ignored BOOLEAN NOT NULL DEFAULT FALSE"))
    conn.execute(text("ALTER TABLE playtime_sources ADD COLUMN IF NOT EXISTS title VARCHAR"))


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0008_playtime_sync`); loses settings and the ignore
    # list. Rows without an entry must go before entry_id can be NOT NULL again.
    conn = op.get_bind()
    conn.execute(text("DELETE FROM playtime_sources WHERE entry_id IS NULL"))
    conn.execute(text("ALTER TABLE playtime_sources ALTER COLUMN entry_id SET NOT NULL"))
    conn.execute(text("ALTER TABLE playtime_sources DROP COLUMN IF EXISTS title"))
    conn.execute(text("ALTER TABLE playtime_sources DROP COLUMN IF EXISTS ignored"))
    conn.execute(text("ALTER TABLE linked_accounts DROP CONSTRAINT IF EXISTS ck_linked_accounts_min_minutes"))
    for column in reversed(_ACCOUNT_COLUMNS):
        conn.execute(text(f"ALTER TABLE linked_accounts DROP COLUMN IF EXISTS {column.split()[0]}"))
