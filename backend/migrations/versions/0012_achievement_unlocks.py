"""Achievement unlocks that the data can't prove (UI easter eggs).

Revision ID: 0012_achievement_unlocks
Revises: 0011_steam_journal_mode
Create Date: 2026-11-29

- New table achievement_unlocks: one row per user and achievement id, with the unlock time.
  Only additive; no existing table or row is touched.
"""

from alembic import op
from sqlalchemy import text

revision = "0012_achievement_unlocks"
down_revision = "0011_steam_journal_mode"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS achievement_unlocks (
                id SERIAL PRIMARY KEY,
                username VARCHAR NOT NULL REFERENCES "user"(username)
                    ON UPDATE CASCADE ON DELETE CASCADE,
                achievement_id VARCHAR NOT NULL,
                unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT uq_achievement_unlocks_user_achievement UNIQUE (username, achievement_id)
            )
            """
        )
    )
    conn.execute(
        text("CREATE INDEX IF NOT EXISTS ix_achievement_unlocks_username ON achievement_unlocks (username)")
    )


def downgrade() -> None:
    # Only ever run by hand; drops the easter-egg unlocks.
    conn = op.get_bind()
    conn.execute(text("DROP TABLE IF EXISTS achievement_unlocks"))
