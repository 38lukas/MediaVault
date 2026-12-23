"""Add Steam sales to notifications and notification_settings.

Revision ID: 0018_sale_notifications
Revises: 0017_notifications
Create Date: 2026-12-23

Only adds columns and allows the kind "sale"; existing rows keep their values. Sales start
switched on, from 50 % off. Works with the previous code, which ignores the new columns.
"""

from alembic import op
from sqlalchemy import text

revision = "0018_sale_notifications"
down_revision = "0017_notifications"
branch_labels = None
depends_on = None

NOTIFICATION_KINDS = ("release", "season", "sale")


def _allow_kinds(conn, *kinds: str) -> None:
    allowed = ", ".join(f"'{kind}'" for kind in kinds)
    conn.execute(text("ALTER TABLE notifications DROP CONSTRAINT IF EXISTS ck_notifications_kind"))
    conn.execute(text(f"ALTER TABLE notifications ADD CONSTRAINT ck_notifications_kind CHECK (kind IN ({allowed}))"))


def upgrade() -> None:
    conn = op.get_bind()
    _allow_kinds(conn, *NOTIFICATION_KINDS)
    for column in ("discount_percent", "price_cents", "steam_app_id"):
        conn.execute(text(f"ALTER TABLE notifications ADD COLUMN IF NOT EXISTS {column} INTEGER"))
    conn.execute(text("ALTER TABLE notification_settings ADD COLUMN IF NOT EXISTS sales BOOLEAN NOT NULL DEFAULT TRUE"))
    conn.execute(
        text("ALTER TABLE notification_settings ADD COLUMN IF NOT EXISTS min_discount INTEGER NOT NULL DEFAULT 50")
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0017_notifications`).
    conn = op.get_bind()
    conn.execute(text("DELETE FROM notifications WHERE kind = 'sale'"))
    _allow_kinds(conn, "release", "season")
    for column in ("discount_percent", "price_cents", "steam_app_id"):
        conn.execute(text(f"ALTER TABLE notifications DROP COLUMN IF EXISTS {column}"))
    for column in ("sales", "min_discount"):
        conn.execute(text(f"ALTER TABLE notification_settings DROP COLUMN IF EXISTS {column}"))
