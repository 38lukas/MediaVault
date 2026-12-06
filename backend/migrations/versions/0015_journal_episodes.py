"""Episodes watched per journal day for series and anime.

Revision ID: 0015_journal_episodes
Revises: 0014_steam_user_api_key
Create Date: 2026-12-06

- New nullable column media_entries.watched_episodes (JSONB, journal day "YYYY-MM-DD" -> episodes).
- New nullable column media_entries.episodes_adjustment (INTEGER, manual correction of the
  watched total; may be negative, NULL = 0).
  Only additive; no existing row is touched.
"""

from alembic import op
from sqlalchemy import text

revision = "0015_journal_episodes"
down_revision = "0014_steam_user_api_key"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE media_entries ADD COLUMN IF NOT EXISTS watched_episodes JSONB"))
    conn.execute(text("ALTER TABLE media_entries ADD COLUMN IF NOT EXISTS episodes_adjustment INTEGER"))


def downgrade() -> None:
    # Only ever run by hand; drops the per-day episodes and the manual correction.
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE media_entries DROP COLUMN IF EXISTS watched_episodes"))
    conn.execute(text("ALTER TABLE media_entries DROP COLUMN IF EXISTS episodes_adjustment"))
