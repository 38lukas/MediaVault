from datetime import datetime, timedelta, timezone

import httpx
import pytest

from app import models
from app.services import tmdb_refresh
from tests.fakes import add_entry, add_user

NOW = datetime.now(timezone.utc)
RELEASED = datetime(1999, 3, 31, tzinfo=timezone.utc)

languages: list[str] = []  # Asked for by the lookups of the running test.


@pytest.fixture
def tmdb(db, monkeypatch):
    """What TMDB answers by external id (an exception is raised); returns (answers, looked up ids)."""
    answers, asked = {}, []
    languages.clear()

    def fetch(entry, media_type, language):
        asked.append(entry.external_id)
        languages.append(language)
        answer = answers[entry.external_id]
        if isinstance(answer, Exception):
            raise answer
        return "id", {}, answer, entry.external_id

    monkeypatch.setattr(tmdb_refresh, "SessionLocal", lambda: db)
    monkeypatch.setattr(tmdb_refresh, "fetch_details", fetch)
    return answers, asked


def movie(db, number=1, **fields):
    return add_entry(db, "alice", media_type="Movie", status="Finished", external_id=f"tmdb_movie_{number}", **fields)


def age(db, days):
    for row in db.rows(models.TmdbRefresh):
        row.checked_at = NOW - timedelta(days=days)


def test_follows_tmdb_but_keeps_what_was_edited(db, tmdb):
    answers, _ = tmdb
    entry = movie(db, genres=["Action"], runtime=99, release_date=RELEASED, updated_at=RELEASED)
    answers["tmdb_movie_1"] = {"genres": ["Action"], "runtime": 136, "release_date": RELEASED, "directors": ["Lana"]}
    tmdb_refresh.refresh_details()
    assert (entry.runtime, entry.directors) == (99, ["Lana"])  # 99 was typed in by hand.

    age(db, 151)
    later = RELEASED + timedelta(days=1)
    answers["tmdb_movie_1"] = {"genres": ["Sci-Fi"], "runtime": 137, "release_date": later, "directors": None}
    tmdb_refresh.refresh_details()
    assert (entry.genres, entry.runtime, entry.release_date) == (["Sci-Fi"], 99, later)
    assert entry.directors == ["Lana"]  # An empty answer deletes nothing.
    assert entry.updated_at == RELEASED


def test_only_looks_up_what_is_due(db, tmdb):
    answers, asked = tmdb
    movie(db)
    add_entry(db, "alice")
    add_entry(db, "alice", media_type="Movie", status="Finished", external_id="manual_1")
    answers["tmdb_movie_1"] = {"runtime": 90}
    tmdb_refresh.refresh_details()
    age(db, 149)
    tmdb_refresh.refresh_details()
    assert asked == ["tmdb_movie_1"]


def test_failed_lookups_are_tried_again_and_deleted_titles_are_not(db, tmdb):
    answers, asked = tmdb
    movie(db, 1)
    movie(db, 2, runtime=90)
    answers["tmdb_movie_1"] = httpx.ConnectError("down")
    answers["tmdb_movie_2"] = LookupError("gone")
    tmdb_refresh.refresh_details()
    tmdb_refresh.refresh_details()
    assert sorted(asked) == ["tmdb_movie_1", "tmdb_movie_1", "tmdb_movie_2"]
    assert db.rows(models.MediaEntry)[1].runtime == 90


def test_forgets_old_streaming_info(db, tmdb):
    for key, days in (("movie_1", 151), ("movie_2", 10)):
        db.add(models.StreamingTitle(key=key, services=[], rentable=False, checked_at=NOW - timedelta(days=days)))
    tmdb_refresh.refresh_details()
    assert [row.key for row in db.rows(models.StreamingTitle)] == ["movie_2"]


def test_keeps_asking_in_the_language_of_the_first_answer(db, tmdb):
    answers, _ = tmdb
    user = add_user(db, "alice", title_language="de")
    movie(db)
    answers["tmdb_movie_1"] = {"runtime": 90}
    tmdb_refresh.refresh_details()
    user.title_language = "en"  # Only counts for new entries.
    age(db, 151)
    movie(db, 2)
    answers["tmdb_movie_2"] = {"runtime": 90}
    tmdb_refresh.refresh_details()
    assert languages == ["de", "en", "de"]  # The new one comes first.


def test_answers_from_before_the_language_setting_were_english(db, tmdb):
    answers, _ = tmdb
    add_user(db, "alice", title_language="de")
    entry = movie(db)
    db.add(models.TmdbRefresh(entry_id=entry.id, checked_at=NOW - timedelta(days=151), details={"runtime": 90}))
    answers["tmdb_movie_1"] = {"runtime": 91}
    tmdb_refresh.refresh_details()
    assert languages == ["en"]
