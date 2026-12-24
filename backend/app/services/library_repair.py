"""Library check: find entries with missing details and fill only their empty fields."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any, Callable, Literal

import httpx

from app.enums import MediaType
from app.services.external import igdb, openlibrary, tmdb

Severity = Literal["missing", "incomplete", "minor"]

# Fields the check looks at, per media type. "core" decides between missing / incomplete;
# "extra" only counts as a minor gap. Often-empty fields (franchises, creators) are left out.
_TV_CORE = ["poster_path", "release_date", "genres", "number_of_episodes", "total_runtime"]
_TV_EXTRA = ["production_companies", "last_air_date"]
_GAME_FIELDS = (["poster_path", "release_date", "genres"], ["platforms", "developers", "publishers"])
CHECKED_FIELDS: dict[MediaType, tuple[list[str], list[str]]] = {
    MediaType.MOVIE: (["poster_path", "release_date", "genres", "runtime"], ["directors", "production_companies"]),
    MediaType.SERIES: (_TV_CORE, _TV_EXTRA),
    MediaType.ANIME: (_TV_CORE, _TV_EXTRA + ["original_title"]),
    MediaType.GAME: _GAME_FIELDS,
    MediaType.DLC: _GAME_FIELDS,
    MediaType.BOOK: (["poster_path", "authors", "first_publish_date"], ["genres", "publishers", "number_of_pages"]),
}

# Every field a fetch may fill, per media type (mirrors what the media modal saves).
_TV_FILLABLE = {
    "poster_path", "release_date", "last_air_date", "genres", "creators", "production_companies",
    "number_of_seasons", "number_of_episodes", "total_runtime", "season_name",
}
FILLABLE_FIELDS: dict[MediaType, set[str]] = {
    MediaType.MOVIE: {
        "poster_path", "release_date", "genres", "franchises", "directors", "production_companies", "runtime",
    },
    MediaType.SERIES: _TV_FILLABLE,
    MediaType.ANIME: _TV_FILLABLE | {"original_title"},
    MediaType.GAME: {"poster_path", "release_date", "platforms", "franchises", "genres", "developers", "publishers"},
    MediaType.DLC: {"poster_path", "release_date", "platforms", "franchises", "genres", "developers", "publishers"},
    MediaType.BOOK: {
        "poster_path", "authors", "first_publish_date", "genres", "publishers", "franchises", "number_of_pages",
    },
}

# At most 18 digits: Python refuses to read very long numbers, and one such entry would stop a whole refresh.
_ID_PATTERNS: dict[str, re.Pattern[str]] = {
    "igdb": re.compile(r"^igdb_(\d{1,18})$"),
    "movie": re.compile(r"^tmdb_movie_(\d{1,18})$"),
    "tv": re.compile(r"^tmdb_tv_(\d{1,18})(?:_s(\d{1,18}))?$"),
    "book": re.compile(r"^openlibrary_(OL\d+W)$"),
}


def is_empty(value: Any) -> bool:
    """None, blank strings and empty lists count as missing."""
    if value is None:
        return True
    if isinstance(value, str):
        return not value.strip()
    if isinstance(value, (list, tuple)):
        return len(value) == 0
    return False


def _media_type(entry: Any) -> MediaType | None:
    try:
        return MediaType(entry.media_type)
    except ValueError:
        return None


def parse_provider_id(media_type: MediaType, external_id: str | None) -> tuple[Any, ...] | None:
    """Provider id parts for an entry, or None when it has no usable id (e.g. "manual_…")."""
    value = (external_id or "").strip()
    if media_type in (MediaType.GAME, MediaType.DLC):
        match = _ID_PATTERNS["igdb"].match(value)
        return (int(match.group(1)),) if match else None
    if media_type == MediaType.MOVIE:
        match = _ID_PATTERNS["movie"].match(value)
        return (int(match.group(1)),) if match else None
    if media_type in (MediaType.SERIES, MediaType.ANIME):
        match = _ID_PATTERNS["tv"].match(value)
        return (int(match.group(1)),) if match else None
    match = _ID_PATTERNS["book"].match(value)
    return (match.group(1),) if match else None


def has_provider_id(entry: Any) -> bool:
    media_type = _media_type(entry)
    return media_type is not None and parse_provider_id(media_type, entry.external_id) is not None


def classify(entry: Any) -> tuple[Severity, list[str]] | None:
    """Severity and missing fields of an entry, or None when nothing is missing."""
    media_type = _media_type(entry)
    if media_type is None:
        return None
    core, extra = CHECKED_FIELDS[media_type]
    is_season = media_type in (MediaType.SERIES, MediaType.ANIME) and entry.season_number is not None
    if media_type in (MediaType.SERIES, MediaType.ANIME) and not is_season:
        extra = extra + ["number_of_seasons"]
    missing_core = [f for f in core if is_empty(getattr(entry, f, None))]
    missing_extra = [f for f in extra if is_empty(getattr(entry, f, None))]
    if not missing_core and not missing_extra:
        if has_provider_id(entry):
            return None
        severity: Severity = "minor"  # Details are there, only the id is missing.
    elif len(missing_core) == len(core):
        severity = "missing"
    elif missing_core:
        severity = "incomplete"
    else:
        severity = "minor"
    return severity, missing_core + missing_extra


# --- Fetching -------------------------------------------------------------------------


def _iso_date(value: str | None) -> datetime | None:
    """TMDB "YYYY-MM-DD" → midnight UTC, the same value the media modal saves."""
    if not value:
        return None
    try:
        return datetime.strptime(value[:10], "%Y-%m-%d").replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def _unix_date(value: int | None) -> datetime | None:
    return datetime.fromtimestamp(value, tz=timezone.utc) if isinstance(value, int) else None


def _year_of(entry: Any) -> int | None:
    if entry.release_date is not None:
        return entry.release_date.year
    match = re.search(r"\b(\d{4})\b", entry.first_publish_date or "")
    return int(match.group(1)) if match else None


def _pick_match(matches: list[dict[str, Any]], year: int | None, year_of: Callable[[dict], int | None]):
    """First search hit, preferring one released in the entry's known year."""
    if year is not None:
        for match in matches:
            if year_of(match) == year:
                return match
    return matches[0] if matches else None


def _tmdb_year(match: dict[str, Any]) -> int | None:
    date = _iso_date(match.get("release_date"))
    return date.year if date else None


def _igdb_year(match: dict[str, Any]) -> int | None:
    date = _unix_date(match.get("first_release_date"))
    return date.year if date else None


def game_fields(game: dict[str, Any]) -> dict[str, Any]:
    """Entry fields from an igdb.fetch_game_by_id result."""
    return {
        "poster_path": game.get("poster_path"),
        "release_date": _unix_date(game.get("first_release_date")),
        "platforms": game.get("platforms"),
        "franchises": game.get("franchises"),
        "genres": game.get("genres"),
        "developers": game.get("developers"),
        "publishers": game.get("publishers"),
    }


def _movie_fields(movie: dict[str, Any]) -> dict[str, Any]:
    return {
        "poster_path": movie.get("poster_path"),
        "release_date": _iso_date(movie.get("release_date")),
        "genres": movie.get("genres"),
        "franchises": [movie["collection"]] if movie.get("collection") else None,
        "directors": movie.get("directors"),
        "production_companies": movie.get("production_companies"),
        "runtime": movie.get("runtime"),
    }


def _show_fields(show: dict[str, Any], season: dict[str, Any] | None) -> dict[str, Any]:
    fields = {
        "poster_path": show.get("poster_path"),
        "release_date": _iso_date(show.get("first_air_date")),
        "last_air_date": _iso_date(show.get("last_air_date")),
        "genres": show.get("genres"),
        "creators": show.get("created_by"),
        "production_companies": show.get("production_companies"),
        "number_of_seasons": show.get("number_of_seasons"),
        "number_of_episodes": show.get("number_of_episodes"),
        "original_title": show.get("original_title"),
        "total_runtime": show.get("total_runtime"),
    }
    if season is not None:
        # Same overrides as picking a season in the media modal.
        fields.update(
            {
                "poster_path": season.get("poster_path") or show.get("poster_path"),
                "release_date": _iso_date(season.get("air_date")),
                "last_air_date": _iso_date(season.get("last_air_date")),
                "number_of_episodes": season.get("episode_count"),
                "season_name": season.get("name"),
                "total_runtime": season.get("total_runtime"),
            }
        )
    return fields


def _book_fields(book: dict[str, Any]) -> dict[str, Any]:
    return {
        "poster_path": book.get("poster_path"),
        "authors": book.get("author_name"),
        "first_publish_date": book.get("first_publish_date"),
        "genres": book.get("subjects"),
        "publishers": book.get("publishers"),
        "franchises": book.get("series"),
        "number_of_pages": book.get("number_of_pages"),
    }


def fetch_details(
    entry: Any, media_type: MediaType, language: tmdb.Language = "en"
) -> tuple[str, dict[str, Any], dict[str, Any], str]:
    """Look the entry up by id (or by title when it has none). The language counts for movies and shows only.

    Returns (matched_by, match summary, entry fields, external id). Raises LookupError when nothing matches.
    """
    parsed = parse_provider_id(media_type, entry.external_id)
    matched_by = "id" if parsed else "name"
    title = (entry.title or "").strip()
    if not parsed and not title:
        raise LookupError("Entry has neither an id nor a title")
    year = _year_of(entry)

    if media_type in (MediaType.GAME, MediaType.DLC):
        game_id = parsed[0] if parsed else None
        if game_id is None:
            match = _pick_match(igdb.search_games_by_name(title, limit=10), year, _igdb_year)
            if match is None:
                raise LookupError(f'No IGDB game found for "{title}"')
            game_id = match["id"]
        game = igdb.fetch_game_by_id(game_id)
        date = _unix_date(game.get("first_release_date"))
        summary = {"name": game["name"], "year": date.year if date else None}
        return matched_by, summary, game_fields(game), game["external_id"]

    if media_type == MediaType.BOOK:
        work_id = parsed[0] if parsed else None
        if work_id is None:
            match = _pick_match(
                openlibrary.search_books_by_name(title, limit=10), year, lambda m: m.get("first_publish_year")
            )
            if match is None:
                raise LookupError(f'No Open Library book found for "{title}"')
            work_id = match["id"]
        book = openlibrary.fetch_book_by_id(work_id)
        found = re.search(r"\b(\d{4})\b", book.get("first_publish_date") or "")
        summary = {"name": book["name"], "year": int(found.group(1)) if found else None}
        return matched_by, summary, _book_fields(book), book["external_id"]

    tmdb_type = media_type.value
    tmdb_id = parsed[0] if parsed else None
    if tmdb_id is None:
        # Season entries are usually named after the show; the season comes from season_number.
        year_hint = None if entry.season_number is not None else year
        match = _pick_match(tmdb.search_titles_by_name(title, tmdb_type, limit=10), year_hint, _tmdb_year)
        if match is None:
            raise LookupError(f'No TMDB title found for "{title}"')
        tmdb_id = match["id"]
    details = tmdb.fetch_title_by_id(tmdb_id, tmdb_type, language)
    if media_type == MediaType.MOVIE:
        date = _iso_date(details.get("release_date"))
        summary = {"name": details["name"], "year": date.year if date else None}
        return matched_by, summary, _movie_fields(details), details["external_id"]

    season = None
    external_id = details["external_id"]
    if entry.season_number is not None:
        season = tmdb.fetch_season(tmdb_id, entry.season_number, language)
        external_id = season["external_id"]
    date = _iso_date((season or {}).get("air_date") or details.get("first_air_date"))
    name = f'{details["name"]}: {season["name"]}' if season else details["name"]
    summary = {"name": name, "year": date.year if date else None}
    return matched_by, summary, _show_fields(details, season), external_id


def empty_fills(entry: Any, media_type: MediaType, fetched: dict[str, Any]) -> dict[str, Any]:
    """Fetched values only for fields that are allowed for the type and empty on the entry."""
    allowed = FILLABLE_FIELDS[media_type]
    return {
        field: value
        for field, value in fetched.items()
        if field in allowed and not is_empty(value) and is_empty(getattr(entry, field, None))
    }


def preview_entry(entry: Any, language: tmdb.Language = "en") -> dict[str, Any]:
    """Fetch an entry's details and report what would be filled; never changes the entry."""
    result: dict[str, Any] = {
        "entry_id": entry.id,
        "status": "error",
        "matched_by": None,
        "match": None,
        "external_id": None,
        "fills": {},
        "error": None,
    }
    media_type = _media_type(entry)
    if media_type is None:
        result["error"] = f'Unsupported media type "{entry.media_type}"'
        return result
    try:
        matched_by, summary, fetched, external_id = fetch_details(entry, media_type, language)
    except LookupError as error:
        result.update(status="no_match", error=str(error))
        return result
    except (ValueError, httpx.HTTPError) as error:
        result["error"] = str(error) or error.__class__.__name__
        return result

    fills = empty_fills(entry, media_type, fetched)
    new_id = external_id if matched_by == "name" and external_id != entry.external_id else None
    result.update(
        status="ok" if fills or new_id else "nothing_new",
        matched_by=matched_by,
        match={**summary, "external_id": external_id},
        external_id=new_id,
        fills=fills,
    )
    return result


def _id_fits(entry: Any, media_type: MediaType, external_id: str) -> bool:
    """The id belongs to the entry's provider and, for season entries, to its season."""
    if parse_provider_id(media_type, external_id) is None:
        return False
    if media_type in (MediaType.SERIES, MediaType.ANIME):
        match = _ID_PATTERNS["tv"].match(external_id)
        season = int(match.group(2)) if match and match.group(2) else None
        return season == entry.season_number
    return True


def apply_fills(entry: Any, external_id: str | None, fields: dict[str, Any]) -> list[str]:
    """Write fills onto the entry, re-checking that each field is allowed and still empty.

    The id is only replaced when the entry has none yet. Returns the names of changed fields.
    """
    media_type = _media_type(entry)
    if media_type is None:
        return []
    changed: list[str] = []
    for field, value in empty_fills(entry, media_type, fields).items():
        setattr(entry, field, value)
        changed.append(field)
    if external_id and not has_provider_id(entry) and _id_fits(entry, media_type, external_id):
        entry.external_id = external_id
        changed.append("external_id")
    return changed
