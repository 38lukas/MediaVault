"""Read-only views of a friend's data under /api/friends/{friend_username}.

Only GET routes live here: viewing a friend can never change their data. Access needs
the friend to be in the logged-in user's friends list and to let that user see them
(services/privacy.py, which also knows what a friend hid).
"""

from typing import TypeVar, get_args

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_username
from app import models, schemas
from app.routers.lists import load_lists
from app.routers.profile import (
    StatsTypeFilter,
    build_library_stats,
    build_profile_stats,
    build_year_recap,
    unlocked_secret_ids,
)
from app.schemas.user import HiddenData, ProfileSection
from app.services import privacy
from app.services.game_prices import library_value
from app.services.streaming import library_streaming

router = APIRouter(prefix="/friends/{friend_username}", tags=["friend view"])

T = TypeVar("T")


def without_notes(data: T) -> T:
    """Blank the private notes of every entry nested anywhere in a response (in place)."""
    if isinstance(data, schemas.MediaEntryResponse):
        data.notes = None
        data.playtime_synced = False  # Would tell which account they linked; only the owner needs it.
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


def get_viewable_user(
    friend_username: str = Path(min_length=1),
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
) -> models.User:
    """The friend, if the logged-in user has added them (404 otherwise) and they let that user see them (403)."""
    friend = next((f for f in privacy.friends(db, username) if f.user.username == friend_username), None)
    if friend is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That user is not in your friends list",
        )
    if friend.access == "waiting":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This user has not added you yet")
    if friend.access != "open":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This user is private")
    return friend.user


def get_viewable_friend(user: models.User = Depends(get_viewable_user)) -> str:
    return user.username


def get_hidden_parts(user: models.User = Depends(get_viewable_user)) -> set[str]:
    """What the friend hid; the routes below never send it."""
    return privacy.hidden_parts(user)


@router.get("/settings", response_model=schemas.FriendSettingsResponse)
def get_friend_settings(
    user: models.User = Depends(get_viewable_user),
    hidden: set[str] = Depends(get_hidden_parts),
):
    """Return the friend's display settings (avatar, joined date, library defaults) and what they hid."""
    settings = schemas.FriendSettingsResponse.model_validate(user)
    if "avatar" in hidden:
        settings.joined_date = None
    settings.profile_hidden_sections = [s for s in get_args(ProfileSection) if s in hidden]
    settings.hidden_from_others = [part for part in get_args(HiddenData) if part in hidden]
    return settings


@router.get("/entries", response_model=list[schemas.MediaEntryResponse])
def get_friend_entries(
    friend: str = Depends(get_viewable_friend),
    hidden: set[str] = Depends(get_hidden_parts),
    db: Session = Depends(get_db),
):
    """Return the friend's library entries, without their private notes and a hidden journal."""
    entries = db.query(models.MediaEntry).filter(models.MediaEntry.username == friend).all()
    entries = privacy.shown_entries(entries, hidden)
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
    hidden: set[str] = Depends(get_hidden_parts),
    db: Session = Depends(get_db),
):
    """Return the friend's lists, oldest first, unless they hid them."""
    if "lists" in hidden:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This user hid their lists")
    return without_notes(load_lists(db, friend, hidden))


@router.get("/profile/stats", response_model=schemas.ProfileStatsResponse)
def get_friend_profile_stats(
    friend: str = Depends(get_viewable_friend),
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Return the friend's profile stats; the fields of hidden sections come back empty.

    Secrets the viewer has not found yet come back masked, so the frontend shows only their hint.
    """
    stats = without_notes(build_profile_stats(db, friend, friend_view=True))
    found = unlocked_secret_ids(db, username)
    for achievement in stats.achievements:
        achievement.masked = achievement.secret and achievement.id not in found
    return stats


@router.get("/profile/all-stats", response_model=schemas.LibraryStatsResponse, response_model_exclude_none=True)
def get_friend_library_stats(
    media_type: StatsTypeFilter = Query(default="All", alias="type"),
    friend: str = Depends(get_viewable_friend),
    db: Session = Depends(get_db),
):
    """The friend's statistics page, without their notes and the profile sections they hid."""
    return build_library_stats(db, friend, media_type, friend_view=True)


@router.get("/profile/library-value", response_model=schemas.LibraryValueResponse)
def get_friend_library_value(
    friend: str = Depends(get_viewable_friend),
    hidden: set[str] = Depends(get_hidden_parts),
    db: Session = Depends(get_db),
):
    """What the friend's games cost on Steam, unless they hid it."""
    if "library_value" in hidden:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This user hid their library value")
    return library_value(db, friend)


@router.get("/profile/recap", response_model=schemas.YearRecapResponse)
# Old path, kept while an older frontend build may still call it; remove after the next frontend deploy.
@router.get("/profile/replay", response_model=schemas.YearRecapResponse, include_in_schema=False)
def get_friend_year_recap(
    year: int | None = Query(default=None, ge=1900, le=2100),
    friend: str = Depends(get_viewable_friend),
    hidden: set[str] = Depends(get_hidden_parts),
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Return the friend's year recap, unless they hid it on their profile or hid their journal."""
    # Stored section id predates the "recap" name.
    if "replay" in hidden:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This user hid their year recap",
        )
    return without_notes(build_year_recap(db, friend, year, viewer=username))
