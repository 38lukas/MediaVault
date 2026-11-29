"""Profile achievements: tiered tracks computed from a user's library (nothing is stored).

A track (e.g. "hours_total") has rising tiers, each with a rarity. Some tracks are endless:
past the last tier every further `star_step` adds a star. Seasonal tracks repeat every year,
so there is always something new to collect.

XP (points) comes from three simple sources: every finished title, every journal day and
every unlocked tier or star. XP gives the collector level.

Modules: context (data + helpers), metrics, catalog (TRACKS), evaluate, xp (level curve).
"""

from app.services.achievements.catalog import TRACKS, UI_SECRETS, secret_rarity
from app.services.achievements.context import AchievementContext, Progress, release_year
from app.services.achievements.evaluate import evaluate
from app.services.achievements.xp import RARITY_POINTS, STAR_POINTS, level_start, summarize

__all__ = [
    "TRACKS",
    "UI_SECRETS",
    "RARITY_POINTS",
    "STAR_POINTS",
    "AchievementContext",
    "Progress",
    "evaluate",
    "level_start",
    "release_year",
    "secret_rarity",
    "summarize",
]
