"""Add notifications and notification_settings.

Revision ID: 0017_notifications
Revises: 0016_drop_plaintext_password
Create Date: 2026-12-23

Two new tables, no change to existing rows. A user without a settings row has every kind
switched on. Run it before deploying the matching code; older code ignores both tables.
"""

from alembic import op
from sqlalchemy import text

revision = "0017_notifications"
down_revision = "0016_drop_plaintext_password"
branch_labels = None
depends_on = None

NOTIFICATION_KINDS = ("release", "season")
_KINDS = ", ".join(f"'{kind}'" for kind in NOTIFICATION_KINDS)


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(
        text(
            f"""
            CREATE TABLE IF NOT EXISTS notifications (
                id SERIAL PRIMARY KEY,
                username VARCHAR NOT NULL REFERENCES "user"(username)
                    ON UPDATE CASCADE ON DELETE CASCADE,
                entry_id INTEGER NOT NULL REFERENCES media_entries(id) ON DELETE CASCADE,
                kind VARCHAR NOT NULL,
                event_key VARCHAR NOT NULL,
                season_number INTEGER,
                event_date DATE NOT NULL,
                read BOOLEAN NOT NULL DEFAULT FALSE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT uq_notifications_user_event UNIQUE (username, event_key),
                CONSTRAINT ck_notifications_kind CHECK (kind IN ({_KINDS}))
            )
            """
        )
    )
    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_notifications_entry_id ON notifications (entry_id)"))
    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS notification_settings (
                username VARCHAR PRIMARY KEY REFERENCES "user"(username)
                    ON UPDATE CASCADE ON DELETE CASCADE,
                releases BOOLEAN NOT NULL DEFAULT TRUE,
                seasons BOOLEAN NOT NULL DEFAULT TRUE,
                checked_at TIMESTAMPTZ,
                covered_until DATE
            )
            """
        )
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0016_drop_plaintext_password`).
    conn = op.get_bind()
    conn.execute(text("DROP TABLE IF EXISTS notifications"))
    conn.execute(text("DROP TABLE IF EXISTS notification_settings"))
