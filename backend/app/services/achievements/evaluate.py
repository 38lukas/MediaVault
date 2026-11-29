"""Evaluation: turns the catalog and a user's context into achievements with unlocked tiers."""

from collections import defaultdict
from datetime import date

from app import models, schemas
from app.services.achievements.catalog import TRACKS, YEAR_DAYS_TIERS, YEAR_FINISHED_TIERS
from app.services.achievements.context import CORE_TYPES, G, AchievementContext, Progress, dated, finished_day
from app.services.profile_stats import completion_year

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
                dated([finished_day(e) for e in finished]), year=year,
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
