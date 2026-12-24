"""Pydantic request/response schemas for profile stats."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.enums import MediaType
from app.schemas.media import EXTERNAL_ID_MAX_LENGTH, TEXT_MAX_LENGTH, MediaEntryResponse

FavoriteCategory = Literal["All", "Game", "Movie", "Series", "Anime", "Book"]

AchievementRarity = Literal["Bronze", "Silver", "Gold", "Platinum", "Mythic"]
AchievementCategory = Literal[
    "collection", "completion", "time", "dedication", "critic", "explorer", "secret", "hidden",
    "seasons",
]

class FinishedCounts(BaseModel):
    """All-time finished counts: total plus one count per media type."""

    total: int
    game: int
    dlc: int
    movie: int
    series: int
    anime: int
    book: int


class ConsumedMinutes(BaseModel):
    """Lifetime minutes per media type (games include DLC); books by their pages and the owner's reading pace."""

    total: int
    game: int
    movie: int
    series: int
    anime: int
    book: int


class LibraryValueResponse(BaseModel):
    cents: int  # Euro cents.
    priced: int  # Games with a price.
    games: int


class ProfileHighlights(BaseModel):
    """Small headline numbers shown under the profile name."""

    joined_date: date | None
    active_days: int  # distinct journal days
    current_streak: int  # consecutive journal days ending today or yesterday
    longest_streak: int
    playtime_minutes: int  # summed game/DLC playtime
    consumed: ConsumedMinutes


class RatingBucket(BaseModel):
    """Histogram bucket for a single rating value (1–10)."""

    rating: int = Field(ge=1, le=10)
    count: int


class AchievementTier(BaseModel):
    """One step of an achievement track. unlocked_at is known only for dated progress."""

    threshold: int
    rarity: AchievementRarity
    unlocked: bool
    unlocked_at: date | None = None


class Achievement(BaseModel):
    """An achievement track with rising tiers; texts and icons live in the frontend by kind."""

    id: str  # Unique, e.g. "streak" or "year_days_2026".
    kind: str  # Text/icon key; seasonal tracks share one kind across years.
    category: AchievementCategory
    value: int  # Current progress in the track's unit (count, hours, days, years).
    tiers: list[AchievementTier]
    secret: bool = False  # Hidden in the UI until a tier is unlocked.
    masked: bool = False  # Friend view: a secret the viewer has not found; show only its hint.
    year: int | None = None  # Seasonal tracks only.
    stars: int = 0  # Endless tracks: extra repeats past the last tier.
    star_step: int | None = None


class AchievementSummary(BaseModel):
    """Collector level from XP, plus unlock counts."""

    level: int
    points: int  # Total XP.
    xp_sources: dict[str, int]  # finished / journal / tiers / stars -> XP from each.
    level_start: int  # Points where the current level began.
    level_end: int  # Points needed for the next level.
    unlocked: int  # Unlocked tiers, seasons left out (completion).
    total: int
    # Counts below leave out seasons as well; points include them.
    stars: int
    rarity_counts: dict[str, int]


class FavoriteSlot(BaseModel):
    """One favorite slot. title is null when the slot is empty."""

    slot: int = Field(ge=0, le=4)
    title: str | None = None
    media_type: str | None = None
    external_id: str | None = None
    poster_path: str | None = None
    is_number_one: bool = False


class FavoriteGroup(BaseModel):
    """Five favorite slots for one list: every media type, or a single type."""

    category: FavoriteCategory
    slots: list[FavoriteSlot]


class FavoriteSlotUpdate(BaseModel):
    """Replace or clear one slot in a favorites list. A null title clears the slot."""

    category: FavoriteCategory
    title: str | None = Field(default=None, max_length=TEXT_MAX_LENGTH)
    media_type: MediaType | None = None
    external_id: str | None = Field(default=None, max_length=EXTERNAL_ID_MAX_LENGTH)
    poster_path: str | None = Field(default=None, max_length=TEXT_MAX_LENGTH)
    is_number_one: bool = False

    @model_validator(mode="after")
    def normalize_pick(self):
        self.title = self.title.strip() if self.title else None
        self.external_id = self.external_id.strip() if self.external_id else None
        if self.poster_path is not None:
            self.poster_path = self.poster_path.strip() or None

        if self.title is None and self.media_type is None and self.external_id is None:
            return self

        if not self.title or self.media_type is None or not self.external_id:
            raise ValueError("title, media_type, and external_id are required")
        if self.category == "All":
            return self
        if self.category == "Game":
            if self.media_type not in {MediaType.GAME, MediaType.DLC}:
                raise ValueError("That title does not match this favorites list")
            return self
        if self.media_type.value != self.category:
            raise ValueError("That title does not match this favorites list")
        return self


class ProfileStatsResponse(BaseModel):
    """Aggregated profile stats derived from the user's media_entries."""

    finished: FinishedCounts
    finished_this_year: FinishedCounts
    finished_year: int
    finished_by_year: dict[int, FinishedCounts] = {}  # Only years with a dated completion.
    rating_distribution: list[RatingBucket]
    unrated_count: int
    recent_activity: list[MediaEntryResponse]
    achievements: list[Achievement]
    achievement_summary: AchievementSummary | None  # None when hidden from the viewer.
    favorites: list[FavoriteGroup]
    highlights: ProfileHighlights
    # Entry count per stored status (e.g. {"Playing": 3}); the frontend merges them into library groups.
    status_counts: dict[str, int] = {}
    # Profile elements this user hid. A friend also gets the ones a hidden journal takes along, and their data is empty.
    hidden_sections: list[str] = []
    # Owner's animated header background id, or None for none.
    profile_background: str | None = None
    # Owner's animated avatar frame id, or None for none.
    profile_avatar_frame: str | None = None


class RecapCount(BaseModel):
    """A name (genre, studio, platform, ...) and how many titles it appears on."""

    name: str
    count: int


class RecapCountGroup(BaseModel):
    """A labelled top list, e.g. the top game genres."""

    label: str
    items: list[RecapCount]


class RecapMonth(BaseModel):
    """Activity in one month: logs (entry-days), distinct entries and finishes."""

    month: int = Field(ge=1, le=12)
    logs: int
    entries: int
    finished: int


class RecapBusiestDay(BaseModel):
    """The day with the most entries logged, with up to five of their titles."""

    date: date
    logs: int
    titles: list[str]


class RecapStreak(BaseModel):
    """Longest run of consecutive days with something logged."""

    days: int
    start: date
    end: date


class RecapHighlight(BaseModel):
    """An entry and the number of days it was logged in the year."""

    entry: MediaEntryResponse
    days: int


class RecapMoment(BaseModel):
    """An entry and the day it was logged (first or last log of the year)."""

    entry: MediaEntryResponse
    date: date


class RecapComparison(BaseModel):
    """Headline numbers of the previous year, to compare against."""

    year: int
    active_total: int
    finished_total: int
    logged_days: int
    total_logs: int


class RecapOldest(BaseModel):
    """The entry with the earliest release year logged in the year."""

    entry: MediaEntryResponse
    release_year: int


class RecapEras(BaseModel):
    """Release years of the titles logged in the year."""

    dated_count: int  # Logged titles with a known release year.
    new_count: int  # Of those, released in the recap year (or later).
    average_year: int
    oldest: RecapOldest
    decades: list[RecapCount]  # "1990s" etc., most titles first.


class RecapFriend(BaseModel):
    """A friend who logged some of the same titles in the year."""

    username: str
    shared_count: int
    titles: list[MediaEntryResponse]  # All shared titles (the user's own entries), most logged first.


class RecapGameTime(BaseModel):
    """A game and the minutes played in the year."""

    entry: MediaEntryResponse
    minutes: int


class RecapGaming(BaseModel):
    """The year's playtime from per-day journal values (finished games without them: stored playtime)."""

    minutes: int
    play_days: int  # Distinct days with any game/DLC activity.
    average_minutes_per_day: int
    top: list[RecapGameTime]


class RecapShowEpisodes(BaseModel):
    """A series or anime and the episodes watched in the year."""

    entry: MediaEntryResponse
    episodes: int


class RecapWatching(BaseModel):
    """The year's watched episodes from per-day journal values."""

    episodes: int
    watch_days: int
    average_episodes_per_day: float
    top: list[RecapShowEpisodes]


class RecapRecordDay(BaseModel):
    """The day with the most minutes played or episodes watched, with up to five of its titles."""

    date: date
    amount: int  # Minutes or episodes.
    titles: list[str]


class RecapSpan(BaseModel):
    """An entry finished in the year and how long it took, start and finish day included."""

    entry: MediaEntryResponse
    days: int
    start: date
    end: date


class RecapTempo(BaseModel):
    """The quickest and the slowest finish of the year (movies excluded)."""

    fastest: RecapSpan
    longest: RecapSpan


class RecapAchievementTier(BaseModel):
    """One achievement tier unlocked in the year."""

    id: str
    kind: str
    category: AchievementCategory
    year: int | None = None
    tier: int  # Index of the tier in its track; the frontend names tiers by index.
    threshold: int
    rarity: AchievementRarity
    unlocked_at: date


class RecapAchievements(BaseModel):
    """Achievement tiers unlocked in the year (only tiers with a known unlock day)."""

    count: int
    rarity_counts: dict[AchievementRarity, int]
    rarest: list[RecapAchievementTier]  # Up to three, rarest first.


class YearRecapResponse(BaseModel):
    """Yearly recap of one user's activity, for the slideshow page."""

    year: int
    available_years: list[int]  # Finished years with activity, plus last year; newest first.
    active_total: int
    active_by_type: FinishedCounts  # Entries with any activity in the year, per type.
    finished: FinishedCounts
    started_count: int
    logged_days: int
    total_logs: int
    months: list[RecapMonth]
    busiest_month: int | None
    months_elapsed: int
    average_finished_per_month: float
    average_active_per_month: float
    weekdays: list[int]  # Logs per weekday, Monday first.
    busiest_day: RecapBusiestDay | None
    longest_streak: RecapStreak | None
    genres: list[RecapCountGroup]
    creators: list[RecapCountGroup]
    average_rating: float | None  # 1-10 scale, entries finished in the year.
    rated_count: int
    top_rated: list[MediaEntryResponse]
    most_logged: list[RecapHighlight]
    first_log: RecapMoment | None
    last_log: RecapMoment | None
    rewatch_days: int
    # Stored playtime of games/DLC finished in the year; from 2027 on the per-day year playtime.
    playtime_minutes: int
    movie_minutes: int
    series_minutes: int = 0  # Total runtime of series finished in the year.
    anime_minutes: int = 0
    book_minutes: int = 0  # Reading time of books finished in the year.
    previous_year: RecapComparison | None = None  # Only when the previous year had activity.
    eras: RecapEras | None = None
    friends: list[RecapFriend] = []  # Own recap only; empty in friend view.
    covers: list[str] = []  # Unique cover URLs of the year's titles, most logged first; for the intro cover wall.
    # Per-day journal stats; None before 2027 (see PER_DAY_FROM_YEAR) or without data.
    gaming: RecapGaming | None = None
    watching: RecapWatching | None = None
    longest_play_day: RecapRecordDay | None = None
    biggest_episode_day: RecapRecordDay | None = None
    tempo: RecapTempo | None = None  # Needs two finishes with a start day.
    achievements: RecapAchievements | None = None  # None when nothing was unlocked in the year.


class SecretUnlockResponse(BaseModel):
    """Result of reporting an easter egg; new is false when it was already unlocked."""

    id: str
    new: bool
    rarity: AchievementRarity


StatUnit = Literal[
    "count", "decimal", "percent", "minutes", "days", "months", "years", "year", "date", "stars", "stars_exact",
    "cents",
]
# How the frontend reads the names of a table: a stored title, plain text, or a key it translates.
StatNames = Literal[
    "entry", "text", "type", "status", "year", "decade", "month", "year_month", "weekday", "rating", "gap",
    "rarity", "xp",
]


class StatFigure(BaseModel):
    """One number of the statistics page. Labels live in the frontend by key."""

    key: str
    unit: StatUnit
    value: float | None = None  # Ratings on the stored 1-10 scale; None for a plain date.
    name: str | None = None  # What the number belongs to, e.g. a genre or the titles of a day.
    entry_id: int | None = None  # Set when name is a title of the library.
    start: date | None = None
    end: date | None = None
    # Set when the number covers only part of the titles it is about.
    covered: int | None = None
    total: int | None = None


class StatColumn(BaseModel):
    key: str
    unit: StatUnit


class StatRow(BaseModel):
    name: str
    entry_id: int | None = None
    values: list[float | None]  # One per column; None where there is too little data.


class StatTable(BaseModel):
    """A ranked or ordered list, e.g. the genres with their number of titles."""

    key: str
    names: StatNames
    columns: list[StatColumn]
    rows: list[StatRow]
    size: int  # Rows before the list was cut.
    covered: int | None = None
    total: int | None = None


class StatSection(BaseModel):
    id: str
    figures: list[StatFigure]
    tables: list[StatTable]


class LibraryStatsResponse(BaseModel):
    """Every statistic of the statistics page; empty without any title of the chosen type."""

    sections: list[StatSection]
    show_library_value: bool  # The value itself comes from its own endpoint, because new prices take seconds.
