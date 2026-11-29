from datetime import date, datetime, timedelta, timezone

from app import models
from app.services.achievements import AchievementContext, evaluate, level_start, release_year, summarize

TODAY = date(2026, 11, 29)


def entry(**fields):
    values = {"media_type": "Game", "status": "Finished", "finished_at": None, **fields}
    return models.MediaEntry(**values)


def by_id(entries, **ctx):
    return {a.id: a for a in evaluate(AchievementContext(entries=entries, today=TODAY, **ctx))}


def unlocked(achievement):
    return [t.threshold for t in achievement.tiers if t.unlocked]


def test_count_tiers_and_milestone_dates():
    games = [entry(created_at=datetime(2026, 1, day, tzinfo=timezone.utc)) for day in range(1, 13)]
    games.append(entry(media_type="DLC"))
    game_log = by_id(games)["games_logged"]
    assert game_log.value == 12 and unlocked(game_log) == [10]
    assert game_log.tiers[0].unlocked_at == date(2026, 1, 10)


def test_streak_records_the_day_each_length_was_first_reached():
    days = [date(2026, 1, 1) + timedelta(days=i) for i in range(8)] + [date(2026, 3, 1)]
    streak = by_id([entry(played_dates=days)])["streak"]
    assert streak.value == 8
    assert streak.tiers[0].unlocked and streak.tiers[0].unlocked_at == date(2026, 1, 7)


def test_endless_track_earns_stars_past_the_last_tier():
    hours = by_id([entry(playtime=60 * 16_000)])["hours_total"]
    assert hours.tiers[-1].unlocked
    assert hours.stars == 1  # 10,000 h last tier, +5,000 per star


def test_secret_tracks():
    entries = [
        entry(media_type="Movie", status="Watched", genres=["Horror"], played_dates=[date(2025, 10, 31)]),
        entry(rating=1),
    ]
    achievements = by_id(entries)
    assert achievements["halloween"].secret and unlocked(achievements["halloween"]) == [1]
    assert achievements["halloween"].tiers[0].unlocked_at == date(2025, 10, 31)
    assert unlocked(achievements["harsh"]) == [1]
    assert not achievements["leap_day"].tiers[0].unlocked


def test_explorer_tracks_use_release_years_and_groups():
    entries = [
        entry(release_date=datetime(1960, 5, 1, tzinfo=timezone.utc), franchises=["Saga"]),
        entry(media_type="Book", status="Read", first_publish_date="September 21, 1937", authors=["Tolkien"]),
        entry(franchises=["saga "]),
        entry(franchises=["Saga"], status="Backlog"),
    ]
    achievements = by_id(entries)
    assert release_year(entries[1]) == 1937
    assert achievements["classics"].value == TODAY.year - 1937
    assert achievements["franchise"].value == 2  # Backlog does not count; names are case-insensitive.
    assert achievements["decades"].value == 2


def test_season_tracks_per_year_including_the_current_one():
    finished = [
        entry(media_type=kind, status=status, finished_at=datetime(2025, 6, 1, tzinfo=timezone.utc))
        for kind, status in [
            ("Game", "Finished"), ("Movie", "Watched"), ("Series", "Watched"), ("Anime", "Watched"), ("Book", "Read"),
        ]
    ]
    achievements = by_id(finished)
    assert unlocked(achievements["year_variety_2025"]) == [5]
    assert achievements["year_finished_2025"].year == 2025
    assert "year_finished_2026" in achievements  # The running year is always there to work on.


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


def test_grand_finale_needs_every_type_finished_on_one_day():
    day = datetime(2026, 6, 1, 20, tzinfo=timezone.utc)
    kinds = [("Game", "Finished"), ("Movie", "Watched"), ("Series", "Watched"), ("Anime", "Watched")]
    four = [entry(media_type=k, status=s, finished_at=day) for k, s in kinds]
    assert not by_id(four)["grand_finale"].tiers[0].unlocked
    five = four + [entry(media_type="Book", status="Read", finished_at=day)]
    assert by_id(five)["grand_finale"].tiers[0].rarity == "Mythic"
    assert by_id(five)["grand_finale"].tiers[0].unlocked


def test_funny_secrets():
    entries = [
        entry(status="Dropped", playtime=50 * 60),
        entry(media_type="Movie", status="Watched", rating=3, number_of_rewatches=5),
        entry(
            started_at=datetime(2026, 3, 1, 10, tzinfo=timezone.utc),
            finished_at=datetime(2026, 3, 1, 22, tzinfo=timezone.utc),
        ),
        entry(media_type="Movie", status="Watched", genres=["Horror"], played_dates=[date(2026, 11, 13)]),
    ]
    achievements = by_id(entries)
    for secret in ("sunk_cost", "guilty_pleasure", "on_repeat", "speedrun", "friday_13th"):
        assert achievements[secret].tiers[0].unlocked, secret
    assert not achievements["pile_of_shame"].tiers[0].unlocked


def test_the_answer_needs_exactly_42_in_a_closed_year():
    def finishes(year, n):
        return [entry(finished_at=datetime(year, 5, 1, tzinfo=timezone.utc)) for _ in range(n)]

    assert by_id(finishes(2025, 42))["the_answer"].tiers[0].unlocked
    assert not by_id(finishes(2025, 43))["the_answer"].tiers[0].unlocked
    assert not by_id(finishes(2026, 42))["the_answer"].tiers[0].unlocked  # 2026 is still running


def test_ui_secrets_come_from_recorded_unlocks():
    achievements = by_id([], ui_unlocks={"konami": date(2026, 11, 2)})
    assert achievements["konami"].category == "hidden"
    assert achievements["konami"].tiers[0].unlocked_at == date(2026, 11, 2)
    assert not achievements["mirror"].tiers[0].unlocked


def test_every_ui_secret_has_a_track():
    from app.services.achievements import UI_SECRETS, secret_rarity

    assert all(secret_rarity(secret) for secret in UI_SECRETS)
