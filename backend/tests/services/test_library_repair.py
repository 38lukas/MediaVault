from datetime import datetime, timezone

import httpx

from app import models
from app.services import library_repair as repair


def entry(**fields):
    values = {"id": 1, "title": "Up", "media_type": "Movie", "status": "Watched", "external_id": "tmdb_movie_14160"}
    return models.MediaEntry(**{**values, **fields})


COMPLETE_MOVIE = {
    "poster_path": "/up.jpg",
    "release_date": datetime(2009, 5, 29, tzinfo=timezone.utc),
    "genres": ["Animation"],
    "runtime": 96,
    "directors": ["Pete Docter"],
    "production_companies": ["Pixar"],
}


def test_classify_severities():
    assert repair.classify(entry(**COMPLETE_MOVIE)) is None
    assert repair.classify(entry(**{**COMPLETE_MOVIE, "directors": []})) == ("minor", ["directors"])
    severity, missing = repair.classify(entry(**{**COMPLETE_MOVIE, "runtime": None}))
    assert severity == "incomplete" and missing == ["runtime"]
    severity, _ = repair.classify(entry(genres=[], poster_path=" "))
    assert severity == "missing"


def test_classify_id_only_gap_and_whole_show_needs_seasons():
    assert repair.classify(entry(**COMPLETE_MOVIE, external_id="manual_1")) == ("minor", [])
    show = entry(
        media_type="Series", external_id="tmdb_tv_5", poster_path="/p.jpg",
        release_date=datetime(2020, 1, 1, tzinfo=timezone.utc), genres=["Drama"], number_of_episodes=10,
        total_runtime=None, production_companies=["X"], last_air_date=datetime(2021, 1, 1, tzinfo=timezone.utc),
    )
    assert repair.classify(show) == ("incomplete", ["total_runtime", "number_of_seasons"])
    show.season_number = 1
    assert repair.classify(show) == ("incomplete", ["total_runtime"])


def test_preview_by_id_fills_only_empty_fields(monkeypatch):
    monkeypatch.setattr(repair.tmdb, "fetch_title_by_id", lambda tmdb_id, media_type, language: {
        "name": "Up", "external_id": f"tmdb_movie_{tmdb_id}", "poster_path": "/new.jpg",
        "release_date": "2009-05-29", "genres": ["Family"], "collection": None,
        "directors": ["Pete Docter"], "production_companies": [], "runtime": 96,
    })
    result = repair.preview_entry(entry(poster_path="/mine.jpg", genres=[]))
    assert result["status"] == "ok" and result["matched_by"] == "id" and result["external_id"] is None
    assert result["match"] == {"name": "Up", "year": 2009, "external_id": "tmdb_movie_14160"}
    assert result["fills"] == {
        "release_date": datetime(2009, 5, 29, tzinfo=timezone.utc),
        "genres": ["Family"], "directors": ["Pete Docter"], "runtime": 96,
    }


def test_preview_by_name_prefers_year_and_fetches_season(monkeypatch):
    monkeypatch.setattr(repair.tmdb, "search_titles_by_name", lambda name, media_type, limit: [
        {"id": 1, "name": "Dune", "release_date": "1984-12-14"},
        {"id": 2, "name": "Dune", "release_date": "2021-09-15"},
    ])
    monkeypatch.setattr(repair.tmdb, "fetch_title_by_id", lambda tmdb_id, media_type, language: {
        "name": "Dune", "external_id": f"tmdb_movie_{tmdb_id}", "release_date": "2021-09-15",
    })
    result = repair.preview_entry(entry(title="Dune", external_id="manual_1",
                                        release_date=datetime(2021, 1, 1, tzinfo=timezone.utc)))
    assert result["matched_by"] == "name" and result["external_id"] == "tmdb_movie_2"

    monkeypatch.setattr(repair.tmdb, "search_titles_by_name", lambda *a, **k: [{"id": 7, "name": "Show"}])
    monkeypatch.setattr(repair.tmdb, "fetch_title_by_id", lambda tmdb_id, media_type, language: {
        "name": "Show", "external_id": "tmdb_tv_7", "number_of_seasons": 3, "total_runtime": 900,
    })
    monkeypatch.setattr(repair.tmdb, "fetch_season", lambda tmdb_id, number, language: {
        "name": "Season 2", "external_id": f"tmdb_tv_{tmdb_id}_s{number}", "episode_count": 8,
        "total_runtime": 400, "air_date": "2022-01-01",
    })
    season = entry(title="Show", media_type="Series", external_id="manual_2", season_number=2)
    result = repair.preview_entry(season)
    assert result["external_id"] == "tmdb_tv_7_s2"
    assert result["match"]["name"] == "Show: Season 2"
    assert result["fills"]["total_runtime"] == 400 and result["fills"]["number_of_episodes"] == 8
    assert result["fills"]["number_of_seasons"] == 3


def test_preview_reports_no_match_and_errors(monkeypatch):
    monkeypatch.setattr(repair.igdb, "search_games_by_name", lambda name, limit: [])
    result = repair.preview_entry(entry(media_type="Game", status="Playing", external_id="manual_1"))
    assert result["status"] == "no_match"

    def boom(game_id):
        raise httpx.ConnectError("down")
    monkeypatch.setattr(repair.igdb, "fetch_game_by_id", boom)
    result = repair.preview_entry(entry(media_type="Game", status="Playing", external_id="igdb_3"))
    assert result["status"] == "error" and result["error"] == "down"


def test_apply_never_overwrites_and_checks_ids():
    movie = entry(external_id="manual_1", genres=["Mine"], runtime=None)
    changed = repair.apply_fills(movie, "tmdb_movie_9", {"genres": ["Theirs"], "runtime": 90, "platforms": ["PC"]})
    assert movie.genres == ["Mine"] and movie.runtime == 90 and movie.platforms is None
    assert movie.external_id == "tmdb_movie_9" and changed == ["runtime", "external_id"]
    # An entry that already has an id keeps it.
    assert repair.apply_fills(movie, "tmdb_movie_10", {}) == []
    # Season entries only accept the id of their own season.
    season = entry(media_type="Series", external_id="manual_2", season_number=2)
    assert repair.apply_fills(season, "tmdb_tv_7_s1", {}) == []
    assert repair.apply_fills(season, "tmdb_tv_7_s2", {}) == ["external_id"]


def test_endless_id_counts_as_no_id():
    assert repair.parse_provider_id(repair.MediaType.MOVIE, "tmdb_movie_" + "9" * 5000) is None
    assert repair.parse_provider_id(repair.MediaType.MOVIE, "tmdb_movie_603") == (603,)
