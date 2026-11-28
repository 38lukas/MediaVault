from datetime import date, datetime, timezone

from app import models
from app.services.year_replay import (
    activity_days,
    available_years,
    build_replay,
    display_title,
    is_revealed,
    longest_streak,
    months_elapsed,
    movie_watches,
    reveal_today,
    top_counts,
)

TODAY = date(2025, 6, 15)


def utc(year, month, day):
    return datetime(year, month, day, tzinfo=timezone.utc)


def entry(id=1, **fields):
    values = {"username": "alice", "external_id": f"igdb_{id}", "title": "Game", "media_type": "Game",
              "status": "Playing", "is_favorite": False, "hide_season_name": False, **fields}
    return models.MediaEntry(id=id, **values)


def test_activity_days_only_counts_the_year():
    item = entry(
        played_dates=[date(2024, 12, 31), date(2025, 2, 1)],
        started_at=utc(2025, 1, 5),
        finished_at=utc(2025, 2, 1),
    )
    assert activity_days(item, 2025) == {date(2025, 1, 5), date(2025, 2, 1)}
    assert activity_days(item, 2024) == {date(2024, 12, 31)}
    assert activity_days(entry(), 2025) == set()


def test_months_elapsed():
    assert months_elapsed(2024, TODAY) == 12
    assert months_elapsed(2025, TODAY) == 6
    assert months_elapsed(2026, TODAY) == 0


def test_longest_streak_prefers_longest_then_earliest():
    days = {date(2025, 1, 1), date(2025, 1, 2), date(2025, 3, 1), date(2025, 3, 2), date(2025, 3, 3)}
    streak = longest_streak(days)
    assert (streak.days, streak.start, streak.end) == (3, date(2025, 3, 1), date(2025, 3, 3))
    assert longest_streak({date(2025, 1, 1), date(2025, 2, 1)}).start == date(2025, 1, 1)
    assert longest_streak(set()) is None


def test_top_counts_sorts_by_count_then_name():
    ranked = top_counts(["RPG", "Indie", "rpg ", "RPG", "Action", "", "Indie"], limit=2)
    assert [(c.name, c.count) for c in ranked] == [("Indie", 2), ("RPG", 2)]


def test_movie_watches_uses_journal_or_finish():
    assert movie_watches(entry(media_type="Movie", played_dates=[date(2025, 1, 1), date(2025, 5, 1)]), 2025) == 2
    assert movie_watches(entry(media_type="Movie", status="Watched", finished_at=utc(2025, 3, 1)), 2025) == 1
    assert movie_watches(entry(media_type="Movie", status="Watchlist"), 2025) == 0


def test_build_replay_aggregates_the_year():
    entries = [
        entry(1, title="Elden", genres=["RPG"], developers=["FromSoftware"], platform_played_on="PC",
              played_dates=[date(2025, 1, 10), date(2025, 1, 11), date(2025, 1, 12)],
              status="Finished", finished_at=utc(2025, 1, 12), rating=10, playtime=600),
        entry(2, title="Up", media_type="Movie", status="Watched", genres=["Animation"],
              finished_at=utc(2025, 1, 12), rating=8, runtime=96),
        entry(3, title="Dune", media_type="Book", status="Reading", started_at=utc(2025, 3, 3)),
        entry(4, title="Old", status="Finished", finished_at=utc(2024, 5, 5), rating=2),
    ]
    replay = build_replay(entries, 2025, TODAY)

    assert replay.active_total == 3
    assert (replay.active_by_type.game, replay.active_by_type.movie, replay.active_by_type.book) == (1, 1, 1)
    assert replay.finished.total == 2
    assert replay.started_count == 1
    assert replay.logged_days == 4
    assert replay.total_logs == 5
    assert replay.months[0].logs == 4 and replay.months[0].finished == 2 and replay.months[0].entries == 2
    assert replay.busiest_month == 1
    assert replay.average_finished_per_month == round(2 / 6, 2)
    assert replay.busiest_day.date == date(2025, 1, 12)
    assert replay.busiest_day.titles == ["Elden", "Up"]
    assert replay.weekdays[date(2025, 1, 12).weekday()] == 2
    assert replay.longest_streak.days == 3
    assert {g.label: g.items[0].name for g in replay.genres} == {"Games": "RPG", "Movies & TV": "Animation"}
    assert {g.label for g in replay.creators} == {"Studios", "Platforms"}
    assert replay.average_rating == 9
    assert [e.title for e in replay.top_rated] == ["Elden", "Up"]
    assert replay.most_logged[0].entry.title == "Elden" and replay.most_logged[0].days == 3
    assert replay.first_log.entry.title == "Elden" and replay.last_log.entry.title == "Dune"
    assert replay.playtime_minutes == 600
    assert replay.movie_minutes == 96
    assert replay.available_years == [2024]  # 2025 is still running on TODAY


def test_build_replay_for_an_empty_year():
    replay = build_replay([entry(finished_at=utc(2024, 1, 1), status="Finished")], 2023, TODAY)
    assert replay.active_total == 0
    assert replay.busiest_month is None and replay.busiest_day is None and replay.longest_streak is None
    assert replay.average_rating is None
    assert replay.months_elapsed == 12
    assert replay.available_years == [2024]


def test_display_title_adds_season_unless_hidden():
    assert display_title(entry(title="Show", season_name="Season 2")) == "Show: Season 2"
    assert display_title(entry(title="Show", season_name="Season 2", hide_season_name=True)) == "Show"
    assert display_title(entry(title="Show")) == "Show"


def test_playtime_only_counts_in_the_finish_year():
    still_playing = entry(1, playtime=900, played_dates=[date(2025, 2, 1)])
    finished_last_year = entry(2, playtime=300, status="Finished", finished_at=utc(2024, 12, 1),
                               played_dates=[date(2025, 1, 3)])
    finished = entry(3, playtime=120, status="Finished", finished_at=utc(2025, 4, 1))
    replay = build_replay([still_playing, finished_last_year, finished], 2025, TODAY)
    assert replay.playtime_minutes == 120


def test_year_is_revealed_on_1_january_german_time():
    assert not is_revealed(2026, date(2026, 12, 31))
    assert is_revealed(2026, date(2027, 1, 1))
    # 23:30 UTC on New Year's Eve is already 00:30 on 1 January in Germany.
    assert reveal_today(datetime(2026, 12, 31, 23, 30, tzinfo=timezone.utc)) == date(2027, 1, 1)
    assert reveal_today(datetime(2026, 12, 31, 22, 30, tzinfo=timezone.utc)) == date(2026, 12, 31)


def test_available_years_skip_the_running_year_but_always_offer_last_year():
    entries = [entry(played_dates=[date(2022, 5, 1), date(2025, 1, 1)])]
    assert available_years(entries, TODAY) == [2024, 2022]
    assert available_years([], TODAY) == [2024]
