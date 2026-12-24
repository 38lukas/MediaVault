"""Notification routes under /api/notifications."""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models, schemas
from app.core.database import get_db
from app.core.dependencies import get_current_username
from app.services.notifications import check_for_news, check_sales, claim_check
from app.services.tmdb_refresh import refresh_details

router = APIRouter(prefix="/notifications", tags=["notifications"])

LIST_LIMIT = 50


@router.get("", response_model=schemas.NotificationsResponse)
def get_notifications(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Latest notifications, newest first. About once a day this also starts a search for news."""
    checking = claim_check(db, username)
    if checking:
        background_tasks.add_task(check_for_news, username)
        background_tasks.add_task(refresh_details)

    notification, entry = models.Notification, models.MediaEntry
    rows = (
        db.query(notification, entry)
        .join(entry, entry.id == notification.entry_id)
        .filter(notification.username == username, notification.dismissed.is_(False))
        .order_by(notification.event_date.desc(), notification.id.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": item.id,
                "kind": item.kind,
                "entry_id": item.entry_id,
                "title": media.title,
                "media_type": media.media_type,
                "poster_path": media.poster_path,
                "season_number": item.season_number,
                "event_date": item.event_date,
                "discount_percent": item.discount_percent,
                "price_cents": item.price_cents,
                "steam_app_id": item.steam_app_id,
                "read": item.read,
            }
            for item, media in rows[:LIST_LIMIT]
        ],
        "unread": sum(not item.read for item, _ in rows),
        "checking": checking,
    }


@router.post("/read", status_code=status.HTTP_204_NO_CONTENT)
def mark_all_read(db: Session = Depends(get_db), username: str = Depends(get_current_username)):
    db.query(models.Notification).filter(models.Notification.username == username).update(
        {"read": True}, synchronize_session=False
    )
    db.commit()


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def dismiss_all(db: Session = Depends(get_db), username: str = Depends(get_current_username)):
    db.query(models.Notification).filter(models.Notification.username == username).update(
        {"dismissed": True, "read": True}, synchronize_session=False
    )
    db.commit()


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
def dismiss(notification_id: int, db: Session = Depends(get_db), username: str = Depends(get_current_username)):
    """Also fine for one that is already gone, e.g. because its sale has just ended."""
    db.query(models.Notification).filter(
        models.Notification.username == username, models.Notification.id == notification_id
    ).update({"dismissed": True, "read": True}, synchronize_session=False)
    db.commit()


@router.post("/check-sales", response_model=schemas.SalesCheckResponse)
def check_sales_now(db: Session = Depends(get_db), username: str = Depends(get_current_username)):
    """Check the Steam prices of the wishlist right now instead of waiting for the daily check."""
    count = check_sales(db, username)
    if count is None:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Steam prices could not be loaded")
    return {"count": count}


@router.get("/settings", response_model=schemas.NotificationSettingsResponse)
def get_notification_settings(db: Session = Depends(get_db), username: str = Depends(get_current_username)):
    settings = models.NotificationSettings
    return db.query(settings).filter(settings.username == username).first() or schemas.NotificationSettingsResponse()


@router.patch("/settings", response_model=schemas.NotificationSettingsResponse)
def update_notification_settings(
    payload: schemas.NotificationSettingsUpdate,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    query = db.query(models.NotificationSettings).filter(models.NotificationSettings.username == username)
    settings = query.first()
    if settings is None:
        settings = models.NotificationSettings(username=username)
        db.add(settings)
        try:
            db.flush()
        except IntegrityError:  # The first check for news created them at the same moment.
            db.rollback()
            settings = query.first()
    changes = payload.model_dump(exclude_unset=True, exclude_none=True)
    if {"sales", "min_discount"} & changes.keys():
        settings.checked_at = None  # The next request searches again, so the list follows the choice.
    for field, value in changes.items():
        setattr(settings, field, value)
    db.commit()
    db.refresh(settings)
    return settings
