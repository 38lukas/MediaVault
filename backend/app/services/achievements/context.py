"""Shared building blocks: rarities, the data the tracks read, and small date/name helpers."""

import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import date, datetime, timezone
from typing import Callable, NamedTuple

from app import models
from app.enums import MediaType
from app.services.profile_stats import FINISHED_STATUSES

B, S, G, P, M = "Bronze", "Silver", "Gold", "Platinum", "Mythic"

# Media types that count for "every type" achievements (DLC belongs to games).
CORE_TYPES = (
    MediaType.GAME.value,
    MediaType.MOVIE.value,
    MediaType.SERIES.value,
    MediaType.ANIME.value,
    MediaType.BOOK.value,
)
GAME_TYPES = {MediaType.GAME.value, MediaType.DLC.value}


class Progress(NamedTuple):
    """Current value of a track. dates[k-1], when known, is the day the value first reached k."""

    value: int
    dates: list[date] | None = None


@dataclass
class AchievementContext:
    """Everything the tracks read: the profile owner's entries and easter eggs found in the app."""

    entries: list[models.MediaEntry]
    today: date
    ui_unlocks: dict[str, date] = field(default_factory=dict)  # UI easter eggs -> unlock day
    # Derived once; filled in __post_init__.
    finished: list[models.MediaEntry] = field(default_factory=list)
    journal: dict[date, set[str]] = field(default_factory=dict)  # day -> media types logged

    def __post_init__(self) -> None:
        self.finished = [e for e in self.entries if e.status in FINISHED_STATUSES]
        journal: dict[date, set[str]] = defaultdict(set)
        for entry in self.entries:
            for day in entry.played_dates or []:
                journal[day].add(entry.media_type)
        self.journal = dict(journal)


@dataclass(frozen=True)
class Track:
    id: str
    category: str
    tiers: tuple[tuple[int, str], ...]
    metric: Callable[[AchievementContext], Progress]
    secret: bool = False
    star_step: int | None = None


def to_day(value: datetime) -> date:
    if value.tzinfo is None:
        return value.date()
    return value.astimezone(timezone.utc).date()


def dated(days: list[date | None]) -> Progress:
    """Count of dated events; milestone dates only when every event has a date."""
    if any(day is None for day in days):
        return Progress(len(days))
    return Progress(len(days), sorted(days))  # type: ignore[arg-type]


def first_match(days) -> Progress:
    """1 with the earliest matching day, or 0."""
    earliest = min(days, default=None)
    return Progress(1, [earliest]) if earliest else Progress(0)


def created_day(entry: models.MediaEntry) -> date | None:
    return to_day(entry.created_at) if entry.created_at else None


def finished_day(entry: models.MediaEntry) -> date | None:
    return to_day(entry.finished_at) if entry.finished_at else None


def release_year(entry: models.MediaEntry) -> int | None:
    """Release year from the release date, or the first 4-digit year in a book's publish date."""
    if entry.release_date is not None:
        return entry.release_date.year
    match = re.search(r"\b(\d{4})\b", entry.first_publish_date or "")
    return int(match.group(1)) if match else None


def names(values) -> set[str]:
    return {value.strip().casefold() for value in values or [] if value and value.strip()}


def has_genre(entry: models.MediaEntry, words: tuple[str, ...]) -> bool:
    return any(word in genre for genre in names(entry.genres) for word in words)


HORROR = ("horror",)
ROMANCE = ("romance", "romanze", "liebes")


def max_group(groups: Counter) -> Progress:
    return Progress(max(groups.values(), default=0))
