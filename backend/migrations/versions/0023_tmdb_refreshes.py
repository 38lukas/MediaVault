"""Add tmdb_refreshes.

Revision ID: 0023_tmdb_refreshes
Revises: 0022_game_price_steam_app
Create Date: 2026-12-23

One new table that remembers when an entry's TMDB details were last refreshed; no change to existing
rows. Until it exists, only the refresh in the background fails. Older code ignores it.
"""

from alembic import op
from sqlalchemy import text

revision = "0023_tmdb_refreshes"
down_revision = "0022_game_price_steam_app"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.get_bind().execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS tmdb_refreshes (
                entry_id INTEGER PRIMARY KEY REFERENCES media_entries (id) ON DELETE CASCADE,
                checked_at TIMESTAMPTZ NOT NULL,
                details JSONB NOT NULL
            )
            """
        )
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0022_game_price_steam_app`).
    op.get_bind().execute(text("DROP TABLE IF EXISTS tmdb_refreshes"))
