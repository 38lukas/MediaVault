from datetime import date, datetime, timedelta, timezone

from app import models
from app.services import playtime_sync
from app.services.playtime_sync import SourceGame, SyncSettings
from tests.fakes import FakeSession, add_entry, add_user

LINKED = datetime(2026, 11, 1, tzinfo=timezone.utc)
AFTER = LINKED + timedelta(days=3)
BEFORE = LINKED - timedelta(days=30)
DETAILS = {"name": "Portal 2", "external_id": "igdb_7", "platforms": ["PC (Microsoft Windows)"]}


def game(app_id="620", minutes=60, last=AFTER, igdb_id=1):
    return SourceGame(app_id, "Portal 2", minutes, last, igdb_id)


def no_fetch(_):
    raise AssertionError("IGDB should not be called")


def plan(db, games, **settings):
    return playtime_sync.plan(db, "alice", "steam", games, linked_at=LINKED, settings=SyncSettings(**settings))


def run(db, games, decision="apply", fetch=no_fetch, **settings):
    """Plan and apply with one decision for every reviewable change."""
    changes = plan(db, games, **settings)
    decisions = {c.game.source_game_id: decision for c in changes}
    return playtime_sync.apply(db, "alice", "steam", changes, decisions, fetch_game=fetch)


def setup():
    db = FakeSession()
    add_user(db, "alice")
    add_user(db, "bob")
    return db


def test_plan_writes_nothing():
    db = setup()
    entry = add_entry(db, "alice", playtime=10)
    (change,) = plan(db, [game(minutes=120)])
    assert (change.kind, change.playtime_before, change.playtime_after, change.first_match) == ("playtime", 10, 120, True)
    assert entry.playtime == 10 and db.rows(models.PlaytimeSource) == []


def test_first_match_keeps_larger_manual_playtime_then_adds_only_differences():
    db = setup()
    entry = add_entry(db, "alice", playtime=500)
    result = run(db, [game(minutes=120)])
    assert (entry.playtime, result.linked, result.updated) == (500, 1, 0)

    run(db, [game(minutes=180)])
    assert entry.playtime == 560
    again = run(db, [game(minutes=180)])  # Same totals: nothing changes.
    assert (entry.playtime, again.updated) == (560, 0)


def test_first_match_can_keep_own_playtime():
    db = setup()
    entry = add_entry(db, "alice", playtime=10)
    run(db, [game(minutes=300)], adopt_steam_total=False)
    assert entry.playtime == 10
    run(db, [game(minutes=330)], adopt_steam_total=False)
    assert entry.playtime == 40


def test_playtime_never_goes_down():
    db = setup()
    entry = add_entry(db, "alice")
    run(db, [game(minutes=300)])
    run(db, [game(minutes=100)])
    assert entry.playtime == 300
    run(db, [game(minutes=150)])
    assert entry.playtime == 350


def test_skip_links_without_counting_and_is_not_suggested_again():
    db = setup()
    entry = add_entry(db, "alice", playtime=10)
    result = run(db, [game(minutes=120)], decision="skip")
    assert (entry.playtime, result.skipped) == (10, 1)
    assert plan(db, [game(minutes=120)]) == []
    run(db, [game(minutes=150)])
    assert entry.playtime == 40


def test_undecided_changes_stay_pending():
    db = setup()
    entry = add_entry(db, "alice", playtime=10)
    changes = plan(db, [game(minutes=120)])
    playtime_sync.apply(db, "alice", "steam", changes, {}, fetch_game=no_fetch)
    assert entry.playtime == 10 and db.rows(models.PlaytimeSource) == []


def test_ignored_games_are_left_alone():
    db = setup()
    entry = add_entry(db, "alice", playtime=10)
    run(db, [game(minutes=120)], decision="ignore")
    assert db.rows(models.PlaytimeSource)[0].ignored
    assert plan(db, [game(minutes=500)]) == [] and entry.playtime == 10


def test_status_moves_to_playing_only_for_enough_play_after_linking():
    db = setup()
    old = add_entry(db, "alice", status="Backlog", external_id="igdb_1")
    short = add_entry(db, "alice", status="Backlog", external_id="igdb_2")
    real = add_entry(db, "alice", status="Shelved", external_id="igdb_3")
    off = add_entry(db, "alice", status="Backlog", external_id="igdb_4")
    run(db, [game("1", last=BEFORE, igdb_id=1), game("2", minutes=5, igdb_id=2), game("3", igdb_id=3)])
    run(db, [game("4", igdb_id=4)], update_status=False)
    assert (old.status, short.status, real.status, off.status) == ("Backlog", "Backlog", "Playing", "Backlog")


def test_journal_day_only_for_play_after_linking():
    db = setup()
    before = add_entry(db, "alice", external_id="igdb_1")
    after = add_entry(db, "alice", external_id="igdb_2", played_dates=[date(2026, 12, 1)])
    run(db, [game("1", last=BEFORE, igdb_id=1), game("2", igdb_id=2)])
    assert before.played_dates is None
    assert after.played_dates == [AFTER.date(), date(2026, 12, 1)]


def test_adds_new_games_with_enough_play_after_linking():
    db = setup()
    fetched = []

    def fetch(igdb_id):
        fetched.append(igdb_id)
        return DETAILS

    games = [
        game("1", igdb_id=7),
        game("2", last=BEFORE, igdb_id=8),  # Played before linking.
        game("3", minutes=5, igdb_id=9),  # Just launched.
    ]
    result = run(db, games, fetch=fetch)
    assert (fetched, result.created) == ([7], 1)
    (entry,) = db.rows(models.MediaEntry)
    assert (entry.status, entry.playtime, entry.external_id, entry.played_dates) == (
        "Playing", 60, "igdb_7", [AFTER.date()],
    )
    assert entry.platform_played_on == "PC (Microsoft Windows)"
    assert db.rows(models.PlaytimeSource)[0].entry_id == entry.id


def test_new_games_can_be_turned_off():
    db = setup()
    assert plan(db, [game(igdb_id=7)], auto_add_games=False) == []


def test_skipped_new_game_returns_only_after_more_play():
    db = setup()
    run(db, [game(minutes=60, igdb_id=7)], decision="skip")
    assert db.rows(models.MediaEntry) == []
    assert plan(db, [game(minutes=70, igdb_id=7)]) == []
    (change,) = plan(db, [game(minutes=80, igdb_id=7)])
    assert change.kind == "new_game"


def test_unknown_games_are_reported_once():
    db = setup()
    (change,) = plan(db, [game(igdb_id=None)])
    assert change.kind == "unmatched"
    result = run(db, [game(igdb_id=None)])
    assert result.unmatched == ["Portal 2"] and db.rows(models.MediaEntry) == []
    assert plan(db, [game(igdb_id=None)]) == []


def test_ignores_other_users_entries_and_shared_igdb_matches():
    db = setup()
    theirs = add_entry(db, "bob", playtime=10)
    mine = add_entry(db, "alice", playtime=10)
    run(db, [game("620", minutes=50), game("621", minutes=70)])  # Both map to igdb_1.
    assert (mine.playtime, theirs.playtime) == (50, 10)
    assert len(db.rows(models.PlaytimeSource)) == 1
