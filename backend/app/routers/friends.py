"""Friends routes under /api/friends."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_username
from app import models, schemas
from app.services import privacy

router = APIRouter(prefix="/friends", tags=["friends"])


def _friend_response(friend: privacy.Friend) -> schemas.FriendResponse:
    return schemas.FriendResponse(
        username=friend.user.username,
        avatar_path=friend.user.avatar_path if friend.access == "open" else None,
        access=friend.access,
    )


def _delete_friendship(db: Session, owner: str, friend: str) -> None:
    friendship = (
        db.query(models.Friendship)
        .filter(models.Friendship.owner_username == owner, models.Friendship.friend_username == friend)
        .first()
    )
    if friendship is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Friend not found")
    db.delete(friendship)
    db.commit()


@router.get("", response_model=list[schemas.FriendResponse])
def list_friends(
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Return the logged-in user's friends, sorted by username."""
    return [_friend_response(friend) for friend in privacy.friends(db, username)]


@router.get("/followers", response_model=list[schemas.FollowerResponse])
def list_followers(
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Return who added the logged-in user, sorted by username."""
    names = privacy.followers(db, username)
    if not names:
        return []
    me = db.query(models.User).filter(models.User.username == username).one()
    added = privacy.added_by(db, username)
    return [
        schemas.FollowerResponse(
            username=user.username,
            # They added this user, so adding them back is all that is missing to see them.
            avatar_path=user.avatar_path if privacy.access_to(user, True) == "open" else None,
            added_back=user.username in added,
            can_see_me=privacy.access_to(me, user.username in added) == "open",
        )
        for user in privacy.users_named(db, names)
    ]


@router.delete("/followers/{follower_username}", status_code=status.HTTP_204_NO_CONTENT)
def remove_follower(
    follower_username: str,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Take the logged-in user out of somebody else's friends list."""
    _delete_friendship(db, owner=follower_username, friend=username)


@router.get("/entries", response_model=list[schemas.FriendEntryResponse])
def list_friend_entries(
    external_id: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Return the friends who logged the media with this external id and let the logged-in user see them."""
    visible = privacy.visible_friends(db, username)
    if not visible:
        return []
    rows = (
        db.query(models.MediaEntry)
        .filter(
            models.MediaEntry.username.in_(visible),
            models.MediaEntry.external_id == external_id.strip(),
        )
        .order_by(models.MediaEntry.username.asc())
        .all()
    )
    return [
        schemas.FriendEntryResponse(
            username=entry.username,
            avatar_path=visible[entry.username].avatar_path,
            status=entry.status,
            rating=entry.rating or None,  # 0 = unrated
            finished_at=entry.finished_at,
        )
        for entry in rows
    ]


@router.post("", response_model=schemas.FriendResponse, status_code=status.HTTP_201_CREATED)
def add_friend(
    payload: schemas.FriendAddRequest,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Add an existing user to the logged-in user's friends list. Works before they add that user too;
    access in the answer says whether they can be viewed already."""
    friend_username = payload.username.strip()
    if not friend_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username is required",
        )
    if friend_username == username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot add yourself as a friend",
        )

    friend = (
        db.query(models.User).filter(models.User.username == friend_username).first()
    )
    added_back = friend_username in privacy.followers(db, username)
    # Somebody who lets nobody in looks like an unknown name, unless they gave themselves away by adding this user.
    if friend is None or (privacy.access_to(friend, added_back) == "closed" and not added_back):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    existing = (
        db.query(models.Friendship)
        .filter(
            models.Friendship.owner_username == username,
            models.Friendship.friend_username == friend_username,
        )
        .first()
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already in your friends list",
        )

    friendship = models.Friendship(
        owner_username=username,
        friend_username=friend_username,
    )
    db.add(friendship)
    try:
        db.commit()
    except IntegrityError:  # Same friend added twice at once.
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already in your friends list",
        )
    return _friend_response(privacy.Friend(friend, privacy.access_to(friend, added_back)))


@router.delete("/{friend_username}", status_code=status.HTTP_204_NO_CONTENT)
def remove_friend(
    friend_username: str,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Remove a user from the logged-in user's friends list."""
    _delete_friendship(db, owner=username, friend=friend_username)
