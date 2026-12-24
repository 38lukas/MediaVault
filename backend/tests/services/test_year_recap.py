from datetime import date, datetime, timezone

from app import models, schemas
from app.services.year_recap import (
    activity_days,
    available_years,
    build_recap,
    day_values,
    display_title,
    finish_tempo,
    is_revealed,
    longest_streak,
    months_elapsed,
    movie_watches,
    year_covers,
    release_eras,
    release_year,
    reveal_today,
    shared_with_friends,
    title_key,
    top_counts,
    year_achievements,
    year_summary,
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


def test_build_recap_aggregates_the_year():
    entries = [
        entry(1, title="Elden", genres=["RPG"], developers=["FromSoftware"], platform_played_on="PC",
              played_dates=[date(2025, 1, 10), date(2025, 1, 11), date(2025, 1, 12)],
              status="Finished", finished_at=utc(2025, 1, 12), rating=10, playtime=600),
        entry(2, title="Up", media_type="Movie", status="Watched", genres=["Animation"],
              finished_at=utc(2025, 1, 12), rating=8, runtime=96),
        entry(3, title="Dune", media_type="Book", status="Reading", started_at=utc(2025, 3, 3)),
        entry(4, title="Old", status="Finished", finished_at=utc(2024, 5, 5), rating=2),
    ]
    recap = build_recap(entries, 2025, TODAY)

    assert recap.active_total == 3
    assert (recap.active_by_type.game, recap.active_by_type.movie, recap.active_by_type.book) == (1, 1, 1)
    assert recap.finished.total == 2
    assert recap.started_count == 1
    assert recap.logged_days == 4
    assert recap.total_logs == 5
    assert recap.months[0].logs == 4 and recap.months[0].finished == 2 and recap.months[0].entries == 2
    assert recap.busiest_month == 1
    assert recap.average_finished_per_month == round(2 / 6, 2)
    assert recap.busiest_day.date == date(2025, 1, 12)
    assert recap.busiest_day.titles == ["Elden", "Up"]
    assert recap.weekdays[date(2025, 1, 12).weekday()] == 2
    assert recap.longest_streak.days == 3
    assert {g.label: g.items[0].name for g in recap.genres} == {"Games": "RPG", "Movies & TV": "Animation"}
    assert {g.label for g in recap.creators} == {"Studios", "Platforms"}
    assert recap.average_rating == 9
    assert [e.title for e in recap.top_rated] == ["Elden", "Up"]
    assert recap.most_logged[0].entry.title == "Elden" and recap.most_logged[0].days == 3
    assert recap.first_log.entry.title == "Elden" and recap.last_log.entry.title == "Dune"
    assert recap.playtime_minutes == 600
    assert recap.movie_minutes == 96
    assert recap.available_years == [2024]  # 2025 is still running on TODAY


def test_build_recap_for_an_empty_year():
    recap = build_recap([entry(finished_at=utc(2024, 1, 1), status="Finished")], 2023, TODAY)
    assert recap.active_total == 0
    assert recap.busiest_month is None and recap.busiest_day is None and recap.longest_streak is None
    assert recap.average_rating is None
    assert recap.months_elapsed == 12
    assert recap.available_years == [2024]


def test_display_title_adds_season_unless_hidden():
    assert display_title(entry(title="Show", season_name="Season 2")) == "Show: Season 2"
    assert display_title(entry(title="Show", season_name="Season 2", hide_season_name=True)) == "Show"
    assert display_title(entry(title="Show")) == "Show"


def test_playtime_only_counts_in_the_finish_year():
    still_playing = entry(1, playtime=900, played_dates=[date(2025, 2, 1)])
    finished_last_year = entry(2, playtime=300, status="Finished", finished_at=utc(2024, 12, 1),
                               played_dates=[date(2025, 1, 3)])
    finished = entry(3, playtime=120, status="Finished", finished_at=utc(2025, 4, 1))
    recap = build_recap([still_playing, finished_last_year, finished], 2025, TODAY)
    assert recap.playtime_minutes == 120


def test_show_runtime_counts_in_the_finish_year():
    finished = entry(1, media_type="Series", status="Watched", finished_at=utc(2025, 3, 1), total_runtime=500)
    season = entry(2, media_type="Anime", status="Watched", finished_at=utc(2025, 5, 1), total_runtime=240)
    watching = entry(3, media_type="Series", status="Watching", total_runtime=900, played_dates=[date(2025, 2, 1)])
    last_year = entry(4, media_type="Anime", status="Watched", finished_at=utc(2024, 5, 1), total_runtime=100)
    recap = build_recap([finished, season, watching, last_year], 2025, TODAY)
    assert (recap.series_minutes, recap.anime_minutes) == (500, 240)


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


def test_release_year_from_date_or_free_text():
    assert release_year(entry(release_date=utc(1998, 11, 19))) == 1998
    assert release_year(entry(first_publish_date="September 21, 1937")) == 1937
    assert release_year(entry(first_publish_date="ca. 0999 or 1605")) == 1605
    assert release_year(entry(first_publish_date="unknown")) is None
    assert release_year(entry()) is None


def test_release_eras_counts_new_titles_and_finds_the_oldest():
    entries = [
        entry(1, title="New", release_date=utc(2025, 3, 1)),
        entry(2, title="Classic", release_date=utc(1994, 5, 1)),
        entry(3, title="Book", media_type="Book", first_publish_date="1997"),
        entry(4, title="Undated"),
    ]
    eras = release_eras(entries, 2025)
    assert (eras.dated_count, eras.new_count, eras.average_year) == (3, 1, round((2025 + 1994 + 1997) / 3))
    assert (eras.oldest.entry.title, eras.oldest.release_year) == ("Classic", 1994)
    assert [(d.name, d.count) for d in eras.decades] == [("1990s", 2), ("2020s", 1)]
    assert release_eras([entry(4)], 2025) is None


def test_year_summary_and_previous_year_in_recap():
    entries = [
        entry(1, status="Finished", finished_at=utc(2024, 2, 1), played_dates=[date(2024, 1, 31)]),
        entry(2, played_dates=[date(2025, 1, 1)]),
    ]
    summary = year_summary(entries, 2024)
    assert (summary.active_total, summary.finished_total, summary.logged_days, summary.total_logs) == (1, 1, 2, 2)
    assert year_summary(entries, 2023) is None
    assert build_recap(entries, 2025, TODAY).previous_year.year == 2024


def test_shared_with_friends_matches_titles_active_in_the_year():
    mine = [
        entry(1, title="Elden", external_id="igdb_1", played_dates=[date(2025, 1, 1), date(2025, 1, 2)]),
        entry(2, title="Hades", external_id="igdb_2", played_dates=[date(2025, 3, 1)]),
        entry(3, title="Old", external_id="igdb_3", played_dates=[date(2024, 3, 1)]),
    ]
    friends = {
        "bob": [entry(10, external_id="igdb_2", played_dates=[date(2025, 6, 1)]),
                entry(11, external_id="igdb_1", finished_at=utc(2025, 2, 1), status="Finished")],
        "anna": [entry(12, external_id="igdb_1", played_dates=[date(2025, 9, 9)]),
                 entry(13, external_id="igdb_3", played_dates=[date(2025, 1, 1)])],  # not mine in 2025
        "carl": [entry(14, external_id="igdb_2", played_dates=[date(2024, 1, 1)])],  # not in 2025
    }
    shared = shared_with_friends(mine, friends, 2025)
    assert [(f.username, f.shared_count) for f in shared] == [("bob", 2), ("anna", 1)]
    assert [e.title for e in shared[0].titles] == ["Elden", "Hades"]
    many = [entry(i, title=f"T{i}", external_id=f"igdb_{i}", played_dates=[date(2025, 1, 1)]) for i in range(20, 27)]
    assert shared_with_friends(many, {"bob": many}, 2025)[0].shared_count == 7
    assert len(shared_with_friends(many, {"bob": many}, 2025)[0].titles) == 7
    assert build_recap(mine, 2025, TODAY).friends == []


def test_title_key_skips_manual_ids_and_folds_seasons():
    assert title_key("tmdb_tv_42_s2") == "tmdb_tv_42"
    assert title_key("tmdb_tv_42") == "tmdb_tv_42"
    assert title_key("igdb_7") == "igdb_7"
    assert title_key("123") is None and title_key("") is None
    mine = [entry(1, title="Show", external_id="tmdb_tv_42_s2", played_dates=[date(2025, 1, 1)]),
            entry(2, title="Custom", external_id="123", played_dates=[date(2025, 1, 1)])]
    bob = [entry(3, external_id="tmdb_tv_42", played_dates=[date(2025, 2, 1)]),
           entry(4, external_id="123", played_dates=[date(2025, 2, 1)])]
    shared = shared_with_friends(mine, {"bob": bob}, 2025)
    assert [e.title for e in shared[0].titles] == ["Show"]


def test_covers_are_unique_most_logged_first_and_capped():
    days = lambda n: {date(2025, 1, d) for d in range(1, n + 1)}
    a = entry(1, title="A", poster_path="a.jpg")
    b = entry(2, title="B", poster_path="b.jpg")
    same = entry(3, title="C", poster_path="a.jpg")  # e.g. two seasons sharing one cover
    bare = entry(4, title="D", poster_path=None)
    active = [(a, days(1)), (b, days(3)), (same, days(2)), (bare, days(5))]
    assert year_covers(active) == ["b.jpg", "a.jpg"]
    assert year_covers(active, limit=1) == ["b.jpg"]


def test_per_day_stats_start_with_2027():
    game = entry(1, playtime=300, status="Finished", finished_at=utc(2026, 5, 1), played_minutes={"2026-05-01": 90})
    show = entry(2, media_type="Series", watched_episodes={"2026-05-01": 3})
    recap = build_recap([game, show], 2026, date(2027, 6, 15))
    assert recap.playtime_minutes == 300
    assert (recap.gaming, recap.watching, recap.longest_play_day, recap.biggest_episode_day) == (None,) * 4


def test_gaming_year_sums_days_and_falls_back_to_finished_playtime():
    # Lifetime playtime is not added on top of day values, even when only some days have one.
    per_day = entry(1, title="B", playtime=900, status="Finished", finished_at=utc(2027, 3, 3),
                    played_dates=[date(2027, 3, 1), date(2027, 3, 2), date(2027, 3, 3)],
                    played_minutes={"2027-03-01": 60, "2027-03-02": 120, "2026-12-31": 500})
    fallback = entry(2, title="A", playtime=400, status="Finished", finished_at=utc(2027, 4, 2),
                     played_dates=[date(2027, 4, 1)])
    unfinished = entry(3, playtime=700, played_dates=[date(2027, 3, 1)])
    recap = build_recap([per_day, fallback, unfinished], 2027, date(2028, 1, 1))
    gaming = recap.gaming
    assert recap.playtime_minutes == gaming.minutes == 580
    assert gaming.play_days == 5
    assert gaming.average_minutes_per_day == 145  # 580 / (2 day values + 2 fallback days)
    assert [(item.entry.id, item.minutes) for item in gaming.top] == [(2, 400), (1, 180)]
    # The marathon day ignores the fallback playtime.
    day = recap.longest_play_day
    assert (day.date, day.amount, day.titles) == (date(2027, 3, 2), 120, ["B"])


def test_no_gaming_or_marathon_without_playtime():
    recap = build_recap([entry(1, played_dates=[date(2027, 1, 1)])], 2027, date(2028, 1, 1))
    assert (recap.gaming, recap.longest_play_day, recap.playtime_minutes) == (None, None, 0)


def test_watching_year_counts_episodes_per_day():
    show = entry(1, title="Show", media_type="Series", status="Watching", season_name="Season 2",
                 watched_episodes={"2027-02-01": 2, "2027-02-02": 4, "2028-01-01": 9})
    anime = entry(2, title="Anime", media_type="Anime", status="Watching",
                  watched_episodes={"2027-02-02": 3, "2027-02-05": 1})
    recap = build_recap([show, anime], 2027, date(2028, 1, 1))
    watching = recap.watching
    assert (watching.episodes, watching.watch_days, watching.average_episodes_per_day) == (10, 3, 3.3)
    assert [(item.entry.id, item.episodes) for item in watching.top] == [(1, 6), (2, 4)]
    day = recap.biggest_episode_day
    assert (day.date, day.amount, day.titles) == (date(2027, 2, 2), 7, ["Show: Season 2", "Anime"])


def test_day_values_skips_bad_keys_and_values():
    values = {"2027-01-01": 30, "bad": 5, "2027-01-02": 0, "2027-01-03": "x", "2026-01-01": 9}
    assert day_values(values, 2027) == {date(2027, 1, 1): 30}
    assert day_values(None, 2027) == {}


def finished(id, start, end, **fields):
    values = {"title": f"T{id}", "status": "Played", **fields}
    return entry(id, started_at=start, finished_at=end, **values)


def test_finish_tempo_needs_two_different_spans_and_skips_movies():
    quick = finished(1, utc(2025, 3, 1), utc(2025, 3, 2))
    slow = finished(2, utc(2024, 11, 1), utc(2025, 3, 2))
    movie = finished(3, utc(2025, 5, 1), utc(2025, 5, 1), media_type="Movie", status="Watched")
    assert finish_tempo([quick, movie], 2025) is None  # the movie is no candidate
    assert finish_tempo([quick, finished(4, utc(2025, 6, 1), utc(2025, 6, 2))], 2025) is None  # same length
    assert finish_tempo([quick, finished(5, utc(2025, 4, 1), utc(2025, 3, 1))], 2025) is None  # start after finish
    tempo = build_recap([quick, slow, movie], 2025, TODAY).tempo
    assert (tempo.fastest.entry.id, tempo.fastest.days, tempo.fastest.start) == (1, 2, date(2025, 3, 1))
    assert (tempo.longest.entry.id, tempo.longest.days) == (2, 122)
    # Ties go to the later finish.
    later = finished(6, utc(2025, 6, 1), utc(2025, 6, 2))
    assert finish_tempo([quick, later, slow], 2025).fastest.entry.id == 6


def test_year_achievements_filters_the_year_and_ranks_the_rarest():
    def track(id, *tiers):
        return schemas.Achievement(
            id=id, kind=id, category="collection", value=0,
            tiers=[
                schemas.AchievementTier(threshold=n, rarity=rarity, unlocked=day is not None, unlocked_at=day)
                for n, (rarity, day) in enumerate(tiers, start=1)
            ],
        )

    earned = [
        track("a", ("Bronze", date(2025, 1, 1)), ("Gold", date(2025, 2, 1)), ("Mythic", None)),
        track("b", ("Gold", date(2025, 3, 1)), ("Platinum", date(2024, 3, 1))),
        track("c", ("Silver", date(2025, 4, 1))),
    ]
    result = year_achievements(earned, 2025)
    assert result.count == 4
    assert result.rarity_counts == {"Bronze": 1, "Silver": 1, "Gold": 2}
    assert [(t.id, t.tier, t.rarity) for t in result.rarest] == [("b", 0, "Gold"), ("a", 1, "Gold"), ("c", 0, "Silver")]
    assert year_achievements(earned, 2023) is None
    assert build_recap([], 2025, TODAY).achievements is None
    assert build_recap([], 2025, TODAY, achievements=earned).achievements.count == 4


def test_books_finished_in_the_year_count_their_reading_time():
    book = entry(1, media_type="Book", status="Read", finished_at=utc(2025, 3, 1), number_of_pages=100)
    undated = entry(2, media_type="Book", status="Read", number_of_pages=100)
    assert build_recap([book, undated], 2025, TODAY).book_minutes == 150
