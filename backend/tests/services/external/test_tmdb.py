from datetime import date

import httpx
import pytest

from app.services.external import tmdb


def not_found(url):
    response = httpx.Response(404, request=httpx.Request("GET", url))
    raise httpx.HTTPStatusError("404", request=response.request, response=response)


@pytest.fixture
def tmdb_api(monkeypatch):
    """Route _get_tmdb calls to canned responses keyed by URL; unknown URLs give 404."""
    responses: dict[str, object] = {}
    calls: list[tuple[str, dict]] = []

    def fake_get(url, params):
        calls.append((url, params))
        if url not in responses:
            not_found(url)
        answer = responses[url]
        return answer(params) if callable(answer) else answer

    monkeypatch.setattr(tmdb, "_get_tmdb", fake_get)
    return responses, calls


def test_movie_details(tmdb_api):
    responses, _ = tmdb_api
    responses[tmdb.TMDB_MOVIE_DETAILS_URL.format(tmdb_id=14160)] = {
        "id": 14160,
        "title": "Up",
        "poster_path": "/up.jpg",
        "release_date": "",
        "genres": [{"name": "Animation"}, {"name": ""}],
        "belongs_to_collection": None,
        "credits": {"crew": [{"job": "Director", "name": "Pete Docter"}, {"job": "Writer", "name": "Bob"}]},
        "runtime": 0,
    }
    movie = tmdb.fetch_title_by_id(14160, "Movie")
    assert movie["external_id"] == "tmdb_movie_14160"
    assert movie["poster_path"] == "https://image.tmdb.org/t/p/w500/up.jpg"
    assert movie["release_date"] is None
    assert movie["genres"] == ["Animation"]
    assert movie["directors"] == ["Pete Docter"]
    assert movie["collection"] is None
    assert movie["runtime"] is None


def test_tv_details_skip_specials_and_anime_gets_original_title(tmdb_api):
    responses, _ = tmdb_api
    responses[tmdb.TMDB_TV_DETAILS_URL.format(tmdb_id=5)] = {
        "id": 5,
        "name": "Frieren",
        "original_name": "Sousou no Frieren",
        "seasons": [
            {"season_number": 2, "name": "", "episode_count": 10},
            {"season_number": 0, "name": "Specials"},
            {"season_number": 1, "name": "Season 1", "poster_path": "/s1.jpg"},
        ],
    }
    anime = tmdb.fetch_title_by_id(5, "Anime")
    assert anime["original_title"] == "Sousou no Frieren"
    assert [(s["season_number"], s["name"]) for s in anime["seasons"]] == [(1, "Season 1"), (2, "Season 2")]
    assert "original_title" not in tmdb.fetch_title_by_id(5, "Series")


def test_unknown_title_is_lookup_error(tmdb_api):
    with pytest.raises(LookupError):
        tmdb.fetch_title_by_id(1, "Movie")


def test_invalid_title_arguments():
    with pytest.raises(ValueError):
        tmdb.fetch_title_by_id(0, "Movie")
    with pytest.raises(ValueError):
        tmdb.fetch_title_by_id(1, "Game")


def test_season_dates_fall_back_to_episodes(tmdb_api):
    responses, _ = tmdb_api
    responses[tmdb.TMDB_TV_SEASON_URL.format(tmdb_id=5, season_number=2)] = {
        "episodes": [{"air_date": "2024-02-01"}, {"air_date": None}, {"air_date": "2024-01-01"}],
    }
    season = tmdb.fetch_season(5, 2)
    assert season["external_id"] == "tmdb_tv_5_s2"
    assert season["name"] == "Season 2"
    assert (season["air_date"], season["last_air_date"]) == ("2024-01-01", "2024-02-01")
    assert season["episode_count"] == 3


def test_season_errors(tmdb_api):
    with pytest.raises(ValueError):
        tmdb.fetch_season(5, 0)
    with pytest.raises(LookupError):
        tmdb.fetch_season(5, 9)


def test_search_loads_pages_dedupes_and_caps(tmdb_api):
    responses, calls = tmdb_api

    def page(params):
        n = params["page"]
        # Page 2 repeats id 19 from page 1, which must be dropped.
        ids = range(0, 20) if n == 1 else range(19 + (n - 2) * 20, 39 + (n - 2) * 20)
        return {"total_pages": 3, "results": [{"id": i, "name": f"Show {i}", "first_air_date": ""} for i in ids]}

    responses[tmdb.TMDB_SEARCH_TV_URL] = page
    results = tmdb.search_titles_by_name(" Show ", "Series", limit=45)
    assert sorted(p["page"] for _, p in calls) == [1, 2, 3]
    assert len(results) == 45
    assert [r["id"] for r in results] == list(range(45))
    assert results[0] == {"id": 0, "name": "Show 0", "release_date": None, "poster_path": None}


def test_search_movie_uses_title_and_stops_at_total_pages(tmdb_api):
    responses, calls = tmdb_api
    responses[tmdb.TMDB_SEARCH_MOVIE_URL] = {
        "total_pages": 1, "results": [{"id": 1, "title": "Up", "release_date": "2009-05-29", "poster_path": "/up.jpg"}],
    }
    assert tmdb.search_titles_by_name("up", "Movie") == [
        {"id": 1, "name": "Up", "release_date": "2009-05-29", "poster_path": tmdb._poster_url("/up.jpg")},
    ]
    assert len(calls) == 1


def test_search_needs_a_name():
    with pytest.raises(ValueError):
        tmdb.search_titles_by_name("  ", "Movie")


def test_missing_token(monkeypatch):
    monkeypatch.delenv("TMDB_ACCESS_TOKEN")
    with pytest.raises(ValueError, match="TMDB_ACCESS_TOKEN"):
        tmdb._require_access_token()


def test_show_runtime_sums_seasons_in_chunks_of_twenty(tmdb_api):
    responses, calls = tmdb_api

    def details(params):
        appended = params.get("append_to_response")
        base = {"id": 9, "name": "Long", "seasons": [{"season_number": n} for n in range(0, 23)]}
        if not appended:
            return base
        # Every season has one 30-minute episode and one without a runtime.
        return {key: {"episodes": [{"runtime": 30}, {"runtime": None}]} for key in appended.split(",")}

    responses[tmdb.TMDB_TV_DETAILS_URL.format(tmdb_id=9)] = details
    show = tmdb.fetch_title_by_id(9, "Series")
    assert show["total_runtime"] == 22 * 30
    chunks = [p["append_to_response"].split(",") for _, p in calls if p.get("append_to_response")]
    assert [len(c) for c in chunks] == [20, 2] and "season/0" not in chunks[0]


def test_season_total_runtime(tmdb_api):
    responses, _ = tmdb_api
    responses[tmdb.TMDB_TV_SEASON_URL.format(tmdb_id=5, season_number=1)] = {
        "episodes": [{"runtime": 24}, {"runtime": 25}, {}],
    }
    assert tmdb.fetch_season(5, 1)["total_runtime"] == 49
    responses[tmdb.TMDB_TV_SEASON_URL.format(tmdb_id=5, season_number=2)] = {"episodes": [{}]}
    assert tmdb.fetch_season(5, 2)["total_runtime"] is None


def lookup_answers(pages):
    """Answer by (query, page); an exception is raised, anything unknown finds nothing."""
    def answer(params):
        result = pages.get((params["query"], params["page"]), [])
        if isinstance(result, Exception):
            raise result
        return {"results": result}
    return answer


def movie(movie_id, title, popularity=1.0, **fields):
    return {"id": movie_id, "title": title, "popularity": popularity, **fields}


def test_lookup_puts_the_best_fit_first(tmdb_api):
    responses, calls = tmdb_api
    responses[tmdb.TMDB_SEARCH_MOVIE_URL] = lookup_answers({
        ("up", 1): [movie(1, "Upgrade", 90), movie(2, "Translated", 99), movie(3, "Step Up", 50)],
        ("up", 2): [movie(4, "Up", 40), movie(1, "Upgrade", 90)],
    })
    assert [r["name"] for r in tmdb.lookup_titles("up", "Movie")] == ["Up", "Upgrade", "Step Up", "Translated"]
    # Two letters: more pages, each in both languages.
    assert sorted(params["page"] for _, params in calls) == [1, 1, 2, 2, 3, 3, 4, 4]


def test_lookup_finds_a_short_title_by_its_name_in_the_other_language(tmdb_api):
    responses, _ = tmdb_api

    def answer(params):
        german = params.get("language") == "de-DE"
        return {"results": [
            movie(1, "Escape Room", 90),
            movie(2, "Es" if german else "It", 50, original_title="It"),
        ] if params["page"] == 1 else []}

    responses[tmdb.TMDB_SEARCH_MOVIE_URL] = answer
    assert [r["name"] for r in tmdb.lookup_titles("es", "Movie", "en")] == ["It", "Escape Room"]
    assert [r["name"] for r in tmdb.lookup_titles("it", "Movie", "de")] == ["Es", "Escape Room"]


def test_lookup_loads_two_pages_for_longer_titles(tmdb_api):
    responses, calls = tmdb_api
    responses[tmdb.TMDB_SEARCH_MOVIE_URL] = lookup_answers({("dune", 1): [movie(1, "Dune")]})
    tmdb.lookup_titles("dune", "Movie")
    assert sorted(params["page"] for _, params in calls) == [1, 2]


def test_lookup_retries_with_other_spaces(tmdb_api):
    responses, calls = tmdb_api
    responses[tmdb.TMDB_SEARCH_TV_URL] = lookup_answers({
        ("breaking bad", 1): [{"id": 1, "name": "Breaking Bad", "first_air_date": "2008-01-20"}, {"id": 2, "name": "Bad"}],
    })
    assert tmdb.lookup_titles("breakingbad", "Series") == [
        {"id": 1, "name": "Breaking Bad", "release_date": "2008-01-20", "poster_path": None},
    ]
    assert len(calls) <= 2 + tmdb.LOOKUP_RESPELLINGS


def test_lookup_keeps_a_single_exact_hit_without_retry(tmdb_api):
    responses, calls = tmdb_api
    responses[tmdb.TMDB_SEARCH_MOVIE_URL] = lookup_answers({("spiderman", 1): [movie(1, "Spider-Man")]})
    assert len(tmdb.lookup_titles("spiderman", "Movie")) == 1
    assert len(calls) == 2


def test_lookup_survives_one_failing_page_but_reports_an_outage(tmdb_api):
    responses, _ = tmdb_api
    down = httpx.ConnectError("down")
    responses[tmdb.TMDB_SEARCH_MOVIE_URL] = lookup_answers({("dune", 1): down, ("dune", 2): [movie(1, "Dune")]})
    assert len(tmdb.lookup_titles("dune", "Movie")) == 1
    responses[tmdb.TMDB_SEARCH_MOVIE_URL] = lookup_answers({("dune", 1): down, ("dune", 2): down})
    with pytest.raises(httpx.ConnectError):
        tmdb.lookup_titles("dune", "Movie")
    with pytest.raises(ValueError):
        tmdb.lookup_titles(" ", "Movie")


def test_release_days(tmdb_api):
    responses, _ = tmdb_api
    responses[tmdb.TMDB_MOVIE_DETAILS_URL.format(tmdb_id=1)] = {"id": 1, "release_date": "2026-12-20"}
    responses[tmdb.TMDB_MOVIE_DETAILS_URL.format(tmdb_id=2)] = {"id": 2, "release_date": ""}
    responses[tmdb.TMDB_TV_DETAILS_URL.format(tmdb_id=3)] = {
        "first_air_date": "2024-01-02",
        "seasons": [
            {"season_number": 0, "air_date": "2023-01-01"},
            {"season_number": 1, "air_date": None},
            {"season_number": 2, "air_date": "2026-12-20"},
            {"season_number": 3, "air_date": None},
        ],
    }
    assert tmdb.fetch_movie_release_day(1) == date(2026, 12, 20)
    assert tmdb.fetch_movie_release_day(2) is None
    assert tmdb.fetch_season_days(3) == {1: date(2024, 1, 2), 2: date(2026, 12, 20)}
    with pytest.raises(LookupError):
        tmdb.fetch_season_days(4)


def test_streaming_merges_ad_tiers(tmdb_api):
    responses, _ = tmdb_api

    def offer(number, name, priority=0):
        return {"provider_id": number, "provider_name": name, "logo_path": f"/{number}.jpg", "display_priority": priority}

    responses[tmdb.TMDB_TV_PROVIDERS_URL.format(tmdb_id=1)] = {"results": {
        "US": {"flatrate": [offer(15, "Hulu")]},
        "DE": {
            "link": "https://www.themoviedb.org/tv/1/watch?locale=DE",
            "flatrate": [
                offer(1796, "Netflix Standard with Ads", 0), offer(283, "Crunchyroll", 5), offer(8, "Netflix", 1),
            ],
            "buy": [offer(2, "Apple TV")],
        },
    }}
    info = tmdb.fetch_streaming(1, is_movie=False)
    assert [(s["id"], s["name"]) for s in info["services"]] == [
        (8, "Netflix"), (283, "Crunchyroll"),
    ]
    assert info["services"][0]["logo"] == "https://image.tmdb.org/t/p/w92/8.jpg"
    assert info["rentable"] and info["link"].endswith("locale=DE")


def test_streaming_without_german_offers(tmdb_api):
    responses, _ = tmdb_api
    responses[tmdb.TMDB_MOVIE_PROVIDERS_URL.format(tmdb_id=2)] = {"results": {}}
    assert tmdb.fetch_streaming(2, is_movie=True) == {"services": [], "rentable": False, "link": None}


def test_german_details_keep_english_genres(tmdb_api):
    responses, calls = tmdb_api
    responses[tmdb.TMDB_MOVIE_DETAILS_URL.format(tmdb_id=1)] = {
        "id": 1, "title": "Ziemlich beste Freunde", "original_title": "Intouchables",
        "genres": [{"id": 35, "name": "Komödie"}, {"id": 4711, "name": "Neu"}],
    }
    movie = tmdb.fetch_title_by_id(1, "Movie", "de")
    assert (movie["name"], movie["genres"]) == ("Ziemlich beste Freunde", ["Comedy", "Neu"])
    assert calls[0][1] == {"append_to_response": "credits,translations", "language": "de-DE"}
    tmdb.fetch_title_by_id(1, "Movie")
    assert calls[1][1] == {"append_to_response": "credits"}


def test_untranslated_foreign_titles_fall_back_to_english(tmdb_api):
    responses, _ = tmdb_api
    show = {
        "id": 5, "name": "葬送のフリーレン", "original_name": "葬送のフリーレン",
        "seasons": [{"season_number": 1, "name": "Staffel 1"}, {"season_number": 2, "name": ""}],
        "translations": {"translations": [{"iso_639_1": "en", "data": {"name": "Frieren"}}]},
    }
    responses[tmdb.TMDB_TV_DETAILS_URL.format(tmdb_id=5)] = show
    anime = tmdb.fetch_title_by_id(5, "Anime", "de")
    assert (anime["name"], anime["original_title"]) == ("Frieren", "葬送のフリーレン")
    assert [s["name"] for s in anime["seasons"]] == ["Staffel 1", "Staffel 2"]


def test_german_search_shows_english_names_instead_of_foreign_ones(tmdb_api):
    responses, _ = tmdb_api
    foreign = {"id": 1, "name": "進撃", "original_name": "進撃"}
    german = [foreign, {"id": 2, "name": "Haus des Geldes", "original_name": "La casa de papel"}]
    english = [{**foreign, "name": "Attack"}, {"id": 2, "name": "Money Heist"}, {"id": 3, "name": "Other"}]
    responses[tmdb.TMDB_SEARCH_TV_URL] = lambda params: {
        "results": (german if params.get("language") == "de-DE" else english) if params["page"] == 1 else []
    }
    assert {r["id"]: r["name"] for r in tmdb.lookup_titles("x", "Anime", "de")} == {1: "Attack", 2: "Haus des Geldes"}


def test_names_come_in_one_language_with_the_other_ones_known(tmdb_api):
    responses, _ = tmdb_api
    url = tmdb.TMDB_TV_DETAILS_URL.format(tmdb_id=5)
    seasons = {"de-DE": ["Staffel 1", "Rebellion"], None: ["Season 1", "Uprising"]}
    responses[url] = lambda params: {
        "id": 5, "original_name": "La casa de papel", "original_language": "es",
        "name": "Haus des Geldes" if params.get("language") else "Money Heist",
        "seasons": [{"season_number": n, "name": name} for n, name in enumerate(seasons[params.get("language")], 1)],
        "translations": {"translations": [
            {"iso_639_1": "en", "data": {"name": "Money Heist"}}, {"iso_639_1": "de", "data": {"name": "Haus des Geldes"}},
        ]},
    }
    names = tmdb.fetch_names(5, False, "de")
    assert names["title"] == "Haus des Geldes"
    assert {"Money Heist", "La casa de papel", "Haus des Geldes"} == set(names["known_titles"])
    assert names["seasons"][2] == {"name": "Rebellion", "known_names": ["Season 2", "Staffel 2", "Rebellion", "Uprising"]}


def test_a_title_without_translation_stays_english(tmdb_api):
    responses, _ = tmdb_api
    movie = {"id": 1, "title": "El hoyo", "original_title": "El hoyo", "original_language": "es"}
    english = {"translations": {"translations": [{"iso_639_1": "en", "data": {"title": "The Platform"}}]}}
    responses[tmdb.TMDB_MOVIE_DETAILS_URL.format(tmdb_id=1)] = {**movie, **english}
    assert tmdb.fetch_names(1, True, "de")["title"] == "The Platform"
    responses[tmdb.TMDB_MOVIE_DETAILS_URL.format(tmdb_id=2)] = {"id": 2, "title": "Up", "original_title": "Up", "original_language": "en"}
    assert tmdb.fetch_names(2, True, "de")["title"] == "Up"
