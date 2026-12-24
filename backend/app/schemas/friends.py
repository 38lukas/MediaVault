from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


class FriendAddRequest(BaseModel):
    username: str = Field(min_length=1)


class FriendResponse(BaseModel):
    """Somebody the user added. The avatar is missing while they cannot be opened."""

    username: str
    avatar_path: Optional[str] = None
    # open: can be viewed. waiting: only after they add the user too. closed: lets nobody in.
    access: Literal["open", "waiting", "closed"]


class FollowerResponse(BaseModel):
    """Somebody who added the user."""

    username: str
    avatar_path: Optional[str] = None
    added_back: bool  # The user added them too.
    can_see_me: bool  # Under the user's current privacy setting.


class FriendEntryResponse(BaseModel):
    """A friend's entry for the same media (matched by external id)."""

    username: str
    avatar_path: Optional[str] = None
    status: str
    rating: Optional[int] = None
    finished_at: Optional[datetime] = None
