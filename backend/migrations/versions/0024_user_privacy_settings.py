"""Add privacy and display settings to "user".

Revision ID: 0024_user_privacy_settings
Revises: 0023_tmdb_refreshes
Create Date: 2026-12-24

Only adds columns that are nullable or have a default, so older code keeps working and keeps creating
accounts. Existing accounts stay visible to everyone who adds them; accounts created from now on start
with 'mutual'. Newer code reads these columns with every login check: apply this BEFORE deploying it.
"""

from alembic import op
from sqlalchemy import text

revision = "0024_user_privacy_settings"
down_revision = "0023_tmdb_refreshes"
branch_labels = None
depends_on = None

COLUMNS = {
    "visible_to": "VARCHAR NOT NULL DEFAULT 'everyone'",
    "hidden_from_others": "VARCHAR[]",
    "hidden_media_types": "VARCHAR[]",
    "fill_end_date": "BOOLEAN NOT NULL DEFAULT TRUE",
    "streaming_services": "VARCHAR[]",
    "new_entry_status": "VARCHAR NOT NULL DEFAULT 'active'",
    "title_language": "VARCHAR NOT NULL DEFAULT 'en'",
    "rating_display": "VARCHAR NOT NULL DEFAULT 'stars'",
}


def upgrade() -> None:
    conn = op.get_bind()
    for name, definition in COLUMNS.items():
        conn.execute(text(f'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS {name} {definition}'))
    # Existing rows got 'everyone' above; the new default only counts for later accounts.
    conn.execute(text("""ALTER TABLE "user" ALTER COLUMN visible_to SET DEFAULT 'mutual'"""))


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0023_tmdb_refreshes`); the choices are lost and
    # everybody is visible to everyone who adds them again.
    conn = op.get_bind()
    for name in COLUMNS:
        conn.execute(text(f'ALTER TABLE "user" DROP COLUMN IF EXISTS {name}'))
