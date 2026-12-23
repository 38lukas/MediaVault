"""Read-only views of a friend's data under /api/friends/{friend_username}.

Only GET routes live here: viewing a friend can never change their data. Access needs
the friend to be in the logged-in user's friends list.
"""

from typing import TypeVar

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_username
from app import models, schemas
from app.routers.lists import load_lists
from app.routers.profile import build_profile_stats, build_year_recap, unlocked_secret_ids
from app.services.game_prices import library_value
from app.services.streaming import library_streaming

router = APIRouter(prefix="/friends/{friend_username}", tags=["friend view"])

T = TypeVar("T")


def without_notes(data: T) -> T:
    """Blank the private notes of every entry nested anywhere in a response (in place)."""
    if isinstance(data, schemas.MediaEntryResponse):
        data.notes = None
    elif isinstance(data, BaseModel):
        for name in type(data).model_fields:
            without_notes(getattr(data, name))
    elif isinstance(data, (list, tuple)):
        for item in data:
            without_notes(item)
    elif isinstance(data, dict):
        for item in data.values():
            without_notes(item)
    return data


def get_viewable_friend(
    friend_username: str = Path(min_length=1),
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
) -> str:
    """The friend's username, if the logged-in user has added them; 404 otherwise."""
    friendship = (
        db.query(models.Friendship)
        .filter(
            models.Friendship.owner_username == username,
            models.Friendship.friend_username == friend_username,
        )
        .first()
    )
    if friendship is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That user is not in your friends list",
        )
    return friend_username


@router.get("/settings", response_model=schemas.UserSettingsResponse)
def get_friend_settings(
    friend: str = Depends(get_viewable_friend),
    db: Session = Depends(get_db),
):
    """Return the friend's display settings (avatar, joined date, library defaults)."""
    user = db.query(models.User).filter(models.User.username == friend).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


@router.get("/entries", response_model=list[schemas.MediaEntryResponse])
def get_friend_entries(
    friend: str = Depends(get_viewable_friend),
    db: Session = Depends(get_db),
):
    """Return the friend's library entries, without their private notes."""
    entries = db.query(models.MediaEntry).filter(models.MediaEntry.username == friend).all()
    return without_notes([schemas.MediaEntryResponse.model_validate(entry) for entry in entries])


@router.get("/library/streaming", response_model=schemas.LibraryStreamingResponse)
def get_friend_library_streaming(
    friend: str = Depends(get_viewable_friend),
    db: Session = Depends(get_db),
):
    """Where the friend's movies and shows can be streamed."""
    return library_streaming(db, friend)


@router.get("/lists", response_model=list[schemas.MediaListResponse])
def get_friend_lists(
    friend: str = Depends(get_viewable_friend),
    db: Session = Depends(get_db),
):
    """Return the friend's lists, oldest first."""
    return without_notes(load_lists(db, friend))


@router.get("/profile/stats", response_model=schemas.ProfileStatsResponse)
def get_friend_profile_stats(
    friend: str = Depends(get_viewable_friend),
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Return the friend's profile stats, respecting the sections they chose to hide.

    Secrets the viewer has not found yet come back masked, so the frontend shows only their hint.
    """
    stats = without_notes(build_profile_stats(db, friend))
    found = unlocked_secret_ids(db, username)
    for achievement in stats.achievements:
        achievement.masked = achievement.secret and achievement.id not in found
    return stats


@router.get("/profile/library-value", response_model=schemas.LibraryValueResponse)
def get_friend_library_value(
    friend: str = Depends(get_viewable_friend),
    db: Session = Depends(get_db),
):
    """What the friend's games cost on Steam."""
    return library_value(db, friend)


@router.get("/profile/recap", response_model=schemas.YearRecapResponse)
# Old path, kept while an older frontend build may still call it; remove after the next frontend deploy.
@router.get("/profile/replay", response_model=schemas.YearRecapResponse, include_in_schema=False)
def get_friend_year_recap(
    year: int | None = Query(default=None, ge=1900, le=2100),
    friend: str = Depends(get_viewable_friend),
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Return the friend's year recap, unless they hid it on their profile."""
    user = db.query(models.User).filter(models.User.username == friend).first()
    # Stored section id predates the "recap" name.
    if user is not None and "replay" in (user.profile_hidden_sections or []):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This user hid their year recap",
        )
    return without_notes(build_year_recap(db, friend, year, viewer=username))
