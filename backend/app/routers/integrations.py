"""Linked playtime accounts under /api/integrations: connect Steam, sync settings, review and apply."""

from datetime import datetime, timedelta, timezone
from typing import List, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models, schemas
from app.core.database import get_db
from app.core.dependencies import get_current_username
from app.enums import PlaytimeProvider
from app.services import playtime_sync
from app.services.external import igdb, steam

router = APIRouter(prefix="/integrations", tags=["integrations"])

STEAM = PlaytimeProvider.STEAM.value
MIN_SYNC_INTERVAL = timedelta(seconds=60)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _account(db: Session, username: str, provider: str, lock: bool = False) -> Optional[models.LinkedAccount]:
    query = db.query(models.LinkedAccount).filter(
        models.LinkedAccount.username == username, models.LinkedAccount.provider == provider
    )
    return (query.with_for_update() if lock else query).first()


def _steam_account(db: Session, username: str, lock: bool = False) -> models.LinkedAccount:
    account = _account(db, username, STEAM, lock)
    if account is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Steam is not linked")
    return account


def _rows(db: Session, username: str, provider: str) -> list[models.PlaytimeSource]:
    return (
        db.query(models.PlaytimeSource)
        .filter(models.PlaytimeSource.username == username, models.PlaytimeSource.source == provider)
        .all()
    )


def _steam_call(call, *args):
    """Run a Steam API call, turning its errors into HTTP errors."""
    try:
        return call(*args)
    except steam.SteamNotConfigured as error:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(error))
    except steam.SteamProfileError as error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(error))
    except httpx.HTTPError:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Steam is not reachable right now")


def _fetch_games_or_empty(game_ids: list[int]):
    """IGDB details by id; on errors the games count as not found and are suggested again later."""
    try:
        return igdb.fetch_games_by_ids(game_ids)
    except (ValueError, httpx.HTTPError):
        return {}


def _sync_conflict() -> HTTPException:
    return HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Another sync is running; try again in a minute")


def _commit(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise _sync_conflict()


def _counts(result: playtime_sync.SyncResult) -> schemas.SyncCounts:
    return schemas.SyncCounts(
        updated=result.updated,
        created=result.created,
        linked=result.linked,
        skipped=result.skipped,
        ignored=result.ignored,
        journal_days=result.journal_days,
        status_changes=result.status_changes,
        unmatched=result.unmatched,
    )


def _change_response(change: playtime_sync.Change) -> schemas.SyncChangeResponse:
    game, entry = change.game, change.entry
    return schemas.SyncChangeResponse(
        source_game_id=game.source_game_id,
        title=game.title,
        minutes=game.minutes,
        last_played_at=game.last_played_at,
        igdb_id=game.igdb_id,
        kind=change.kind,
        entry_id=entry.id if entry is not None else None,
        entry_title=entry.title if entry is not None else None,
        poster_path=entry.poster_path if entry is not None else None,
        playtime_before=change.playtime_before,
        playtime_after=change.playtime_after,
        status_before=change.status_before,
        status_after=change.status_after,
        journal_day=change.journal_day,
        session_day=change.session_day,
        session_minutes=change.session_minutes,
        first_match=change.first_match,
    )


def _plan(
    db: Session,
    username: str,
    account: models.LinkedAccount,
    games: list[playtime_sync.SourceGame],
    utc_offset_minutes: int,
    lock: bool = False,
) -> list[playtime_sync.Change]:
    return playtime_sync.plan(
        db,
        username,
        STEAM,
        games,
        linked_at=account.linked_at,
        settings=playtime_sync.SyncSettings.from_account(account),
        utc_offset=timedelta(minutes=utc_offset_minutes),
        lock=lock,
    )


def _apply(
    db: Session,
    username: str,
    games: list[playtime_sync.SourceGame],
    utc_offset_minutes: int,
    changes: list[playtime_sync.Change],
    decisions: dict[str, playtime_sync.Decision],
) -> tuple[list[playtime_sync.Change], playtime_sync.SyncResult]:
    """Carry out a plan. No commit. Returns the changes as worked out again right before writing."""
    # Ends the transaction: IGDB can take seconds, and everything read so far may be outdated afterwards.
    db.commit()
    new_ids = playtime_sync.new_game_ids(changes, decisions)
    details = _fetch_games_or_empty(new_ids) if new_ids else {}
    # Holding the account makes a second sync wait and then see what this one did.
    account = _steam_account(db, username, lock=True)
    changes = _plan(db, username, account, games, utc_offset_minutes, lock=True)
    try:
        return changes, playtime_sync.apply(db, username, STEAM, changes, decisions, details_by_id=details)
    except IntegrityError:  # The same game was added by hand at this very moment.
        db.rollback()
        raise _sync_conflict()


@router.get("", response_model=List[schemas.LinkedAccountResponse])
def list_linked_accounts(
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """The logged-in user's linked playtime accounts with their sync settings."""
    return db.query(models.LinkedAccount).filter(models.LinkedAccount.username == username).all()


@router.put("/steam", response_model=schemas.LinkedAccountResponse)
def link_steam(
    body: schemas.SteamLinkRequest,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Connect (or replace) the user's Steam account. The profile's game details must be public."""
    steam_id = _steam_call(steam.resolve_steam_id, body.profile)
    display_name = _steam_call(steam.fetch_display_name, steam_id)
    if display_name is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No Steam profile found with that ID")
    _steam_call(steam.fetch_owned_games, steam_id)  # Fails early when game details are private.

    account = _account(db, username, STEAM)
    if account is None:
        account = models.LinkedAccount(username=username, provider=STEAM, account_id=steam_id, linked_at=_now())
        db.add(account)
    elif account.account_id != steam_id:
        # Totals and the ignore list of the old account don't apply to the new one.
        for row in _rows(db, username, STEAM):
            db.delete(row)
        account.account_id = steam_id
        account.linked_at = _now()
        account.last_synced_at = None
    account.display_name = display_name
    account.last_sync_error = None
    _commit(db)
    db.refresh(account)
    return account


@router.patch("/steam/settings", response_model=schemas.LinkedAccountResponse)
def update_steam_settings(
    body: schemas.SteamSyncSettingsUpdate,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Change Steam sync settings; only the fields sent are changed."""
    account = _steam_account(db, username)
    updates = body.model_dump(exclude_none=True, exclude={"api_key"})
    if "api_key" in body.model_fields_set:
        account.api_key = (body.api_key or "").strip() or None
    if updates.get("journal_mode") == "all" and account.journal_mode != "all":
        # Forget the last-played moments seen so far, so the next sync suggests the
        # last-played day of games that are already linked too.
        for row in _rows(db, username, STEAM):
            row.last_played_at = None
    for name, value in updates.items():
        setattr(account, name, value)
    db.commit()
    db.refresh(account)
    return account


@router.delete("/steam", status_code=status.HTTP_204_NO_CONTENT)
def unlink_steam(
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Disconnect Steam. Playtime already in the library is kept."""
    account = _steam_account(db, username)
    for row in _rows(db, username, STEAM):
        db.delete(row)
    db.delete(account)
    db.commit()
    return None


@router.post("/steam/sync", response_model=schemas.PlaytimeSyncResponse)
def sync_steam(
    utc_offset_minutes: int = Query(0, ge=-840, le=840),  # Minutes east of UTC, for the local day.
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Read Steam playtime and work out the changes. With review on, they are returned for a
    decision (POST /steam/sync/apply); otherwise they are applied right away."""
    account = _steam_account(db, username)
    now = _now()
    if account.last_synced_at is not None and now - account.last_synced_at < MIN_SYNC_INTERVAL:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Synced a moment ago; try again in a minute")

    try:
        owned = _steam_call(steam.fetch_owned_games, account.account_id, account.api_key)
        known = {row.source_game_id for row in _rows(db, username, STEAM) if row.entry_id is not None or row.ignored}
        to_map = [game.app_id for game in owned if game.minutes > 0 and game.app_id not in known]
        try:
            igdb_ids = igdb.game_ids_for_steam_apps(to_map) if to_map else {}
        except (ValueError, httpx.HTTPError):
            raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="IGDB is not reachable right now")
    except HTTPException as error:
        account.last_sync_error = str(error.detail)
        db.commit()
        raise

    games = [
        playtime_sync.SourceGame(
            source_game_id=game.app_id,
            title=game.name,
            minutes=game.minutes,
            last_played_at=game.last_played_at,
            igdb_id=igdb_ids.get(game.app_id),
        )
        for game in owned
    ]
    changes = _plan(db, username, account, games, utc_offset_minutes)
    review = account.require_review
    decisions = {} if review else {c.game.source_game_id: "apply" for c in changes if c.needs_review}
    # Bookkeeping ("link") always applies; reviewable changes only without review.
    result = playtime_sync.SyncResult()
    if decisions or any(not change.needs_review for change in changes):
        changes, result = _apply(db, username, games, utc_offset_minutes, changes, decisions)
    account.last_synced_at = now
    account.last_sync_error = None
    response = schemas.PlaytimeSyncResponse(
        applied=not review,
        changes=[_change_response(change) for change in changes if change.needs_review],
        result=_counts(result),
        synced_at=now,
    )
    _commit(db)
    return response


@router.post("/steam/sync/apply", response_model=schemas.SyncCounts)
def apply_steam_review(
    body: schemas.SyncApplyRequest,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Carry out reviewed changes. The changes are worked out again from the current library, so
    edits made in the meantime are respected; games left out of `items` stay pending."""
    account = _steam_account(db, username)
    games = [
        playtime_sync.SourceGame(
            source_game_id=item.source_game_id,
            title=item.title,
            minutes=item.minutes,
            last_played_at=item.last_played_at,
            igdb_id=item.igdb_id,
        )
        for item in body.items
    ]
    decisions = {item.source_game_id: item.decision for item in body.items}
    changes = _plan(db, username, account, games, body.utc_offset_minutes)
    _, result = _apply(db, username, games, body.utc_offset_minutes, changes, decisions)
    _commit(db)
    return _counts(result)


@router.get("/steam/ignored", response_model=List[schemas.IgnoredGameResponse])
def list_ignored_games(
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Steam games the sync leaves alone, by title."""
    rows = [row for row in _rows(db, username, STEAM) if row.ignored]
    rows.sort(key=lambda row: (row.title or "").lower())
    return [
        schemas.IgnoredGameResponse(
            source_game_id=row.source_game_id, title=row.title, entry_id=row.entry_id, minutes=row.minutes
        )
        for row in rows
    ]


@router.delete("/steam/ignored/{source_game_id}", status_code=status.HTTP_204_NO_CONTENT)
def unignore_game(
    source_game_id: str,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Sync a game again; playtime from while it was ignored shows up at the next sync."""
    row = next(
        (row for row in _rows(db, username, STEAM) if row.source_game_id == source_game_id and row.ignored),
        None,
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game is not ignored")
    row.ignored = False
    db.commit()
    return None
