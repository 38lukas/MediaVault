"""Pydantic request/response schemas for media entries."""

from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.enums import ALLOWED_STATUSES, MediaStatus, MediaType

NOTES_MAX_LENGTH = 5000  # Matches ck_media_entries_notes_length.
DB_INT_MAX = 2_147_483_647  # Largest value an INTEGER column holds; bigger ones would be a 500.


class MediaEntryBase(BaseModel):
    """Base schema for media entries, shared by input and output models."""

    title: str
    media_type: MediaType
    status: MediaStatus
    playtime: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)  # Minutes; non-negative if set.
    release_date: Optional[datetime] = None
    platforms: Optional[list[str]] = None
    franchises: Optional[list[str]] = None
    genres: Optional[list[str]] = None
    developers: Optional[list[str]] = None
    publishers: Optional[list[str]] = None
    directors: Optional[list[str]] = None
    creators: Optional[list[str]] = None
    production_companies: Optional[list[str]] = None
    runtime: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)  # Movie minutes.
    total_runtime: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)  # Series/anime: summed episode minutes.
    last_air_date: Optional[datetime] = None
    number_of_seasons: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)
    number_of_episodes: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)
    original_title: Optional[str] = None
    season_number: Optional[int] = Field(default=None, ge=1, le=DB_INT_MAX)  # Null = entry covers the whole show.
    season_name: Optional[str] = None
    authors: Optional[list[str]] = None
    first_publish_date: Optional[str] = None
    platform_played_on: Optional[str] = None
    external_id: str
    poster_path: Optional[str] = None
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    rating: Optional[int] = Field(default=None, ge=1, le=10)  # Null (or 0 on input) = unrated; else 1–10.
    played_dates: Optional[list[date]] = None  # Journal days, stored sorted and unique.
    rewatch_dates: Optional[list[date]] = None  # Journal days marked as a rewatch; subset of played_dates.
    played_minutes: Optional[dict[date, int]] = None  # Games/DLC: minutes per journal day.
    watched_episodes: Optional[dict[date, int]] = None  # Series/anime: episodes per journal day.
    episodes_adjustment: Optional[int] = None  # Series/anime: manual correction of the watched total.
    number_of_rewatches: Optional[int] = Field(default=None, ge=0, le=DB_INT_MAX)  # Replays/rewatches; not for books.
    is_favorite: bool = False  # Heart toggle in the media modal.
    hide_season_name: bool = False  # Eye toggle: show only the show title, not "Show: Season".
    notes: Optional[str] = Field(default=None, max_length=NOTES_MAX_LENGTH)  # Private notes / review.

    @field_validator("rating", mode="before")
    @classmethod
    def zero_rating_is_unrated(cls, value: object) -> object:
        """A rating of 0 means "no rating" and is stored as null."""
        return None if value == 0 and not isinstance(value, bool) else value

    @field_validator("notes", mode="before")
    @classmethod
    def blank_notes_are_none(cls, value: object) -> object:
        """Trim notes; empty or whitespace-only notes are stored as null."""
        if isinstance(value, str):
            return value.strip() or None
        return value

    @model_validator(mode="after")
    def validate_status_for_media_type(self):
        """Validate that the status is allowed for the given media type."""
        allowed = ALLOWED_STATUSES.get(self.media_type, set())
        if self.status not in allowed:
            allowed_names = ", ".join([s.value for s in allowed])
            raise ValueError(
                f"The status '{self.status.value}' is not allowed for the type '{self.media_type.value}'. "
                f"Allowed statuses: {allowed_names}"
            )
        if self.playtime is not None and self.media_type not in {MediaType.GAME, MediaType.DLC}:
            raise ValueError(
                f"Playtime is only allowed for games and DLCs, but the current media type is '{self.media_type.value}'."
            )
        if self.number_of_rewatches is not None and self.media_type not in {
            MediaType.GAME,
            MediaType.DLC,
            MediaType.MOVIE,
            MediaType.SERIES,
            MediaType.ANIME,
        }:
            raise ValueError(
                f"Rewatches and replays are not allowed for books, but the current media type is '{self.media_type.value}'."
            )
        # Start / finish days always count as journal days.
        days = set(self.played_dates or [])
        if self.started_at is not None:
            days.add(self.started_at.date())
        if self.finished_at is not None:
            days.add(self.finished_at.date())
        self.played_dates = sorted(days) if days else None
        if self.rewatch_dates:
            played = set(self.played_dates or [])
            rewatch = sorted({day for day in self.rewatch_dates if day in played})
            self.rewatch_dates = rewatch or None
        if self.played_minutes:
            if self.media_type not in {MediaType.GAME, MediaType.DLC}:
                raise ValueError(
                    "Playtime per journal day is only allowed for games and DLCs, "
                    f"but the current media type is '{self.media_type.value}'."
                )
            played = set(self.played_dates or [])
            minutes = {day: value for day, value in self.played_minutes.items() if day in played}
            if any(not 1 <= value <= 1440 for value in minutes.values()):
                raise ValueError("Playtime per journal day must be between 1 and 1440 minutes.")
            self.played_minutes = dict(sorted(minutes.items())) or None
        if (self.watched_episodes or self.episodes_adjustment) and self.media_type not in {
            MediaType.SERIES,
            MediaType.ANIME,
        }:
            raise ValueError(
                "Watched episodes are only allowed for series and anime, "
                f"but the current media type is '{self.media_type.value}'."
            )
        if self.watched_episodes:
            played = set(self.played_dates or [])
            episodes = {day: value for day, value in self.watched_episodes.items() if day in played}
            if any(not 1 <= value <= 10000 for value in episodes.values()):
                raise ValueError("Episodes per journal day must be between 1 and 10000.")
            self.watched_episodes = dict(sorted(episodes.items())) or None
        if self.episodes_adjustment is not None and not -100000 <= self.episodes_adjustment <= 100000:
            raise ValueError("The episode correction must be between -100000 and 100000.")
        return self


class MediaEntryCreate(MediaEntryBase):
    """Schema for creating a new media entry (used in POST requests)."""

    pass


class MediaEntryUpdate(MediaEntryBase):
    """Schema for PUT: the entry's updated_at as the client loaded it. When set and the entry
    changed since (e.g. by a Steam sync), the update is refused instead of overwriting it."""

    expected_updated_at: Optional[datetime] = None


class MediaEntryResponse(MediaEntryBase):
    """Schema for the response of the API (used in GET requests)."""

    id: int
    username: str
    created_at: Optional[datetime] = None  # Null for entries older than this field.
    updated_at: Optional[datetime] = None

    # Configuration to allow Pydantic to read data directly from SQLAlchemy models
    model_config = ConfigDict(from_attributes=True)
