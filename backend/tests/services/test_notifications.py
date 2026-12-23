from datetime import date, datetime, timedelta, timezone

import httpx
import pytest

from app import models
from app.services import notifications
from app.services.notifications import Entry, find_news
from tests.fakes import add_entry, add_user

TODAY = date(2026, 12, 23)
SINCE = TODAY - timedelta(days=7)
YESTERDAY = TODAY - timedelta(days=1)


def at(day):
    return datetime(day.year, day.month, day.day, tzinfo=timezone.utc)


def entry(id=1, media_type="Game", status="Wishlist", external_id="igdb_1", season=None, release=None, added=date(2026, 1, 1)):
    return Entry(id, media_type, status, external_id, season, release and at(release), added and at(added))


@pytest.fixture
def provider(monkeypatch):
    """Release days by provider id; an exception as value is raised."""
    days = {"games": {}, "movies": {}, "shows": {}}

    def fetch(kind):
        def get(provider_id):
            value = days[kind].get(provider_id, LookupError())
            if isinstance(value, Exception):
                raise value
            return value
        return get

    monkeypatch.setattr(
        notifications.igdb, "fetch_release_days", lambda ids: {i: days["games"][i] for i in ids if i in days["games"]}
    )
    monkeypatch.setattr(notifications.tmdb, "fetch_movie_release_day", fetch("movies"))
    monkeypatch.setattr(notifications.tmdb, "fetch_season_days", fetch("shows"))
    return days


def keys(entries, **options):
    news, _ = find_news(entries, SINCE, TODAY, **options)
    return [item["event_key"] for item in news]


def test_reports_planned_titles_that_came_out(provider):
    provider["games"] = {1: YESTERDAY}
    provider["movies"] = {2: TODAY}
    provider["shows"] = {3: {1: SINCE}}
    assert keys([
        entry(1),
        entry(2, "Movie", "Watchlist", "tmdb_movie_2"),
        entry(3, "Series", "Watchlist", "tmdb_tv_3"),
    ]) == ["release:1", "release:2", "release:3"]


@pytest.mark.parametrize("day", [None, TODAY + timedelta(days=1), SINCE - timedelta(days=1)])
def test_ignores_unknown_future_and_old_dates(provider, day):
    provider["movies"] = {2: day}
    assert keys([entry(2, "Movie", "Watchlist", "tmdb_movie_2")]) == []


def test_only_titles_added_before_their_release_count(provider):
    provider["games"] = {1: YESTERDAY}
    assert keys([entry(added=YESTERDAY)]) == []
    assert keys([entry(added=None)]) == ["release:1"]  # From before created_at existed.
    assert keys([entry(release=date(2020, 1, 1))]) == []  # Already out when it was added.
    assert keys([entry(status="Playing")]) == []
    assert keys([entry(external_id="manual_1")]) == []


def test_postponed_title_is_reported_on_its_new_day(provider):
    provider["games"] = {1: YESTERDAY}
    assert keys([entry(release=date(2026, 9, 1))]) == ["release:1"]


def test_new_season_is_reported_once_on_the_latest_entry(provider):
    provider["shows"] = {5: {1: date(2024, 1, 1), 2: date(2025, 1, 1), 3: YESTERDAY, 4: TODAY + timedelta(days=9)}}
    seasons = [entry(n, "Anime", "Watched", f"tmdb_tv_5_s{n}", season=n) for n in (1, 2)]
    news, complete = find_news(seasons, SINCE, TODAY)
    assert complete
    assert news == [{
        "entry_id": 2, "kind": "season", "event_key": "season:5:3", "season_number": 3, "event_date": YESTERDAY,
    }]


def test_season_with_its_own_entry_is_a_release(provider):
    provider["shows"] = {5: {2: YESTERDAY}}
    watched = entry(1, "Series", "Watched", "tmdb_tv_5_s1", season=1)
    assert keys([watched, entry(2, "Series", "Watchlist", "tmdb_tv_5_s2", season=2)]) == ["release:2"]
    assert keys([watched, entry(2, "Series", "Watching", "tmdb_tv_5_s2", season=2)]) == []


def test_dropped_shows_and_switched_off_kinds_stay_quiet(provider):
    provider["games"] = {1: YESTERDAY}
    provider["shows"] = {5: {2: YESTERDAY}}
    show = entry(2, "Series", "Watched", "tmdb_tv_5")
    assert keys([show._replace(status="Dropped")]) == []
    assert keys([entry(1), show]) == ["release:1", "season:5:2"]
    assert keys([entry(1), show], releases=False) == ["season:5:2"]
    assert keys([entry(1), show], seasons=False) == ["release:1"]


def test_failed_lookup_keeps_the_other_news(provider):
    provider["games"] = {1: YESTERDAY}
    provider["movies"] = {2: httpx.ConnectError("down")}
    news, complete = find_news([entry(1), entry(2, "Movie", "Watchlist", "tmdb_movie_2")], SINCE, TODAY)
    assert [item["event_key"] for item in news] == ["release:1"]
    assert not complete


def test_check_stores_news_once_and_catches_up_after_a_failure(db, provider, monkeypatch):
    monkeypatch.setattr(notifications, "SessionLocal", lambda: db)
    today = datetime.now(timezone.utc).date()
    add_user(db, "alice")
    add_entry(db, "alice", status="Wishlist", external_id="igdb_1", created_at=at(date(2025, 1, 1)))
    movie = add_entry(
        db, "alice", media_type="Movie", status="Watchlist", external_id="tmdb_movie_2", created_at=at(date(2025, 1, 1))
    )
    settings = models.NotificationSettings(username="alice", covered_until=today - timedelta(days=30))
    db.add(settings)
    provider["games"] = {1: today}
    provider["movies"] = {2: httpx.ConnectError("down")}

    notifications.check_for_news("alice")
    assert settings.covered_until == today - timedelta(days=30)
    provider["movies"] = {2: today - timedelta(days=20)}
    notifications.check_for_news("alice")

    assert [n.kind for n in db.rows(models.Notification)] == ["release", "release"]
    assert db.rows(models.Notification)[1].entry_id == movie.id
    assert settings.covered_until == today
