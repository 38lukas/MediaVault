"""Add game_prices.

Revision ID: 0021_game_prices
Revises: 0020_dismissed_notifications
Create Date: 2026-12-23

One new table that only caches public Steam prices; no change to existing rows. Until it exists,
only the library value on the profile is missing. Older code ignores it.
"""

from alembic import op
from sqlalchemy import text

revision = "0021_game_prices"
down_revision = "0020_dismissed_notifications"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.get_bind().execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS game_prices (
                igdb_id INTEGER PRIMARY KEY,
                cents INTEGER,
                checked_at TIMESTAMPTZ NOT NULL
            )
            """
        )
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0020_dismissed_notifications`).
    op.get_bind().execute(text("DROP TABLE IF EXISTS game_prices"))
