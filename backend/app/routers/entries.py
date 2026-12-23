"""Media entry CRUD routes under /api."""

from datetime import date
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_username
from app import models, schemas
from app.enums import MediaType
from app.models.media import UNIQUE_ENTRY_INDEX

router = APIRouter(prefix="/entries", tags=["entries"])

GAME_TYPES = {MediaType.GAME, MediaType.DLC}
EPISODE_TYPES = {MediaType.SERIES, MediaType.ANIME}

ENTRY_CHANGED_DETAIL = "This entry was changed in the meantime"


def _commit_entry(db: Session) -> None:
    """Commit, turning a duplicate title (same user, title id and season) into a 409."""
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        diag = getattr(error.orig, "diag", None)
        if getattr(diag, "constraint_name", None) == UNIQUE_ENTRY_INDEX or UNIQUE_ENTRY_INDEX in str(error.orig):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This title is already in your library",
            )
        raise


def _per_day_json(per_day: dict[date, int] | None) -> dict[str, int] | None:
    """Per-day playtime or episodes as JSONB-friendly dict with ISO date keys."""
    return {day.isoformat(): value for day, value in per_day.items()} if per_day else None


@router.get("", response_model=List[schemas.MediaEntryResponse])
@router.get("/", response_model=List[schemas.MediaEntryResponse], include_in_schema=False)
def get_entries(
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Return media entries belonging to the logged-in user."""
    return (
        db.query(models.MediaEntry)
        .filter(models.MediaEntry.username == username)
        .all()
    )


@router.post(
    "",
    response_model=schemas.MediaEntryResponse,
    status_code=status.HTTP_201_CREATED,
)
@router.post(
    "/",
    response_model=schemas.MediaEntryResponse,
    status_code=status.HTTP_201_CREATED,
    include_in_schema=False,
)
def create_entry(
    entry_in: schemas.MediaEntryCreate,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Create a new media entry owned by the logged-in user."""
    db_entry = models.MediaEntry(
        username=username,
        title=entry_in.title,
        media_type=entry_in.media_type,
        status=entry_in.status,
        playtime=entry_in.playtime,
        release_date=entry_in.release_date,
        platforms=entry_in.platforms,
        franchises=entry_in.franchises,
        genres=entry_in.genres,
        developers=entry_in.developers,
        publishers=entry_in.publishers,
        directors=entry_in.directors,
        creators=entry_in.creators,
        production_companies=entry_in.production_companies,
        runtime=entry_in.runtime,
        total_runtime=entry_in.total_runtime,
        last_air_date=entry_in.last_air_date,
        number_of_seasons=entry_in.number_of_seasons,
        number_of_episodes=entry_in.number_of_episodes,
        original_title=entry_in.original_title,
        season_number=entry_in.season_number,
        season_name=entry_in.season_name,
        authors=entry_in.authors,
        first_publish_date=entry_in.first_publish_date,
        platform_played_on=entry_in.platform_played_on,
        external_id=entry_in.external_id,
        poster_path=entry_in.poster_path,
        started_at=entry_in.started_at,
        finished_at=entry_in.finished_at,
        rating=entry_in.rating,
        played_dates=entry_in.played_dates,
        rewatch_dates=entry_in.rewatch_dates,
        played_minutes=_per_day_json(entry_in.played_minutes),
        watched_episodes=_per_day_json(entry_in.watched_episodes),
        episodes_adjustment=entry_in.episodes_adjustment,
        number_of_rewatches=entry_in.number_of_rewatches,
        is_favorite=entry_in.is_favorite,
        hide_season_name=entry_in.hide_season_name,
        notes=entry_in.notes,
    )

    db.add(db_entry)
    _commit_entry(db)
    db.refresh(db_entry)
    return db_entry


@router.put("/{entry_id}", response_model=schemas.MediaEntryResponse)
def update_entry(
    entry_id: int,
    entry_in: schemas.MediaEntryUpdate,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Update one of the logged-in user's media entries by primary key."""
    entry = (
        db.query(models.MediaEntry)
        .filter(
            models.MediaEntry.id == entry_id,
            models.MediaEntry.username == username,
        )
        .with_for_update()  # Parallel saves wait here, so the expected_updated_at check below is reliable.
        .first()
    )
    if entry is None:
        raise HTTPException(status_code=404, detail="Entry not found")
    if (
        entry_in.expected_updated_at is not None
        and entry.updated_at is not None
        and entry.updated_at != entry_in.expected_updated_at
    ):
        raise HTTPException(status_code=status.HTTP_412_PRECONDITION_FAILED, detail=ENTRY_CHANGED_DETAIL)

    entry.title = entry_in.title
    entry.media_type = entry_in.media_type
    entry.status = entry_in.status
    entry.playtime = entry_in.playtime
    entry.release_date = entry_in.release_date
    entry.platforms = entry_in.platforms
    entry.franchises = entry_in.franchises
    entry.genres = entry_in.genres
    entry.developers = entry_in.developers
    entry.publishers = entry_in.publishers
    entry.directors = entry_in.directors
    entry.creators = entry_in.creators
    entry.production_companies = entry_in.production_companies
    entry.runtime = entry_in.runtime
    entry.total_runtime = entry_in.total_runtime
    entry.last_air_date = entry_in.last_air_date
    entry.number_of_seasons = entry_in.number_of_seasons
    entry.number_of_episodes = entry_in.number_of_episodes
    entry.original_title = entry_in.original_title
    entry.season_number = entry_in.season_number
    entry.season_name = entry_in.season_name
    entry.authors = entry_in.authors
    entry.first_publish_date = entry_in.first_publish_date
    entry.platform_played_on = entry_in.platform_played_on
    entry.external_id = entry_in.external_id
    entry.poster_path = entry_in.poster_path
    entry.started_at = entry_in.started_at
    entry.finished_at = entry_in.finished_at
    entry.rating = entry_in.rating
    entry.played_dates = entry_in.played_dates
    entry.rewatch_dates = entry_in.rewatch_dates
    # A client that predates per-day playtime doesn't send the field; keep what the sync stored.
    # Values the new media type doesn't allow must go, or the entry can't be read any more.
    if "played_minutes" in entry_in.model_fields_set or entry_in.media_type not in GAME_TYPES:
        entry.played_minutes = _per_day_json(entry_in.played_minutes)
    if "watched_episodes" in entry_in.model_fields_set or entry_in.media_type not in EPISODE_TYPES:
        entry.watched_episodes = _per_day_json(entry_in.watched_episodes)
    if "episodes_adjustment" in entry_in.model_fields_set or entry_in.media_type not in EPISODE_TYPES:
        entry.episodes_adjustment = entry_in.episodes_adjustment
    entry.number_of_rewatches = entry_in.number_of_rewatches
    entry.is_favorite = entry_in.is_favorite
    entry.hide_season_name = entry_in.hide_season_name
    entry.notes = entry_in.notes

    _commit_entry(db)
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_entry(
    entry_id: int,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Delete one of the logged-in user's media entries by primary key."""
    entry = (
        db.query(models.MediaEntry)
        .filter(
            models.MediaEntry.id == entry_id,
            models.MediaEntry.username == username,
        )
        .first()
    )
    if entry is None:
        raise HTTPException(status_code=404, detail="Entry not found")

    # A deleted synced game stays out of the library: its sync link becomes ignored
    # (undo in Settings, Steam Sync) instead of the next sync adding it again.
    db.query(models.PlaytimeSource).filter(
        models.PlaytimeSource.username == username,
        models.PlaytimeSource.entry_id == entry.id,
    ).update({"entry_id": None, "ignored": True}, synchronize_session=False)
    db.delete(entry)
    db.commit()
    return None
