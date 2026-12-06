"""Own Steam Web API key per linked account.

Revision ID: 0014_steam_user_api_key
Revises: 0013_journal_minutes
Create Date: 2026-12-06

- New nullable column linked_accounts.api_key (plaintext; NULL = use the server's STEAM_API_KEY).
  Only additive; no existing row is touched.
"""

from alembic import op
from sqlalchemy import text

revision = "0014_steam_user_api_key"
down_revision = "0013_journal_minutes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE linked_accounts ADD COLUMN IF NOT EXISTS api_key VARCHAR"))


def downgrade() -> None:
    # Only ever run by hand; drops the users' own Steam API keys.
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE linked_accounts DROP COLUMN IF EXISTS api_key"))
