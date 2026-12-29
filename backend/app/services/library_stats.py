"""Pure helpers for the statistics page: every number that can be derived from a user's stored data.

Definitions shared by all sections:
- Every entry is a title, so each season with its own entry counts on its own.
- Finished, consumed minutes, streaks and release years come from the helpers the profile and the recap use.
- A journal day is a day in played_dates; a log is one title on one journal day.
- A number without any data behind it is left out instead of shown as 0.
"""

from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date
from statistics import mean, median
from typing import Callable, Iterable, NamedTuple

from app import models, schemas
from app.enums import MediaStatus, MediaType
from app.schemas import StatColumn, StatFigure, StatRow, StatSection, StatTable
from app.services.profile_stats import FINISHED_STATUSES, ReadingPace, consumed_minutes, finished_counts, journal_streaks
from app.services.year_recap import (
    GAME_TYPES,
    SHOW_TYPES,
    day_values,
    display_title,
    longest_streak,
    record_day,
    release_year,
    title_key,
    to_day,
)

TYPE_ORDER = [t.value for t in (
    MediaType.GAME, MediaType.DLC, MediaType.MOVIE, MediaType.SERIES, MediaType.ANIME, MediaType.BOOK,
)]
TYPE_FILTERS = {"Game/DLC": GAME_TYPES}  # Every other filter is a media type of its own.
ACTIVE = {MediaStatus.PLAYING.value, MediaStatus.WATCHING.value, MediaStatus.READING.value}
QUEUE = {MediaStatus.BACKLOG.value, MediaStatus.WATCHLIST.value}
WISHLIST, DROPPED, SHELVED = MediaStatus.WISHLIST.value, MediaStatus.DROPPED.value, MediaStatus.SHELVED.value
MIN_RATED = 3  # A group's average rating needs this many rated titles.
ROW_LIMIT = 50
TITLE_LIMIT = 10  # Lists of single titles.


@dataclass
class Title:
    """An entry with everything the sections read from it more than once."""

    entry: models.MediaEntry
    name: str
    minutes: int
    finished: bool
    start: date | None
    finish: date | None  # Only for finished titles; a dropped one can carry an end date too.
    added: date | None
    days: list[date]
    release: int | None
    rating: int | None

    @property
    def kind(self) -> str:
        return self.entry.media_type

    @property
    def status(self) -> str:
        return self.entry.status

    @property
    def begun(self) -> bool:
        return self.status not in QUEUE and self.status != WISHLIST


class ListSize(NamedTuple):
    name: str
    entry_ids: list[int | None]  # None: a title that is not in the library.


@dataclass
class Extras:
    """Data from outside the entries. What belongs to no media type stays None while a type filter is set."""

    joined: date | None = None
    lists: list[ListSize] | None = None
    showcase: int | None = None  # Filled slots in the profile's favorites lists.
    prices: dict[int, int] | None = None  # Entry id -> regular Steam price in cents.
    achievements: schemas.AchievementSummary | None = None
    pace: ReadingPace = ReadingPace()


def read_title(entry: models.MediaEntry, pace: ReadingPace = ReadingPace()) -> Title:
    finished = entry.status in FINISHED_STATUSES
    return Title(
        entry=entry,
        name=display_title(entry),
        minutes=consumed_minutes([entry], pace).total,
        finished=finished,
        start=to_day(entry.started_at) if entry.started_at else None,
        finish=to_day(entry.finished_at) if finished and entry.finished_at else None,
        added=to_day(entry.created_at) if entry.created_at else None,
        days=sorted(set(entry.played_dates or [])),
        release=release_year(entry),
        rating=entry.rating or None,  # A stored 0 counts as unrated, like on the profile.
    )


def of_type(entries: list[models.MediaEntry], media_type: str) -> list[models.MediaEntry]:
    if media_type == "All":
        return entries
    kinds = TYPE_FILTERS.get(media_type, {media_type})
    return [entry for entry in entries if entry.media_type in kinds]


# --- Building blocks ------------------------------------------------------------------


def percent(part: float, whole: float) -> float | None:
    return round(100 * part / whole, 1) if whole else None


def average(values: Iterable[float], digits: int = 2) -> float | None:
    numbers = list(values)
    return round(mean(numbers), digits) if numbers else None


def middle(values: Iterable[float]) -> float | None:
    numbers = list(values)
    return median(numbers) if numbers else None


def figure(key: str, value: float | None, unit: str = "count", title: Title | None = None, **details) -> StatFigure | None:
    if value is None:
        return None
    if title is not None:
        details |= {"name": title.name, "entry_id": title.entry.id}
    return StatFigure(key=key, value=value, unit=unit, **details)


def day_figure(key: str, day: date | None) -> StatFigure | None:
    return StatFigure(key=key, unit="date", start=day) if day else None


def part_of(covered: int, total: int) -> dict[str, int]:
    """Coverage note, only where something is missing."""
    return {"covered": covered, "total": total} if covered < total else {}


def table(
    key: str, names: str, columns: list[tuple[str, str]], rows: list[StatRow], limit: int = ROW_LIMIT, **coverage
) -> StatTable | None:
    """A table without its empty columns; None without rows or without any column."""
    used = [i for i in range(len(columns)) if any(row.values[i] is not None for row in rows)]
    if not used:
        return None
    return StatTable(
        key=key,
        names=names,
        columns=[StatColumn(key=columns[i][0], unit=columns[i][1]) for i in used],
        rows=[
            StatRow(name=row.name, entry_id=row.entry_id, values=[row.values[i] for i in used]) for row in rows[:limit]
        ],
        size=len(rows),
        **coverage,
    )


def section(section_id: str, figures: list[StatFigure | None], tables: list[StatTable | None]) -> StatSection:
    return StatSection(id=section_id, figures=[f for f in figures if f], tables=[t for t in tables if t])


def ranked(
    key: str, column: str, unit: str, pairs: Iterable[tuple[Title, float]], lowest: bool = False, **coverage
) -> StatTable | None:
    """Single titles by value, highest (or lowest) first; ties by name."""
    order = sorted(pairs, key=lambda p: (p[1] if lowest else -p[1], p[0].name.lower()))
    rows = [StatRow(name=t.name, entry_id=t.entry.id, values=[value]) for t, value in order]
    return table(key, "entry", [(column, unit)], rows, TITLE_LIMIT, **coverage)


def rating_of(titles: list[Title], at_least: int = 1) -> float | None:
    rated = [t.rating for t in titles if t.rating]
    # Precise enough that the page rounds it to the same star value as the profile.
    return average(rated, 4) if len(rated) >= at_least else None


def group_by(titles: list[Title], names_of: Callable[[Title], Iterable[str | None]]) -> dict[str, list[Title]]:
    """Titles per name. Spellings that differ only in case are one name; a title counts once per name."""
    shown: dict[str, str] = {}
    groups: dict[str, list[Title]] = defaultdict(list)
    for title in titles:
        for name in dict.fromkeys(n.strip() for n in names_of(title) if n and n.strip()):
            group = groups[shown.setdefault(name.casefold(), name)]
            if not group or group[-1] is not title:
                group.append(title)
    return groups


GROUP_COLUMNS = [("count", "count"), ("finished", "count"), ("minutes", "minutes"), ("rating", "stars")]


def group_rows(groups: dict[str, list[Title]]) -> list[StatRow]:
    """Titles, finished titles, consumed time (None when nothing has any) and average rating per group."""
    return [
        StatRow(
            name=name,
            values=[
                len(titles),
                sum(t.finished for t in titles),
                sum(t.minutes for t in titles) or None,
                rating_of(titles, MIN_RATED),
            ],
        )
        for name, titles in groups.items()
    ]


def name_table(key: str, titles: list[Title], names_of: Callable[[Title], Iterable[str | None]]) -> StatTable | None:
    """Names (genres, studios, ...) by number of titles; coverage counts the titles that have any."""
    groups = group_by(titles, names_of)
    rows = sorted(group_rows(groups), key=lambda row: (-row.values[0], row.name.lower()))
    covered = len({id(t) for group in groups.values() for t in group})
    return table(key, "text", GROUP_COLUMNS, rows, **part_of(covered, len(titles)))


def count_rows(counts: Counter, names: Iterable) -> list[StatRow]:
    """Counts with their share, in the given order; names without a count are left out."""
    total = sum(counts.values())
    return [StatRow(name=str(n), values=[counts[n], percent(counts[n], total)]) for n in names if counts[n]]


COUNT_SHARE = [("count", "count"), ("share", "percent")]


def by_type(titles: list[Title]) -> dict[str, list[Title]]:
    groups = {kind: [t for t in titles if t.kind == kind] for kind in TYPE_ORDER}
    return {kind: group for kind, group in groups.items() if group}


def type_table(
    key: str, titles: list[Title], columns: list[tuple[str, str]], values: Callable[[list[Title]], list[float | None]]
) -> StatTable | None:
    """One row per media type; None with a single type, where the figures say the same."""
    groups = by_type(titles)
    if len(groups) < 2:
        return None
    return table(key, "type", columns, [StatRow(name=kind, values=values(group)) for kind, group in groups.items()])


# --- Sections -------------------------------------------------------------------------


def overview(titles: list[Title], extras: Extras, today: date) -> StatSection:
    begun = [t for t in titles if t.begun]
    finished = [t for t in titles if t.finished]
    dropped = sum(t.status == DROPPED for t in titles)
    dated = [t.finish for t in finished if t.finish]
    first = min((day for day in dated if day <= today), default=None)
    months = (today.year - first.year) * 12 + today.month - first.month + 1 if first else 0
    unified = {**dict.fromkeys(ACTIVE, "Active"), **dict.fromkeys(QUEUE, "Queue")}
    unified |= dict.fromkeys(FINISHED_STATUSES - {MediaStatus.PLAYED.value}, "Finished")
    statuses = Counter(unified.get(t.status, t.status) for t in titles)

    years: dict[int, list[int]] = defaultdict(lambda: [0, 0, 0, 0])
    for t in titles:
        for column, day in enumerate((t.added, t.start, t.finish)):
            if day:
                years[day.year][column] += 1
        if t.finish:
            years[t.finish.year][3] += t.minutes
    return section(
        "overview",
        [
            figure("titles", len(titles)),
            figure("begun", len(begun)),
            figure("finished", len(finished)),
            figure("finished_this_year", finished_counts([t.entry for t in titles], today.year).total),
            figure("in_progress_count", sum(t.status in ACTIVE for t in titles)),
            figure("completion_rate", percent(len(finished), len(begun)), "percent"),
            figure("drop_rate", percent(dropped, len(begun)), "percent"),
            figure("finished_per_month", round(len(dated) / months, 1) if months else None, "decimal",
                   **part_of(len(dated), len(finished))),
            day_figure("joined", extras.joined),
            figure("member_days", (today - extras.joined).days + 1 if extras.joined else None, "days"),
        ],
        [
            type_table("by_type", titles, COUNT_SHARE, lambda g: [len(g), percent(len(g), len(titles))]),
            table("by_status", "status", COUNT_SHARE, count_rows(
                statuses, ["Active", "Finished", "Played", SHELVED, DROPPED, "Queue", WISHLIST])),
            type_table(
                "rates_by_type", begun,
                [("begun", "count"), ("completion_rate", "percent"), ("drop_rate", "percent")],
                lambda g: [
                    len(g), percent(sum(t.finished for t in g), len(g)),
                    percent(sum(t.status == DROPPED for t in g), len(g)),
                ],
            ),
            table(
                "by_year", "year",
                [("added", "count"), ("started", "count"), ("finished_in_year", "count"), ("minutes", "minutes")],
                [StatRow(name=str(year), values=[*row[:3], row[3] or None])
                 for year, row in sorted(years.items(), reverse=True)],
            ),
        ],
    )


def ratings(titles: list[Title]) -> StatSection:
    rated = [t for t in titles if t.rating]
    counts = Counter(t.rating for t in rated)
    genres = {
        name: value
        for name, group in group_by(rated, lambda t: t.entry.genres or []).items()
        if (value := rating_of(group, MIN_RATED)) is not None
    }
    best = min(genres, key=lambda n: (-genres[n], n.lower()), default=None)
    worst = min(genres, key=lambda n: (genres[n], n.lower()), default=None)
    differ = len(set(genres.values())) > 1  # Otherwise no genre is the most generous or the strictest.
    columns = [("rating", "stars"), ("rated", "count")]

    def averages(groups: dict[str, list[Title]]) -> list[StatRow]:
        return [
            StatRow(name=name, values=[rating_of(group, MIN_RATED), sum(1 for t in group if t.rating)])
            for name, group in groups.items()
            if rating_of(group, MIN_RATED) is not None
        ]

    years: dict[str, list[Title]] = defaultdict(list)
    for t in rated:
        if t.finish:
            years[str(t.finish.year)].append(t)
    return section(
        "ratings",
        [
            figure("rated", len(rated)),
            figure("unrated", len(titles) - len(rated)),
            figure("unrated_share", percent(len(titles) - len(rated), len(titles)), "percent"),
            figure("rating_average", rating_of(rated), "stars"),
            figure("rating_median", middle(t.rating for t in rated), "stars_exact"),
            figure("rating_mode", min(counts, key=lambda r: (-counts[r], -r), default=None), "stars"),
            figure("rating_dropped", rating_of([t for t in rated if t.status == DROPPED], MIN_RATED), "stars"),
            figure("genre_best", genres[best], "stars", name=best) if differ else None,
            figure("genre_worst", genres[worst], "stars", name=worst) if differ else None,
        ],
        [
            table("rating_distribution", "rating", COUNT_SHARE, count_rows(counts, range(10, 0, -1))),
            type_table(
                "rating_by_type", titles,
                [("rating", "stars"), ("rating_median", "stars_exact"), ("rated", "count"), ("unrated_share", "percent")],
                lambda g: [
                    rating_of(g), middle(t.rating for t in g if t.rating), sum(1 for t in g if t.rating),
                    percent(sum(1 for t in g if not t.rating), len(g)),
                ],
            ) if rated else None,
            table("rating_by_genre", "text", columns, sorted(
                averages(group_by(rated, lambda t: t.entry.genres or [])), key=lambda r: (-r.values[0], r.name.lower()))),
            table("rating_by_decade", "decade", columns, sorted(
                averages(group_by(rated, lambda t: [str(t.release // 10 * 10)] if t.release else [])),
                key=lambda r: int(r.name), reverse=True)),
            table("rating_by_year", "year", columns, sorted(averages(years), key=lambda r: r.name, reverse=True)),
        ],
    )


def times(titles: list[Title]) -> StatSection:
    # Titles that could have a time: books, films and shows count once they are finished.
    timable = [t for t in titles if t.finished or (t.begun and t.kind in GAME_TYPES)]
    timed = [t for t in titles if t.minutes]
    total = sum(t.minutes for t in timed)
    movies = [t.entry.runtime for t in titles if t.kind == MediaType.MOVIE.value and t.entry.runtime]
    episodes = [
        (t.entry.total_runtime, t.entry.number_of_episodes)
        for t in titles
        if t.kind in SHOW_TYPES and t.entry.total_runtime and t.entry.number_of_episodes
    ]
    repeats = 0
    for t in timed:
        if t.kind not in GAME_TYPES:  # A game's playtime already includes its replays.
            times_watched = 1 + (t.entry.number_of_rewatches or 0)
            repeats += t.minutes - t.minutes // times_watched
    coverage = part_of(sum(bool(t.minutes) for t in timable), len(timable))
    return section(
        "time",
        [
            figure("minutes", total or None, "minutes", **coverage),
            figure("time_days", round(total / 1440, 1) if total else None, "days"),
            figure("time_average", average((t.minutes for t in timed), 0), "minutes"),
            figure("time_median", middle(t.minutes for t in timed), "minutes"),
            figure("time_repeats", repeats or None, "minutes"),
            figure("movie_length", average(movies, 0), "minutes"),
            figure("episode_length",
                   round(sum(m for m, _ in episodes) / sum(n for _, n in episodes)) if episodes else None, "minutes"),
        ],
        [
            type_table(
                "time_by_type", timed,
                [("minutes", "minutes"), ("share", "percent"), ("time_average", "minutes")],
                lambda g: [
                    sum(t.minutes for t in g), percent(sum(t.minutes for t in g), total),
                    average((t.minutes for t in g), 0),
                ],
            ),
            ranked("time_longest", "minutes", "minutes", ((t, t.minutes) for t in timed)),
            ranked("time_shortest", "minutes", "minutes", ((t, t.minutes) for t in timed if t.finished), lowest=True),
        ],
    )


def longest_gap(days: list[date]) -> tuple[int, date, date] | None:
    """Longest gap between two neighbouring days (sorted): days apart, last day before, first day after."""
    gaps = [((b - a).days, a, b) for a, b in zip(days, days[1:])]
    return max(gaps, key=lambda gap: gap[0], default=None)


def journal(titles: list[Title], today: date) -> StatSection:
    logged = [t for t in titles if t.days]
    per_day = Counter(day for t in logged for day in t.days)
    days = sorted(per_day)
    logs = sum(per_day.values())
    current, longest = journal_streaks(set(days), today)
    streak = longest_streak(set(days))
    pause = longest_gap(days)
    busiest = min(per_day, key=lambda d: (-per_day[d], d), default=None)
    past = [day for day in days if day <= today]

    minutes = [(t.entry, day_values(t.entry.played_minutes)) for t in titles if t.kind in GAME_TYPES]
    episodes = [(t.entry, day_values(t.entry.watched_episodes)) for t in titles if t.kind in SHOW_TYPES]
    sessions = [amount for _, values in minutes for amount in values.values()]
    episode_logs = [amount for _, values in episodes for amount in values.values()]
    game_logs = sum(len(t.days) for t in titles if t.kind in GAME_TYPES)
    show_logs = sum(len(t.days) for t in titles if t.kind in SHOW_TYPES)
    longest_session = max(
        ((amount, t, day) for t in titles if t.kind in GAME_TYPES
         for day, amount in day_values(t.entry.played_minutes).items()),
        key=lambda s: (s[0], -s[2].toordinal(), -(s[1].entry.id or 0)), default=None,
    )
    play_record, episode_record = record_day(minutes), record_day(episodes)

    def grouped(key_of: Callable[[date], object]) -> dict[object, list[int]]:
        """[journal days, logs] per weekday, month or year."""
        rows: dict[object, list[int]] = defaultdict(lambda: [0, 0])
        for day, count in per_day.items():
            row = rows[key_of(day)]
            row[0] += 1
            row[1] += count
        return rows

    columns = [("days", "count"), ("logs", "count")]
    months = sorted(grouped(lambda d: f"{d:%Y-%m}").items(), key=lambda pair: (-pair[1][1], pair[0]))

    def ordered(key_of: Callable[[date], int], reverse: bool = False) -> list[StatRow]:
        return [StatRow(name=str(k), values=list(v)) for k, v in sorted(grouped(key_of).items(), reverse=reverse)]

    return section(
        "journal",
        [
            figure("journal_days", len(days) or None),
            figure("logs", logs or None),
            figure("journal_share", percent(len(past), (today - past[0]).days + 1) if past else None, "percent"),
            figure("logs_per_day", round(logs / len(days), 1) if days else None, "decimal"),
            figure("days_per_title", round(logs / len(logged), 1) if logged else None, "decimal"),
            day_figure("journal_first", days[0] if days else None),
            day_figure("journal_last", days[-1] if days else None),
            figure("streak_current", current if days else None, "days"),
            figure("streak_longest", longest or None, "days", start=streak.start if streak else None,
                   end=streak.end if streak else None),
            # Two neighbouring days have no day without a log between them.
            figure("journal_pause", pause[0] - 1, "days", start=pause[1], end=pause[2]) if pause and pause[0] > 1 else None,
            figure("busiest_day", per_day[busiest], start=busiest) if busiest else None,
            figure("tracked_minutes", sum(sessions) or None, "minutes", **part_of(len(sessions), game_logs)),
            figure("session_average", average(sessions, 0), "minutes", **part_of(len(sessions), game_logs)),
            figure("session_longest", longest_session[0], "minutes", title=longest_session[1],
                   start=longest_session[2]) if longest_session else None,
            figure("play_day_record", play_record.amount, "minutes", start=play_record.date,
                   name=", ".join(play_record.titles)) if play_record else None,
            figure("tracked_episodes", sum(episode_logs) or None, **part_of(len(episode_logs), show_logs)),
            figure("episodes_per_day",
                   round(sum(episode_logs) / len({day for _, values in episodes for day in values}), 1)
                   if episode_logs else None, "decimal", **part_of(len(episode_logs), show_logs)),
            figure("episode_day_record", episode_record.amount, start=episode_record.date,
                   name=", ".join(episode_record.titles)) if episode_record else None,
        ],
        [
            table("journal_by_weekday", "weekday", columns, ordered(lambda d: d.weekday())),
            table("journal_by_month", "month", columns, ordered(lambda d: d.month)),
            table("journal_by_year", "year", columns, ordered(lambda d: d.year, reverse=True)),
            table("journal_top_months", "year_month", columns,
                  [StatRow(name=str(k), values=list(v)) for k, v in months], 12),
            ranked("most_logged", "days", "count", ((t, len(t.days)) for t in logged)),
        ],
    )


def pace(titles: list[Title], today: date) -> StatSection:
    # Movies are a single sitting, so they would drown everything else (same rule as the recap).
    finished = [t for t in titles if t.finished and t.kind != MediaType.MOVIE.value]
    spans = [(t, (t.finish - t.start).days + 1) for t in finished if t.start and t.finish and t.start <= t.finish]
    open_since = [(t, (today - t.start).days) for t in titles if t.status in ACTIVE and t.start and t.start <= today]
    # Titles entered after the fact were not waiting for their start.
    waits = [(t, (t.start - t.added).days) for t in titles if t.start and t.added and t.added <= t.start]
    begun = sum(t.start is not None for t in titles)
    breaks = [(t, gap[0]) for t in titles if (gap := longest_gap(t.days)) and gap[0] > 1]
    active = sum(t.status in ACTIVE for t in titles)
    coverage = part_of(len(spans), len(finished))
    return section(
        "pace",
        [
            figure("span_average", average((days for _, days in spans), 1), "days", **coverage),
            figure("span_median", middle(days for _, days in spans), "days", **coverage),
            figure("same_day", sum(days == 1 for _, days in spans) if spans else None, **coverage),
            figure("wait_average", average((days for _, days in waits), 1), "days", **part_of(len(waits), begun)),
            figure("wait_median", middle(days for _, days in waits), "days", **part_of(len(waits), begun)),
        ],
        [
            ranked("span_fastest", "span", "days", spans, lowest=True, **coverage),
            ranked("span_slowest", "span", "days", spans, **coverage),
            ranked("in_progress", "since", "days", open_since, **part_of(len(open_since), active)),
            ranked("longest_breaks", "break", "days", breaks),
            ranked("longest_waits", "wait", "days", ((t, days) for t, days in waits if days), **part_of(len(waits), begun)),
        ],
    )


def credits(titles: list[Title]) -> StatSection:
    """Genres and the people and companies behind the titles, plus series and platforms."""
    def only(kinds: set[str]) -> list[Title]:
        return [t for t in titles if t.kind in kinds]

    games, movies, shows = only(GAME_TYPES), only({MediaType.MOVIE.value}), only(SHOW_TYPES)
    books = only({MediaType.BOOK.value})
    return section(
        "credits",
        [],
        [
            name_table("genres", titles, lambda t: t.entry.genres or []),
            name_table("franchises", titles, lambda t: t.entry.franchises or []),
            # The platform is known once a game was played.
            name_table("platforms", [t for t in games if t.begun], lambda t: [t.entry.platform_played_on]),
            name_table("developers", games, lambda t: t.entry.developers or []),
            name_table("publishers", games + books, lambda t: t.entry.publishers or []),
            name_table("studios", movies + shows, lambda t: t.entry.production_companies or []),
            name_table("directors", movies, lambda t: t.entry.directors or []),
            name_table("creators", shows, lambda t: t.entry.creators or []),
            name_table("authors", books, lambda t: t.entry.authors or []),
        ],
    )


def releases(titles: list[Title], today: date) -> StatSection:
    dated = [t for t in titles if t.release]
    ages = [t.finish.year - t.release for t in dated if t.finish and t.finish.year >= t.release]
    coverage = part_of(len(dated), len(titles))
    finished = sum(t.finished for t in titles)
    decades = group_by(dated, lambda t: [str(t.release // 10 * 10)])
    years = group_by(dated, lambda t: [str(t.release)])
    out = [t for t in dated if t.release <= today.year]
    return section(
        "releases",
        [
            figure("release_average", average((t.release for t in dated), 0), "year", **coverage),
            figure("release_median", middle(t.release for t in dated), "year", **coverage),
            figure("release_this_year", sum(t.release == today.year for t in dated) if dated else None),
            figure("unreleased", sum(
                t.entry.release_date is not None and to_day(t.entry.release_date) > today for t in titles) if dated else None),
            figure("age_at_finish", average(ages, 1), "years", **part_of(len(ages), finished)),
            figure("finished_fresh", ages.count(0) if ages else None, **part_of(len(ages), finished)),
        ],
        [
            table("decades", "decade", GROUP_COLUMNS, sorted(group_rows(decades), key=lambda r: int(r.name), reverse=True),
                  **coverage),
            table("release_years", "year", GROUP_COLUMNS,
                  sorted(group_rows(years), key=lambda r: (-r.values[0], -int(r.name))), **coverage),
            ranked("release_oldest", "release", "year", ((t, t.release) for t in out), lowest=True, **coverage),
            ranked("release_newest", "release", "year", ((t, t.release) for t in out), **coverage),
        ],
    )


def watched_episodes(entry: models.MediaEntry) -> int:
    """Episodes watched so far, like the media dialog: all of a watched show, else journal plus correction."""
    total = entry.number_of_episodes
    if entry.status == MediaStatus.WATCHED.value and total:
        return total
    watched = max(0, sum(day_values(entry.watched_episodes).values()) + (entry.episodes_adjustment or 0))
    return min(watched, total) if total else watched


def shows_and_repeats(titles: list[Title]) -> StatSection:
    shows = [t for t in titles if t.kind in SHOW_TYPES]
    seasons = [t for t in shows if t.entry.season_number is not None]
    seen = [(t, watched_episodes(t.entry)) for t in shows]
    done = [t for t in shows if t.finished]
    counted = [t for t in done if t.entry.season_number is not None or t.entry.number_of_seasons]
    lengths = [(t, t.entry.number_of_episodes) for t in shows if t.entry.number_of_episodes]
    repeatable = [t for t in titles if t.kind != MediaType.BOOK.value]
    repeats = [(t, t.entry.number_of_rewatches) for t in repeatable if t.entry.number_of_rewatches]
    begun = sum(t.begun for t in repeatable)
    repeat_days = sum(len(set(t.entry.rewatch_dates or [])) for t in titles)
    return section(
        "shows",
        [
            figure("shows", len({title_key(t.entry.external_id) or t.entry.external_id for t in shows}) or None),
            figure("season_entries", len(seasons) if shows else None),
            figure("episodes_watched", sum(n for _, n in seen) if shows else None),
            figure("seasons_finished",
                   sum(1 if t.entry.season_number is not None else t.entry.number_of_seasons for t in counted)
                   if done else None, **part_of(len(counted), len(done))),
            figure("episodes_average", average((n for _, n in lengths), 1), "decimal", **part_of(len(lengths), len(shows))),
            figure("repeats", sum(n for _, n in repeats) if repeatable else None),
            figure("repeated_titles", len(repeats) if repeatable else None),
            figure("repeated_share", percent(len(repeats), begun), "percent"),
            figure("repeat_days", repeat_days or None),
        ],
        [
            ranked("most_episodes", "episodes", "count", ((t, n) for t, n in seen if n)),
            ranked("most_repeated", "repeats", "count", repeats),
        ],
    )


def planned(titles: list[Title], today: date) -> StatSection:
    queue = [t for t in titles if t.status in QUEUE]
    wishes = [t for t in titles if t.status == WISHLIST]

    def length(t: Title) -> int:
        return (t.entry.runtime if t.kind == MediaType.MOVIE.value else t.entry.total_runtime) or 0

    screen = [t for t in queue if t.kind == MediaType.MOVIE.value or t.kind in SHOW_TYPES]
    timed = [t for t in screen if length(t)]
    waiting = [(t, (today - t.added).days) for t in queue if t.added and t.added <= today]
    last_year = sum(1 for t in titles if t.finish and 0 <= (today - t.finish).days < 365)
    coverage = part_of(len(waiting), len(queue))
    return section(
        "planned",
        [
            figure("queue", len(queue)),
            figure("wishlist", len(wishes)),
            figure("queue_share", percent(len(queue), len(titles)), "percent"),
            # Only films and shows have a known length.
            figure("queue_minutes", sum(length(t) for t in timed) or None, "minutes", **part_of(len(timed), len(queue))),
            figure("queue_months", round(len(queue) / (last_year / 12), 1) if last_year and queue else None, "months"),
            figure("queue_wait", average((days for _, days in waiting), 0), "days", **coverage),
        ],
        [
            type_table("queue_by_type", queue + wishes, [("queue", "count"), ("wishlist", "count"), ("queue_minutes", "minutes")],
                       lambda g: [
                           sum(t.status in QUEUE for t in g), sum(t.status == WISHLIST for t in g),
                           sum(length(t) for t in g if t.status in QUEUE and t.kind not in GAME_TYPES) or None,
                       ]),
            ranked("queue_oldest", "since", "days", waiting, **coverage),
        ],
    )


def collection(titles: list[Title], extras: Extras) -> StatSection:
    lists = extras.lists
    ids = {t.entry.id for t in titles}
    listed = {entry_id for item in lists or [] for entry_id in item.entry_ids} & ids
    hearts = sum(bool(t.entry.is_favorite) for t in titles)
    notes = [len(t.entry.notes) for t in titles if t.entry.notes]
    prices = extras.prices or {}
    every_type = extras.showcase is not None
    return section(
        "collection",
        [
            figure("lists", len(lists)) if lists is not None and every_type else None,
            figure("listed_titles", len(listed)) if lists is not None else None,
            figure("listed_share", percent(len(listed), len(titles)), "percent") if lists is not None else None,
            figure("favorites", hearts),
            figure("favorites_share", percent(hearts, len(titles)), "percent"),
            figure("showcase", extras.showcase),
            figure("notes", len(notes)),
            figure("notes_length", average(notes, 0)),
        ],
        [
            table("list_sizes", "text", [("count", "count")], [
                StatRow(name=item.name, values=[len(item.entry_ids)])
                for item in sorted(lists, key=lambda item: (-len(item.entry_ids), item.name.lower()))
            ]) if lists and every_type else None,
            ranked("priciest", "price", "cents", ((t, prices[t.entry.id]) for t in titles if prices.get(t.entry.id))),
        ],
    )


def achievement_section(summary: schemas.AchievementSummary) -> StatSection:
    return section(
        "achievements",
        [
            figure("level", summary.level),
            figure("xp", summary.points),
            figure("xp_missing", summary.level_end - summary.points),
            figure("tiers_unlocked", summary.unlocked),
            figure("tiers_total", summary.total),
            figure("tiers_share", percent(summary.unlocked, summary.total), "percent"),
            figure("bonus_stars", summary.stars),
        ],
        [
            table("xp_sources", "xp", [("xp", "count"), ("share", "percent")], [
                StatRow(name=name, values=[points, percent(points, summary.points)])
                for name, points in summary.xp_sources.items()
            ]),
            table("rarities", "rarity", [("tiers", "count")], [
                StatRow(name=name, values=[count]) for name, count in summary.rarity_counts.items()
            ]),
        ],
    )


def gaps(titles: list[Title]) -> StatSection:
    """What is missing, each out of the titles that could have it."""
    def kinds(*wanted: Iterable[str]) -> Callable[[Title], bool]:
        allowed = set().union(*wanted)
        return lambda t: t.kind in allowed

    screen = kinds({MediaType.MOVIE.value}, SHOW_TYPES)
    checks: list[tuple[str, Callable[[Title], bool], Callable[[Title], object]]] = [
        ("rating", lambda t: t.finished, lambda t: t.rating),
        ("start", lambda t: t.begun, lambda t: t.start),
        ("finish", lambda t: t.finished, lambda t: t.finish),
        ("journal", lambda t: t.begun, lambda t: t.days),
        ("added", lambda t: True, lambda t: t.added),
        ("cover", lambda t: True, lambda t: t.entry.poster_path),
        ("genres", lambda t: True, lambda t: t.entry.genres),
        ("release", lambda t: True, lambda t: t.release),
        ("playtime", lambda t: t.kind in GAME_TYPES and t.begun, lambda t: t.entry.playtime),
        ("platform", lambda t: t.kind in GAME_TYPES and t.begun, lambda t: (t.entry.platform_played_on or "").strip()),
        ("runtime", screen,
         lambda t: t.entry.runtime if t.kind == MediaType.MOVIE.value else t.entry.total_runtime),
        ("pages", lambda t: t.kind == MediaType.BOOK.value and t.finished, lambda t: t.entry.number_of_pages),
    ]
    rows = []
    for name, applies, value in checks:
        relevant = [t for t in titles if applies(t)]
        missing = sum(1 for t in relevant if not value(t))
        if relevant:
            rows.append(StatRow(name=name, values=[missing, len(relevant), percent(missing, len(relevant))]))
    return section("gaps", [], [
        table("gaps", "gap", [("missing", "count"), ("relevant", "count"), ("share", "percent")], rows),
    ])


# --- Friend view ----------------------------------------------------------------------

# What a friend does not see for each profile section the owner hid: keys of sections, figures, tables,
# columns and rows of the gaps table. The profile shows the streaks, the hours and the library value beside the avatar.
# The names come from privacy.hidden_parts(); a hidden journal is also taken out of the entries themselves.
HIDDEN_WITH: dict[str, set[str]] = {
    "avatar": {"joined", "member_days", "streak_current", "streak_longest", "time", "minutes", "priciest"},
    "rating": {"ratings", "rating"},
    "achievements": {"achievements"},
    "finished_all_time": {
        "finished", "completion_rate", "drop_rate", "rates_by_type", "finished_per_month", "seasons_finished",
        "finish", "queue_months",
    },
    "finished_year": {"finished_this_year", "finished_in_year", "finished_per_month", "finished_fresh", "queue_months"},
    "favorites": {"favorites", "favorites_share", "showcase"},
    "recent_activity": {"journal", "in_progress", "longest_breaks", "repeat_days", "started"},
    "replay": {"by_year", "pace", "journal", "rating_by_year"},  # Stored id of the recap.
    "statuses": {"by_status", "in_progress_count", "begun", "completion_rate", "drop_rate", "rates_by_type", "planned"},
    "journal": {"journal", "repeat_days", "longest_breaks"},
    "lists": {"lists", "listed_titles", "listed_share", "list_sizes"},
    "library_value": {"priciest"},
}


def for_friend(sections: list[StatSection], hidden: Iterable[str]) -> list[StatSection]:
    """The sections a friend may see: without anything about private notes or in a hidden profile section."""
    return without(sections, {"notes", "notes_length"}.union(*(HIDDEN_WITH.get(name, set()) for name in hidden)))


def without(sections: list[StatSection], banned: set[str]) -> list[StatSection]:
    """The sections without these keys of sections, figures, tables, columns and rows of the gaps table."""
    visible = []
    for part in sections:
        if part.id in banned:
            continue
        tables = []
        for item in part.tables:
            if item.key in banned:
                continue
            rows = [r for r in item.rows if item.names != "gap" or r.name not in banned]
            # Removed columns turn into empty ones, which table() drops.
            keep = [column.key not in banned for column in item.columns]
            rows = [
                StatRow(name=r.name, entry_id=r.entry_id, values=[v if k else None for v, k in zip(r.values, keep)])
                for r in rows
            ]
            cut = table(item.key, item.names, [(c.key, c.unit) for c in item.columns], rows,
                        covered=item.covered, total=item.total)
            if cut:
                tables.append(cut.model_copy(update={"size": item.size - len(item.rows) + len(rows)}))
        figures = [f for f in part.figures if f.key not in banned]
        if figures or tables:
            visible.append(StatSection(id=part.id, figures=figures, tables=tables))
    return visible


def build(entries: list[models.MediaEntry], extras: Extras, today: date) -> list[StatSection]:
    """Every section of the page, without the ones that have nothing to show; empty without entries."""
    if not entries:
        return []
    titles = [read_title(entry, extras.pace) for entry in entries]
    sections = [
        overview(titles, extras, today),
        ratings(titles),
        times(titles),
        journal(titles, today),
        pace(titles, today),
        credits(titles),
        releases(titles, today),
        shows_and_repeats(titles),
        planned(titles, today),
        collection(titles, extras),
        *([achievement_section(extras.achievements)] if extras.achievements else []),
        gaps(titles),
    ]
    return [part for part in sections if part.figures or part.tables]
