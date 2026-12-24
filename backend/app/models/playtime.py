"""External playtime: linked accounts (Steam, ...) and per-game playtime per source."""

from sqlalchemy import Boolean, CheckConstraint, Column, DateTime, ForeignKey, Integer, String, UniqueConstraint, func, select
from sqlalchemy.orm import column_property

from app.core.database import Base
from app.enums import PlaytimeProvider
from app.models.media import MediaEntry

# Same rules as migrations/versions/0008_playtime_sync.py and 0009_steam_sync_settings.py.
_SOURCES = ", ".join(f"'{source.value}'" for source in PlaytimeProvider)
MIN_MINUTES_MAX = 600
# Same values for add_games (0010_steam_add_games_mode.py) and journal_mode (0011_steam_journal_mode.py).
ADD_GAMES_MODES = ("off", "new", "all")
_ADD_GAMES = ", ".join(f"'{mode}'" for mode in ADD_GAMES_MODES)


class LinkedAccount(Base):
    """A user's account at an outside playtime provider (one per provider) and its sync settings."""

    __tablename__ = "linked_accounts"
    __table_args__ = (
        UniqueConstraint("username", "provider", name="uq_linked_accounts_user_provider"),
        CheckConstraint(f"provider IN ({_SOURCES})", name="ck_linked_accounts_provider"),
        CheckConstraint(f"min_minutes BETWEEN 0 AND {MIN_MINUTES_MAX}", name="ck_linked_accounts_min_minutes"),
        CheckConstraint(f"add_games IN ({_ADD_GAMES})", name="ck_linked_accounts_add_games"),
        CheckConstraint(f"journal_mode IN ({_ADD_GAMES})", name="ck_linked_accounts_journal_mode"),
    )

    id = Column(Integer, primary_key=True)
    username = Column(
        String,
        ForeignKey("user.username", onupdate="CASCADE", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    provider = Column(String, nullable=False)
    account_id = Column(String, nullable=False)  # Steam: SteamID64.
    display_name = Column(String, nullable=True)
    # Games first played after this moment may be added to the library automatically.
    linked_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    last_synced_at = Column(DateTime(timezone=True), nullable=True)
    last_sync_error = Column(String, nullable=True)
    # The user's own Steam Web API key (plaintext), used instead of the server's; never sent to clients.
    api_key = Column(String, nullable=True)

    @property
    def has_api_key(self) -> bool:
        return bool(self.api_key)

    # Sync settings (Settings → Steam Sync).
    require_review = Column(Boolean, nullable=False, default=True, server_default="true")  # Confirm changes first.
    auto_sync = Column(Boolean, nullable=False, default=True, server_default="true")  # Sync when the app opens.
    # Legacy switch, replaced by add_games in 0010; no longer read. Drop in a later revision.
    auto_add_games = Column(Boolean, nullable=False, default=True, server_default="true")
    # 'off', 'new' (first played after connecting) or 'all' (also games played before).
    add_games = Column(String, nullable=False, default="new", server_default="new")
    update_status = Column(Boolean, nullable=False, default=True, server_default="true")  # Backlog → Playing.
    # Legacy switch, replaced by journal_mode in 0011; no longer read. Drop in a later revision.
    add_journal_days = Column(Boolean, nullable=False, default=True, server_default="true")
    # 'off', 'new' (only days played after connecting) or 'all' (also last-played days from before).
    journal_mode = Column(String, nullable=False, default="new", server_default="new")
    adopt_steam_total = Column(Boolean, nullable=False, default=True, server_default="true")  # On first match.
    min_minutes = Column(Integer, nullable=False, default=15, server_default="15")  # New play needed to add / move.


class PlaytimeSource(Base):
    """Last total playtime a source reported for one game; the next sync adds only the difference.
    entry_id is NULL for games that were declined, not found on IGDB or whose entry was deleted."""

    __tablename__ = "playtime_sources"
    __table_args__ = (
        UniqueConstraint("username", "source", "source_game_id", name="uq_playtime_sources_user_source_game"),
        UniqueConstraint("entry_id", "source", name="uq_playtime_sources_entry_source"),
        CheckConstraint(f"source IN ({_SOURCES})", name="ck_playtime_sources_source"),
        CheckConstraint("minutes >= 0", name="ck_playtime_sources_minutes"),
    )

    id = Column(Integer, primary_key=True)
    username = Column(
        String,
        ForeignKey("user.username", onupdate="CASCADE", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    entry_id = Column(Integer, ForeignKey("media_entries.id", ondelete="CASCADE"), nullable=True)
    source = Column(String, nullable=False)
    source_game_id = Column(String, nullable=False)  # Steam: app id.
    title = Column(String, nullable=True)  # Name at the source, for the ignore list.
    minutes = Column(Integer, nullable=False)
    last_played_at = Column(DateTime(timezone=True), nullable=True)
    ignored = Column(Boolean, nullable=False, default=False, server_default="false")  # Never sync this game.
    updated_at = Column(DateTime(timezone=True), nullable=True, server_default=func.now(), onupdate=func.now())


# Loaded with every entry in the same query: a sync keeps this entry's playtime up to date.
MediaEntry.playtime_synced = column_property(
    select(PlaytimeSource.id)
    .where(PlaytimeSource.entry_id == MediaEntry.id, PlaytimeSource.ignored.is_(False))
    .correlate_except(PlaytimeSource)
    .exists()
)
