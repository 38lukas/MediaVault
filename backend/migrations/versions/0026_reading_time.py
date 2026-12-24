"""Add page counts to media_entries and the reading pace to "user".

Revision ID: 0026_reading_time
Revises: 0025_deleted_entries
Create Date: 2026-12-25

Only adds columns that are nullable or have a default, so older code keeps working. Newer code reads the
new "user" columns with every login check: apply this BEFORE deploying it.
"""

from alembic import op
from sqlalchemy import text

revision = "0026_reading_time"
down_revision = "0025_deleted_entries"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE media_entries ADD COLUMN IF NOT EXISTS number_of_pages INTEGER"))
    conn.execute(text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS book_page_seconds INTEGER NOT NULL DEFAULT 90'))
    conn.execute(text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS manga_page_seconds INTEGER NOT NULL DEFAULT 15'))


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0025_deleted_entries`); page counts and paces are then lost.
    conn = op.get_bind()
    conn.execute(text('ALTER TABLE "user" DROP COLUMN IF EXISTS manga_page_seconds'))
    conn.execute(text('ALTER TABLE "user" DROP COLUMN IF EXISTS book_page_seconds'))
    conn.execute(text("ALTER TABLE media_entries DROP COLUMN IF EXISTS number_of_pages"))
