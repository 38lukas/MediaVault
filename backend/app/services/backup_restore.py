"""Imports an exported file into a user's library: adds what is missing, or overwrites on request, never deletes.

Titles are recognised by external id and season, lists by name. The ids in the file only connect its lists
with its entries; they never reach a query, so a file cannot point at anybody else's rows.
"""

from __future__ import annotations

import json
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

from pydantic import TypeAdapter, ValidationError
from sqlalchemy.orm import Session

from app import models, schemas
from app.models.profile_favorite import FAVORITE_CATEGORIES, FAVORITE_SLOT_COUNT
from app.schemas.backup import (
    BackupEntry,
    BackupList,
    BackupListTitle,
    RestoreEntries,
    RestoreFavorites,
    RestoreLists,
    RestoreProblem,
    RestoreResponse,
    RestoreTitle,
)
from app.schemas.user import UserSettingsResponse

FORMAT_VERSION = 1
MAX_BYTES = 15 * 1024 * 1024  # About 10,000 entries.
REPORT_LIMIT = 200
ENTRY_FIELDS = tuple(schemas.MediaEntryBase.model_fields)
_VISIBILITY_ORDER = ("everyone", "mutual", "nobody")
# Restored from the backup when asked to; username, picture and join date belong to the account.
_SETTINGS = tuple(schemas.UserSettingsUpdate.model_fields)
_HIDDEN_LISTS = ("profile_hidden_sections", "hidden_from_others")

Key = tuple[str, "int | None"]


class BadBackup(ValueError):
    """The file as a whole cannot be used; the message is shown to the user."""


def read_file(data: bytes) -> dict[str, Any]:
    if b"\\u0000" in data:  # PostgreSQL cannot store it, so no real backup has it.
        raise BadBackup("This file was not exported from MediaVault")
    try:
        backup = json.loads(data)
    except (ValueError, RecursionError):
        raise BadBackup("This file was not exported from MediaVault")
    if not isinstance(backup, dict) or backup.get("app") != "MediaVault" or not isinstance(backup.get("entries"), list):
        raise BadBackup("This file was not exported from MediaVault")
    version = backup.get("format_version")
    if not isinstance(version, int) or version > FORMAT_VERSION:
        raise BadBackup("This file comes from a newer version of MediaVault")
    return backup


def _items(backup: dict[str, Any], name: str) -> list[Any]:
    value = backup.get(name)
    return value if isinstance(value, list) else []


def _only_lists(backup: dict[str, Any]) -> dict[str, Any]:
    """The lists of the file and the titles in them, without everything else."""
    wanted: set[int] = set()
    for item in _items(backup, "lists"):
        if isinstance(item, dict):
            wanted.update(i for i in _items(item, "entry_ids") if type(i) is int)
    entries = [e for e in _items(backup, "entries") if isinstance(e, dict) and type(e.get("id")) is int and e["id"] in wanted]
    return {"exported_at": backup.get("exported_at"), "lists": _items(backup, "lists"), "entries": entries}


def _date_or_none(value: object) -> datetime | None:
    try:
        return TypeAdapter(datetime).validate_python(value)
    except ValidationError:
        return None


def _why(error: ValidationError) -> str:
    first = error.errors()[0]
    return ": ".join(filter(None, (".".join(str(part) for part in first["loc"]), first["msg"])))[:300]


def column_values(entry: schemas.MediaEntryBase) -> dict[str, Any]:
    """The checked fields as the columns store them."""
    values = {name: getattr(entry, name) for name in ENTRY_FIELDS}
    for name, value in values.items():
        # Python calls the same moment in two time zones unequal in the hour the clocks go back.
        if isinstance(value, datetime) and value.tzinfo is not None:
            values[name] = value.astimezone(timezone.utc)
    values |= {"media_type": entry.media_type.value, "status": entry.status.value}
    for name in ("played_minutes", "watched_episodes"):
        values[name] = {str(day): amount for day, amount in values[name].items()} if values[name] else None
    return values


def _setting(name: str, value: Any) -> Any:
    """Two ways to say "nothing" are the same; only for the opened library groups [] means something else."""
    return None if value == "none" or (value == [] and name != "library_loaded_statuses") else value


class Restore:
    """One run. Everything is changed in the session only; the caller commits it or rolls it back."""

    def __init__(self, db: Session, username: str, overwrite: bool, restore_settings: bool, lists_only: bool = False):
        self.db = db
        self.username = username
        self.overwrite = overwrite
        self.restore_settings = restore_settings
        self.lists_only = lists_only
        self.problems: list[RestoreProblem] = []
        self.different: list[RestoreTitle] = []

    def run(self, backup: dict[str, Any]) -> RestoreResponse:
        # A second restore of the same account waits here instead of adding everything twice.
        user = self.db.query(models.User).filter(models.User.username == self.username).with_for_update(key_share=True).one()
        if self.lists_only:
            backup = _only_lists(backup)
        entries, by_file_id = self._entries(_items(backup, "entries"))
        lists = self._lists(_items(backup, "lists"), by_file_id)
        favorites = self._favorites(_items(backup, "favorites"))
        settings = self._settings(user, backup.get("settings"))
        self.db.flush()
        return RestoreResponse(
            applied=False,
            exported_at=_date_or_none(backup.get("exported_at")),
            entries=entries,
            different=self.different[:REPORT_LIMIT],
            lists=lists,
            favorites=favorites,
            settings=settings,
            problems=self.problems[:REPORT_LIMIT],
            problem_count=len(self.problems),
        )

    def _problem(self, kind: str, name: object, reason: str) -> None:
        self.problems.append(RestoreProblem(kind=kind, name=str(name or "?")[:200], reason=reason))

    # --- Entries ----------------------------------------------------------------------

    def _entries(self, items: list[Any]) -> tuple[RestoreEntries, dict[int, models.MediaEntry]]:
        entry = models.MediaEntry
        saved: dict[Key, models.MediaEntry] = {
            (row.external_id, row.season_number): row
            for row in self.db.query(entry).filter(entry.username == self.username).all()
        }
        counts = RestoreEntries(total=len(items))
        by_file_id: dict[int, models.MediaEntry] = {}
        undated: list[models.MediaEntry] = []
        seen: set[Key] = set()
        for item in items:
            raw = item if isinstance(item, dict) else {}
            try:
                wanted = BackupEntry.model_validate(raw)
            except ValidationError as error:
                self._problem("entry", raw.get("title"), _why(error))
                continue
            key = (wanted.external_id, wanted.season_number)
            if key in seen:
                self._problem("entry", wanted.title, "The file contains this title twice")
                continue
            seen.add(key)
            row = saved.get(key)
            if row is None:
                row = entry(username=self.username, created_at=wanted.created_at, **column_values(wanted))
                self.db.add(row)
                counts.added += 1
                if wanted.created_at is None:
                    undated.append(row)
            elif self.lists_only:
                counts.unchanged += 1  # Only needed for the lists; the saved title stays as it is.
            else:
                self._merge(row, raw, counts)
            if wanted.id is not None:
                by_file_id[wanted.id] = row
        self.db.flush()  # Gives the new rows their ids.
        if undated:  # The database gave them today's date.
            self.db.query(entry).filter(entry.id.in_([row.id for row in undated])).update(
                {"created_at": None}, synchronize_session=False
            )
        return counts, by_file_id

    def _merge(self, row: models.MediaEntry, raw: dict[str, Any], counts: RestoreEntries) -> None:
        """Compare a saved title with the backup and overwrite it if asked to."""
        now = schemas.MediaEntryResponse.model_validate(row)
        # Fields an older backup does not know keep their saved value.
        merged = {**now.model_dump(include=set(ENTRY_FIELDS)), **{k: v for k, v in raw.items() if k in ENTRY_FIELDS}}
        try:
            wanted = schemas.MediaEntryCreate.model_validate(merged)
        except ValidationError as error:
            self._problem("entry", row.title, _why(error))
            return
        before, after = column_values(now), column_values(wanted)
        fields = [name for name in ENTRY_FIELDS if (before[name] or None) != (after[name] or None)]
        if not fields:
            counts.unchanged += 1
            return
        counts.different += 1
        self.different.append(RestoreTitle(title=row.title, season_number=row.season_number, fields=fields))
        if self.overwrite:
            counts.overwritten += 1
            for name in fields:
                setattr(row, name, after[name])

    # --- Lists ------------------------------------------------------------------------

    def _lists(self, items: list[Any], by_file_id: dict[int, models.MediaEntry]) -> RestoreLists:
        media_list, list_item = models.MediaList, models.MediaListItem
        saved: dict[str, list[models.MediaList]] = defaultdict(list)
        rows = self.db.query(media_list).filter(media_list.username == self.username).order_by(media_list.id.asc()).all()
        for row in rows:
            saved[row.name].append(row)
        contents: dict[int, list[models.MediaListItem]] = defaultdict(list)
        if rows:
            for item in (
                self.db.query(list_item)
                .filter(list_item.list_id.in_([row.id for row in rows]))
                .order_by(list_item.position.asc(), list_item.id.asc())
                .all()
            ):
                contents[item.list_id].append(item)

        entry = models.MediaEntry
        library = {
            row.external_id: row
            for row in self.db.query(entry).filter(entry.username == self.username).order_by(entry.id.desc()).all()
        }
        counts = RestoreLists(total=len(items))
        for raw in items:
            raw = raw if isinstance(raw, dict) else {}
            try:
                wanted = BackupList.model_validate(raw)
            except ValidationError as error:
                self._problem("list", raw.get("name"), _why(error))
                continue
            # Titles that could not be restored are missing here too; they are listed as problems already.
            titles: list[int | BackupListTitle] = [by_file_id[i].id for i in wanted.entry_ids if i in by_file_id]
            for title in sorted(wanted.missing, key=lambda title: title.position):
                entry = library.get(title.external_id)
                titles.insert(max(title.position, 0), title if entry is None else entry.id)
                counts.found += entry is not None
                counts.missing += entry is None
            # Two lists may have the same name: the first in the file belongs to the first one saved.
            row = saved[wanted.name].pop(0) if saved[wanted.name] else None
            is_new = row is None
            if row is None:
                row = media_list(username=self.username, name=wanted.name, description=wanted.description)
                self.db.add(row)
                self.db.flush()
            current = contents[row.id] if not is_new else []
            changed = self._fill_list(row, current, titles, library, counts)
            if self.overwrite and "description" in raw and row.description != wanted.description:
                row.description = wanted.description
                changed = True
            if is_new:
                counts.added += 1
            elif changed:
                counts.extended += 1
            else:
                counts.unchanged += 1
        return counts

    def _fill_list(
        self,
        row: models.MediaList,
        current: list[models.MediaListItem],
        titles: list[int | BackupListTitle],
        library: dict[str, models.MediaEntry],
        counts: RestoreLists,
    ) -> bool:
        """Add the missing titles at the end; with overwrite, the backup's titles come first, in its order."""
        # Entries by id, titles that are not in the library by external id.
        items: dict[int | str, models.MediaListItem] = {}
        for item in current:
            entry = library.get(item.external_id) if item.entry_id is None else None
            items[entry.id if entry else item.entry_id or item.external_id] = item
        wanted = {title if isinstance(title, int) else title.external_id: title for title in titles}
        missing = [key for key in wanted if key not in items]
        order = [*items, *missing]
        if self.overwrite:
            order = [*wanted, *(key for key in items if key not in wanted)]
        if order == list(items):
            return False
        for position, key in enumerate(order):
            if key in items:
                items[key].position = position
                continue
            title = wanted[key]
            what = {"entry_id": title} if isinstance(title, int) else title.model_dump(mode="json", exclude={"position"})
            self.db.add(models.MediaListItem(list_id=row.id, position=position, **what))
        counts.added_items += len(missing)
        return True

    # --- Favorites --------------------------------------------------------------------

    def _favorites(self, groups: list[Any]) -> RestoreFavorites:
        favorite = models.ProfileFavorite
        counts = RestoreFavorites()
        wanted: dict[str, dict[int, schemas.FavoriteSlotUpdate]] = defaultdict(dict)
        for group in groups:
            slots = group.get("slots") if isinstance(group, dict) else None
            for raw in slots if isinstance(slots, list) else []:
                if not isinstance(raw, dict) or not raw.get("title"):
                    continue  # An empty place.
                counts.total += 1
                slot = raw.get("slot")
                try:
                    pick = schemas.FavoriteSlotUpdate.model_validate({**raw, "category": group.get("category")})
                except ValidationError as error:
                    self._problem("favorite", raw["title"], _why(error))
                    continue
                if type(slot) is not int or not 0 <= slot < FAVORITE_SLOT_COUNT or slot in wanted[pick.category]:
                    self._problem("favorite", pick.title, "Its place in the list is not valid")
                    continue
                wanted[pick.category][slot] = pick

        saved: dict[str, dict[int, Any]] = defaultdict(dict)
        for row in self.db.query(favorite).filter(favorite.username == self.username).all():
            saved[row.category][row.slot] = row
        for category in FAVORITE_CATEGORIES:
            self._favorite_category(category, wanted[category], saved[category], counts)
        return counts

    def _favorite_category(
        self, category: str, wanted: dict[int, schemas.FavoriteSlotUpdate], saved: dict[int, Any], counts: RestoreFavorites
    ) -> None:
        final = dict(saved)
        for slot, pick in wanted.items():
            place = next((s for s, row in final.items() if row.external_id == pick.external_id), None)
            if place is not None and (place == slot or not self.overwrite):
                counts.unchanged += 1  # Already a favorite, maybe in another place.
            elif slot in final and not self.overwrite:
                counts.skipped += 1
            else:
                if place is not None:
                    del final[place]
                final[slot] = pick
                if place is not None or slot in saved:
                    counts.overwritten += 1
                else:
                    counts.added += 1
        if final == saved:
            return
        restored = next((s for s, pick in final.items() if pick is wanted.get(s) and pick.is_number_one), None)
        kept = next((s for s, row in final.items() if row is saved.get(s) and row.is_number_one), None)
        number_one = restored if kept is None or (self.overwrite and restored is not None) else kept
        values = {
            slot: {name: getattr(pick, name) for name in ("title", "media_type", "external_id", "poster_path")}
            for slot, pick in final.items()
        }
        # Written anew, because moving rows would break the unique rules in between.
        self.db.query(models.ProfileFavorite).filter(
            models.ProfileFavorite.username == self.username, models.ProfileFavorite.category == category
        ).delete(synchronize_session="fetch")
        self.db.flush()
        for slot, value in values.items():
            value["media_type"] = getattr(value["media_type"], "value", value["media_type"])
            self.db.add(models.ProfileFavorite(
                username=self.username, category=category, slot=slot, is_number_one=slot == number_one, **value
            ))

    # --- Settings ---------------------------------------------------------------------

    def _settings(self, user: models.User, raw: object) -> list[str]:
        """Names of the settings that differ. Privacy only ever gets stricter: an old file must not open a profile."""
        if not isinstance(raw, dict):
            return []
        current = UserSettingsResponse.model_validate(user)
        differing = []
        for name in _SETTINGS:
            if name not in raw or (raw[name] is None and UserSettingsResponse.model_fields[name].default is not None):
                continue
            try:  # One value at a time: a retired one must not take the others along.
                value = getattr(schemas.UserSettingsUpdate.model_validate({name: raw[name]}), name)
            except ValidationError:
                continue
            now = getattr(current, name)
            if name == "visible_to":
                value = max(value, now, key=_VISIBILITY_ORDER.index)
            elif name in _HIDDEN_LISTS:
                value = [*(now or []), *(part for part in dict.fromkeys(value or []) if part not in (now or []))]
            if _setting(name, value) == _setting(name, now):
                continue
            differing.append(name)
            if self.restore_settings:
                setattr(user, name, value)
        return differing
