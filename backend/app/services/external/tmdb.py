"""TMDB poster and metadata lookup via API Read Access Token."""

from __future__ import annotations

import logging
import os
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from typing import Any, Literal

import httpx

from app.services.external.title_match import EXACT, FEW_RESULTS, match_title, raw_words, spacing_variants

logger = logging.getLogger(__name__)

TMDB_SEARCH_MOVIE_URL = "https://api.themoviedb.org/3/search/movie"
TMDB_SEARCH_TV_URL = "https://api.themoviedb.org/3/search/tv"
TMDB_MOVIE_DETAILS_URL = "https://api.themoviedb.org/3/movie/{tmdb_id}"
TMDB_TV_DETAILS_URL = "https://api.themoviedb.org/3/tv/{tmdb_id}"
TMDB_TV_SEASON_URL = "https://api.themoviedb.org/3/tv/{tmdb_id}/season/{season_number}"
TMDB_MOVIE_PROVIDERS_URL = TMDB_MOVIE_DETAILS_URL + "/watch/providers"
TMDB_TV_PROVIDERS_URL = TMDB_TV_DETAILS_URL + "/watch/providers"
LOGO_URL_TEMPLATE = "https://image.tmdb.org/t/p/w92{logo_path}"
STREAMING_COUNTRY = "DE"
POSTER_URL_TEMPLATE = "https://image.tmdb.org/t/p/w500{poster_path}"
# TMDB allows at most 20 appended sub-requests (e.g. "season/1") per details call.
APPEND_LIMIT = 20
# TMDB search returns 20 hits per page. Five pages cover the autocomplete cap.
TMDB_PAGE_SIZE = 20
SEARCH_RESULT_LIMIT = 100
LOOKUP_PAGES = 2
SHORT_TITLE = 3  # Up to this many letters a title drowns in longer ones, so the lookup reads more pages.
SHORT_LOOKUP_PAGES = 4
LOOKUP_RESPELLINGS = 8

# Shared, because setting up a connection per request costs several times the CPU time of the request itself.
_client = httpx.Client(timeout=15.0)

MediaType = Literal["Movie", "Series", "Anime"]
Language = Literal["en", "de"]  # Same values as schemas.user.TitleLanguage.

# Genres stay English in every language: the app groups and filters by these names. TMDB's ids for movies and shows.
_GENRE_NAMES = {
    12: "Adventure", 14: "Fantasy", 16: "Animation", 18: "Drama", 27: "Horror", 28: "Action", 35: "Comedy",
    36: "History", 37: "Western", 53: "Thriller", 80: "Crime", 99: "Documentary", 878: "Science Fiction",
    9648: "Mystery", 10402: "Music", 10749: "Romance", 10751: "Family", 10752: "War", 10759: "Action & Adventure",
    10762: "Kids", 10763: "News", 10764: "Reality", 10765: "Sci-Fi & Fantasy", 10766: "Soap", 10767: "Talk",
    10768: "War & Politics", 10770: "TV Movie",
}


def _require_access_token() -> str:
    """Load the TMDB API Read Access Token from the environment."""
    access_token = os.getenv("TMDB_ACCESS_TOKEN")
    if not access_token:
        raise ValueError("Missing TMDB_ACCESS_TOKEN in root .env")
    return access_token


def _get_tmdb(url: str, params: dict[str, Any]) -> dict[str, Any]:
    """Run an authenticated GET request against the TMDB API."""
    response = _client.get(
        url,
        params=params,
        headers={"Authorization": f"Bearer {_require_access_token()}"},
    )
    response.raise_for_status()
    return response.json()


def _names(items: list[dict[str, Any]] | None) -> list[str]:
    """Pull non-empty names out of a TMDB list of objects."""
    return [item["name"] for item in items or [] if item.get("name")]


def _validate_media_type(media_type: str) -> None:
    if media_type not in ("Movie", "Series", "Anime"):
        raise ValueError(f'Unsupported media_type "{media_type}"')


def _poster_url(poster_path: str | None) -> str | None:
    return POSTER_URL_TEMPLATE.format(poster_path=poster_path) if poster_path else None


def _in_language(params: dict[str, Any], language: Language) -> dict[str, Any]:
    return {**params, "language": "de-DE"} if language == "de" else params


def _genres(data: dict[str, Any]) -> list[str]:
    return _names([{"name": _GENRE_NAMES.get(genre.get("id"), genre.get("name"))} for genre in data.get("genres") or []])


def _is_foreign(item: dict[str, Any]) -> bool:
    """Without a translation TMDB answers with the original title, which may be in Japanese, for example."""
    name = item.get("title") or item.get("name") or ""
    original = item.get("original_title") or item.get("original_name")
    return name == original and not re.search(r"[A-Za-z]", name)


def _title(data: dict[str, Any]) -> str | None:
    """Title in the language asked for, or the English one when only a foreign original title exists."""
    if _is_foreign(data):
        for translation in (data.get("translations") or {}).get("translations") or []:
            found = translation.get("data") or {}
            if translation.get("iso_639_1") == "en" and (found.get("title") or found.get("name")):
                return found.get("title") or found["name"]
    return data.get("title") or data.get("name")


def _movie_details(tmdb_id: int, language: Language) -> dict[str, Any]:
    """Return display-ready metadata for a TMDB movie."""
    data = _get_tmdb(
        TMDB_MOVIE_DETAILS_URL.format(tmdb_id=tmdb_id),
        _in_language({"append_to_response": "credits" if language == "en" else "credits,translations"}, language),
    )
    crew = (data.get("credits") or {}).get("crew") or []
    collection = data.get("belongs_to_collection") or {}
    return {
        "name": _title(data) or f"TMDB movie {tmdb_id}",
        "external_id": f"tmdb_movie_{data['id']}",
        "poster_path": _poster_url(data.get("poster_path")),
        "release_date": data.get("release_date") or None,
        "genres": _genres(data),
        "collection": collection.get("name"),
        "directors": _names([c for c in crew if c.get("job") == "Director"]),
        "production_companies": _names(data.get("production_companies")),
        "runtime": data.get("runtime") or None,
    }


def _episodes_runtime(episodes: list[dict[str, Any]] | None) -> int | None:
    """Sum the episode runtimes in minutes; None when TMDB lists none."""
    minutes = [ep["runtime"] for ep in episodes or [] if isinstance(ep.get("runtime"), int) and ep["runtime"] > 0]
    return sum(minutes) if minutes else None


def _show_runtime(tmdb_id: int, season_numbers: list[int]) -> int | None:
    """Total minutes of a show's regular seasons, loaded 20 seasons per request."""
    total: int | None = None
    for start in range(0, len(season_numbers), APPEND_LIMIT):
        chunk = season_numbers[start:start + APPEND_LIMIT]
        data = _get_tmdb(
            TMDB_TV_DETAILS_URL.format(tmdb_id=tmdb_id),
            {"append_to_response": ",".join(f"season/{n}" for n in chunk)},
        )
        for number in chunk:
            minutes = _episodes_runtime((data.get(f"season/{number}") or {}).get("episodes"))
            if minutes is not None:
                total = (total or 0) + minutes
    return total


def _tv_details(tmdb_id: int, include_original_title: bool, language: Language) -> dict[str, Any]:
    """Return display-ready metadata for a TMDB TV show."""
    params = {} if language == "en" else {"append_to_response": "translations"}
    data = _get_tmdb(TMDB_TV_DETAILS_URL.format(tmdb_id=tmdb_id), _in_language(params, language))
    seasons = _season_summaries(data.get("seasons"), language)
    details = {
        "name": _title(data) or f"TMDB show {tmdb_id}",
        "external_id": f"tmdb_tv_{data['id']}",
        "poster_path": _poster_url(data.get("poster_path")),
        "first_air_date": data.get("first_air_date") or None,
        "last_air_date": data.get("last_air_date") or None,
        "genres": _genres(data),
        "created_by": _names(data.get("created_by")),
        "production_companies": _names(data.get("production_companies")),
        "number_of_seasons": data.get("number_of_seasons"),
        "number_of_episodes": data.get("number_of_episodes"),
        "seasons": seasons,
        "total_runtime": _show_runtime(data["id"], [s["season_number"] for s in seasons]),
    }
    if include_original_title:
        details["original_title"] = data.get("original_name") or None
    return details


def _season_name(season: dict[str, Any], season_number: int, language: Language) -> str:
    return season.get("name") or f"{'Staffel' if language == 'de' else 'Season'} {season_number}"


def _season_summaries(seasons: list[dict[str, Any]] | None, language: Language = "en") -> list[dict[str, Any]]:
    """List a show's regular seasons; season 0 holds TMDB "Specials" and is skipped."""
    return [
        {
            "season_number": season["season_number"],
            "name": _season_name(season, season["season_number"], language),
            "poster_path": _poster_url(season.get("poster_path")),
            "air_date": season.get("air_date") or None,
            "episode_count": season.get("episode_count"),
        }
        for season in sorted(seasons or [], key=lambda s: s.get("season_number") or 0)
        if (season.get("season_number") or 0) > 0
    ]


def fetch_names(tmdb_id: int, is_movie: bool, language: Language) -> dict[str, Any]:
    """Title and season names in one language, and the other names TMDB itself uses for them."""
    url = TMDB_MOVIE_DETAILS_URL if is_movie else TMDB_TV_DETAILS_URL
    data = _details_or_lookup_error(url, tmdb_id, _in_language({"append_to_response": "translations"}, language))
    title = data.get("title") or data.get("name")
    original = data.get("original_title") or data.get("original_name")
    known = [title, original]
    translated: dict[str, str] = {}
    for translation in (data.get("translations") or {}).get("translations") or []:
        found = translation.get("data") or {}
        name, code = found.get("title") or found.get("name"), translation.get("iso_639_1")
        if name and code in ("en", "de"):
            known.append(name)
            translated.setdefault(code, name)
    # Without a translation TMDB gives the original title; English is more useful than Korean or Spanish.
    if title == original and language not in translated and data.get("original_language") != language:
        title = translated.get("en") or title

    seasons: dict[int, dict[str, Any]] = {}
    if not is_movie:
        other: Language = "en" if language == "de" else "de"
        answers = {language: data, other: _details_or_lookup_error(url, tmdb_id, _in_language({}, other))}
        for code, answer in answers.items():
            for season in _season_summaries(answer.get("seasons"), code):
                number = season["season_number"]
                names = seasons.setdefault(
                    number, {"name": season["name"], "known_names": [f"Season {number}", f"Staffel {number}"]}
                )
                names["known_names"].append(season["name"])
    return {"title": title, "known_titles": [name for name in known if name], "seasons": seasons}


def _day(value: str | None) -> date | None:
    """TMDB "YYYY-MM-DD" as a date; None when it is missing or malformed."""
    try:
        return date.fromisoformat(value or "")
    except ValueError:
        return None


def _details_or_lookup_error(url: str, tmdb_id: int, params: dict[str, Any] | None = None) -> dict[str, Any]:
    try:
        return _get_tmdb(url.format(tmdb_id=tmdb_id), params or {})
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 404:
            raise LookupError(f"No TMDB title found with ID {tmdb_id}") from e
        raise


def fetch_movie_release_day(tmdb_id: int) -> date | None:
    return _day(_details_or_lookup_error(TMDB_MOVIE_DETAILS_URL, tmdb_id).get("release_date"))


def fetch_season_days(tmdb_id: int) -> dict[int, date]:
    """First air date of each regular season that has one, by season number."""
    data = _details_or_lookup_error(TMDB_TV_DETAILS_URL, tmdb_id)
    days = {season["season_number"]: _day(season["air_date"]) for season in _season_summaries(data.get("seasons"))}
    days[1] = _day(data.get("first_air_date")) or days.get(1)
    return {number: day for number, day in days.items() if day}


# "Netflix Standard with Ads" is Netflix.
_AD_TIER = re.compile(r"\s+(?:(?:standard|basic)\s+)?with ads$", re.IGNORECASE)


def _streaming_services(offers: dict[str, Any]) -> list[dict[str, Any]]:
    """Services that include the title, most common first; a tier with ads counts as the service itself."""
    listed = [p for kind in ("flatrate", "free", "ads") for p in offers.get(kind) or [] if p.get("provider_name")]
    listed.sort(key=lambda p: p.get("display_priority") or 0)
    # The plain service comes before its ad tier, so it provides id and logo when both are there.
    listed.sort(key=lambda p: bool(_AD_TIER.search(p["provider_name"])))
    services: dict[str, dict[str, Any]] = {}
    for provider in listed:
        name = _AD_TIER.sub("", provider["provider_name"]).strip()
        logo = provider.get("logo_path")
        services.setdefault(name, {
            "id": provider["provider_id"],
            "name": name,
            "logo": LOGO_URL_TEMPLATE.format(logo_path=logo) if logo else None,
        })
    return list(services.values())


def fetch_streaming(tmdb_id: int, is_movie: bool) -> dict[str, Any]:
    """Where a title can be streamed in Germany (JustWatch data, passed on by TMDB)."""
    url = TMDB_MOVIE_PROVIDERS_URL if is_movie else TMDB_TV_PROVIDERS_URL
    offers = (_details_or_lookup_error(url, tmdb_id).get("results") or {}).get(STREAMING_COUNTRY) or {}
    return {
        "services": _streaming_services(offers),
        "rentable": bool(offers.get("rent") or offers.get("buy")),
        "link": offers.get("link") or None,
    }


def fetch_season(tmdb_id: int, season_number: int, language: Language = "en") -> dict[str, Any]:
    """Return display-ready metadata for one season of a TMDB TV show."""
    if tmdb_id < 1 or season_number < 1:
        raise ValueError("TMDB ID and season number must be positive")

    try:
        data = _get_tmdb(
            TMDB_TV_SEASON_URL.format(tmdb_id=tmdb_id, season_number=season_number),
            _in_language({}, language),
        )
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 404:
            raise LookupError(
                f"No season {season_number} found for TMDB show {tmdb_id}"
            ) from e
        raise

    episodes = data.get("episodes") or []
    episode_dates = [ep["air_date"] for ep in episodes if ep.get("air_date")]
    return {
        "season_number": season_number,
        "name": _season_name(data, season_number, language),
        "external_id": f"tmdb_tv_{tmdb_id}_s{season_number}",
        "poster_path": _poster_url(data.get("poster_path")),
        "air_date": data.get("air_date") or (min(episode_dates) if episode_dates else None),
        "last_air_date": max(episode_dates) if episode_dates else None,
        "episode_count": len(episodes),
        "total_runtime": _episodes_runtime(episodes),
    }


def _search_item(item: dict[str, Any], trimmed: str, is_movie: bool) -> dict[str, Any]:
    return {
        "id": item["id"],
        "name": item.get("title") or item.get("name") or trimmed,
        "release_date": (
            item.get("release_date") if is_movie else item.get("first_air_date")
        )
        or None,
        "poster_path": _poster_url(item.get("poster_path")),
    }


def _search_pages(url: str, query: str, limit: int) -> list[dict[str, Any]]:
    """Load enough TMDB search pages to fill `limit`, keeping page order."""
    first = _get_tmdb(url, {"query": query, "page": 1})
    pages = [first.get("results") or []]
    page_count = min(
        max(1, (limit + TMDB_PAGE_SIZE - 1) // TMDB_PAGE_SIZE),
        int(first.get("total_pages") or 1),
    )
    if page_count > 1:
        with ThreadPoolExecutor(max_workers=page_count - 1) as executor:
            futures = [
                executor.submit(_get_tmdb, url, {"query": query, "page": page})
                for page in range(2, page_count + 1)
            ]
            for future in futures:
                pages.append(future.result().get("results") or [])

    seen: set[int] = set()
    results: list[dict[str, Any]] = []
    for item in (item for page in pages for item in page):
        item_id = item.get("id")
        if item_id in seen:
            continue
        seen.add(item_id)
        results.append(item)
        if len(results) >= limit:
            break
    return results


def search_titles_by_name(
    name: str,
    media_type: MediaType,
    limit: int = SEARCH_RESULT_LIMIT,
) -> list[dict[str, Any]]:
    """Return lightweight TMDB matches for a movie or show title."""
    trimmed = name.strip()
    if not trimmed:
        raise ValueError("Media name is required")
    _validate_media_type(media_type)

    # Movies use /search/movie; Series and Anime both map to /search/tv.
    is_movie = media_type == "Movie"
    url = TMDB_SEARCH_MOVIE_URL if is_movie else TMDB_SEARCH_TV_URL
    capped = max(1, min(limit, SEARCH_RESULT_LIMIT))
    return [
        _search_item(item, trimmed, is_movie)
        for item in _search_pages(url, trimmed, capped)
    ]


def _search_all(url: str, requests: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[httpx.HTTPError]]:
    """Run search requests side by side; returns the hits in request order and the errors."""
    hits: list[dict[str, Any]] = []
    errors: list[httpx.HTTPError] = []
    with ThreadPoolExecutor(max_workers=len(requests)) as executor:
        for future in [executor.submit(_get_tmdb, url, params) for params in requests]:
            try:
                hits += future.result().get("results") or []
            except httpx.HTTPError as error:
                logger.warning("TMDB lookup request failed: %s", error)
                errors.append(error)
    return hits, errors


def lookup_titles(name: str, media_type: MediaType, language: Language = "en") -> list[dict[str, Any]]:
    """Matches for a title that is still being typed, best fit first; retries with other spaces if TMDB finds little."""
    trimmed = name.strip()
    if not trimmed:
        raise ValueError("Media name is required")
    _validate_media_type(media_type)

    is_movie = media_type == "Movie"
    url = TMDB_SEARCH_MOVIE_URL if is_movie else TMDB_SEARCH_TV_URL
    is_short = len("".join(raw_words(trimmed))) <= SHORT_TITLE
    page_count = SHORT_LOOKUP_PAGES if is_short else LOOKUP_PAGES
    english_pages = [{"query": trimmed, "page": page} for page in range(1, page_count + 1)]
    pages = [_in_language(params, language) for params in english_pages]
    hits, errors = _search_all(url, pages)
    if len(errors) == len(pages):
        raise errors[0]
    # "Es" and "It" are the same film: short titles are compared in both languages.
    translated: dict[int, str | None] = {}
    if is_short:
        other_pages = english_pages if language == "de" else [_in_language(params, "de") for params in english_pages]
        translated = {item["id"]: item.get("title") or item.get("name") for item in _search_all(url, other_pages)[0]}

    def fit(item: dict[str, Any]) -> int:
        return match_title(
            trimmed,
            [
                item.get("title") or item.get("name"),
                item.get("original_title") or item.get("original_name"),
                translated.get(item["id"]),
            ],
        )

    if len(hits) < FEW_RESULTS and not any(fit(item) == EXACT for item in hits):
        spellings = [" ".join(words) for words in spacing_variants(raw_words(trimmed))][:LOOKUP_RESPELLINGS]
        if spellings:
            respelled, _ = _search_all(
                url, [_in_language({"query": spelling, "page": 1}, language) for spelling in spellings]
            )
            hits += [item for item in respelled if fit(item)]

    unique = {item["id"]: item for item in hits}
    if language != "en" and any(_is_foreign(item) for item in unique.values()):
        for english in _search_all(url, english_pages)[0]:
            if _is_foreign(unique.get(english["id"], {"name": "known"})):
                unique[english["id"]] = english
    # Hits that only fit by a translated title keep TMDB's order below the visible matches.
    ranked = sorted(unique.values(), key=lambda item: (
        -fit(item), -(item.get("popularity") or 0) if fit(item) else 0
    ))
    return [_search_item(item, trimmed, is_movie) for item in ranked]


def fetch_title_by_id(tmdb_id: int, media_type: MediaType, language: Language = "en") -> dict[str, Any]:
    """Return a selected title's poster and display-ready metadata from TMDB."""
    if tmdb_id < 1:
        raise ValueError("TMDB ID must be positive")
    _validate_media_type(media_type)

    try:
        if media_type == "Movie":
            return _movie_details(tmdb_id, language)
        return _tv_details(tmdb_id, include_original_title=media_type == "Anime", language=language)
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 404:
            raise LookupError(f"No TMDB title found with ID {tmdb_id}") from e
        raise


def fetch_cover_by_name(name: str, media_type: MediaType) -> dict[str, Any]:
    """Keep the legacy title lookup while returning the full selected title data."""
    matches = search_titles_by_name(name, media_type, limit=1)
    if not matches:
        raise LookupError(f'No TMDB title found for "{name.strip()}"')
    return fetch_title_by_id(matches[0]["id"], media_type)
