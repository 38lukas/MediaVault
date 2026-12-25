import httpx
import pytest

from app.services.external import openlibrary as ol


def test_unique_dedupes_case_insensitively_and_caps():
    assert ol._unique([" Tor ", "tor", "", "Ace", "Baen"], limit=2) == ["Tor", "Ace"]


def test_clean_subjects_drops_catalog_tags():
    subjects = ["Fantasy", "nyt:best=1", "Accessible book", "fiction: general", "fantasy", "Dragons", 7]
    assert ol._clean_subjects(subjects) == ["Fantasy", "Dragons"]


def test_earliest_year_from_editions():
    editions = [{"publish_date": "May 1954"}, {"publish_date": "1937"}, {"publish_date": "n.d."}, {}]
    assert ol._earliest_year(editions) == "1937"
    assert ol._earliest_year([{}]) is None


@pytest.fixture
def api(monkeypatch):
    responses: dict[str, dict] = {}

    def fake_get(url, params=None):
        if url not in responses:
            response = httpx.Response(404, request=httpx.Request("GET", url))
            raise httpx.HTTPStatusError("404", request=response.request, response=response)
        return responses[url]

    monkeypatch.setattr(ol, "_get_open_library", fake_get)
    return responses


def test_search_parses_work_ids(api):
    api[ol.OPEN_LIBRARY_SEARCH_URL] = {
        "docs": [{"key": "/works/OL1W", "title": "Dune", "first_publish_year": 1965}, {"title": "No key"}],
    }
    assert ol.search_books_by_name(" dune ") == [{"id": "OL1W", "name": "Dune", "first_publish_year": 1965}]


def test_search_needs_a_title():
    with pytest.raises(ValueError):
        ol.search_books_by_name(" ")


def test_fetch_book_combines_work_editions_and_authors(api):
    api[ol.OPEN_LIBRARY_WORK_URL.format(work_id="OL1W")] = {
        "title": "The Hobbit",
        "covers": [-1],
        "authors": [{"author": {"key": "/authors/OL9A"}}, {"author": {}}],
        "subjects": ["Fantasy", "In library"],
    }
    api[ol.OPEN_LIBRARY_EDITIONS_URL.format(work_id="OL1W")] = {
        "entries": [
            {"publishers": ["Allen & Unwin", "HarperCollins"], "publish_date": "1937", "covers": [55]},
            {"publishers": ["HarperCollins "], "series": ["Middle-earth"], "publish_date": "1966"},
        ],
    }
    api[ol.OPEN_LIBRARY_AUTHOR_URL.format(author_key="/authors/OL9A")] = {"name": "J. R. R. Tolkien"}
    book = ol.fetch_book_by_id("OL1W")
    assert book["external_id"] == "openlibrary_OL1W"
    assert book["poster_path"] == "https://covers.openlibrary.org/b/id/55-L.jpg"  # edition cover fallback
    assert book["author_name"] == ["J. R. R. Tolkien"]
    assert book["first_publish_date"] == "1937"  # earliest edition year
    assert book["subjects"] == ["Fantasy"]
    assert book["publishers"] == ["HarperCollins", "Allen & Unwin"]  # most common first
    assert book["series"] == ["Middle-earth"]


def test_fetch_book_errors(api):
    with pytest.raises(ValueError):
        ol.fetch_book_by_id("../OL1W")
    with pytest.raises(LookupError):
        ol.fetch_book_by_id("OL404W")


def test_cover_by_name_without_match(api):
    api[ol.OPEN_LIBRARY_SEARCH_URL] = {"docs": []}
    with pytest.raises(LookupError):
        ol.fetch_cover_by_name("nothing")


@pytest.fixture
def lookup(monkeypatch):
    """Answer the lookups one after another; errors are raised."""
    sent: list[str] = []
    answers: list = []

    def fake_get(url, params=None):
        sent.append(params["q"])
        answer = answers.pop(0) if answers else []
        if isinstance(answer, Exception):
            raise answer
        return {"docs": answer}

    monkeypatch.setattr(ol, "_get_open_library", fake_get)
    return sent, answers


def book(work, title, editions=50):
    return {"key": f"/works/OL{work}W", "title": title, "edition_count": editions, "first_publish_year": 2000}


@pytest.mark.parametrize("typed, query", [
    ("Harry Potte", "title_suggest:((harry*) AND (potte*))"),
    ("the hobbi", "title_suggest:(the AND (hobbi*))"),
    ("it", "title_suggest:(it)"),
    ("harry p", "title_suggest:(((harry*) AND p) OR ((harry*)))"),
    ("Enders Game", "title_suggest:((enders* OR ender's) AND (game*))"),
    ('NOT "x") OR *:*', "title_suggest:(((not*) AND x AND or) OR ((not*) AND x))"),
])
def test_lookup_query(lookup, typed, query):
    sent, answers = lookup
    answers.append([book(1, typed)])
    ol.lookup_books(typed)
    assert sent == [query]


def test_lookup_ranks_by_fit_and_editions(lookup):
    sent, answers = lookup
    answers.append([book(1, "Unrelated", 900), book(2, "Dune Messiah", 101), {**book(3, "Dune", 7), "cover_i": 5}, book(4, "Children of Dune", 300)])
    results = ol.lookup_books("dune")
    assert [r["name"] for r in results] == ["Dune", "Children of Dune", "Dune Messiah", "Unrelated"]
    assert results[0] == {
        "id": "OL3W", "name": "Dune", "first_publish_year": 2000, "poster_path": ol.COVER_URL_TEMPLATE.format(cover_id=5),
    }
    assert results[1]["poster_path"] is None
    assert len(sent) == 1


def test_lookup_retries_with_other_spaces(lookup):
    sent, answers = lookup
    answers += [[book(1, "Starwars Notebook", 1)], [book(2, "Star Wars", 60), book(3, "Stars at Wars", 60)]]
    assert [r["name"] for r in ol.lookup_books("starwars")] == ["Star Wars", "Starwars Notebook"]
    assert '("star wars")' in sent[1]


def test_lookup_errors(lookup):
    _, answers = lookup
    answers += [[book(1, "Starwars Notebook", 1)], httpx.ReadTimeout("slow")]
    assert len(ol.lookup_books("starwars")) == 1
    answers.append(httpx.ConnectError("down"))
    with pytest.raises(httpx.ConnectError):
        ol.lookup_books("dune")
    with pytest.raises(ValueError):
        ol.lookup_books(" ")


def test_lookup_skips_articles_alone(lookup):
    sent, _ = lookup
    assert ol.lookup_books("The") == ol.lookup_books("?!") == []
    assert sent == []


def test_usual_pages_ignores_missing_counts_and_outliers():
    editions = [{"number_of_pages": n} for n in (96, 91, 900, 0, None, "88")] + [{}]
    assert ol._usual_pages(editions) == 96
    assert ol._usual_pages([{}]) is None
