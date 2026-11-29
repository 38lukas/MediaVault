"""Shared builders for the achievement tests."""

from datetime import date

from app import models
from app.services.achievements import AchievementContext, evaluate

TODAY = date(2026, 11, 29)


def entry(**fields):
    values = {"media_type": "Game", "status": "Finished", "finished_at": None, **fields}
    return models.MediaEntry(**values)


def by_id(entries, **ctx):
    return {a.id: a for a in evaluate(AchievementContext(entries=entries, today=TODAY, **ctx))}


def unlocked(achievement):
    return [t.threshold for t in achievement.tiers if t.unlocked]
