"""Add game_prices.steam_app_id.

Revision ID: 0022_game_price_steam_app
Revises: 0021_game_prices
Create Date: 2026-12-23

One new column in a cache table; rows without a value are simply looked up again. Until it exists,
only the library value and the list of games without a price fail. Older code ignores it.
"""

from alembic import op
from sqlalchemy import text

revision = "0022_game_price_steam_app"
down_revision = "0021_game_prices"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.get_bind().execute(text("ALTER TABLE game_prices ADD COLUMN IF NOT EXISTS steam_app_id INTEGER"))


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0021_game_prices`).
    op.get_bind().execute(text("ALTER TABLE game_prices DROP COLUMN IF EXISTS steam_app_id"))
