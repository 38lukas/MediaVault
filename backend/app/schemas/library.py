"""Schemas for the library check (scan, preview and apply missing details)."""

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from app.schemas.media import DB_INT_MAX, EXTERNAL_ID_MAX_LENGTH, TEXT_MAX_LENGTH, fields_over_limit, limit_message

# Max entries per preview request; each one costs 1–3 provider calls.
PREVIEW_BATCH_LIMIT = 10


class RepairFields(BaseModel):
    """Detail fields a fetch may fill. Unset fields are left alone."""

    poster_path: Optional[str] = None
    release_date: Optional[datetime] = None
    last_air_date: Optional[datetime] = None
    platforms: Optional[list[str]] = None
    franchises: Optional[list[str]] = None
    genres: Optional[list[str]] = None
    developers: Optional[list[str]] = None
    publishers: Optional[list[str]] = None
    directors: Optional[list[str]] = None
    creators: Optional[list[str]] = None
    production_companies: Optional[list[str]] = None
    runtime: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)
    total_runtime: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)
    number_of_seasons: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)
    number_of_episodes: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)
    original_title: Optional[str] = None
    season_name: Optional[str] = None
    authors: Optional[list[str]] = None
    first_publish_date: Optional[str] = None
    number_of_pages: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)


class UnpricedGame(BaseModel):
    entry_id: int
    reason: Literal["no_id", "no_steam_page", "no_price"]
    steam_app_id: Optional[int] = None  # Only for "no_price".


class LibraryScanItem(BaseModel):
    """An entry with missing details."""

    id: int
    title: str
    media_type: str
    season_number: Optional[int] = None
    season_name: Optional[str] = None
    poster_path: Optional[str] = None
    has_id: bool
    severity: Literal["missing", "incomplete", "minor"]
    missing_fields: list[str]


class RepairPreviewRequest(BaseModel):
    entry_ids: list[int] = Field(min_length=1, max_length=PREVIEW_BATCH_LIMIT)


class RepairMatch(BaseModel):
    """The title the details were taken from."""

    name: str
    year: Optional[int] = None
    external_id: str


class RepairPreviewItem(BaseModel):
    entry_id: int
    status: Literal["ok", "nothing_new", "no_match", "error"]
    matched_by: Optional[Literal["id", "name"]] = None
    match: Optional[RepairMatch] = None
    external_id: Optional[str] = None  # New id for entries that had none.
    fills: RepairFields = Field(default_factory=RepairFields)
    error: Optional[str] = None


class RepairApplyItem(BaseModel):
    entry_id: int
    external_id: Optional[str] = Field(default=None, max_length=EXTERNAL_ID_MAX_LENGTH)
    fields: RepairFields = Field(default_factory=RepairFields)

    @model_validator(mode="after")
    def check_limits(self):
        if names := fields_over_limit(self.fields):
            raise ValueError(limit_message(names))
        return self


class RepairApplyRequest(BaseModel):
    items: list[RepairApplyItem] = Field(min_length=1, max_length=2000)


class RepairSkipped(BaseModel):
    entry_id: int
    reason: Literal["not_found", "duplicate_id", "nothing_to_fill"]


class RepairApplyResponse(BaseModel):
    updated: int
    skipped: list[RepairSkipped]


class TitlePreviewItem(BaseModel):
    """What an entry would be called in the user's title language."""

    entry_id: int
    status: Literal["ok", "edited", "same", "error"]  # edited: the current name is the user's own.
    title: Optional[str] = None
    season_name: Optional[str] = None


class TitleApplyItem(BaseModel):
    entry_id: int
    title: str = Field(min_length=1, max_length=TEXT_MAX_LENGTH)
    season_name: Optional[str] = Field(default=None, max_length=TEXT_MAX_LENGTH)


class TitleApplyRequest(BaseModel):
    items: list[TitleApplyItem] = Field(min_length=1, max_length=5000)


class TitleApplyResponse(BaseModel):
    updated: int
