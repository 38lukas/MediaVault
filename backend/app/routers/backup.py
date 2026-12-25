"""Importing an exported file under /api/users/me/backup. The file itself is put together by the frontend."""

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.exc import DataError, IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_username
from app.schemas.backup import RestoreResponse
from app.services import backup_restore

router = APIRouter(prefix="/users/me/backup", tags=["backup"])


@router.post("/restore", response_model=RestoreResponse)
def restore_backup(
    file: UploadFile = File(...),
    dry_run: bool = True,
    overwrite: bool = False,
    restore_settings: bool = False,
    lists_only: bool = False,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Add what is missing from an exported file, all of it or nothing. With lists_only just its lists and the
    titles in them, leaving saved titles alone. A dry run does the same work and takes
    it back, so its numbers are what a real run would do. Nothing is ever deleted."""
    data = file.file.read(backup_restore.MAX_BYTES + 1)
    if len(data) > backup_restore.MAX_BYTES:
        raise HTTPException(
            status_code=413, detail=f"This file must be {backup_restore.MAX_BYTES // (1024 * 1024)} MB or smaller"
        )
    try:
        backup = backup_restore.read_file(data)
        del data  # Several megabytes that are not needed twice.
        result = backup_restore.Restore(db, username, overwrite, restore_settings, lists_only).run(backup)
        if dry_run:
            db.rollback()
        else:
            db.commit()
    except backup_restore.BadBackup as error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(error))
    except (DataError, UnicodeEncodeError, OverflowError):  # Text or dates the database cannot store.
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This file contains invalid data")
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Your library changed in the meantime. Please try again."
        )
    result.applied = not dry_run
    return result
