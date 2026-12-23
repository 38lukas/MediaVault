"""Add streaming_titles.

Revision ID: 0019_streaming_titles
Revises: 0018_sale_notifications
Create Date: 2026-12-23

One new table that only caches public TMDB data; no change to existing rows. Until it exists,
only the streaming routes fail. Older code ignores it.
"""

from alembic import op
from sqlalchemy import text

revision = "0019_streaming_titles"
down_revision = "0018_sale_notifications"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.get_bind().execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS streaming_titles (
                key VARCHAR PRIMARY KEY,
                services JSONB NOT NULL,
                rentable BOOLEAN NOT NULL,
                link VARCHAR,
                checked_at TIMESTAMPTZ NOT NULL
            )
            """
        )
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0018_sale_notifications`).
    op.get_bind().execute(text("DROP TABLE IF EXISTS streaming_titles"))
