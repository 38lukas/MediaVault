"""Request/response schemas for notifications."""

from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.notification import DEFAULT_MIN_DISCOUNT

NotificationKind = Literal["release", "season", "sale"]


class NotificationResponse(BaseModel):
    id: int
    kind: NotificationKind
    entry_id: int
    title: str
    media_type: str
    poster_path: Optional[str] = None
    season_number: Optional[int] = None
    event_date: date
    discount_percent: Optional[int] = None
    price_cents: Optional[int] = None
    steam_app_id: Optional[int] = None
    read: bool


class NotificationsResponse(BaseModel):
    items: list[NotificationResponse]
    unread: int
    checking: bool  # A check has just started; news may follow in a few seconds.


class SalesCheckResponse(BaseModel):
    count: int  # Wishlist games on sale with at least the chosen discount.


class NotificationSettingsResponse(BaseModel):
    releases: bool = True
    seasons: bool = True
    sales: bool = True
    min_discount: int = DEFAULT_MIN_DISCOUNT

    model_config = ConfigDict(from_attributes=True)


class NotificationSettingsUpdate(BaseModel):
    """Partial update; omitted fields stay unchanged."""

    releases: Optional[bool] = None
    seasons: Optional[bool] = None
    sales: Optional[bool] = None
    min_discount: Optional[int] = Field(default=None, ge=1, le=100)
