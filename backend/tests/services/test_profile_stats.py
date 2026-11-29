from collections import Counter
from datetime import date, datetime, timedelta, timezone

from app import models
from app.services.profile_stats import (
    completion_year,
    finished_counts,
    journal_streaks,
    last_activity,
    log_achievements,
    consumed_minutes,
    profile_highlights,
)


def entry(**fields):
    values = {"media_type": "Game", "status": "Finished", "finished_at": None, **fields}
    return models.MediaEntry(**values)


def test_completion_year_uses_utc():
    late_new_years_eve = datetime(2024, 12, 31, 23, 30, tzinfo=timezone(timedelta(hours=-2)))
    assert completion_year(late_new_years_eve) == 2025
    assert completion_year(datetime(2024, 12, 31, 23, 30)) == 2024


def test_finished_counts_by_type_and_year():
    entries = [
        entry(media_type="Game", status="Finished", finished_at=datetime(2025, 5, 1, tzinfo=timezone.utc)),
        entry(media_type="Game", status="Played", finished_at=datetime(2024, 5, 1, tzinfo=timezone.utc)),
        entry(media_type="Movie", status="Watched"),  # finished, but no date
        entry(media_type="Book", status="Read", finished_at=datetime(2025, 1, 1, tzinfo=timezone.utc)),
        entry(media_type="Game", status="Playing", finished_at=datetime(2025, 5, 1, tzinfo=timezone.utc)),
    ]
    all_time = finished_counts(entries)
    assert (all_time.total, all_time.game, all_time.movie, all_time.book) == (4, 2, 1, 1)
    in_2025 = finished_counts(entries, year=2025)
    assert (in_2025.total, in_2025.game, in_2025.movie, in_2025.book) == (2, 1, 0, 1)


def test_log_achievements_unlock_at_thresholds():
    by_id = {a.id: a for a in log_achievements(Counter({"Game": 50, "Book": 9}))}
    assert by_id["game_log_10"].unlocked and by_id["game_log_50"].unlocked
    assert not by_id["game_log_100"].unlocked
    assert not by_id["book_log_10"].unlocked
    assert by_id["game_log_250"].rarity == "Platinum"
    assert len(by_id) == 20  # 5 media types x 4 tiers


def test_dlc_does_not_count_towards_game_achievements():
    by_id = {a.id: a for a in log_achievements(Counter({"DLC": 10}))}
    assert not by_id["game_log_10"].unlocked


def test_last_activity_is_latest_of_journal_start_and_finish():
    item = entry(
        played_dates=[date(2025, 3, 1)],
        started_at=datetime(2025, 1, 1, tzinfo=timezone.utc),
        finished_at=datetime(2025, 4, 1, tzinfo=timezone.utc),
    )
    assert last_activity(item) == date(2025, 4, 1)
    assert last_activity(entry()) is None


def test_journal_streaks_current_may_end_yesterday():
    today = date(2026, 3, 10)
    days = {date(2026, 3, 1), date(2026, 3, 2), date(2026, 3, 3), date(2026, 3, 8), date(2026, 3, 9)}
    assert journal_streaks(days, today) == (2, 3)
    assert journal_streaks(days, date(2026, 3, 12)) == (0, 3)
    assert journal_streaks(set(), today) == (0, 0)


def test_profile_highlights_dedupes_days_and_sums_playtime():
    entries = [
        entry(played_dates=[date(2026, 1, 1), date(2026, 1, 2)], playtime=90),
        entry(media_type="Movie", status="Watched", played_dates=[date(2026, 1, 2)]),
    ]
    joined = datetime(2024, 5, 6, 12, tzinfo=timezone.utc)
    highlights = profile_highlights(entries, joined, date(2026, 1, 2))
    assert highlights.joined_date == date(2024, 5, 6)
    assert (highlights.active_days, highlights.current_streak, highlights.longest_streak) == (2, 2, 2)
    assert highlights.playtime_minutes == 90


def test_consumed_minutes_counts_finished_watches_and_rewatches():
    entries = [
        entry(playtime=90),
        entry(media_type="DLC", playtime=30),
        entry(media_type="Movie", status="Watched", runtime=100, number_of_rewatches=1),
        entry(media_type="Movie", status="Watchlist", runtime=500),
        entry(media_type="Series", status="Watched", total_runtime=600),
        entry(media_type="Series", status="Watching", total_runtime=999),
        entry(media_type="Anime", status="Watched", total_runtime=300, number_of_rewatches=2),
        entry(media_type="Book", status="Read"),
    ]
    consumed = consumed_minutes(entries)
    assert (consumed.game, consumed.movie, consumed.series, consumed.anime) == (120, 200, 600, 900)
    assert consumed.total == 1820
