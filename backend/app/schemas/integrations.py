"""Schemas for linked playtime accounts (Steam), their sync settings and playtime sync."""

from datetime import date, datetime, timezone
from typing import Literal, Optional

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from app.models.playtime import MIN_MINUTES_MAX
from app.schemas.media import DB_INT_MAX

MAX_APPLY_ITEMS = 500
AddGamesMode = Literal["off", "new", "all"]  # See LinkedAccount.add_games.
JournalMode = Literal["off", "new", "all"]  # See LinkedAccount.journal_mode.


class SteamSyncSettings(BaseModel):
    require_review: bool = True
    auto_sync: bool = True
    add_games: AddGamesMode = "new"
    update_status: bool = True
    journal_mode: JournalMode = "new"
    adopt_steam_total: bool = True
    min_minutes: int = Field(default=15, ge=0, le=MIN_MINUTES_MAX)


class SteamSyncSettingsUpdate(BaseModel):
    """Only the settings that changed."""

    require_review: Optional[bool] = None
    auto_sync: Optional[bool] = None
    add_games: Optional[AddGamesMode] = None
    update_status: Optional[bool] = None
    journal_mode: Optional[JournalMode] = None
    adopt_steam_total: Optional[bool] = None
    min_minutes: Optional[int] = Field(default=None, ge=0, le=MIN_MINUTES_MAX)
    # Own Steam Web API key; unlike the others, an explicit null (or "") removes it.
    api_key: Optional[str] = Field(default=None, max_length=200)


class LinkedAccountResponse(SteamSyncSettings):
    has_api_key: bool = False  # The key itself is never returned.
    provider: str
    account_id: str
    display_name: Optional[str] = None
    linked_at: datetime
    last_synced_at: Optional[datetime] = None
    last_sync_error: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class SteamLinkRequest(BaseModel):
    profile: str = Field(min_length=1, max_length=200)  # Profile URL, SteamID64 or custom URL name.


class SyncGameSnapshot(BaseModel):
    """A game as Steam reported it during the sync; sent back unchanged to apply a review."""

    source_game_id: str = Field(min_length=1, max_length=32)
    title: str = Field(max_length=300)
    minutes: int = Field(ge=0, le=DB_INT_MAX)
    last_played_at: Optional[AwareDatetime] = Field(
        default=None, ge=datetime(1970, 1, 1, tzinfo=timezone.utc), lt=datetime(9999, 1, 1, tzinfo=timezone.utc)
    )
    igdb_id: Optional[int] = Field(default=None, ge=1, le=DB_INT_MAX)


class SyncChangeResponse(SyncGameSnapshot):
    kind: Literal["new_game", "playtime", "unmatched"]
    entry_id: Optional[int] = None
    entry_title: Optional[str] = None
    poster_path: Optional[str] = None
    playtime_before: int
    playtime_after: int
    status_before: Optional[str] = None
    status_after: Optional[str] = None
    journal_day: Optional[date] = None
    session_day: Optional[date] = None  # Day the gained minutes are added to.
    session_minutes: int = 0
    first_match: bool


class SyncCounts(BaseModel):
    updated: int
    created: int
    linked: int
    skipped: int
    ignored: int
    journal_days: int  # Journal days added.
    status_changes: int
    unmatched: list[str]


class PlaytimeSyncResponse(BaseModel):
    applied: bool  # False: review is on and `changes` wait for a decision.
    changes: list[SyncChangeResponse]
    result: SyncCounts
    synced_at: datetime


class SyncApplyItem(SyncGameSnapshot):
    decision: Literal["apply", "skip", "ignore"]


class SyncApplyRequest(BaseModel):
    items: list[SyncApplyItem] = Field(max_length=MAX_APPLY_ITEMS)
    utc_offset_minutes: int = Field(default=0, ge=-840, le=840)  # Minutes east of UTC, for the local day.


class IgnoredGameResponse(BaseModel):
    source_game_id: str
    title: Optional[str] = None
    entry_id: Optional[int] = None
    minutes: int
