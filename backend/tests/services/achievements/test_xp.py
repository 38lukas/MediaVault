from datetime import date, datetime, timezone

from app.services.achievements import AchievementContext, evaluate, level_start, summarize
from tests.services.achievements.helpers import TODAY, entry


def test_summary_levels_and_counts():
    finished = entry(rating=1, finished_at=datetime(2026, 1, 1, tzinfo=timezone.utc))
    ctx = AchievementContext(entries=[finished], today=TODAY)
    achievements = evaluate(ctx)
    summary = summarize(achievements, ctx)
    # harsh (Bronze) counts everywhere; the 2026 season tiers give no completion, only points.
    assert summary.unlocked == 1 and summary.rarity_counts["Bronze"] == 1
    assert summary.total == sum(len(a.tiers) for a in achievements if a.category != "seasons")
    assert summary.xp_sources == {"finished": 10, "journal": 0, "tiers": 20, "stars": 0}
    assert summary.points == 30
    assert summary.level == 1 and summary.level_end == level_start(2) == 100


def test_level_curve_grows_by_40_per_level():
    assert [level_start(n) for n in range(1, 5)] == [0, 100, 240, 420]


def test_finishes_and_journal_days_give_xp():
    days = [date(2025, 3, 1), date(2025, 3, 3)]  # Two journal days, no streak or other tier.
    entries = [entry(played_dates=days), entry(status="Backlog"), entry()]
    ctx = AchievementContext(entries=entries, today=TODAY)
    summary = summarize(evaluate(ctx), ctx)
    assert summary.xp_sources["finished"] == 20  # The backlog title gives nothing.
    assert summary.xp_sources["journal"] == 10
