"""Request/response schemas for notifications."""

from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict

NotificationKind = Literal["release", "season"]


class NotificationResponse(BaseModel):
    id: int
    kind: NotificationKind
    entry_id: int
    title: str
    media_type: str
    poster_path: Optional[str] = None
    season_number: Optional[int] = None
    event_date: date
    read: bool


class NotificationsResponse(BaseModel):
    items: list[NotificationResponse]
    unread: int
    checking: bool  # A check has just started; news may follow in a few seconds.


class NotificationSettingsResponse(BaseModel):
    releases: bool = True
    seasons: bool = True

    model_config = ConfigDict(from_attributes=True)


class NotificationSettingsUpdate(BaseModel):
    """Partial update; omitted fields stay unchanged."""

    releases: Optional[bool] = None
    seasons: Optional[bool] = None
