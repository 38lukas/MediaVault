from datetime import date

import httpx
import pytest

from app.services.external import igdb


@pytest.fixture
def queries(monkeypatch):
    """Capture IGDB query bodies and answer with canned games."""
    sent: list[str] = []
    answer: list[dict] = []

    def fake_query(query):
        sent.append(query)
        return answer

    monkeypatch.setattr(igdb, "_query_igdb", fake_query)
    return sent, answer


def test_search_escapes_quotes_and_caps_limit(queries):
    sent, answer = queries
    answer.append({"id": 1, "first_release_date": 1500000000})
    result = igdb.search_games_by_name(' Say "Hi" \\ ', limit=500)
    assert sent == ['search "Say \\"Hi\\" \\\\"; fields id,name,first_release_date; limit 100;']
    assert result == [{"id": 1, "name": 'Say "Hi" \\', "first_release_date": 1500000000}]


def test_search_needs_a_name():
    with pytest.raises(ValueError):
        igdb.search_games_by_name("   ")


def test_fetch_game_parses_metadata(queries):
    _, answer = queries
    answer.append({
        "id": 42,
        "name": "Hollow Knight",
        "cover": {"image_id": "abc"},
        "platforms": [{"name": "PC"}, {"name": "Switch"}],
        "franchises": [{"name": "Hollow Knight"}, {}],
        "genres": [{"name": "Platform"}],
        "involved_companies": [
            {"developer": True, "publisher": True, "company": {"name": "Team Cherry"}},
            {"developer": False, "publisher": True, "company": {"name": "Fangamer"}},
            {"developer": True, "company": {}},
        ],
    })
    game = igdb.fetch_game_by_id(42)
    assert game["external_id"] == "igdb_42"
    assert game["poster_path"] == "https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg"
    assert game["platforms"] == ["PC", "Switch"]
    assert game["franchises"] == ["Hollow Knight"]
    assert game["developers"] == ["Team Cherry"]
    assert game["publishers"] == ["Team Cherry", "Fangamer"]


def test_fetch_game_without_cover_or_lists(queries):
    _, answer = queries
    answer.append({"id": 7})
    game = igdb.fetch_game_by_id(7)
    assert game["name"] == "IGDB game 7"
    assert game["poster_path"] is None
    assert game["platforms"] == game["genres"] == game["developers"] == []


def test_fetch_game_errors(queries):
    with pytest.raises(ValueError):
        igdb.fetch_game_by_id(0)
    with pytest.raises(LookupError):
        igdb.fetch_game_by_id(99)


def test_cover_by_name_without_match(queries):
    with pytest.raises(LookupError):
        igdb.fetch_cover_by_name("nothing")


def test_access_token_is_cached(monkeypatch):
    monkeypatch.setattr(igdb, "_access_token", None)
    monkeypatch.setattr(igdb, "_token_expires_at", 0.0)
    calls = []

    def fake_post(url, **kwargs):
        calls.append(url)
        return httpx.Response(200, json={"access_token": "tok", "expires_in": 3600},
                              request=httpx.Request("POST", url))

    monkeypatch.setattr(igdb.httpx, "post", fake_post)
    assert igdb.get_access_token() == "tok"
    assert igdb.get_access_token() == "tok"
    assert calls == [igdb.TWITCH_TOKEN_URL]


def test_missing_credentials(monkeypatch):
    monkeypatch.delenv("TWITCH_CLIENT_SECRET")
    with pytest.raises(ValueError, match="TWITCH"):
        igdb._require_credentials()


def test_steam_app_ids_map_to_igdb_games(monkeypatch):
    sent = []

    def fake_endpoint(url, query):
        sent.append((url, query))
        return [{"game": 10, "uid": "620"}, {"game": 11, "uid": "620"}, {"game": 12, "uid": "999"}]

    monkeypatch.setattr(igdb, "_query_endpoint", fake_endpoint)
    assert igdb.game_ids_for_steam_apps(["620", "400", "abc", "620"]) == {"620": 10}
    ((url, query),) = sent
    assert url == igdb.IGDB_EXTERNAL_GAMES_URL
    assert 'external_game_source = 1 & uid = ("400","620")' in query


def test_fetch_games_by_ids_batches_and_parses(queries):
    sent, answer = queries
    answer.extend([{"id": 3, "name": "C"}, {"id": 1, "name": "A", "cover": {"image_id": "x"}}])
    games = igdb.fetch_games_by_ids([3, 1, 1, 0])
    assert len(sent) == 1 and "where id = (1,3); limit 100;" in sent[0]
    assert games[1]["external_id"] == "igdb_1" and games[1]["poster_path"].endswith("/x.jpg")
    assert games[3]["name"] == "C"


@pytest.fixture
def lookup(monkeypatch):
    """Answer the ranked search, the contains query and the respelled query separately; errors are raised."""
    sent: list[str] = []
    answers: dict[str, object] = {"search": [], "contains": [], "respelled": []}

    def fake_query(query):
        sent.append(query)
        kind = "search" if query.startswith("search") else "respelled" if ") | (" in query else "contains"
        if isinstance(answers[kind], Exception):
            raise answers[kind]
        return answers[kind]

    monkeypatch.setattr(igdb, "get_access_token", lambda: "token")
    monkeypatch.setattr(igdb, "_query_igdb", fake_query)
    igdb._lookup_times.clear()
    return sent, answers


def game(game_id, name, ratings=100, **fields):
    return {"id": game_id, "name": name, "total_rating_count": ratings, **fields}


def names(results):
    return [result["name"] for result in results]


def test_lookup_merges_ranks_and_dedupes_in_two_requests(lookup):
    sent, answers = lookup
    answers["search"] = [game(1, "Hollow Heart", 2), game(2, "Hollow Knight", 900, cover={"image_id": "co1"})]
    answers["contains"] = [game(2, "Hollow Knight", 900), game(3, "Hollow Knight: Silksong", 950), game(4, "Hollow Knights", 9)]
    results = igdb.lookup_games("hollow kni")
    assert names(results) == ["Hollow Knight: Silksong", "Hollow Knight", "Hollow Knights", "Hollow Heart"]
    assert [result["poster_path"] for result in results[:2]] == [None, igdb.COVER_URL_TEMPLATE.format(image_id="co1")]
    assert len(sent) == 2
    contains = next(query for query in sent if not query.startswith("search"))
    assert 'where (slug ~ *"hollow"* | name ~ *"hollow"*) & (slug ~ *"kni"* | name ~ *"kni"*);' in contains
    assert "sort total_rating_count desc; limit 100;" in contains


def test_lookup_retries_with_other_spaces_only_when_little_is_found(lookup):
    sent, answers = lookup
    answers["search"] = [game(1, "Spiderman Fan Game", 0)]
    answers["respelled"] = [game(2, "Marvel's Spider-Man", 800), game(3, "Spiders and Mankind", 50)]
    assert names(igdb.lookup_games("spiderman")) == ["Marvel's Spider-Man", "Spiderman Fan Game"]
    assert len(sent) == 3
    assert 'slug ~ *"spider-man"*' in sent[2]


def test_lookup_short_query_uses_the_title_beginning(lookup):
    sent, answers = lookup
    answers["contains"] = [game(1, "It Takes Two", 700)]
    answers["search"] = [game(2, "It", 1)]
    assert names(igdb.lookup_games("It")) == ["It", "It Takes Two"]
    assert sum('where name ~ "it"*;' in query for query in sent) == 1
    assert len(sent) == 2


def test_lookup_finds_aliases_and_roman_numbers(lookup):
    sent, answers = lookup
    answers["search"] = [game(1, "Grand Theft Auto V", alternative_names=[{"id": 5, "name": "GTA 5"}, 7])]
    assert names(igdb.lookup_games("gta 5")) == ["Grand Theft Auto V"]
    assert any('slug ~ *"5"* | slug ~ *"v"*' in query for query in sent)


def test_lookup_escapes_input(lookup):
    sent, _ = lookup
    igdb.lookup_games('a"b\\ | id = 1;')
    assert 'search "a\\"b\\\\ | id = 1;";' in next(query for query in sent if query.startswith("search"))
    others = [query for query in sent if not query.startswith("search")]
    assert others and all("id = 1" not in query for query in others)


@pytest.mark.parametrize("failing, remaining", [("search", "contains"), ("contains", "search")])
def test_lookup_survives_one_failing_request(lookup, failing, remaining):
    _, answers = lookup
    answers[failing] = httpx.ConnectError("down")
    answers[remaining] = [game(1, "Halo"), game(2, "Halo 2"), game(3, "Halo 3")]
    assert len(igdb.lookup_games("halo")) == 3


def test_lookup_survives_a_failing_retry(lookup):
    _, answers = lookup
    answers["search"] = [game(1, "Hollowknight", 0)]
    answers["respelled"] = httpx.ReadTimeout("slow")
    assert names(igdb.lookup_games("hollowknight")) == ["Hollowknight"]


def test_lookup_reports_an_outage(lookup):
    _, answers = lookup
    answers["search"] = answers["contains"] = httpx.ConnectError("down")
    with pytest.raises(httpx.ConnectError):
        igdb.lookup_games("halo")
    with pytest.raises(ValueError):
        igdb.lookup_games("  ")


def test_lookup_waits_at_the_rate_limit(lookup, monkeypatch):
    naps: list[float] = []
    monkeypatch.setattr(igdb.time, "monotonic", lambda: 100.0)
    monkeypatch.setattr(igdb.time, "sleep", naps.append)
    for _ in range(5):
        igdb._lookup_query("search")
    assert naps == [1.0]


def test_release_days_need_an_exact_date(monkeypatch):
    day, quarter = 1_766_188_800, 1_767_139_200  # 2025-12-20, 2025-12-31

    def game(game_id, first, *releases):
        dates = [{"date": stamp, "date_format": {"id": 1, "format": form}} for stamp, form in releases]
        return {"id": game_id, "first_release_date": first, "release_dates": dates}

    monkeypatch.setattr(igdb, "_query_igdb", lambda query: [
        game(1, day, (day, "YYYYMMMMDD"), (quarter, "YYYYQ4")),
        game(2, quarter, (quarter, "YYYYQ4")),
        {"id": 3},
    ])
    assert igdb.fetch_release_days([1, 2, 3]) == {1: date(2025, 12, 20)}


def test_steam_apps_per_game(monkeypatch):
    rows = [{"game": 1, "uid": "700"}, {"game": 1, "uid": "620"}, {"game": 1, "uid": "700"}, {"game": 2, "uid": "sub/5"}]
    monkeypatch.setattr(igdb, "_query_endpoint", lambda url, query: rows)
    assert igdb.steam_apps_for_games([1, 2, 3]) == {1: [620, 700]}
