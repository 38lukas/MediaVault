"""Add user.profile_background (animated profile header background id).

Revision ID: 0004_profile_background
Revises: 0003_entry_rules
Create Date: 2026-11-29

Nullable with no default: existing users keep NULL, which means no background.
"""

from alembic import op
from sqlalchemy import text

revision = "0004_profile_background"
down_revision = "0003_entry_rules"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS profile_background VARCHAR'))


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0003_entry_rules`); loses the chosen backgrounds.
    conn = op.get_bind()
    conn.execute(text('ALTER TABLE "user" DROP COLUMN IF EXISTS profile_background'))
