"""Add notifications.dismissed.

Revision ID: 0020_dismissed_notifications
Revises: 0019_streaming_titles
Create Date: 2026-12-23

One new column with a default; existing notifications stay visible. Until it exists, only the
notification routes fail. Older code ignores it.
"""

from alembic import op
from sqlalchemy import text

revision = "0020_dismissed_notifications"
down_revision = "0019_streaming_titles"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.get_bind().execute(
        text("ALTER TABLE notifications ADD COLUMN IF NOT EXISTS dismissed BOOLEAN NOT NULL DEFAULT false")
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0019_streaming_titles`); removed notifications show up again.
    op.get_bind().execute(text("ALTER TABLE notifications DROP COLUMN IF EXISTS dismissed"))
