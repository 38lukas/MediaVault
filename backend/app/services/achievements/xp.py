"""XP and the collector level.

XP comes from three simple sources: every finished title, every journal day and every
unlocked tier or bonus star. Each level costs LEVEL_STEP more XP than the one before.
"""

from collections import Counter

from app import schemas
from app.services.achievements.context import B, G, M, P, S, AchievementContext

RARITY_POINTS = {B: 20, S: 50, G: 100, P: 200, M: 500}
STAR_POINTS = 250  # Stars stay as hard to earn as before; they just pay out more.
FINISHED_XP = 10  # Per finished title.
JOURNAL_DAY_XP = 5  # Per day with at least one journal log.
LEVEL_BASE = 100  # XP from level 1 to 2.
LEVEL_STEP = 40  # Each further level costs this much more.


def level_start(level: int) -> int:
    """XP needed to reach a level: 100 for level 2, then each level costs 40 more (100, 140, 180...)."""
    steps = level - 1
    return LEVEL_BASE * steps + LEVEL_STEP * steps * (steps - 1) // 2


def summarize(achievements: list[schemas.Achievement], ctx: AchievementContext) -> schemas.AchievementSummary:
    """XP, collector level and unlock counts.

    XP: finished titles, journal days, unlocked tiers (seasons too) and stars. Completion counts
    (unlocked / total / rarity_counts) leave out seasons: a new year adds new ones, so 100% would
    be unreachable.
    """
    stars = sum(a.stars for a in achievements)
    xp_sources = {
        "finished": FINISHED_XP * len(ctx.finished),
        "journal": JOURNAL_DAY_XP * len(ctx.journal),
        "tiers": sum(RARITY_POINTS[t.rarity] for a in achievements for t in a.tiers if t.unlocked),
        "stars": STAR_POINTS * stars,
    }
    points = sum(xp_sources.values())
    level = 1
    while level_start(level + 1) <= points:
        level += 1
    tiers = [tier for a in achievements if a.category != "seasons" for tier in a.tiers]
    rarity_counts = Counter(t.rarity for t in tiers if t.unlocked)
    return schemas.AchievementSummary(
        level=level,
        points=points,
        xp_sources=xp_sources,
        level_start=level_start(level),
        level_end=level_start(level + 1),
        unlocked=sum(rarity_counts.values()),
        total=len(tiers),
        stars=stars,
        rarity_counts={rarity: rarity_counts.get(rarity, 0) for rarity in RARITY_POINTS},
    )
