"""Pydantic request/response schemas for media lists."""

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.enums import MediaType
from app.schemas.media import EXTERNAL_ID_MAX_LENGTH, TEXT_MAX_LENGTH, MediaEntryResponse


class MediaListWrite(BaseModel):
    """Name and description for creating or updating a list."""

    name: str = Field(min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("description", mode="before")
    @classmethod
    def strip_description(cls, value: object) -> object:
        if isinstance(value, str):
            text = value.strip()
            return text or None
        return value


class ListTitle(BaseModel):
    """A title in a list that is not in the library."""

    external_id: str = Field(min_length=1, max_length=EXTERNAL_ID_MAX_LENGTH)
    title: str = Field(min_length=1, max_length=TEXT_MAX_LENGTH)
    media_type: MediaType
    poster_path: Optional[str] = Field(default=None, max_length=TEXT_MAX_LENGTH)

    model_config = ConfigDict(from_attributes=True)


class MediaListItemCreate(BaseModel):
    """What to append to a list: a library entry, or a title that need not be in the library."""

    entry_id: Optional[int] = None
    missing: Optional[ListTitle] = None

    @model_validator(mode="after")
    def exactly_one(self):
        if (self.entry_id is None) == (self.missing is None):
            raise ValueError("Give either entry_id or missing")
        return self


class MediaListReorder(BaseModel):
    """Full item order for a list, first to last."""

    item_ids: list[int]


class MediaListItemResponse(BaseModel):
    """One ordered slot in a list: a library entry, or a title that is missing in the library."""

    id: int
    position: int
    entry: Optional[MediaEntryResponse] = None
    missing: Optional[ListTitle] = None

    model_config = ConfigDict(from_attributes=True)


class MediaListResponse(BaseModel):
    """A user's list and its entries in display order."""

    id: int
    username: str
    name: str
    description: Optional[str] = None
    items: list[MediaListItemResponse]

    model_config = ConfigDict(from_attributes=True)
