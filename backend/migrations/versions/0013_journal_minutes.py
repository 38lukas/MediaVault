"""Playtime per journal day for games and DLCs.

Revision ID: 0013_journal_minutes
Revises: 0012_achievement_unlocks
Create Date: 2026-12-06

- New nullable column media_entries.played_minutes (JSONB, journal day "YYYY-MM-DD" -> minutes).
  Only additive; no existing row is touched.
"""

from alembic import op
from sqlalchemy import text

revision = "0013_journal_minutes"
down_revision = "0012_achievement_unlocks"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE media_entries ADD COLUMN IF NOT EXISTS played_minutes JSONB"))


def downgrade() -> None:
    # Only ever run by hand; drops the per-day playtime.
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE media_entries DROP COLUMN IF EXISTS played_minutes"))
