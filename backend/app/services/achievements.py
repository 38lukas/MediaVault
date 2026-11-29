"""Profile achievements: tiered tracks computed from a user's library (nothing is stored).

A track (e.g. "hours_total") has rising tiers, each with a rarity. Some tracks are endless:
past the last tier every further `star_step` adds a star. Seasonal tracks repeat every year,
so there is always something new to collect. Unlocked tiers and stars give points; points
give the collector level.
"""

import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from typing import Callable, NamedTuple

from app import models, schemas
from app.enums import MediaStatus, MediaType
from app.services.profile_stats import FINISHED_STATUSES, completion_year, consumed_minutes

B, S, G, P, M = "Bronze", "Silver", "Gold", "Platinum", "Mythic"

RARITY_POINTS = {B: 10, S: 25, G: 50, P: 100, M: 250}
STAR_POINTS = 100

# Media types that count for "every type" achievements (DLC belongs to games).
CORE_TYPES = (
    MediaType.GAME.value,
    MediaType.MOVIE.value,
    MediaType.SERIES.value,
    MediaType.ANIME.value,
    MediaType.BOOK.value,
)
GAME_TYPES = {MediaType.GAME.value, MediaType.DLC.value}
WATCH_TYPES = {MediaType.SERIES.value, MediaType.ANIME.value}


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


# --- helpers ----------------------------------------------------------------------------


def _day(value: datetime) -> date:
    if value.tzinfo is None:
        return value.date()
    return value.astimezone(timezone.utc).date()


def _dated(days: list[date | None]) -> Progress:
    """Count of dated events; milestone dates only when every event has a date."""
    if any(day is None for day in days):
        return Progress(len(days))
    return Progress(len(days), sorted(days))  # type: ignore[arg-type]


def _first(days) -> Progress:
    """1 with the earliest matching day, or 0."""
    earliest = min(days, default=None)
    return Progress(1, [earliest]) if earliest else Progress(0)


def _created(entry: models.MediaEntry) -> date | None:
    return _day(entry.created_at) if entry.created_at else None


def _finished_day(entry: models.MediaEntry) -> date | None:
    return _day(entry.finished_at) if entry.finished_at else None


def release_year(entry: models.MediaEntry) -> int | None:
    """Release year from the release date, or the first 4-digit year in a book's publish date."""
    if entry.release_date is not None:
        return entry.release_date.year
    match = re.search(r"\b(\d{4})\b", entry.first_publish_date or "")
    return int(match.group(1)) if match else None


def _names(values) -> set[str]:
    return {value.strip().casefold() for value in values or [] if value and value.strip()}


def _has_genre(entry: models.MediaEntry, words: tuple[str, ...]) -> bool:
    return any(word in genre for genre in _names(entry.genres) for word in words)


HORROR = ("horror",)
ROMANCE = ("romance", "romanze", "liebes")


def _max_group(groups: Counter) -> Progress:
    return Progress(max(groups.values(), default=0))


# --- metrics ----------------------------------------------------------------------------


def _logged(media_type: str) -> Callable[[AchievementContext], Progress]:
    return lambda ctx: _dated([_created(e) for e in ctx.entries if e.media_type == media_type])


def _finished_total(ctx: AchievementContext) -> Progress:
    return _dated([_finished_day(e) for e in ctx.finished])


def _all_rounder(ctx: AchievementContext) -> Progress:
    counts = Counter(e.media_type for e in ctx.finished)
    return Progress(min(counts.get(kind, 0) for kind in CORE_TYPES))


def _hours(*kinds: str) -> Callable[[AchievementContext], Progress]:
    def metric(ctx: AchievementContext) -> Progress:
        minutes = consumed_minutes(ctx.entries)
        return Progress(sum(getattr(minutes, kind) for kind in kinds) // 60)

    return metric


def _single_game(ctx: AchievementContext) -> Progress:
    return Progress(max((e.playtime or 0 for e in ctx.entries if e.media_type in GAME_TYPES), default=0) // 60)


def _long_show(ctx: AchievementContext) -> Progress:
    return Progress(
        max(
            (
                e.number_of_episodes or 0
                for e in ctx.entries
                if e.media_type in WATCH_TYPES and e.status == MediaStatus.WATCHED.value
            ),
            default=0,
        )
    )


def _streak(ctx: AchievementContext) -> Progress:
    """Longest run of consecutive journal days; dates[k-1] = day a run first reached k days."""
    dates: list[date] = []
    run = 0
    previous: date | None = None
    for day in sorted(ctx.journal):
        run = run + 1 if previous is not None and day - previous == timedelta(days=1) else 1
        if run > len(dates):
            dates.append(day)
        previous = day
    return Progress(len(dates), dates)


def _journal_days(ctx: AchievementContext) -> Progress:
    return Progress(len(ctx.journal), sorted(ctx.journal))


def _devotion(ctx: AchievementContext) -> Progress:
    return Progress(max((len(set(e.played_dates or [])) for e in ctx.entries), default=0))


def _busy_day(ctx: AchievementContext) -> Progress:
    per_day: Counter[date] = Counter()
    for entry in ctx.entries:
        per_day.update(set(entry.played_dates or []))
    return _max_group(per_day)


def _media_mix(ctx: AchievementContext) -> Progress:
    return Progress(max((len(kinds) for kinds in ctx.journal.values()), default=0))


def _rated(ctx: AchievementContext, *values: int) -> list[models.MediaEntry]:
    return [e for e in ctx.entries if e.rating and (not values or e.rating in values)]


def _full_scale(ctx: AchievementContext) -> Progress:
    return Progress(len({e.rating for e in _rated(ctx) if 1 <= e.rating <= 10}))


def _genres(ctx: AchievementContext) -> Progress:
    return Progress(len(set().union(*(_names(e.genres) for e in ctx.entries))))


def _decades(ctx: AchievementContext) -> Progress:
    return Progress(len({year // 10 for e in ctx.entries if (year := release_year(e))}))


def _classics(ctx: AchievementContext) -> Progress:
    """Age in years of the oldest finished title."""
    years = [year for e in ctx.finished if (year := release_year(e)) and year <= ctx.today.year]
    return Progress(ctx.today.year - min(years) if years else 0)


def _fresh(ctx: AchievementContext) -> Progress:
    return _dated(
        [
            _finished_day(e)
            for e in ctx.finished
            if e.finished_at and release_year(e) == completion_year(e.finished_at)
        ]
    )


def _same_group(*fields: str) -> Callable[[AchievementContext], Progress]:
    """Most finished titles sharing one name in the given list columns (franchise, creator, ...)."""

    def metric(ctx: AchievementContext) -> Progress:
        groups: Counter[str] = Counter()
        for entry in ctx.finished:
            groups.update(set().union(*(_names(getattr(entry, name)) for name in fields)))
        return _max_group(groups)

    return metric


def _platforms(ctx: AchievementContext) -> Progress:
    return Progress(
        len(_names(e.platform_played_on for e in ctx.entries if e.media_type in GAME_TYPES))
    )


def _on_days(
    month: int, days: range, genre: tuple[str, ...] | None = None
) -> Callable[[AchievementContext], Progress]:
    def metric(ctx: AchievementContext) -> Progress:
        return _first(
            day
            for e in ctx.entries
            if genre is None or _has_genre(e, genre)
            for day in e.played_dates or []
            if day.month == month and day.day in days
        )

    return metric


def _comeback(ctx: AchievementContext) -> Progress:
    """A title logged again more than a year after its previous log."""
    returns = []
    for entry in ctx.entries:
        days = sorted(set(entry.played_dates or []))
        returns += [b for a, b in zip(days, days[1:]) if (b - a).days > 365]
    return _first(returns)


def _count(predicate: Callable[[models.MediaEntry], bool]) -> Callable[[AchievementContext], Progress]:
    return lambda ctx: Progress(sum(1 for e in ctx.entries if predicate(e)))


def _friday_13th(ctx: AchievementContext) -> Progress:
    return _first(
        day
        for e in ctx.entries
        if _has_genre(e, HORROR)
        for day in e.played_dates or []
        if day.day == 13 and day.weekday() == 4
    )


def _speedrun(ctx: AchievementContext) -> Progress:
    """A game started and finished on the same day."""
    return _first(
        _day(e.finished_at)
        for e in ctx.finished
        if e.media_type in GAME_TYPES
        and e.started_at
        and e.finished_at
        and _day(e.started_at) == _day(e.finished_at)
    )


def _the_answer(ctx: AchievementContext) -> Progress:
    """Exactly 42 finishes in a year that is already over."""
    per_year = Counter(completion_year(e.finished_at) for e in ctx.finished if e.finished_at)
    return Progress(int(any(count == 42 and year < ctx.today.year for year, count in per_year.items())))


def _grand_finale(ctx: AchievementContext) -> Progress:
    """Most media types finished on a single day (a game, movie, series, anime and book)."""
    per_day: dict[date, set[str]] = defaultdict(set)
    for entry in ctx.finished:
        if entry.finished_at is not None and entry.media_type in CORE_TYPES:
            per_day[_day(entry.finished_at)].add(entry.media_type)
    return Progress(max((len(kinds) for kinds in per_day.values()), default=0))


def _ui(secret: str) -> Callable[[AchievementContext], Progress]:
    return lambda ctx: Progress(1, [ctx.ui_unlocks[secret]]) if secret in ctx.ui_unlocks else Progress(0)


PILE_STATUSES = {MediaStatus.BACKLOG.value, MediaStatus.WISHLIST.value, MediaStatus.WATCHLIST.value}

# Easter eggs found in the app itself; the frontend reports them (POST /profile/secrets/{id}).
UI_SECRETS = (
    "konami", "vault_cracker", "night_owl", "mirror", "curious", "easter_egg", "fate",
    "leet", "afk", "vault_whisperer",
)


# --- catalog ----------------------------------------------------------------------------

COUNT_TIERS = ((10, B), (50, S), (100, G), (250, P), (500, M))

TRACKS: tuple[Track, ...] = (
    # Collection
    Track("games_logged", "collection", COUNT_TIERS, _logged(MediaType.GAME.value), star_step=250),
    Track("movies_logged", "collection", COUNT_TIERS, _logged(MediaType.MOVIE.value), star_step=250),
    Track("series_logged", "collection", COUNT_TIERS, _logged(MediaType.SERIES.value), star_step=250),
    Track(
        "anime_logged", "collection", ((10, B), (25, S), (50, G), (100, P), (250, M)),
        _logged(MediaType.ANIME.value), star_step=100,
    ),
    Track(
        "books_logged", "collection", ((5, B), (25, S), (50, G), (100, P), (250, M)),
        _logged(MediaType.BOOK.value), star_step=100,
    ),
    Track(
        "library_size", "collection", ((100, B), (250, S), (500, G), (1000, P), (2500, M)),
        lambda ctx: _dated([_created(e) for e in ctx.entries]), star_step=1000,
    ),
    Track("favorites", "collection", ((1, B), (10, S), (25, G)), _count(lambda e: bool(e.is_favorite))),
    # Completion
    Track(
        "finished_total", "completion", ((10, B), (100, S), (250, G), (500, P), (1000, M)),
        _finished_total, star_step=500,
    ),
    Track("all_rounder", "completion", ((1, B), (5, S), (10, G), (25, P), (50, M)), _all_rounder),
    Track(
        "rewatches", "completion", ((5, B), (20, S), (50, G)),
        lambda ctx: Progress(sum(e.number_of_rewatches or 0 for e in ctx.entries)),
    ),
    Track("dropped", "completion", ((5, B), (25, S)), _count(lambda e: e.status == MediaStatus.DROPPED.value)),
    # Time (hours)
    Track(
        "hours_total", "time", ((100, B), (500, S), (1500, G), (5000, P), (10000, M)),
        _hours("total"), star_step=5000,
    ),
    Track("hours_games", "time", ((50, B), (250, S), (1000, G), (2500, P), (5000, M)), _hours("game")),
    Track(
        "hours_watch", "time", ((50, B), (250, S), (1000, G), (2500, P), (5000, M)),
        _hours("movie", "series", "anime"),
    ),
    Track("single_game", "time", ((25, B), (100, S), (250, G), (500, P), (1000, M)), _single_game),
    Track("long_show", "time", ((50, B), (100, S), (200, G), (500, P), (1000, M)), _long_show),
    # Dedication (journal)
    Track("streak", "dedication", ((7, B), (30, S), (100, G), (200, P), (365, M)), _streak, star_step=365),
    Track(
        "journal_days", "dedication", ((30, B), (100, S), (250, G), (500, P), (1000, M)),
        _journal_days, star_step=500,
    ),
    Track("devotion", "dedication", ((5, B), (10, S), (20, G), (40, P)), _devotion),
    Track("busy_day", "dedication", ((3, B), (4, S), (5, G)), _busy_day),
    # Critic
    Track(
        "ratings", "critic", ((10, B), (100, S), (250, G), (500, P), (1000, M)),
        lambda ctx: Progress(len(_rated(ctx))), star_step=500,
    ),
    Track(
        "perfect_scores", "critic", ((1, B), (10, S), (25, G), (50, P)),
        lambda ctx: Progress(len(_rated(ctx, 10))),
    ),
    Track("full_scale", "critic", ((10, G),), _full_scale),
    Track("notes", "critic", ((5, B), (20, S), (50, G)), _count(lambda e: bool((e.notes or "").strip()))),
    # Explorer
    Track("genres", "explorer", ((10, B), (20, S), (35, G), (50, P)), _genres),
    Track("decades", "explorer", ((3, B), (4, S), (5, G), (7, P)), _decades),
    Track("classics", "explorer", ((20, B), (30, S), (40, G), (50, P), (75, M)), _classics),
    Track("fresh", "explorer", ((1, B), (10, S), (25, G), (50, P)), _fresh),
    Track("franchise", "explorer", ((3, B), (5, S), (8, G), (12, P)), _same_group("franchises")),
    Track(
        "creator", "explorer", ((3, B), (5, S), (10, G), (15, P)),
        _same_group("directors", "creators", "developers", "authors"),
    ),
    Track("platforms", "explorer", ((2, B), (3, S), (5, G), (7, P)), _platforms),
    # Secrets from the library and journal: hidden until unlocked.
    Track("harsh", "secret", ((1, B),), lambda ctx: Progress(len(_rated(ctx, 1))), secret=True),
    Track("pile_of_shame", "secret", ((100, B),), _count(lambda e: e.status in PILE_STATUSES), secret=True),
    Track("new_year", "secret", ((1, S),), _on_days(1, range(1, 2)), secret=True),
    Track("holidays", "secret", ((1, S),), _on_days(12, range(24, 27)), secret=True),
    Track("comeback", "secret", ((1, S),), _comeback, secret=True),
    Track(
        "sunk_cost", "secret", ((1, S),),
        _count(
            lambda e: e.media_type in GAME_TYPES
            and e.status == MediaStatus.DROPPED.value
            and (e.playtime or 0) >= 50 * 60
        ),
        secret=True,
    ),
    Track(
        "guilty_pleasure", "secret", ((1, S),),
        _count(lambda e: (e.number_of_rewatches or 0) >= 1 and bool(e.rating) and e.rating <= 4),
        secret=True,
    ),
    Track(
        "on_repeat", "secret", ((5, S),),
        lambda ctx: Progress(max((e.number_of_rewatches or 0 for e in ctx.entries), default=0)),
        secret=True,
    ),
    Track("speedrun", "secret", ((1, S),), _speedrun, secret=True),
    Track("the_answer", "secret", ((1, G),), _the_answer, secret=True),
    Track("halloween", "secret", ((1, G),), _on_days(10, range(31, 32), HORROR), secret=True),
    Track("valentine", "secret", ((1, G),), _on_days(2, range(14, 15), ROMANCE), secret=True),
    Track("friday_13th", "secret", ((1, G),), _friday_13th, secret=True),
    Track("media_mix", "secret", ((4, G),), _media_mix, secret=True),
    Track("leap_day", "secret", ((1, P),), _on_days(2, range(29, 30)), secret=True),
    Track("grand_finale", "secret", ((len(CORE_TYPES), M),), _grand_finale, secret=True),
    # Easter eggs hidden in the app itself.
    Track("night_owl", "hidden", ((1, B),), _ui("night_owl"), secret=True),
    Track("mirror", "hidden", ((1, B),), _ui("mirror"), secret=True),
    Track("curious", "hidden", ((1, B),), _ui("curious"), secret=True),
    Track("fate", "hidden", ((1, S),), _ui("fate"), secret=True),
    Track("vault_cracker", "hidden", ((1, S),), _ui("vault_cracker"), secret=True),
    Track("easter_egg", "hidden", ((1, G),), _ui("easter_egg"), secret=True),
    Track("konami", "hidden", ((1, G),), _ui("konami"), secret=True),
    Track("leet", "hidden", ((1, P),), _ui("leet"), secret=True),
    Track("afk", "hidden", ((1, P),), _ui("afk"), secret=True),
    Track("vault_whisperer", "hidden", ((1, M),), _ui("vault_whisperer"), secret=True),
)


def secret_rarity(secret_id: str) -> str:
    """Rarity of a single-tier secret track."""
    return next(track.tiers[0][1] for track in TRACKS if track.id == secret_id)


YEAR_FINISHED_TIERS = ((12, B), (26, S), (52, G), (100, P), (200, M))
YEAR_DAYS_TIERS = ((30, B), (100, S), (200, G), (300, P), (365, M))


# --- evaluation -------------------------------------------------------------------------


def _achievement(
    track_id: str,
    kind: str,
    category: str,
    tiers: tuple[tuple[int, str], ...],
    progress: Progress,
    secret: bool = False,
    star_step: int | None = None,
    year: int | None = None,
) -> schemas.Achievement:
    value, dates = progress
    last = tiers[-1][0]
    stars = (value - last) // star_step if star_step and value >= last else 0
    return schemas.Achievement(
        id=track_id,
        kind=kind,
        category=category,
        value=value,
        secret=secret,
        year=year,
        stars=stars,
        star_step=star_step,
        tiers=[
            schemas.AchievementTier(
                threshold=threshold,
                rarity=rarity,
                unlocked=value >= threshold,
                unlocked_at=dates[threshold - 1] if value >= threshold and dates and len(dates) >= threshold else None,
            )
            for threshold, rarity in tiers
        ],
    )


def _season_tracks(ctx: AchievementContext) -> list[schemas.Achievement]:
    """Yearly challenges for every year with a finish or journal day, newest first."""
    finished_by_year: dict[int, list[models.MediaEntry]] = defaultdict(list)
    for entry in ctx.finished:
        if entry.finished_at is not None:
            finished_by_year[completion_year(entry.finished_at)].append(entry)
    days_by_year: dict[int, list[date]] = defaultdict(list)
    for day in ctx.journal:
        days_by_year[day.year].append(day)

    years = sorted(
        {y for y in (*finished_by_year, *days_by_year) if y <= ctx.today.year} | {ctx.today.year},
        reverse=True,
    )
    result: list[schemas.Achievement] = []
    for year in years:
        finished = finished_by_year.get(year, [])
        kinds = {e.media_type for e in finished} & set(CORE_TYPES)
        result += [
            _achievement(
                f"year_finished_{year}", "year_finished", "seasons", YEAR_FINISHED_TIERS,
                _dated([_finished_day(e) for e in finished]), year=year,
            ),
            _achievement(
                f"year_days_{year}", "year_days", "seasons", YEAR_DAYS_TIERS,
                Progress(len(days_by_year.get(year, [])), sorted(days_by_year.get(year, []))), year=year,
            ),
            _achievement(
                f"year_variety_{year}", "year_variety", "seasons", ((len(CORE_TYPES), G),),
                Progress(len(kinds)), year=year,
            ),
        ]
    return result


def evaluate(ctx: AchievementContext) -> list[schemas.Achievement]:
    """Every track with its current value and unlocked tiers."""
    tracks = [
        _achievement(
            track.id, track.id, track.category, track.tiers, track.metric(ctx),
            secret=track.secret, star_step=track.star_step,
        )
        for track in TRACKS
    ]
    return tracks + _season_tracks(ctx)


def level_start(level: int) -> int:
    """Points needed to reach a level; each level costs 50 points more than the one before."""
    return 25 * level * (level - 1)


def summarize(achievements: list[schemas.Achievement]) -> schemas.AchievementSummary:
    """Points, collector level and unlock counts.

    Every unlocked tier (seasons too) gives points. Completion counts (unlocked / total /
    rarity_counts) leave out seasons: a new year adds new ones, so 100% would be unreachable.
    """
    tiers = [tier for a in achievements for tier in a.tiers]
    points = sum(RARITY_POINTS[t.rarity] for t in tiers if t.unlocked)
    points += STAR_POINTS * sum(a.stars for a in achievements)
    level = 1
    while level_start(level + 1) <= points:
        level += 1
    tiers = [tier for a in achievements if a.category != "seasons" for tier in a.tiers]
    rarity_counts = Counter(t.rarity for t in tiers if t.unlocked)
    return schemas.AchievementSummary(
        level=level,
        points=points,
        level_start=level_start(level),
        level_end=level_start(level + 1),
        unlocked=sum(rarity_counts.values()),
        total=len(tiers),
        stars=sum(a.stars for a in achievements),
        rarity_counts={rarity: rarity_counts.get(rarity, 0) for rarity in RARITY_POINTS},
    )
