"""Add media_entries.total_runtime (summed episode minutes of a show or season).

Revision ID: 0006_entry_total_runtime
Revises: 0005_profile_avatar_frame
Create Date: 2026-11-29

Nullable with no default: existing rows keep NULL until their details are fetched again.
The non-negative rule is a separate, guarded CHECK so ck_media_entries_non_negative stays untouched.
"""

from alembic import op
from sqlalchemy import text

revision = "0006_entry_total_runtime"
down_revision = "0005_profile_avatar_frame"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE media_entries ADD COLUMN IF NOT EXISTS total_runtime INTEGER"))
    conn.execute(
        text(
            """
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_media_entries_total_runtime') THEN
                    ALTER TABLE media_entries ADD CONSTRAINT ck_media_entries_total_runtime
                        CHECK (total_runtime IS NULL OR total_runtime >= 0);
                END IF;
            END $$;
            """
        )
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0005_profile_avatar_frame`); loses fetched totals.
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE media_entries DROP CONSTRAINT IF EXISTS ck_media_entries_total_runtime"))
    conn.execute(text("ALTER TABLE media_entries DROP COLUMN IF EXISTS total_runtime"))
