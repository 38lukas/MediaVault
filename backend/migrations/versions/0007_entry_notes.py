"""Add media_entries.notes (free-text personal notes / review).

Revision ID: 0007_entry_notes
Revises: 0006_entry_total_runtime
Create Date: 2026-11-29

Nullable with no default and no backfill: existing rows simply have no notes.
"""

from alembic import op
from sqlalchemy import text

revision = "0007_entry_notes"
down_revision = "0006_entry_total_runtime"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE media_entries ADD COLUMN IF NOT EXISTS notes TEXT"))
    conn.execute(
        text(
            """
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_media_entries_notes_length') THEN
                    ALTER TABLE media_entries ADD CONSTRAINT ck_media_entries_notes_length
                        CHECK (notes IS NULL OR char_length(notes) <= 5000);
                END IF;
            END $$;
            """
        )
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0006_entry_total_runtime`); deletes all notes.
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE media_entries DROP CONSTRAINT IF EXISTS ck_media_entries_notes_length"))
    conn.execute(text("ALTER TABLE media_entries DROP COLUMN IF EXISTS notes"))
