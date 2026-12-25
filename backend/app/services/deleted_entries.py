"""Keeps deleted entries for a while and brings them back. Nothing here commits."""

from datetime import datetime, timedelta, timezone

from pydantic_core import to_jsonable_python
from sqlalchemy.orm import Session

from app import models, schemas
from app.services.backup_restore import column_values

KEEP_FOR = timedelta(days=90)  # Also named in the privacy policy and in the settings (frontend).


def delete(db: Session, entry: models.MediaEntry) -> None:
    """Delete an entry and keep a copy, with its places in lists and its links to a sync."""
    deleted, item, source = models.DeletedEntry, models.MediaListItem, models.PlaytimeSource
    now = datetime.now(timezone.utc)
    links = db.query(source).filter(source.username == entry.username, source.entry_id == entry.id).all()
    db.add(
        deleted(
            username=entry.username,
            # The plain columns: an odd old value must not keep an entry from being deleted.
            entry=to_jsonable_python({c.key: getattr(entry, c.key) for c in models.MediaEntry.__table__.columns}),
            list_ids=[row.list_id for row in db.query(item).filter(item.entry_id == entry.id).all()],
            sync_links=[[link.id, link.ignored] for link in links],
            deleted_at=now,
        )
    )
    # A deleted synced game stays out of the library: its sync link becomes ignored
    # (undo in Settings, Steam Sync) instead of the next sync adding it again.
    for link in links:
        link.entry_id = None
        link.ignored = True
    db.flush()  # The links first, or deleting the entry takes them along.
    db.delete(entry)
    db.query(deleted).filter(deleted.deleted_at < now - KEEP_FOR).delete(synchronize_session=False)


def restorable(db: Session, username: str) -> list[models.DeletedEntry]:
    """The user's deleted entries, newest first."""
    deleted = models.DeletedEntry
    return (
        db.query(deleted)
        .filter(deleted.username == username, deleted.deleted_at >= datetime.now(timezone.utc) - KEEP_FOR)
        .order_by(deleted.deleted_at.desc(), deleted.id.desc())
        .all()
    )


def restored_entry(row: models.DeletedEntry) -> models.MediaEntry:
    """The entry as it was, under a new id."""
    saved = schemas.MediaEntryResponse.model_validate(row.entry)
    return models.MediaEntry(username=row.username, created_at=saved.created_at, **column_values(saved))


def reconnect(db: Session, row: models.DeletedEntry, entry: models.MediaEntry) -> None:
    """Put a restored entry back into its lists (at the end) and link it with the sync again."""
    if row.entry.get("created_at") is None:
        entry.created_at = None  # The database gave it today's date.
    media_list, item, source = models.MediaList, models.MediaListItem, models.PlaytimeSource
    lists = db.query(media_list).filter(media_list.id.in_(row.list_ids), media_list.username == row.username).all()
    for target in lists:
        others = db.query(item).filter(item.list_id == target.id).all()
        if any(other.external_id and other.external_id == entry.external_id for other in others):
            continue  # Its place there was filled in the meantime.
        positions = [other.position for other in others]
        db.add(item(list_id=target.id, entry_id=entry.id, position=max(positions, default=-1) + 1))
    was_ignored = dict(row.sync_links)
    # Links the user has changed since then stay as they are.
    links = db.query(source).filter(
        source.id.in_(list(was_ignored)), source.username == row.username, source.entry_id.is_(None), source.ignored.is_(True)
    ).all()
    for link in links:
        link.entry_id = entry.id
        link.ignored = was_ignored[link.id]
    db.delete(row)
