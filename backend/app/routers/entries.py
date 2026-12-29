"""Media entry CRUD routes under /api."""

from datetime import date
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError
from pydantic_core import to_json
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_username
from app import models, schemas
from app.enums import MediaType
from app.models.media import UNIQUE_ENTRY_INDEX
from app.schemas.media import fields_over_limit, limit_message
from app.schemas.media import tidy_saved_entry
from app.services import deleted_entries

router = APIRouter(prefix="/entries", tags=["entries"])

GAME_TYPES = {MediaType.GAME, MediaType.DLC}
EPISODE_TYPES = {MediaType.SERIES, MediaType.ANIME}

ENTRY_CHANGED_DETAIL = "This entry was changed in the meantime"


def _save_entry(
    db: Session, entry: models.MediaEntry, restored_from: models.DeletedEntry | None = None
) -> schemas.MediaEntryResponse:
    """Commit and return the entry as saved; a duplicate title (same user, title id and season) is a 409."""
    try:
        db.flush()
        if restored_from is not None:
            deleted_entries.reconnect(db, restored_from, entry)  # Needs the entry's new id.
            db.flush()
        db.refresh(entry)  # Before the commit: afterwards it would need a transaction of its own.
        saved = schemas.MediaEntryResponse.model_validate(entry)
        db.commit()
        return saved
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
    # Plain columns and JSON without model objects: the library is the biggest answer, and this halves its CPU time.
    fields = list(schemas.MediaEntryResponse.model_fields)
    rows = (
        db.query(*(getattr(models.MediaEntry, field) for field in fields))
        .filter(models.MediaEntry.username == username)
        .all()
    )
    entries = [tidy_saved_entry(dict(zip(fields, row))) for row in rows]
    return Response(to_json(entries), media_type="application/json")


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
        number_of_pages=entry_in.number_of_pages,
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
    return _save_entry(db, db_entry)


def _locked_entry(db: Session, entry_id: int, username: str) -> models.MediaEntry:
    """One of the user's entries, locked until the commit."""
    entry = (
        db.query(models.MediaEntry)
        .filter(
            models.MediaEntry.id == entry_id,
            models.MediaEntry.username == username,
        )
        .with_for_update()  # Parallel saves wait here, so the expected_updated_at checks are reliable.
        .first()
    )
    if entry is None:
        raise HTTPException(status_code=404, detail="Entry not found")
    return entry


@router.put("/{entry_id}", response_model=schemas.MediaEntryResponse)
def update_entry(
    entry_id: int,
    entry_in: schemas.MediaEntryUpdate,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Update one of the logged-in user's media entries by primary key."""
    entry = _locked_entry(db, entry_id, username)
    if (
        entry_in.expected_updated_at is not None
        and entry.updated_at is not None
        and entry.updated_at != entry_in.expected_updated_at
    ):
        raise HTTPException(status_code=status.HTTP_412_PRECONDITION_FAILED, detail=ENTRY_CHANGED_DETAIL)
    return _apply_update(db, entry, entry_in)


@router.patch("/{entry_id}", response_model=schemas.MediaEntryResponse)
def patch_entry(
    entry_id: int,
    changes: schemas.MediaEntryPatch,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Change only the fields that are sent; the result follows the same rules as a full update."""
    entry = _locked_entry(db, entry_id, username)
    sent = changes.model_dump(exclude_unset=True)
    # Stricter than PUT: null means "never changed when I loaded it", so a change since then counts too.
    if "expected_updated_at" in sent and sent.pop("expected_updated_at") != entry.updated_at:
        raise HTTPException(status_code=status.HTTP_412_PRECONDITION_FAILED, detail=ENTRY_CHANGED_DETAIL)
    saved = schemas.MediaEntryResponse.model_validate(entry).model_dump(include=set(schemas.MediaEntryBase.model_fields))
    try:
        entry_in = schemas.MediaEntryUpdate.model_validate(saved | sent)
    except ValidationError as error:
        raise RequestValidationError(error.errors()) from error
    return _apply_update(db, entry, entry_in)


def _apply_update(
    db: Session, entry: models.MediaEntry, entry_in: schemas.MediaEntryUpdate
) -> schemas.MediaEntryResponse:
    """Write all fields of an update into the entry and save it."""
    # Values from before the limits may stay, or the entry could not be edited any more.
    too_long = [name for name in fields_over_limit(entry_in) if getattr(entry_in, name) != getattr(entry, name, None)]
    if too_long:
        raise HTTPException(status_code=422, detail=limit_message(too_long))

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
    # An open page from before this field existed doesn't send it; keep what is saved.
    if "number_of_pages" in entry_in.model_fields_set or entry_in.media_type != MediaType.BOOK:
        entry.number_of_pages = entry_in.number_of_pages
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

    return _save_entry(db, entry)


@router.put("", response_model=schemas.MediaEntryResponse)
def update_entry_by_body(
    entry_in: schemas.MediaEntryUpdateWithId,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Same as above. One address for all entries: browsers remember the CORS permission per address,
    so saving needs no extra request before it."""
    return update_entry(entry_in.id, entry_in, db, username)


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
        .with_for_update()  # Before the sync link, in the same order as a sync, so the two cannot block each other.
        .first()
    )
    if entry is None:
        raise HTTPException(status_code=404, detail="Entry not found")

    deleted_entries.delete(db, entry)
    db.commit()
    return None


@router.get("/deleted", response_model=List[schemas.DeletedEntryResponse])
def get_deleted_entries(
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """The logged-in user's deleted entries that can still be restored, newest first."""
    return [{**row.entry, "id": row.id, "deleted_at": row.deleted_at} for row in deleted_entries.restorable(db, username)]


@router.post(
    "/deleted/{deleted_id}/restore",
    response_model=schemas.MediaEntryResponse,
    status_code=status.HTTP_201_CREATED,
)
def restore_entry(
    deleted_id: int,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Bring a deleted entry back with everything it had."""
    row = (
        db.query(models.DeletedEntry)
        .filter(models.DeletedEntry.id == deleted_id, models.DeletedEntry.username == username)
        .with_for_update()  # A second click waits here and then finds nothing.
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Entry not found")
    entry = deleted_entries.restored_entry(row)
    db.add(entry)
    return _save_entry(db, entry, restored_from=row)
