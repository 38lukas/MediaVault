"""Add user.profile_avatar_frame (animated avatar frame id).

Revision ID: 0005_profile_avatar_frame
Revises: 0004_profile_background
Create Date: 2026-11-29

Nullable with no default: existing users keep NULL, which means no frame.
"""

from alembic import op
from sqlalchemy import text

revision = "0005_profile_avatar_frame"
down_revision = "0004_profile_background"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS profile_avatar_frame VARCHAR'))


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0004_profile_background`); loses the chosen frames.
    conn = op.get_bind()
    conn.execute(text('ALTER TABLE "user" DROP COLUMN IF EXISTS profile_avatar_frame'))
