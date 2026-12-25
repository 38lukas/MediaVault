"""Let media_list_items hold titles that are not in the library.

Revision ID: 0027_list_titles
Revises: 0026_reading_time
Create Date: 2026-12-25

Such a place has no entry_id but the title's catalogue id, name, type and cover. Older code never creates
one, and every existing row stays valid; newer code reads the new columns: apply this BEFORE deploying it.
"""

from alembic import op
from sqlalchemy import text

revision = "0027_list_titles"
down_revision = "0026_reading_time"
branch_labels = None
depends_on = None

TABLE = "media_list_items"


def upgrade() -> None:
    conn = op.get_bind()
    for column in ("external_id", "title", "media_type", "poster_path"):
        conn.execute(text(f"ALTER TABLE {TABLE} ADD COLUMN IF NOT EXISTS {column} VARCHAR"))
    conn.execute(text(f"ALTER TABLE {TABLE} ALTER COLUMN entry_id DROP NOT NULL"))
    conn.execute(text(f"ALTER TABLE {TABLE} DROP CONSTRAINT IF EXISTS uq_media_list_items_list_external"))
    conn.execute(text(f"ALTER TABLE {TABLE} ADD CONSTRAINT uq_media_list_items_list_external UNIQUE (list_id, external_id)"))
    conn.execute(text(f"ALTER TABLE {TABLE} DROP CONSTRAINT IF EXISTS ck_media_list_items_entry_or_title"))
    conn.execute(text(
        f"ALTER TABLE {TABLE} ADD CONSTRAINT ck_media_list_items_entry_or_title CHECK (entry_id IS NOT NULL OR "
        "(external_id IS NOT NULL AND title IS NOT NULL AND media_type IS NOT NULL))"
    ))


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0026_reading_time`); places without an entry are then lost.
    conn = op.get_bind()
    conn.execute(text(f"DELETE FROM {TABLE} WHERE entry_id IS NULL"))
    conn.execute(text(f"ALTER TABLE {TABLE} DROP CONSTRAINT IF EXISTS ck_media_list_items_entry_or_title"))
    conn.execute(text(f"ALTER TABLE {TABLE} DROP CONSTRAINT IF EXISTS uq_media_list_items_list_external"))
    conn.execute(text(f"ALTER TABLE {TABLE} ALTER COLUMN entry_id SET NOT NULL"))
    for column in ("poster_path", "media_type", "title", "external_id"):
        conn.execute(text(f"ALTER TABLE {TABLE} DROP COLUMN IF EXISTS {column}"))
