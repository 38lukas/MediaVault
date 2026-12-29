"""Pydantic request/response schemas for auth and user settings."""

from datetime import datetime
from typing import Annotated, Literal, Optional, get_args

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, ValidationInfo, field_validator

# Must match the frontend SortField / CardSize / TypeFilter unions.
SortField = Literal[
    "title", "status", "rating", "started_at", "finished_at", "months", "year", "last_played"
]
CardSize = Literal[0, 1, 2, 3, 4]
TypeFilter = Literal["All", "Game/DLC", "Movie", "Series", "Anime", "Book"]
# Profile page elements that can be hidden (must match frontend PROFILE_SECTIONS).
# "replay" is the year recap: the id is stored in users.profile_hidden_sections, so it keeps its old name.
ProfileSection = Literal[
    "avatar", "rating", "achievements", "finished_all_time", "finished_year", "favorites", "recent_activity",
    "replay", "statuses",
]
# Animated profile header backgrounds and avatar frames (must match frontend PROFILE_BACKGROUNDS /
# AVATAR_FRAMES); 'none' = plain.
ProfileBackground = Literal["none", "forest", "aurora", "city", "ocean", "ice"]
AvatarFrame = Literal["none", "forest", "aurora", "city", "ocean", "ice"]

# Who may see a user: everyone who adds them, only people they added too, or nobody.
Visibility = Literal["everyone", "mutual", "nobody"]
HiddenData = Literal["journal", "lists", "library_value"]
MediaTypeGroup = Literal["Game/DLC", "Movie", "Series", "Anime", "Book"]
NewEntryStatus = Literal["active", "planned"]
TitleLanguage = Literal["en", "de"]
RatingDisplay = Literal["stars", "points", "rarity"]  # Only how ratings look; stored are 1 to 10.
# Same values as in the frontend's LibraryMediaPage.
BookPageSeconds = Literal[45, 60, 75, 90, 105, 120, 150, 180]
MangaPageSeconds = Literal[5, 10, 15, 20, 30, 45, 60]
StreamingServiceName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


def known_or_none(value: object, allowed: type) -> object:
    """Stored ids that were retired (e.g. 'synthwave') read back as None instead of failing."""
    return value if value in get_args(allowed) else None
# Unified status labels the library groups by (must match frontend UNIFIED_STATUS_FILTERS).
UnifiedStatus = Literal["Active", "Finished", "Played", "Shelved", "Dropped", "Queue", "Wishlist"]


class LoginRequest(BaseModel):
    """Credentials submitted on the login form."""

    # Far above what sign-up allows, so every existing name and password still gets a normal answer.
    username: str = Field(max_length=200)
    password: str = Field(max_length=1000)


class RegisterRequest(LoginRequest):
    """Username and password for a new account."""


class UserResponse(BaseModel):
    """Public user payload returned after a successful login."""

    username: str
    joined_date: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(UserResponse):
    """Login / sign-up result: the user plus a bearer token for later requests."""

    access_token: str
    token_type: Literal["bearer"] = "bearer"


# Stored values that were retired or never existed must not break reading the settings: what to use instead.
_FALLBACKS: dict[str, tuple[object, object]] = {
    "default_sort_field": (SortField, "status"),
    "default_card_size": (CardSize, 2),
    "default_type_filter": (TypeFilter, "All"),
    "profile_background": (ProfileBackground, None),
    "profile_avatar_frame": (AvatarFrame, None),
    "visible_to": (Visibility, "nobody"),  # services/privacy.py lets nobody in either.
    "new_entry_status": (NewEntryStatus, "active"),
    "title_language": (TitleLanguage, "en"),
    "rating_display": (RatingDisplay, "stars"),
    "book_page_seconds": (BookPageSeconds, 90),
    "manga_page_seconds": (MangaPageSeconds, 15),
}
_CHOICE_LISTS: dict[str, object] = {
    "library_loaded_statuses": UnifiedStatus,
    "profile_hidden_sections": ProfileSection,
    "hidden_from_others": HiddenData,
    "hidden_media_types": MediaTypeGroup,
}


class FriendSettingsResponse(BaseModel):
    """What a friend gets of somebody's settings: only what their profile and library need."""

    username: str
    joined_date: Optional[datetime] = None  # None when the owner hid it.
    default_sort_field: SortField
    default_card_size: CardSize
    default_type_filter: TypeFilter
    avatar_path: Optional[str] = None
    library_loaded_statuses: Optional[list[UnifiedStatus]] = None  # None = all expanded.
    profile_hidden_sections: Optional[list[ProfileSection]] = None  # None = nothing hidden.
    profile_background: Optional[ProfileBackground] = None  # None = no background.
    profile_avatar_frame: Optional[AvatarFrame] = None  # None = no frame.
    hidden_from_others: Optional[list[HiddenData]] = None  # None = nothing hidden.
    rating_display: RatingDisplay = "stars"  # Visitors see ratings the way the owner does.

    model_config = ConfigDict(from_attributes=True)

    @field_validator(*_FALLBACKS, mode="before", check_fields=False)
    @classmethod
    def _known_choice(cls, value: object, info: ValidationInfo) -> object:
        allowed, fallback = _FALLBACKS[info.field_name]
        return value if value in get_args(allowed) else fallback

    @field_validator(*_CHOICE_LISTS, mode="before", check_fields=False)
    @classmethod
    def _known_choices(cls, value: object, info: ValidationInfo) -> object:
        allowed = get_args(_CHOICE_LISTS[info.field_name])
        return [item for item in value if item in allowed] if isinstance(value, list) else None


class UserSettingsResponse(FriendSettingsResponse):
    """Account info plus general settings of the current user."""

    joined_date: datetime
    visible_to: Visibility = "mutual"
    hidden_media_types: Optional[list[MediaTypeGroup]] = None  # None = uses all.
    fill_end_date: bool = True
    streaming_services: Optional[list[str]] = None  # Names; None = none chosen.
    new_entry_status: NewEntryStatus = "active"
    title_language: TitleLanguage = "en"
    show_own_ratings: bool = True  # Only for the user's own view; friends are never told.
    book_page_seconds: BookPageSeconds = 90
    manga_page_seconds: MangaPageSeconds = 15


class AccountUpdateResponse(UserSettingsResponse):
    """Settings after an account change, plus a fresh token (rename and password
    changes invalidate the old one)."""

    access_token: str
    token_type: Literal["bearer"] = "bearer"


class UserSettingsUpdate(BaseModel):
    """Partial update of the general settings; omitted fields stay unchanged."""

    default_sort_field: Optional[SortField] = None
    default_card_size: Optional[CardSize] = None
    default_type_filter: Optional[TypeFilter] = None
    library_loaded_statuses: Optional[list[UnifiedStatus]] = None  # [] = all collapsed.
    profile_hidden_sections: Optional[list[ProfileSection]] = None  # [] = nothing hidden.
    profile_background: Optional[ProfileBackground] = None  # 'none' clears it.
    profile_avatar_frame: Optional[AvatarFrame] = None  # 'none' clears it.
    visible_to: Optional[Visibility] = None
    hidden_from_others: Optional[list[HiddenData]] = None  # [] = nothing hidden.
    hidden_media_types: Optional[list[MediaTypeGroup]] = Field(default=None, max_length=4)  # One has to stay.
    fill_end_date: Optional[bool] = None
    streaming_services: Optional[list[StreamingServiceName]] = Field(default=None, max_length=50)  # [] = none chosen.
    new_entry_status: Optional[NewEntryStatus] = None
    title_language: Optional[TitleLanguage] = None
    rating_display: Optional[RatingDisplay] = None
    show_own_ratings: Optional[bool] = None
    book_page_seconds: Optional[BookPageSeconds] = None
    manga_page_seconds: Optional[MangaPageSeconds] = None


class UserAccountUpdate(BaseModel):
    """Username and/or password change. Password changes require current_password."""

    current_password: Optional[str] = Field(default=None, max_length=1000)
    new_username: Optional[str] = Field(default=None, min_length=1, max_length=200)
    new_password: Optional[str] = Field(default=None, min_length=1, max_length=1000)


class AccountDelete(BaseModel):
    """Confirms deleting the account with its password."""

    password: str = Field(min_length=1, max_length=1000)
