"""Pure profile-stat helpers: finished counts, last activity, highlights."""

from collections import Counter
from datetime import date, datetime, timedelta, timezone
from typing import NamedTuple

from app import models, schemas
from app.enums import MediaStatus, MediaType


# Statuses that count as "finished" for all-time totals.
FINISHED_STATUSES = {
    MediaStatus.FINISHED.value,
    MediaStatus.PLAYED.value,
    MediaStatus.WATCHED.value,
    MediaStatus.READ.value,
}


def completion_year(finished_at: datetime) -> int:
    """Calendar year of a finish date. Finish dates are stored as UTC midnight."""
    if finished_at.tzinfo is None:
        return finished_at.year
    return finished_at.astimezone(timezone.utc).year


def finished_counts(entries: list[models.MediaEntry], year: int | None = None) -> schemas.FinishedCounts:
    """Finished entries. A year limits the count to completions dated in that year."""
    type_counts = Counter(
        entry.media_type
        for entry in entries
        if entry.status in FINISHED_STATUSES
        and (
            year is None
            or (
                entry.finished_at is not None
                and completion_year(entry.finished_at) == year
            )
        )
    )
    return schemas.FinishedCounts(
        total=sum(type_counts.values()),
        game=type_counts.get(MediaType.GAME.value, 0),
        dlc=type_counts.get(MediaType.DLC.value, 0),
        movie=type_counts.get(MediaType.MOVIE.value, 0),
        series=type_counts.get(MediaType.SERIES.value, 0),
        anime=type_counts.get(MediaType.ANIME.value, 0),
        book=type_counts.get(MediaType.BOOK.value, 0),
    )


def finished_counts_by_year(entries: list[models.MediaEntry]) -> dict[int, schemas.FinishedCounts]:
    """finished_counts for every year with a dated completion, newest first."""
    years = {
        completion_year(entry.finished_at)
        for entry in entries
        if entry.status in FINISHED_STATUSES and entry.finished_at is not None
    }
    return {year: finished_counts(entries, year) for year in sorted(years, reverse=True)}


def last_activity(entry: models.MediaEntry) -> date | None:
    """Latest journal day, finish date or start date of an entry."""
    days = list(entry.played_dates or [])
    days += [dt.date() for dt in (entry.finished_at, entry.started_at) if dt is not None]
    return max(days, default=None)


def journal_streaks(days: set[date], today: date) -> tuple[int, int]:
    """(current, longest) runs of consecutive journal days; the current run may end yesterday."""
    longest = run = 0
    previous: date | None = None
    for day in sorted(days):
        run = run + 1 if previous is not None and day - previous == timedelta(days=1) else 1
        longest = max(longest, run)
        previous = day

    current = 0
    cursor = today if today in days else today - timedelta(days=1)
    while cursor in days:
        current += 1
        cursor -= timedelta(days=1)
    return current, longest


def _times_watched(entry: models.MediaEntry) -> int:
    """Full watches of a finished movie/show: the first one plus rewatches; 0 if not finished."""
    if entry.status != MediaStatus.WATCHED.value:
        return 0
    return 1 + (entry.number_of_rewatches or 0)


class ReadingPace(NamedTuple):
    """Seconds per page."""

    book: int = 90
    manga: int = 15


def reading_pace(user: models.User) -> ReadingPace:
    return ReadingPace(user.book_page_seconds, user.manga_page_seconds)


def reading_minutes(entry: models.MediaEntry, pace: ReadingPace) -> int:
    """Reading time of a whole book; the genre "Manga" marks a manga."""
    is_manga = any(genre.strip().lower() == "manga" for genre in entry.genres or [])
    return round((entry.number_of_pages or 0) * (pace.manga if is_manga else pace.book) / 60)


def consumed_minutes(entries: list[models.MediaEntry], pace: ReadingPace = ReadingPace()) -> schemas.ConsumedMinutes:
    """Logged game playtime, the runtime of every finished movie, series and anime watch, and read books."""
    minutes: Counter[str] = Counter()
    for entry in entries:
        kind = entry.media_type
        if kind in (MediaType.GAME.value, MediaType.DLC.value):
            minutes["game"] += entry.playtime or 0
        elif kind == MediaType.MOVIE.value:
            minutes["movie"] += (entry.runtime or 0) * _times_watched(entry)
        elif kind in (MediaType.SERIES.value, MediaType.ANIME.value):
            minutes[kind.lower()] += (entry.total_runtime or 0) * _times_watched(entry)
        elif kind == MediaType.BOOK.value and entry.status == MediaStatus.READ.value:
            minutes["book"] += reading_minutes(entry, pace)
    return schemas.ConsumedMinutes(
        total=sum(minutes.values()),
        game=minutes["game"],
        movie=minutes["movie"],
        series=minutes["series"],
        anime=minutes["anime"],
        book=minutes["book"],
    )


def profile_highlights(
    entries: list[models.MediaEntry], joined: datetime | None, today: date, pace: ReadingPace = ReadingPace()
) -> schemas.ProfileHighlights:
    """Joined date, active journal days, streaks, game playtime and total time consumed."""
    days = {day for entry in entries for day in (entry.played_dates or [])}
    current, longest = journal_streaks(days, today)
    return schemas.ProfileHighlights(
        joined_date=joined.date() if joined else None,
        active_days=len(days),
        current_streak=current,
        longest_streak=longest,
        playtime_minutes=sum(entry.playtime or 0 for entry in entries),
        consumed=consumed_minutes(entries, pace),
    )
