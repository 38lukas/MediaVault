"""Steam sync: replace the add-games switch by a mode (off / new / all).

Revision ID: 0010_steam_add_games_mode
Revises: 0009_steam_sync_settings
Create Date: 2026-11-29

- linked_accounts.add_games: 'off', 'new' (games first played after connecting) or 'all'
  (also games played before). Defaults to 'new', the old behaviour.
- Accounts that had auto_add_games turned off are copied over as 'off'.
- auto_add_games itself stays untouched; the app no longer reads it. Drop it in a later
  revision once add_games is verified.
"""

from alembic import op
from sqlalchemy import text

revision = "0010_steam_add_games_mode"
down_revision = "0009_steam_sync_settings"
branch_labels = None
depends_on = None

ADD_GAMES_MODES = ("off", "new", "all")
_MODE_LIST = ", ".join(f"'{mode}'" for mode in ADD_GAMES_MODES)


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE linked_accounts ADD COLUMN IF NOT EXISTS add_games VARCHAR NOT NULL DEFAULT 'new'"))
    conn.execute(
        text(
            f"""
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_linked_accounts_add_games') THEN
                    ALTER TABLE linked_accounts ADD CONSTRAINT ck_linked_accounts_add_games
                        CHECK (add_games IN ({_MODE_LIST}));
                END IF;
            END $$;
            """
        )
    )
    # Copy only; the old column keeps its values.
    conn.execute(text("UPDATE linked_accounts SET add_games = 'off' WHERE auto_add_games = FALSE AND add_games = 'new'"))


def downgrade() -> None:
    # Only ever run by hand (`alembic downgrade 0009_steam_sync_settings`); auto_add_games still holds
    # the pre-0010 choice, later changes to the mode are lost.
    conn = op.get_bind()
    conn.execute(text("ALTER TABLE linked_accounts DROP CONSTRAINT IF EXISTS ck_linked_accounts_add_games"))
    conn.execute(text("ALTER TABLE linked_accounts DROP COLUMN IF EXISTS add_games"))
