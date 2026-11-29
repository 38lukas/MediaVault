"""Steam sync: replace the journal-days switch by a mode (off / new / all).

Revision ID: 0011_steam_journal_mode
Revises: 0010_steam_add_games_mode
Create Date: 2026-11-29

- linked_accounts.journal_mode: 'off', 'new' (only days played after connecting) or 'all'
  (also the last-played day from before). Defaults to 'new', the old behaviour.
- Accounts that had add_journal_days turned off are copied over as 'off'.
- add_journal_days itself stays untouched; the app no longer reads it. Drop it in a later
  revision once journal_mode is verified.
"""

from alembic import op
from sqlalchemy import text

revision = "0011_steam_journal_mode"
down_revision = "0010_steam_add_games_mode"
branch_labels = None
depends_on = None

JOURNAL_MODES = ("off", "new", "all")
_MODE_LIST = ", ".join(f"'{mode}'" for mode in JOURNAL_MODES)


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE linked_accounts ADD COLUMN IF NOT EXISTS journal_mode VARCHAR NOT NULL DEFAULT 'new'"))
    conn.execute(
        text(
            f"""
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_linked_accounts_journal_mode') THEN
                    ALTER TABLE linked_accounts ADD CONSTRAINT ck_linked_accounts_journal_mode
                        CHECK (journal_mode IN ({_MODE_LIST}));
                END IF;
            END $$;
            """
        )
    )
    # Copy only; the old column keeps its values.
    conn.execute(
        text("UPDATE linked_accounts SET journal_mode = 'off' WHERE add_journal_days = FALSE AND journal_mode = 'new'")
    )


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0010_steam_add_games_mode`); add_journal_days still
    # holds the pre-0011 choice, later changes to the mode are lost.
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE linked_accounts DROP CONSTRAINT IF EXISTS ck_linked_accounts_journal_mode"))
    conn.execute(text("ALTER TABLE linked_accounts DROP COLUMN IF EXISTS journal_mode"))
