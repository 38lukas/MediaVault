from datetime import date, datetime, timedelta, timezone

import httpx
import pytest

from app import models
from app.services import notifications
from app.services.external import steam
from app.services.external.steam import Price
from app.services.notifications import Entry, Sale, find_news, find_sales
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
    days = {"games": {}, "movies": {}, "shows": {}, "apps": {}, "prices": {}}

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
    monkeypatch.setattr(
        notifications.igdb, "steam_apps_for_games", lambda ids: {i: days["apps"][i] for i in ids if i in days["apps"]}
    )

    def fetch_prices(app_ids):
        if isinstance(days["prices"], Exception):
            raise days["prices"]
        return {i: days["prices"][i] for i in app_ids if i in days["prices"]}

    monkeypatch.setattr(steam, "fetch_prices", fetch_prices)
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


def test_finds_sales_of_wishlist_games(provider):
    provider["apps"] = {1: [10, 11], 2: [20], 3: [30]}
    provider["prices"] = {11: Price(60, 799), 20: Price(40, 1199), 30: Price(75, 499)}
    games = [entry(1), entry(2, external_id="igdb_2"), entry(3, status="Backlog", external_id="igdb_3"), entry(4, external_id="igdb_4")]
    assert find_sales(games, 50) == {1: Sale(11, 60, 799)}
    assert set(find_sales(games, 25)) == {1, 2}
    provider["prices"] = httpx.ConnectError("down")
    assert find_sales(games, 50) is None


def test_sale_notification_follows_the_sale(db, provider, monkeypatch):
    monkeypatch.setattr(notifications, "SessionLocal", lambda: db)
    add_user(db, "alice")
    add_entry(db, "alice", status="Wishlist", external_id="igdb_1", created_at=at(date(2025, 1, 1)))
    settings = models.NotificationSettings(username="alice")
    db.add(settings)
    provider["apps"] = {1: [10]}

    def check(price):
        provider["prices"] = {10: price} if isinstance(price, Price) else price
        notifications.check_for_news("alice")
        return [(n.discount_percent, n.price_cents, n.read) for n in db.rows(models.Notification)]

    assert check(Price(50, 1000)) == [(50, 1000, False)]
    db.rows(models.Notification)[0].read = True
    assert check(Price(50, 1000)) == [(50, 1000, True)]
    assert check(httpx.ConnectError("down")) == [(50, 1000, True)]
    assert check(Price(75, 500)) == [(75, 500, False)]
    assert check(Price(0, 2000)) == []
    assert check(Price(50, 1000)) == [(50, 1000, False)]
    settings.sales = False
    assert check(Price(50, 1000)) == []


def test_check_sales_uses_the_wishlist_as_it_is_now(db, provider):
    add_user(db, "alice")
    first = add_entry(db, "alice", status="Wishlist", external_id="igdb_1")
    second = add_entry(db, "alice", status="Backlog", external_id="igdb_2")
    provider["apps"], provider["prices"] = {1: [10], 2: [20]}, {10: Price(50, 1000), 20: Price(80, 200)}

    def check():
        return notifications.check_sales(db, "alice"), {n.entry_id for n in db.rows(models.Notification)}

    assert check() == (1, {first.id})
    first.status, second.status = "Playing", "Wishlist"
    assert check() == (1, {second.id})
    provider["prices"] = httpx.ConnectError("down")
    assert check() == (None, {second.id})


def test_removed_notifications_stay_away_until_the_user_checks_again(db, provider, monkeypatch):
    monkeypatch.setattr(notifications, "SessionLocal", lambda: db)
    add_user(db, "alice")
    today = datetime.now(timezone.utc).date()
    add_entry(db, "alice", status="Wishlist", external_id="igdb_1", created_at=at(date(2025, 1, 1)))
    db.add(models.NotificationSettings(username="alice"))
    provider["games"], provider["apps"], provider["prices"] = {1: today}, {1: [10]}, {10: Price(50, 1000)}

    def visible():
        return {n.kind for n in db.rows(models.Notification) if not n.dismissed}

    notifications.check_for_news("alice")
    assert visible() == {"release", "sale"}
    for item in db.rows(models.Notification):
        item.dismissed = item.read = True
    notifications.check_for_news("alice")
    assert visible() == set()
    assert notifications.check_sales(db, "alice") == 1
    assert visible() == {"sale"}
    assert [n.read for n in db.rows(models.Notification) if n.kind == "sale"] == [False]

    db.rows(models.Notification)[-1].dismissed = True
    provider["prices"] = {10: Price(75, 500)}
    notifications.check_for_news("alice")
    assert "sale" in visible()
