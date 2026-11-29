"""Metrics: each turns an AchievementContext into the Progress of one track."""

from collections import Counter, defaultdict
from datetime import date, timedelta
from typing import Callable

from app import models
from app.services.achievements.context import (
    CORE_TYPES,
    GAME_TYPES,
    HORROR,
    AchievementContext,
    Progress,
    created_day,
    dated,
    finished_day,
    first_match,
    has_genre,
    max_group,
    names,
    release_year,
    to_day,
)
from app.services.profile_stats import completion_year, consumed_minutes

def logged(media_type: str) -> Callable[[AchievementContext], Progress]:
    return lambda ctx: dated([created_day(e) for e in ctx.entries if e.media_type == media_type])


def finished_total(ctx: AchievementContext) -> Progress:
    return dated([finished_day(e) for e in ctx.finished])


def all_rounder(ctx: AchievementContext) -> Progress:
    counts = Counter(e.media_type for e in ctx.finished)
    return Progress(min(counts.get(kind, 0) for kind in CORE_TYPES))


def hours(*kinds: str) -> Callable[[AchievementContext], Progress]:
    def metric(ctx: AchievementContext) -> Progress:
        minutes = consumed_minutes(ctx.entries)
        return Progress(sum(getattr(minutes, kind) for kind in kinds) // 60)

    return metric


def streak(ctx: AchievementContext) -> Progress:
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


def journal_days(ctx: AchievementContext) -> Progress:
    return Progress(len(ctx.journal), sorted(ctx.journal))


def devotion(ctx: AchievementContext) -> Progress:
    return Progress(max((len(set(e.played_dates or [])) for e in ctx.entries), default=0))


def busy_day(ctx: AchievementContext) -> Progress:
    per_day: Counter[date] = Counter()
    for entry in ctx.entries:
        per_day.update(set(entry.played_dates or []))
    return max_group(per_day)


def media_mix(ctx: AchievementContext) -> Progress:
    return Progress(max((len(kinds) for kinds in ctx.journal.values()), default=0))


def rated(ctx: AchievementContext, *values: int) -> list[models.MediaEntry]:
    return [e for e in ctx.entries if e.rating and (not values or e.rating in values)]


def full_scale(ctx: AchievementContext) -> Progress:
    return Progress(len({e.rating for e in rated(ctx) if 1 <= e.rating <= 10}))


def genres(ctx: AchievementContext) -> Progress:
    return Progress(len(set().union(*(names(e.genres) for e in ctx.entries))))


def decades(ctx: AchievementContext) -> Progress:
    return Progress(len({year // 10 for e in ctx.entries if (year := release_year(e))}))


def classics(ctx: AchievementContext) -> Progress:
    """Age in years of the oldest finished title."""
    years = [year for e in ctx.finished if (year := release_year(e)) and year <= ctx.today.year]
    return Progress(ctx.today.year - min(years) if years else 0)


def fresh(ctx: AchievementContext) -> Progress:
    return dated(
        [
            finished_day(e)
            for e in ctx.finished
            if e.finished_at and release_year(e) == completion_year(e.finished_at)
        ]
    )


def same_group(*fields: str) -> Callable[[AchievementContext], Progress]:
    """Most finished titles sharing one name in the given list columns (franchise, creator, ...)."""

    def metric(ctx: AchievementContext) -> Progress:
        groups: Counter[str] = Counter()
        for entry in ctx.finished:
            groups.update(set().union(*(names(getattr(entry, name)) for name in fields)))
        return max_group(groups)

    return metric


def platforms(ctx: AchievementContext) -> Progress:
    return Progress(
        len(names(e.platform_played_on for e in ctx.entries if e.media_type in GAME_TYPES))
    )


def on_days(
    month: int, days: range, genre: tuple[str, ...] | None = None
) -> Callable[[AchievementContext], Progress]:
    def metric(ctx: AchievementContext) -> Progress:
        return first_match(
            day
            for e in ctx.entries
            if genre is None or has_genre(e, genre)
            for day in e.played_dates or []
            if day.month == month and day.day in days
        )

    return metric


def comeback(ctx: AchievementContext) -> Progress:
    """A title logged again more than a year after its previous log."""
    returns = []
    for entry in ctx.entries:
        days = sorted(set(entry.played_dates or []))
        returns += [b for a, b in zip(days, days[1:]) if (b - a).days > 365]
    return first_match(returns)


def count_where(predicate: Callable[[models.MediaEntry], bool]) -> Callable[[AchievementContext], Progress]:
    return lambda ctx: Progress(sum(1 for e in ctx.entries if predicate(e)))


def friday_13th(ctx: AchievementContext) -> Progress:
    return first_match(
        day
        for e in ctx.entries
        if has_genre(e, HORROR)
        for day in e.played_dates or []
        if day.day == 13 and day.weekday() == 4
    )


def speedrun(ctx: AchievementContext) -> Progress:
    """A game started and finished on the same day."""
    return first_match(
        to_day(e.finished_at)
        for e in ctx.finished
        if e.media_type in GAME_TYPES
        and e.started_at
        and e.finished_at
        and to_day(e.started_at) == to_day(e.finished_at)
    )


def the_answer(ctx: AchievementContext) -> Progress:
    """Exactly 42 finishes in a year that is already over."""
    per_year = Counter(completion_year(e.finished_at) for e in ctx.finished if e.finished_at)
    return Progress(int(any(count == 42 and year < ctx.today.year for year, count in per_year.items())))


def grand_finale(ctx: AchievementContext) -> Progress:
    """Most media types finished on a single day (a game, movie, series, anime and book)."""
    per_day: dict[date, set[str]] = defaultdict(set)
    for entry in ctx.finished:
        if entry.finished_at is not None and entry.media_type in CORE_TYPES:
            per_day[to_day(entry.finished_at)].add(entry.media_type)
    return Progress(max((len(kinds) for kinds in per_day.values()), default=0))


def ui_secret(secret: str) -> Callable[[AchievementContext], Progress]:
    return lambda ctx: Progress(1, [ctx.ui_unlocks[secret]]) if secret in ctx.ui_unlocks else Progress(0)
