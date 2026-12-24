"""Library check routes under /api: find entries with missing details and fill them."""

from concurrent.futures import ThreadPoolExecutor
from typing import List, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models, schemas
from app.core.database import get_db
from app.core.dependencies import get_current_username
from app.services import library_repair, title_language
from app.services.game_prices import unpriced_games
from app.services.streaming import library_streaming, streaming_info

router = APIRouter(prefix="/library", tags=["library"])

# Parallel provider lookups per preview batch; low enough for IGDB's 4 requests/second.
PREVIEW_WORKERS = 3
_SEVERITY_ORDER = {"missing": 0, "incomplete": 1, "minor": 2}


def _own_entries(db: Session, username: str, entry_ids: list[int]) -> list[models.MediaEntry]:
    return (
        db.query(models.MediaEntry)
        .filter(models.MediaEntry.username == username, models.MediaEntry.id.in_(entry_ids))
        .all()
    )


def _title_language(db: Session, username: str) -> Literal["en", "de"]:
    user = db.query(models.User).filter(models.User.username == username).one()
    return "de" if user.title_language == "de" else "en"


@router.get("/streaming", response_model=schemas.LibraryStreamingResponse)
def get_library_streaming(db: Session = Depends(get_db), username: str = Depends(get_current_username)):
    """Where the movies and shows of the logged-in user can be streamed."""
    return library_streaming(db, username)


@router.get(
    "/streaming/{kind}/{tmdb_id}",
    response_model=schemas.StreamingInfo,
    dependencies=[Depends(get_current_username)],
)
def get_title_streaming(kind: Literal["movie", "tv"], tmdb_id: int = Path(ge=1), db: Session = Depends(get_db)):
    """Where one title can be streamed; it does not have to be in a library."""
    key = f"{kind}_{tmdb_id}"
    info, _ = streaming_info(db, {key})
    if key not in info:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="TMDB request failed")
    return info[key]


@router.get("/scan", response_model=List[schemas.LibraryScanItem])
def scan_library(
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """List the logged-in user's entries with missing details, worst first."""
    entries = db.query(models.MediaEntry).filter(models.MediaEntry.username == username).all()
    items = []
    for entry in entries:
        result = library_repair.classify(entry)
        if result is None:
            continue
        severity, missing = result
        items.append(
            schemas.LibraryScanItem(
                id=entry.id,
                title=entry.title,
                media_type=entry.media_type,
                season_number=entry.season_number,
                season_name=entry.season_name,
                poster_path=entry.poster_path,
                has_id=library_repair.has_provider_id(entry),
                severity=severity,
                missing_fields=missing,
            )
        )
    items.sort(key=lambda item: (_SEVERITY_ORDER[item.severity], item.title.lower()))
    return items


@router.get("/unpriced", response_model=List[schemas.UnpricedGame])
def list_unpriced_games(db: Session = Depends(get_db), username: str = Depends(get_current_username)):
    """Own games without a Steam price, and why."""
    items, complete = unpriced_games(db, username)
    if not complete:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Steam prices could not be loaded")
    return items


@router.post("/repair/preview", response_model=List[schemas.RepairPreviewItem])
def preview_repair(
    body: schemas.RepairPreviewRequest,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Fetch details for a few of the user's entries and report what would be filled. Saves nothing."""
    entries = _own_entries(db, username, body.entry_ids)
    language = _title_language(db, username)
    with ThreadPoolExecutor(max_workers=PREVIEW_WORKERS) as executor:
        results = list(executor.map(lambda entry: library_repair.preview_entry(entry, language), entries))
    found = {entry.id for entry in entries}
    results += [
        {"entry_id": entry_id, "status": "error", "error": "Entry not found"}
        for entry_id in body.entry_ids
        if entry_id not in found
    ]
    return results


@router.post("/repair/apply", response_model=schemas.RepairApplyResponse)
def apply_repair(
    body: schemas.RepairApplyRequest,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Fill only empty fields of the user's entries; a new id is set only where none exists."""
    entries = {
        entry.id: entry
        for entry in db.query(models.MediaEntry).filter(models.MediaEntry.username == username).all()
    }
    taken = {(entry.external_id, entry.season_number) for entry in entries.values()}
    updated = 0
    skipped: list[schemas.RepairSkipped] = []

    for item in body.items:
        entry = entries.get(item.entry_id)
        if entry is None:
            skipped.append(schemas.RepairSkipped(entry_id=item.entry_id, reason="not_found"))
            continue
        external_id = item.external_id
        if external_id and (external_id, entry.season_number) in taken:
            # Another entry already uses this title; keep this one's id so nothing collides.
            skipped.append(schemas.RepairSkipped(entry_id=item.entry_id, reason="duplicate_id"))
            external_id = None
        old_key = (entry.external_id, entry.season_number)
        changed = library_repair.apply_fills(entry, external_id, item.fields.model_dump(exclude_none=True))
        if "external_id" in changed:
            taken.discard(old_key)
            taken.add((entry.external_id, entry.season_number))
        if changed:
            updated += 1
        elif external_id == item.external_id:  # Not already reported as a duplicate.
            skipped.append(schemas.RepairSkipped(entry_id=item.entry_id, reason="nothing_to_fill"))

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Another entry already uses one of these titles; nothing was saved",
        )
    return schemas.RepairApplyResponse(updated=updated, skipped=skipped)


@router.post("/titles/preview", response_model=List[schemas.TitlePreviewItem])
def preview_titles(
    body: schemas.RepairPreviewRequest,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """What a few of the user's movies and shows are called in their title language. Saves nothing."""
    return title_language.preview(_own_entries(db, username, body.entry_ids), _title_language(db, username))


@router.post("/titles/apply", response_model=schemas.TitleApplyResponse)
def apply_titles(
    body: schemas.TitleApplyRequest,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Rename the user's own movies and shows; nothing else about them changes."""
    updated = title_language.apply(db, username, body.items)
    db.commit()
    return schemas.TitleApplyResponse(updated=updated)
