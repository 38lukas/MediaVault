from datetime import date, datetime, timedelta, timezone

from app import models
from app.services import playtime_sync
from app.services.playtime_sync import SourceGame, SyncSettings
from tests.fakes import FakeSession, add_entry, add_user

LINKED = datetime(2026, 11, 1, tzinfo=timezone.utc)
AFTER = LINKED + timedelta(days=3)
BEFORE = LINKED - timedelta(days=30)
NOW = AFTER + timedelta(days=1)


def details(igdb_id):
    return {"name": "Portal 2", "external_id": f"igdb_{igdb_id}", "platforms": ["PC (Microsoft Windows)"]}


def game(app_id="620", minutes=60, last=AFTER, igdb_id=1):
    return SourceGame(app_id, "Portal 2", minutes, last, igdb_id)


def no_fetch(_):
    raise AssertionError("IGDB should not be called")


def fetch_all(ids):
    return {igdb_id: details(igdb_id) for igdb_id in ids}


def plan(db, games, utc_offset=timedelta(0), **settings):
    return playtime_sync.plan(
        db, "alice", "steam", games, linked_at=LINKED, settings=SyncSettings(**settings), now=NOW,
        utc_offset=utc_offset,
    )


def details_for(changes, decisions, fetch):
    ids = playtime_sync.new_game_ids(changes, decisions)
    return fetch(ids) if ids else {}


def run(db, games, decision="apply", fetch=no_fetch, **settings):
    """Plan and apply with one decision for every reviewable change."""
    changes = plan(db, games, **settings)
    decisions = {c.game.source_game_id: decision for c in changes}
    return playtime_sync.apply(db, "alice", "steam", changes, decisions, details_by_id=details_for(changes, decisions, fetch))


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
    # Playtime stays; the day played after connecting is still added.
    assert (entry.playtime, result.linked, result.journal_days) == (500, 1, 1)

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
    playtime_sync.apply(db, "alice", "steam", changes, {}, details_by_id={})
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
    result = run(db, [game("1", last=BEFORE, igdb_id=1), game("2", minutes=5, igdb_id=2), game("3", igdb_id=3)])
    run(db, [game("4", igdb_id=4)], update_status=False)
    assert result.status_changes == 1
    assert (old.status, short.status, real.status, off.status) == ("Backlog", "Backlog", "Playing", "Backlog")


def test_journal_day_only_for_play_after_linking():
    db = setup()
    before = add_entry(db, "alice", external_id="igdb_1")
    after = add_entry(db, "alice", external_id="igdb_2", played_dates=[date(2026, 12, 1)])
    result = run(db, [game("1", last=BEFORE, igdb_id=1), game("2", igdb_id=2)])
    assert result.journal_days == 1
    assert before.played_dates is None
    assert after.played_dates == [AFTER.date(), date(2026, 12, 1)]


def test_adds_new_games_with_enough_play_after_linking():
    db = setup()
    fetched = []

    def fetch(ids):
        fetched.extend(ids)
        return fetch_all(ids)

    games = [
        game("1", igdb_id=7),
        game("2", last=BEFORE, igdb_id=8),  # Played before linking.
        game("3", minutes=5, igdb_id=9),  # Just launched.
    ]
    result = run(db, games, fetch=fetch)
    assert (fetched, result.created) == ([7], 1)
    (entry,) = db.rows(models.MediaEntry)
    assert result.journal_days == 1
    assert (entry.status, entry.playtime, entry.external_id, entry.played_dates) == (
        "Playing", 60, "igdb_7", [AFTER.date()],
    )
    assert entry.platform_played_on == "PC (Microsoft Windows)"
    assert db.rows(models.PlaytimeSource)[0].entry_id == entry.id


def test_new_games_can_be_turned_off():
    db = setup()
    assert plan(db, [game(igdb_id=7)], add_games="off") == []


def test_whole_library_adds_older_games_as_played_without_journal_days():
    db = setup()
    games = [
        game("1", last=BEFORE, igdb_id=1),
        game("2", last=LINKED - timedelta(days=2), igdb_id=2),  # Before linking, but recent.
        game("3", minutes=5, last=BEFORE, igdb_id=3),  # Below the minimum.
        game("4", last=None, igdb_id=4),
    ]
    changes = plan(db, games, add_games="all")
    # Most recently played first.
    assert [(c.game.source_game_id, c.status_after, c.journal_day) for c in changes] == [
        ("2", "Playing", None),
        ("1", "Played", None),
        ("4", "Played", None),
    ]
    result = run(db, games, fetch=fetch_all, add_games="all")
    assert result.created == 3
    assert all(entry.played_dates is None for entry in db.rows(models.MediaEntry))


def test_failed_igdb_lookup_keeps_the_game_pending():
    db = setup()
    result = run(db, [game(igdb_id=7)], fetch=lambda ids: {})
    assert result.unmatched == ["Portal 2"] and db.rows(models.PlaytimeSource) == []
    (change,) = plan(db, [game(igdb_id=7)])
    assert change.kind == "new_game"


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


def test_journal_mode_all_adds_older_last_played_days():
    db = setup()
    higher = add_entry(db, "alice", playtime=999, external_id="igdb_1")  # No playtime gain on first match.
    changes = plan(db, [game("1", last=BEFORE, igdb_id=1)], journal_mode="all")
    (change,) = changes
    assert (change.kind, change.journal_day, change.playtime_after) == ("playtime", BEFORE.date(), 999)
    result = run(db, [game("1", last=BEFORE, igdb_id=1), game("2", last=BEFORE, igdb_id=2)],
                 fetch=fetch_all, journal_mode="all", add_games="all")
    assert higher.played_dates == [BEFORE.date()] and result.journal_days == 2
    assert plan(db, [game("1", last=BEFORE, igdb_id=1)], journal_mode="all") == []  # Already there.


def test_journal_mode_off_adds_no_days():
    db = setup()
    entry = add_entry(db, "alice")
    run(db, [game(minutes=90)], journal_mode="off")
    assert entry.playtime == 90 and entry.played_dates is None


def test_skipped_journal_day_is_not_suggested_again():
    db = setup()
    add_entry(db, "alice", playtime=999)
    run(db, [game(last=BEFORE)], decision="skip", journal_mode="all")
    assert plan(db, [game(last=BEFORE)], journal_mode="all") == []


def test_cleared_last_played_suggests_the_day_for_linked_games():
    db = setup()
    entry = add_entry(db, "alice", playtime=999)
    run(db, [game(last=BEFORE)])  # Mode "new": linked, no day.
    assert entry.played_dates is None
    db.rows(models.PlaytimeSource)[0].last_played_at = None  # What switching to "all" does.
    run(db, [game(last=BEFORE)], journal_mode="all")
    assert entry.played_dates == [BEFORE.date()]


def test_session_minutes_go_to_the_last_played_day_of_linked_entries():
    db = setup()
    entry = add_entry(db, "alice", playtime=10)
    run(db, [game(minutes=120)])  # First match: a lifetime total, not a session.
    assert entry.played_minutes is None and entry.played_dates == [AFTER.date()]

    (change,) = plan(db, [game(minutes=165)])
    assert (change.journal_day, change.session_day, change.session_minutes) == (None, AFTER.date(), 45)
    playtime_sync.apply(db, "alice", "steam", [change], {"620": "apply"}, details_by_id={})
    run(db, [game(minutes=195)])  # Same day again: minutes add up.
    assert entry.played_minutes == {AFTER.date().isoformat(): 75}


def test_session_minutes_not_for_new_games_or_skips():
    db = setup()
    (change,) = plan(db, [game(minutes=120)])
    assert change.kind == "new_game" and change.session_minutes == 0
    entry = add_entry(db, "alice", external_id="igdb_2")
    run(db, [game("2", minutes=60, igdb_id=2)])
    run(db, [game("2", minutes=90, igdb_id=2)], decision="skip")
    assert entry.played_minutes is None


def test_utc_offset_moves_a_late_session_to_the_next_local_day():
    db = setup()
    entry = add_entry(db, "alice")
    late = datetime(2026, 11, 5, 23, 30, tzinfo=timezone.utc)
    run(db, [game(minutes=60, last=late)], utc_offset=timedelta(minutes=60))
    run(db, [game(minutes=90, last=late)], utc_offset=timedelta(minutes=60))
    assert entry.played_dates == [date(2026, 11, 6)]
    assert entry.played_minutes == {"2026-11-06": 30}


def test_older_snapshot_after_a_newer_one_is_not_counted_twice():
    db = setup()
    entry = add_entry(db, "alice", playtime=0)
    run(db, [game(minutes=200)])
    run(db, [game(minutes=150, last=BEFORE)])  # A review dialog left open in another tab.
    run(db, [game(minutes=200)])
    (row,) = db.rows(models.PlaytimeSource)
    assert (entry.playtime, row.minutes, row.last_played_at) == (200, 200, AFTER)


def test_entry_changed_to_another_type_is_left_alone():
    db = setup()
    entry = add_entry(db, "alice", playtime=10)
    run(db, [game(minutes=120)])
    entry.media_type, entry.playtime = "Movie", None
    assert plan(db, [game(minutes=180)]) == []
    entry.media_type, entry.playtime = "Game", 120
    assert plan(db, [game(minutes=180)])[0].playtime_after == 180
