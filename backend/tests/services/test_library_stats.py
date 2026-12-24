from datetime import date, datetime, timezone

import pytest

from app import models, schemas
from app.services import library_stats
from app.services.library_stats import HIDDEN_WITH, Extras, ListSize, build, for_friend, of_type
from app.services.profile_stats import profile_highlights

TODAY = date(2026, 6, 30)


def at(year, month, day):
    return datetime(year, month, day, tzinfo=timezone.utc)


def entry(entry_id, **fields):
    values = {"title": f"T{entry_id}", "media_type": "Game", "status": "Finished", "external_id": f"igdb_{entry_id}"}
    return models.MediaEntry(id=entry_id, **{**values, **fields})


class Page:
    """Looks numbers up by key; keys are unique across sections."""

    def __init__(self, sections):
        self.ids = [s.id for s in sections]
        self.figures = {f.key: f for s in sections for f in s.figures}
        self.tables = {t.key: t for s in sections for t in s.tables}
        assert len(self.figures) == sum(len(s.figures) for s in sections)
        assert len(self.tables) == sum(len(s.tables) for s in sections)

    def value(self, key):
        return self.figures[key].value if key in self.figures else None

    def coverage(self, key):
        found = self.figures.get(key) or self.tables[key]
        return found.covered, found.total

    def rows(self, key):
        return {row.name: row.values for row in self.tables[key].rows} if key in self.tables else None


def page(entries, **extras):
    return Page(build(entries, Extras(**extras), TODAY))


def test_no_entries_means_no_sections():
    assert build([], Extras(), TODAY) == []


@pytest.mark.parametrize("fields", [
    {},
    {"status": "Wishlist"},
    {"media_type": "Movie", "status": "Watchlist"},
    {"media_type": "Series", "status": "Watching", "external_id": "manual_x"},
    {"media_type": "Book", "status": "Read", "genres": [], "authors": ["", " "], "first_publish_date": "unknown"},
])
def test_one_bare_entry_has_no_averages_and_does_not_fail(fields):
    result = page([entry(1, **fields)], lists=[], prices={})
    assert result.value("titles") == 1
    assert result.value("unrated") == 1
    for key in ("rating_average", "minutes", "span_average", "release_average", "journal_days", "queue_wait"):
        assert result.value(key) is None
    assert "time" not in result.ids and "journal" not in result.ids and "credits" not in result.ids


def test_overview_counts_and_rates():
    result = page([
        entry(1, finished_at=at(2026, 5, 2), started_at=at(2025, 12, 1), created_at=at(2025, 11, 1), playtime=90),
        entry(2, status="Played"),  # Finished without a date.
        entry(3, status="Dropped", finished_at=at(2026, 1, 1)),  # An end date does not finish a dropped title.
        entry(4, status="Wishlist"),
        entry(5, media_type="Movie", status="Watching"),
        entry(6, media_type="Book", status="Backlog"),
    ], joined=date(2026, 6, 1))
    assert [result.value(k) for k in ("titles", "begun", "finished", "finished_this_year")] == [6, 4, 2, 1]
    assert (result.value("completion_rate"), result.value("drop_rate")) == (50.0, 25.0)
    # One dated finish in May and June 2026.
    assert result.value("finished_per_month") == 0.5 and result.coverage("finished_per_month") == (1, 2)
    assert result.value("member_days") == 30
    assert result.rows("by_type") == {"Game": [4, 66.7], "Movie": [1, 16.7], "Book": [1, 16.7]}
    assert result.rows("by_status") == {
        "Active": [1, 16.7], "Finished": [1, 16.7], "Played": [1, 16.7], "Dropped": [1, 16.7],
        "Queue": [1, 16.7], "Wishlist": [1, 16.7],
    }
    assert result.rows("rates_by_type") == {"Game": [3, 66.7, 33.3], "Movie": [1, 0.0, 0.0]}
    # Columns: added, started, finished, time of the titles finished in the year.
    assert result.rows("by_year") == {"2026": [0, 0, 1, 90], "2025": [1, 1, 0, None]}


def test_ratings():
    rated = [(1, 10, "RPG", 1999), (2, 8, "RPG", 1998), (3, 9, "rpg", 2005), (4, 2, "Puzzle", 2001),
             (5, 4, "Puzzle", 2002), (6, 3, "Puzzle", 2003), (7, 3, "Rare", None)]
    entries = [
        entry(i, rating=r, genres=[g], release_date=at(y, 1, 1) if y else None, finished_at=at(2025, 1, 1))
        for i, r, g, y in rated
    ]
    result = page([*entries, entry(8, rating=0), entry(9, media_type="Movie", status="Watched", rating=5)])
    assert (result.value("rated"), result.value("unrated"), result.value("unrated_share")) == (8, 1, 11.1)
    assert result.value("rating_average") == 5.5  # 44 / 8
    assert result.value("rating_median") == 4.5  # 2 3 3 4 | 5 8 9 10
    assert result.value("rating_mode") == 3
    # Names differing only in case are one genre; "Rare" has too few ratings for an average.
    assert result.rows("rating_by_genre") == {"RPG": [9.0, 3], "Puzzle": [3.0, 3]}
    assert (result.figures["genre_best"].name, result.figures["genre_worst"].name) == ("RPG", "Puzzle")
    assert "genre_best" not in page(entries[:3]).figures  # One genre has nothing to compare with.
    assert result.rows("rating_by_decade") == {"2000": [4.5, 4]}
    assert result.rows("rating_by_year") == {"2025": [5.5714, 7]}
    assert result.rows("rating_by_type")["Movie"] == [5.0, 5.0, 1, 0.0]
    assert result.rows("rating_distribution")["3"] == [2, 25.0]


def test_time_matches_the_profile_and_counts_repeats():
    entries = [
        entry(1, playtime=600, number_of_rewatches=2),  # Playtime already includes replays.
        entry(2, media_type="DLC", status="Playing"),  # No playtime yet.
        entry(3, media_type="Movie", status="Watched", runtime=100, number_of_rewatches=1),
        entry(4, media_type="Movie", status="Watchlist", runtime=120),
        entry(5, media_type="Series", status="Watched", total_runtime=400, number_of_episodes=10),
        entry(6, media_type="Anime", status="Watching", total_runtime=200, number_of_episodes=10),
        entry(7, media_type="Book", status="Read"),
    ]
    result = page(entries)
    assert result.value("minutes") == 1200 == profile_highlights(entries, None, TODAY).consumed.total
    assert result.coverage("minutes") == (3, 5)  # The DLC has no playtime, the book no pages.
    assert (result.value("time_average"), result.value("time_median")) == (400, 400)
    assert result.value("time_days") == 0.8
    assert result.value("time_repeats") == 100
    assert result.value("movie_length") == 110
    assert result.value("episode_length") == 30  # 600 minutes over 20 episodes.
    assert result.rows("time_by_type")["Game"] == [600, 50.0, 600]
    assert list(result.rows("time_longest")) == ["T1", "T5", "T3"]
    assert list(result.rows("time_shortest")) == ["T3", "T5", "T1"]


def test_journal():
    entries = [
        entry(1, played_dates=[date(2026, 6, 1), date(2026, 6, 2), date(2026, 6, 3)],
              played_minutes={"2026-06-01": 30, "2026-06-02": 90}),
        entry(2, played_dates=[date(2026, 6, 2), date(2026, 6, 29)], played_minutes={"2026-06-02": 60}),
        entry(3, media_type="Series", status="Watching", played_dates=[date(2026, 6, 29)],
              watched_episodes={"2026-06-29": 4}),
        entry(4),
    ]
    result = page(entries)
    highlights = profile_highlights(entries, None, TODAY)
    assert result.value("journal_days") == highlights.active_days == 4
    assert result.value("logs") == 6
    assert result.value("journal_share") == 13.3  # 4 of 30 days since the first one.
    assert (result.value("logs_per_day"), result.value("days_per_title")) == (1.5, 2.0)
    assert result.value("streak_current") == highlights.current_streak == 1
    streak = result.figures["streak_longest"]
    assert (streak.value, streak.start, streak.end) == (highlights.longest_streak, date(2026, 6, 1), date(2026, 6, 3))
    assert result.value("journal_pause") == 25  # 4 June to 28 June.
    # A tie goes to the earlier day.
    assert (result.value("busiest_day"), result.figures["busiest_day"].start) == (2, date(2026, 6, 2))
    assert (result.value("tracked_minutes"), result.value("session_average")) == (180, 60)
    assert result.coverage("tracked_minutes") == (3, 5)
    longest = result.figures["session_longest"]
    assert (longest.value, longest.entry_id, longest.start) == (90, 1, date(2026, 6, 2))
    record = result.figures["play_day_record"]
    assert (record.value, record.name) == (150, "T1, T2")
    assert (result.value("tracked_episodes"), result.value("episodes_per_day")) == (4, 4.0)
    # Monday 1 and 29 June, Tuesday 2 June, Wednesday 3 June.
    assert result.rows("journal_by_weekday") == {"0": [2, 3], "1": [1, 2], "2": [1, 1]}
    assert result.rows("journal_by_year") == {"2026": [4, 6]}
    assert result.rows("journal_top_months") == {"2026-06": [4, 6]}
    assert result.rows("most_logged") == {"T1": [3], "T2": [2], "T3": [1]}


def test_pace():
    result = page([
        entry(1, started_at=at(2026, 1, 1), finished_at=at(2026, 1, 10), created_at=at(2025, 12, 22),
              played_dates=[date(2026, 1, 1), date(2026, 1, 9), date(2026, 1, 10)]),
        entry(2, started_at=at(2026, 2, 1), finished_at=at(2026, 2, 1), created_at=at(2026, 3, 1)),
        entry(3, started_at=at(2026, 3, 2), finished_at=at(2026, 3, 1)),  # Dates the wrong way round.
        entry(4, media_type="Movie", status="Watched", started_at=at(2026, 1, 1), finished_at=at(2026, 1, 1)),
        entry(5, status="Playing", started_at=at(2026, 6, 20)),
        entry(6, status="Playing"),
    ])
    assert result.value("span_average") == 5.5 and result.coverage("span_average") == (2, 3)
    assert result.value("same_day") == 1
    assert result.rows("span_fastest") == {"T2": [1], "T1": [10]}
    assert list(result.rows("span_slowest")) == ["T1", "T2"]
    # Title 2 was added after its start, so it never waited.
    assert result.value("wait_average") == 10 and result.coverage("wait_average") == (1, 5)
    assert result.rows("in_progress") == {"T5": [10]} and result.coverage("in_progress") == (1, 2)
    assert result.rows("longest_breaks") == {"T1": [8]}


def test_names_count_a_title_once_and_average_only_enough_ratings():
    result = page([
        entry(1, genres=["RPG", "rpg "], developers=["A"], rating=8, playtime=60, platform_played_on="PC"),
        entry(2, genres=["RPG"], developers=["B"], rating=9, playtime=30, platform_played_on="PC"),
        entry(3, genres=["RPG"], developers=["A"], rating=10, status="Dropped"),
        entry(4, status="Wishlist"),
        entry(5, media_type="Book", status="Read", authors=["Ann"], publishers=["P"]),
    ])
    # Columns: titles, finished, time, average rating.
    assert result.rows("genres") == {"RPG": [3, 2, 90, 9.0]}
    assert result.coverage("genres") == (3, 5)
    assert result.rows("developers") == {"A": [2, 1, 60], "B": [1, 1, 30]}  # Too few ratings: no such column.
    assert result.rows("platforms") == {"PC": [2, 2, 90]} and result.coverage("platforms") == (2, 3)
    assert result.rows("authors") == {"Ann": [1, 1]}
    assert result.rows("directors") is None


def test_long_lists_are_cut_but_keep_their_size():
    result = page([entry(1, genres=[f"G{i:02}" for i in range(60)])])
    assert len(result.tables["genres"].rows) == 50 and result.tables["genres"].size == 60


def test_releases():
    result = page([
        entry(1, release_date=at(1998, 5, 1), finished_at=at(2008, 1, 1)),
        entry(2, release_date=at(2026, 1, 1), finished_at=at(2026, 2, 1)),
        entry(3, release_date=at(2026, 12, 1), status="Wishlist"),
        entry(4, media_type="Book", status="Read", first_publish_date="June 1990"),
        entry(5),
    ])
    assert result.value("release_average") == 2010 and result.coverage("release_average") == (4, 5)
    assert result.value("release_median") == 2012
    assert (result.value("release_this_year"), result.value("unreleased")) == (2, 1)
    assert (result.value("age_at_finish"), result.value("finished_fresh")) == (5.0, 1)
    assert result.coverage("age_at_finish") == (2, 4)
    assert result.rows("decades") == {"2020": [2, 1], "1990": [2, 2]}
    assert list(result.rows("release_oldest")) == ["T4", "T1", "T2", "T3"]


def test_shows_and_repeats():
    show = {"media_type": "Series"}
    result = page([
        entry(1, **show, status="Watched", external_id="tmdb_tv_5_s1", season_number=1, number_of_episodes=8),
        entry(2, **show, status="Watching", external_id="tmdb_tv_5_s2", season_number=2, number_of_episodes=8,
              watched_episodes={"2026-01-01": 3}, episodes_adjustment=1),
        entry(3, **show, status="Watched", external_id="tmdb_tv_6", number_of_seasons=3, number_of_episodes=30),
        entry(4, **show, status="Watched", external_id="manual_a"),
        entry(5, number_of_rewatches=2, rewatch_dates=[date(2026, 1, 1)]),
    ])
    assert (result.value("shows"), result.value("season_entries")) == (3, 2)
    assert result.value("episodes_watched") == 8 + 4 + 30
    assert result.value("seasons_finished") == 4 and result.coverage("seasons_finished") == (2, 3)
    assert result.value("episodes_average") == 15.3
    assert (result.value("repeats"), result.value("repeated_titles"), result.value("repeated_share")) == (2, 1, 20.0)
    assert result.value("repeat_days") == 1
    assert result.rows("most_episodes") == {"T3": [30], "T1": [8], "T2": [4]}


def test_planned():
    result = page([
        entry(1, status="Backlog", created_at=at(2026, 6, 20)),
        entry(2, media_type="Movie", status="Watchlist", runtime=100, created_at=at(2026, 6, 10)),
        entry(3, media_type="Series", status="Watchlist", total_runtime=300),
        entry(4, status="Wishlist"),
        entry(5, finished_at=at(2026, 6, 1)),
        entry(6, finished_at=at(2024, 6, 1)),  # Too long ago for the current pace.
    ])
    assert (result.value("queue"), result.value("wishlist"), result.value("queue_share")) == (3, 1, 50.0)
    assert result.value("queue_minutes") == 400 and result.coverage("queue_minutes") == (2, 3)
    assert result.value("queue_months") == 36.0  # 3 titles at 1 a year.
    assert result.value("queue_wait") == 15 and result.coverage("queue_wait") == (2, 3)
    assert result.rows("queue_oldest") == {"T2": [20], "T1": [10]}
    assert result.rows("queue_by_type") == {"Game": [1, 1, None], "Movie": [1, 0, 100], "Series": [1, 0, 300]}


def test_collection_and_gaps():
    result = page(
        [
            entry(1, is_favorite=True, notes="four", rating=8, poster_path="x", playtime=5),
            entry(2, media_type="Movie", status="Watchlist", runtime=90),
        ],
        lists=[ListSize("Empty", []), ListSize("Best", [1, 2])], showcase=3, prices={1: 1999},
    )
    assert (result.value("lists"), result.value("listed_titles"), result.value("listed_share")) == (2, 2, 100.0)
    assert (result.value("favorites"), result.value("favorites_share"), result.value("showcase")) == (1, 50.0, 3)
    assert (result.value("notes"), result.value("notes_length")) == (1, 4)
    assert result.rows("list_sizes") == {"Best": [2], "Empty": [0]}
    assert result.rows("priciest") == {"T1": [1999]}
    # Columns: missing, titles that could have it, share.
    gaps = result.rows("gaps")
    assert gaps["rating"] == [0, 1, 0.0]
    assert gaps["cover"] == [1, 2, 50.0]
    assert gaps["finish"] == [1, 1, 100.0]
    assert gaps["runtime"] == [0, 1, 0.0]


def test_type_filter():
    entries = [entry(1), entry(2, media_type="DLC"), entry(3, media_type="Movie", status="Watched")]
    assert [e.id for e in of_type(entries, "Game/DLC")] == [1, 2]
    assert [e.id for e in of_type(entries, "Movie")] == [3]
    assert of_type(entries, "Book") == []


def full_sections():
    entries = [
        entry(i, rating=8, playtime=60, genres=["RPG"], notes="private", is_favorite=True, release_date=at(2020, 1, 1),
              started_at=at(2026, 1, i), finished_at=at(2026, 1, i + 2), created_at=at(2025, 1, 1),
              rewatch_dates=[date(2026, 1, i)], number_of_rewatches=1,
              played_dates=[date(2026, 1, i), date(2026, 1, i + 2)])
        for i in range(1, 4)
    ] + [entry(9, media_type="Series", status="Watchlist"), entry(10, status="Playing", started_at=at(2026, 1, 1))]
    entries.append(entry(11, media_type="Series", status="Watched", number_of_seasons=1, number_of_episodes=3))
    summary = schemas.AchievementSummary(
        level=2, points=150, xp_sources={"finished": 150}, level_start=100, level_end=240, unlocked=1, total=4,
        stars=0, rarity_counts={"Bronze": 1},
    )
    extras = Extras(joined=date(2025, 1, 1), lists=[library_stats.ListSize("Best", [1])], showcase=1, prices={1: 999}, achievements=summary)
    return build(entries, extras, TODAY)


def keys(sections):
    found = set()
    for part in sections:
        found |= {part.id, *(f.key for f in part.figures)}
        for item in part.tables:
            found |= {item.key, *(c.key for c in item.columns)}
            if item.names == "gap":
                found |= {row.name for row in item.rows}
    return found


def test_friends_never_see_anything_about_notes():
    assert {"notes", "notes_length"} <= keys(full_sections())
    assert not {"notes", "notes_length"} & keys(for_friend(full_sections(), []))


@pytest.mark.parametrize("hidden", HIDDEN_WITH)
def test_hidden_profile_sections_take_their_numbers_along(hidden):
    everything = keys(full_sections())
    assert HIDDEN_WITH[hidden] <= everything  # No stale key that would silently hide nothing.
    assert not HIDDEN_WITH[hidden] & keys(for_friend(full_sections(), [hidden]))


def test_hiding_a_column_keeps_the_others():
    result = Page(for_friend(full_sections(), ["rating"]))
    assert [c.key for c in result.tables["genres"].columns] == ["count", "finished", "minutes"]
    assert result.rows("genres") == {"RPG": [3, 3, 180]}


def test_every_profile_section_has_a_rule():
    from typing import get_args

    from app.schemas.user import HiddenData, ProfileSection

    assert set(HIDDEN_WITH) == {*get_args(ProfileSection), *get_args(HiddenData)}
    assert library_stats.TYPE_ORDER == ["Game", "DLC", "Movie", "Series", "Anime", "Book"]
