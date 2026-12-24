"""Add deleted_entries.

Revision ID: 0025_deleted_entries
Revises: 0024_user_privacy_settings
Create Date: 2026-12-25

One new table that keeps deleted library entries for a while, so they can be restored; no change to
existing rows. Older code ignores it. Newer code writes to it with every delete: apply this BEFORE
deploying it, or nothing can be deleted.
"""

from alembic import op
from sqlalchemy import text

revision = "0025_deleted_entries"
down_revision = "0024_user_privacy_settings"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS deleted_entries (
                id SERIAL PRIMARY KEY,
                username VARCHAR NOT NULL REFERENCES "user" (username) ON UPDATE CASCADE ON DELETE CASCADE,
                entry JSONB NOT NULL,
                list_ids INTEGER[] NOT NULL,
                sync_links JSONB NOT NULL,
                deleted_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
            """
        )
    )
    conn.execute(
        text("CREATE INDEX IF NOT EXISTS ix_deleted_entries_user_time ON deleted_entries (username, deleted_at)")
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0024_user_privacy_settings`); deleted entries are then gone for good.
    op.get_bind().execute(text("DROP TABLE IF EXISTS deleted_entries"))
