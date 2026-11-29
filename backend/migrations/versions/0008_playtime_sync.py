"""Add linked_accounts and playtime_sources (Steam playtime sync).

Revision ID: 0008_playtime_sync
Revises: 0007_entry_notes
Create Date: 2026-11-29

Two new tables, no change to existing rows. playtime_sources stores the last total a
source reported per entry, so a sync only adds the difference to media_entries.playtime.
A future desktop tracker adds a provider value in a later revision.
"""

from alembic import op
from sqlalchemy import text

revision = "0008_playtime_sync"
down_revision = "0007_entry_notes"
branch_labels = None
depends_on = None

PROVIDERS = ("steam",)
_PROVIDER_LIST = ", ".join(f"'{p}'" for p in PROVIDERS)


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(
        text(
            f"""
            CREATE TABLE IF NOT EXISTS linked_accounts (
                id SERIAL PRIMARY KEY,
                username VARCHAR NOT NULL REFERENCES "user"(username)
                    ON UPDATE CASCADE ON DELETE CASCADE,
                provider VARCHAR NOT NULL,
                account_id VARCHAR NOT NULL,
                display_name VARCHAR,
                linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                last_synced_at TIMESTAMPTZ,
                last_sync_error VARCHAR,
                CONSTRAINT uq_linked_accounts_user_provider UNIQUE (username, provider),
                CONSTRAINT ck_linked_accounts_provider CHECK (provider IN ({_PROVIDER_LIST}))
            )
            """
        )
    )
    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_linked_accounts_username ON linked_accounts (username)"))
    conn.execute(
        text(
            f"""
            CREATE TABLE IF NOT EXISTS playtime_sources (
                id SERIAL PRIMARY KEY,
                username VARCHAR NOT NULL REFERENCES "user"(username)
                    ON UPDATE CASCADE ON DELETE CASCADE,
                entry_id INTEGER NOT NULL REFERENCES media_entries(id) ON DELETE CASCADE,
                source VARCHAR NOT NULL,
                source_game_id VARCHAR NOT NULL,
                minutes INTEGER NOT NULL,
                last_played_at TIMESTAMPTZ,
                updated_at TIMESTAMPTZ DEFAULT NOW(),
                CONSTRAINT uq_playtime_sources_user_source_game UNIQUE (username, source, source_game_id),
                CONSTRAINT uq_playtime_sources_entry_source UNIQUE (entry_id, source),
                CONSTRAINT ck_playtime_sources_source CHECK (source IN ({_PROVIDER_LIST})),
                CONSTRAINT ck_playtime_sources_minutes CHECK (minutes >= 0)
            )
            """
        )
    )
    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_playtime_sources_username ON playtime_sources (username)"))


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0007_entry_notes`). Entry playtime stays;
    # only the links and sync anchors are lost.
    conn = op.get_bind()
    conn.execute(text("DROP TABLE IF EXISTS playtime_sources"))
    conn.execute(text("DROP TABLE IF EXISTS linked_accounts"))
