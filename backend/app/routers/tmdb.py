"""TMDB proxy routes under /api."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
import httpx

from app.core.dependencies import require_login
from app.schemas.user import TitleLanguage
from app.services.external import tmdb as tmdb_service

router = APIRouter(prefix="/tmdb", tags=["tmdb"], dependencies=[Depends(require_login)])

TmdbMediaType = Literal["Movie", "Series", "Anime"]


@router.get("/search")
def search_tmdb_titles(
    name: str = Query(..., min_length=1, max_length=2000),
    media_type: TmdbMediaType = Query(...),
    language: TitleLanguage = "en",
):
    """Return up to 100 TMDB title matches without fetching their full details."""
    try:
        return tmdb_service.lookup_titles(name, media_type, language)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="TMDB request failed",
        )


@router.get("/titles/{tmdb_id}")
def get_tmdb_title(tmdb_id: int, media_type: TmdbMediaType = Query(...), language: TitleLanguage = "en"):
    """Return poster and full metadata for a selected TMDB movie or show."""
    try:
        return tmdb_service.fetch_title_by_id(tmdb_id, media_type, language)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="TMDB request failed",
        )


@router.get("/titles/{tmdb_id}/seasons/{season_number}")
def get_tmdb_season(tmdb_id: int, season_number: int, language: TitleLanguage = "en"):
    """Return poster and metadata for one season of a TMDB show."""
    try:
        return tmdb_service.fetch_season(tmdb_id, season_number, language)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="TMDB request failed",
        )


@router.get("/cover")
def get_tmdb_cover(
    name: str = Query(..., min_length=1, max_length=2000),
    media_type: TmdbMediaType = Query(...),
):
    """Look up the first TMDB title match and return its metadata."""
    try:
        return tmdb_service.fetch_cover_by_name(name, media_type)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="TMDB request failed",
        )
