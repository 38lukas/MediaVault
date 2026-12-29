"""Add the switch for seeing one's own ratings to "user".

Revision ID: 0028_show_own_ratings
Revises: 0027_list_titles
Create Date: 2026-12-29

Only adds a column with a default, so older code keeps working and everybody keeps seeing their ratings.
Newer code reads the column with every login check: apply this BEFORE deploying it.
"""

from alembic import op
from sqlalchemy import text

revision = "0028_show_own_ratings"
down_revision = "0027_list_titles"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.get_bind().execute(
        text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS show_own_ratings BOOLEAN NOT NULL DEFAULT TRUE')
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0027_list_titles`); the choice is then lost, the ratings are not.
    op.get_bind().execute(text('ALTER TABLE "user" DROP COLUMN IF EXISTS show_own_ratings'))
