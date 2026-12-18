"""Remove the legacy plain-text passwords.

Revision ID: 0016_drop_plaintext_password
Revises: 0015_journal_episodes
Create Date: 2026-12-18

- Drops user.password; logins use only user.password_hash (bcrypt).
- Stops without changing anything if a user still has no hash, because dropping the column
  would lock that user out (0001 could not hash passwords over 72 bytes).
- Deploy the matching code first: older code still reads the column.
"""

from alembic import op
from sqlalchemy import text

revision = "0016_drop_plaintext_password"
down_revision = "0015_journal_episodes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    unhashed = conn.execute(text(
        'SELECT username FROM "user" WHERE password IS NOT NULL AND password_hash IS NULL'
    )).all()
    if unhashed:
        names = ", ".join(row[0] for row in unhashed)
        raise RuntimeError(f"Users without a password_hash would be locked out; set one first: {names}")
    # DROP COLUMN only hides the values; the UPDATE rewrites the rows so vacuum can remove them.
    conn.execute(text('UPDATE "user" SET password = NULL WHERE password IS NOT NULL'))
    conn.execute(text('ALTER TABLE "user" DROP COLUMN IF EXISTS password'))


def downgrade() -> None:
    # Only ever run by hand; the column comes back empty, the plain text is gone for good.
    conn = op.get_bind()
    conn.execute(text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS password VARCHAR'))
