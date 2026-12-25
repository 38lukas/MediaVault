"""Schemas for restoring the file that the frontend's export saves (frontend/src/utils/dataExport.ts)."""

from datetime import datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

from app.schemas.lists import ListTitle, MediaListWrite
from app.schemas.media import MediaEntryCreate


class BackupEntry(MediaEntryCreate):
    """A saved entry, checked like one that is typed in. Its owner and the edit time are ignored."""

    id: Optional[int] = None  # Only links the entry to the lists of the same file.
    created_at: Optional[datetime] = None

    @field_validator("created_at")
    @classmethod
    def not_in_the_future(cls, value: Optional[datetime]) -> Optional[datetime]:
        if value is not None and value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value if value is None or value <= datetime.now(timezone.utc) else None


class BackupListTitle(ListTitle):
    """A title in a list that was not in the library, and its place among all titles of the list."""

    position: int = 0


class BackupList(MediaListWrite):
    entry_ids: list[int] = Field(default_factory=list)
    missing: list[BackupListTitle] = Field(default_factory=list)


class RestoreTitle(BaseModel):
    """A title in the backup and in the library whose saved details differ."""

    title: str
    season_number: Optional[int] = None
    fields: list[str]


class RestoreProblem(BaseModel):
    """Something in the file that cannot be restored; everything else can."""

    kind: Literal["entry", "list", "favorite"]
    name: str
    reason: str  # English, for the curious; the frontend shows the name.


class RestoreEntries(BaseModel):
    total: int = 0
    added: int = 0
    unchanged: int = 0  # In the library already, exactly like in the backup.
    different: int = 0  # In the library already, but not the same. Kept, unless overwrite is set.
    overwritten: int = 0


class RestoreLists(BaseModel):
    total: int = 0
    added: int = 0
    extended: int = 0  # Lists of the same name that got titles (or, with overwrite, order and description).
    unchanged: int = 0
    added_items: int = 0
    found: int = 0  # Titles the file has as missing in the library: here they are in it, or
    missing: int = 0  # they are not here either. They still get their place in the list.


class RestoreFavorites(BaseModel):
    total: int = 0
    added: int = 0
    unchanged: int = 0
    skipped: int = 0  # The place is taken by another title. Kept, unless overwrite is set.
    overwritten: int = 0


class RestoreResponse(BaseModel):
    applied: bool  # False: a dry run, nothing was saved. The numbers are the same either way.
    exported_at: Optional[datetime] = None
    entries: RestoreEntries
    different: list[RestoreTitle]  # At most 200; entries.different has the full number.
    lists: RestoreLists
    favorites: RestoreFavorites
    settings: list[str]  # Settings that differ from the backup; changed only with restore_settings.
    problems: list[RestoreProblem]  # At most 200.
    problem_count: int
