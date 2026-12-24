from datetime import date, datetime, timedelta, timezone

import pytest
from pydantic import ValidationError

from app.schemas import MediaEntryCreate


def make(**fields):
    values = {"title": "Celeste", "media_type": "Game", "status": "Playing", "external_id": "igdb_1"}
    return MediaEntryCreate(**{**values, **fields})


def test_status_must_fit_media_type():
    with pytest.raises(ValidationError, match="not allowed for the type 'Book'"):
        make(media_type="Book", status="Watched")
    assert make(media_type="Book", status="Read").status.value == "Read"


def test_unknown_media_type_is_rejected():
    with pytest.raises(ValidationError):
        make(media_type="Podcast")


def test_playtime_only_for_games_and_dlc():
    assert make(media_type="DLC", playtime=90).playtime == 90
    with pytest.raises(ValidationError, match="Playtime"):
        make(media_type="Movie", status="Watched", playtime=90)
    with pytest.raises(ValidationError):
        make(playtime=-1)


def test_played_minutes_only_for_logged_game_days():
    entry = make(played_dates=[date(2025, 1, 1)], played_minutes={"2025-01-01": 45, "2025-01-09": 30})
    assert entry.played_minutes == {date(2025, 1, 1): 45}
    assert make(played_minutes={"2025-01-09": 30}).played_minutes is None
    with pytest.raises(ValidationError, match="games and DLCs"):
        make(media_type="Movie", status="Watched", played_dates=[date(2025, 1, 1)], played_minutes={"2025-01-01": 5})
    for minutes in (0, 1441):
        with pytest.raises(ValidationError, match="1 and 1440"):
            make(played_dates=[date(2025, 1, 1)], played_minutes={"2025-01-01": minutes})


def test_watched_episodes_only_for_logged_series_days():
    show = {"media_type": "Series", "status": "Watching", "played_dates": [date(2025, 1, 1)]}
    entry = make(**show, watched_episodes={"2025-01-01": 3, "2025-01-09": 2}, episodes_adjustment=-1)
    assert entry.watched_episodes == {date(2025, 1, 1): 3} and entry.episodes_adjustment == -1
    assert make(**{**show, "played_dates": None}, watched_episodes={"2025-01-09": 2}).watched_episodes is None
    for fields in ({"watched_episodes": {"2025-01-01": 2}}, {"episodes_adjustment": 1}):
        with pytest.raises(ValidationError, match="series and anime"):
            make(played_dates=[date(2025, 1, 1)], **fields)
    with pytest.raises(ValidationError, match="1 and 10000"):
        make(**show, watched_episodes={"2025-01-01": 0})


def test_rewatches_not_allowed_for_books():
    assert make(media_type="Movie", status="Watched", number_of_rewatches=2).number_of_rewatches == 2
    with pytest.raises(ValidationError, match="not allowed for books"):
        make(media_type="Book", status="Read", number_of_rewatches=1)


def test_zero_rating_means_unrated():
    assert make(rating=0).rating is None
    assert make(rating=None).rating is None
    assert make(rating=1).rating == 1


@pytest.mark.parametrize("rating", [-1, 11])
def test_rating_out_of_range(rating):
    with pytest.raises(ValidationError):
        make(rating=rating)


def test_season_number_starts_at_one():
    with pytest.raises(ValidationError):
        make(media_type="Series", status="Watching", season_number=0)


def test_start_and_finish_days_join_played_dates_sorted_and_unique():
    entry = make(
        played_dates=[date(2025, 3, 5), date(2025, 3, 1), date(2025, 3, 5)],
        started_at=datetime(2025, 2, 1, tzinfo=timezone.utc),
        finished_at=datetime(2025, 3, 1, tzinfo=timezone.utc),
    )
    assert entry.played_dates == [date(2025, 2, 1), date(2025, 3, 1), date(2025, 3, 5)]


def test_no_dates_gives_none():
    entry = make(played_dates=[])
    assert entry.played_dates is None
    assert entry.rewatch_dates is None


def test_rewatch_dates_are_limited_to_played_dates():
    entry = make(
        played_dates=[date(2025, 1, 2), date(2025, 1, 1)],
        rewatch_dates=[date(2025, 1, 2), date(2025, 1, 9), date(2025, 1, 2)],
    )
    assert entry.rewatch_dates == [date(2025, 1, 2)]
    assert make(played_dates=[date(2025, 1, 1)], rewatch_dates=[date(2025, 1, 9)]).rewatch_dates is None


def test_notes_are_trimmed_and_capped():
    assert make(notes="  great  ").notes == "great"
    assert make(notes=" \n ").notes is None
    assert make(notes="x" * 5000).notes == "x" * 5000
    with pytest.raises(ValidationError):
        make(notes="x" * 5001)


@pytest.mark.parametrize("fields", [
    {"title": "x" * 2001},
    {"external_id": "tmdb_movie_" + "9" * 5000},
    {"genres": ["x"] * 501},
    {"genres": ["x" * 2001]},
    {"started_at": "0001-01-01T00:00:00+14:00"},  # Year 0 in UTC: Python could not read the row back.
    {"played_dates": ["9999-12-31"]},
])
def test_values_out_of_range_are_rejected_on_create(fields):
    with pytest.raises(ValidationError, match=f"Too long or out of range: .*{next(iter(fields))}"):
        make(**fields)


def test_limits_leave_room_for_real_values():
    days = [date(2000, 1, 1) + timedelta(days=number) for number in range(9000)]
    entry = make(title="x" * 2000, genres=["x" * 300] * 500, played_dates=days, notes="x" * 5000)
    assert len(entry.played_dates) == 9000
