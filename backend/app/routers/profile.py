"""Profile stats routes under /api/profile."""

from collections import Counter
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_username
from app.models.profile_favorite import FAVORITE_CATEGORIES, FAVORITE_SLOT_COUNT
from app import models, schemas
from app.schemas.user import AvatarFrame, ProfileBackground, known_or_none
from app.services import achievements, game_prices, profile_stats, year_recap

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("/stats", response_model=schemas.ProfileStatsResponse)
def get_profile_stats(
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Aggregate finished counts, rating histogram, and recently active entries."""
    return build_profile_stats(db, username)


@router.get("/library-value", response_model=schemas.LibraryValueResponse)
def get_library_value(db: Session = Depends(get_db), username: str = Depends(get_current_username)):
    """What the user's games cost on Steam. Apart from the stats, because new prices take seconds to load."""
    return game_prices.library_value(db, username)


@router.get("/recap", response_model=schemas.YearRecapResponse)
# Old path, kept while an older frontend build may still call it; remove after the next frontend deploy.
@router.get("/replay", response_model=schemas.YearRecapResponse, include_in_schema=False)
def get_year_recap(
    year: int | None = Query(default=None, ge=1900, le=2100),
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Yearly recap of the user's activity; defaults to last year."""
    return build_year_recap(db, username, year, include_friends=True)


def build_year_recap(
    db: Session,
    username: str,
    year: int | None,
    include_friends: bool = False,
    viewer: str | None = None,
) -> schemas.YearRecapResponse:
    """Year recap for one user (the logged-in user, or a friend in friend view).

    A year stays locked (403) until 1 January of the following year. include_friends adds
    the friends slide data; only the owner's own recap sets it, so friend view never shows
    a third person's activity. viewer is the logged-in user in friend view: the achievements
    slide then leaves out secrets the viewer has not found, and everything if the friend hid
    their achievements.
    """
    today = year_recap.reveal_today()
    year = year or today.year - 1
    if not year_recap.is_revealed(year, today):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"The {year} recap unlocks on 1 January {year + 1}",
        )
    entries = (
        db.query(models.MediaEntry)
        .filter(models.MediaEntry.username == username)
        .all()
    )
    friend_entries = _recap_friend_entries(db, username) if include_friends else None
    earned = achievements.evaluate(
        _achievement_context(db, username, entries, datetime.now(timezone.utc).date())
    )
    if viewer is not None:
        owner = db.query(models.User).filter(models.User.username == username).first()
        if owner is not None and "achievements" in (owner.profile_hidden_sections or []):
            earned = []
        else:
            found = unlocked_secret_ids(db, viewer)
            earned = [a for a in earned if not a.secret or a.id in found]
    return year_recap.build_recap(entries, year, today, friend_entries, earned)


def _recap_friend_entries(db: Session, username: str) -> dict[str, list[models.MediaEntry]]:
    """Entries of the friends the user added, skipping friends who hid their year recap."""
    names = [
        friendship.friend_username
        for friendship in db.query(models.Friendship)
        .filter(models.Friendship.owner_username == username)
        .all()
    ]
    if not names:
        return {}
    visible = [
        user.username
        for user in db.query(models.User).filter(models.User.username.in_(names)).all()
        if "replay" not in (user.profile_hidden_sections or [])  # Stored section id predates the "recap" name.
    ]
    if not visible:
        return {}
    grouped: dict[str, list[models.MediaEntry]] = {name: [] for name in visible}
    for entry in db.query(models.MediaEntry).filter(models.MediaEntry.username.in_(visible)).all():
        grouped[entry.username].append(entry)
    return grouped


def unlocked_secret_ids(db: Session, username: str) -> set[str]:
    """Ids of the secret achievements this user has unlocked."""
    entries = db.query(models.MediaEntry).filter(models.MediaEntry.username == username).all()
    today = datetime.now(timezone.utc).date()
    earned = achievements.evaluate(_achievement_context(db, username, entries, today))
    return {a.id for a in earned if a.secret and any(tier.unlocked for tier in a.tiers)}


def build_profile_stats(db: Session, username: str) -> schemas.ProfileStatsResponse:
    """Profile stats for one user (the logged-in user, or a friend in friend view)."""
    # get all entries for the current user
    entries = (
        db.query(models.MediaEntry)
        .filter(models.MediaEntry.username == username)
        .all()
    )

    finished_year = datetime.now(timezone.utc).year
    finished = profile_stats.finished_counts(entries)
    finished_this_year = profile_stats.finished_counts(entries, year=finished_year)

    # count the number of ratings for each rating value
    # A stored 0 counts as unrated, like null.
    rating_counts = Counter(entry.rating for entry in entries if entry.rating)

    # create a new RatingBucket object for each rating value
    rating_distribution = [
        schemas.RatingBucket(rating=rating, count=rating_counts.get(rating, 0))
        for rating in range(1, 11)
    ]

    unrated_count = sum(1 for entry in entries if not entry.rating)

    # get the 8 entries with the most recent activity
    active_entries = [
        (activity, entry)
        for entry in entries
        if (activity := profile_stats.last_activity(entry)) is not None
    ]
    active_entries.sort(key=lambda pair: (pair[0], pair[1].id), reverse=True)

    owner = db.query(models.User).filter(models.User.username == username).first()
    hidden_sections = list(owner.profile_hidden_sections or []) if owner else []
    today = datetime.now(timezone.utc).date()
    context = _achievement_context(db, username, entries, today)
    earned = achievements.evaluate(context)

    return schemas.ProfileStatsResponse(
        finished=finished,
        finished_this_year=finished_this_year,
        finished_year=finished_year,
        finished_by_year=profile_stats.finished_counts_by_year(entries),
        rating_distribution=rating_distribution,
        unrated_count=unrated_count,
        recent_activity=[entry for _, entry in active_entries[:8]],
        achievements=earned,
        achievement_summary=achievements.summarize(earned, context),
        favorites=_favorite_groups(db, username),
        highlights=profile_stats.profile_highlights(
            entries, owner.joined_date if owner else None, today
        ),
        status_counts=dict(Counter(entry.status for entry in entries)),
        hidden_sections=hidden_sections,
        profile_background=known_or_none(owner.profile_background, ProfileBackground) if owner else None,
        profile_avatar_frame=known_or_none(owner.profile_avatar_frame, AvatarFrame) if owner else None,
    )


def _achievement_context(
    db: Session, username: str, entries: list[models.MediaEntry], today: date
) -> achievements.AchievementContext:
    """Entries plus the easter eggs the user found in the app."""
    return achievements.AchievementContext(
        entries=entries,
        today=today,
        ui_unlocks={
            row.achievement_id: row.unlocked_at.date()
            for row in db.query(models.AchievementUnlock)
            .filter(models.AchievementUnlock.username == username)
            .all()
        },
    )


@router.post("/secrets/{secret_id}", response_model=schemas.SecretUnlockResponse)
def unlock_secret(
    secret_id: str,
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Record an easter egg found in the app. Unlocking twice is fine; new says whether it is new."""
    if secret_id not in achievements.UI_SECRETS:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unknown secret")
    rarity = achievements.secret_rarity(secret_id)
    existing = (
        db.query(models.AchievementUnlock)
        .filter(
            models.AchievementUnlock.username == username,
            models.AchievementUnlock.achievement_id == secret_id,
        )
        .first()
    )
    if existing is not None:
        return schemas.SecretUnlockResponse(id=secret_id, new=False, rarity=rarity)
    db.add(
        models.AchievementUnlock(
            username=username, achievement_id=secret_id, unlocked_at=datetime.now(timezone.utc)
        )
    )
    try:
        db.commit()
    except IntegrityError:  # Same secret reported twice at once.
        db.rollback()
        return schemas.SecretUnlockResponse(id=secret_id, new=False, rarity=rarity)
    return schemas.SecretUnlockResponse(id=secret_id, new=True, rarity=rarity)


@router.put("/favorites/{slot}", response_model=list[schemas.FavoriteGroup])
def update_favorite_slot(
    body: schemas.FavoriteSlotUpdate,
    slot: int = Path(ge=0, le=FAVORITE_SLOT_COUNT - 1),
    db: Session = Depends(get_db),
    username: str = Depends(get_current_username),
):
    """Set, replace, or clear one favorite slot, and optionally mark it as #1."""
    existing = (
        db.query(models.ProfileFavorite)
        .filter(
            models.ProfileFavorite.username == username,
            models.ProfileFavorite.category == body.category,
            models.ProfileFavorite.slot == slot,
        )
        .first()
    )

    if body.title is None:
        if existing is not None:
            db.delete(existing)
            db.commit()
        return _favorite_groups(db, username)

    duplicate = (
        db.query(models.ProfileFavorite)
        .filter(
            models.ProfileFavorite.username == username,
            models.ProfileFavorite.category == body.category,
            models.ProfileFavorite.external_id == body.external_id,
            models.ProfileFavorite.slot != slot,
        )
        .first()
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That title is already in this favorites list",
        )

    if body.is_number_one:
        (
            db.query(models.ProfileFavorite)
            .filter(
                models.ProfileFavorite.username == username,
                models.ProfileFavorite.category == body.category,
                models.ProfileFavorite.slot != slot,
            )
            .update({"is_number_one": False}, synchronize_session="fetch")
        )
        db.flush()

    if existing is None:
        existing = models.ProfileFavorite(
            username=username,
            category=body.category,
            slot=slot,
            title=body.title,
            media_type=body.media_type.value,
            external_id=body.external_id,
            poster_path=body.poster_path,
            is_number_one=body.is_number_one,
        )
        db.add(existing)
    else:
        existing.title = body.title
        existing.media_type = body.media_type.value
        existing.external_id = body.external_id
        existing.poster_path = body.poster_path
        existing.is_number_one = body.is_number_one

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That title is already in this favorites list",
        )

    return _favorite_groups(db, username)


def _favorite_groups(db: Session, username: str) -> list[schemas.FavoriteGroup]:
    """Every favorites list, each with five slots. Missing rows are empty slots."""
    rows = (
        db.query(models.ProfileFavorite)
        .filter(models.ProfileFavorite.username == username)
        .all()
    )
    by_key = {(row.category, row.slot): row for row in rows}
    groups: list[schemas.FavoriteGroup] = []
    for category in FAVORITE_CATEGORIES:
        slots: list[schemas.FavoriteSlot] = []
        for slot in range(FAVORITE_SLOT_COUNT):
            row = by_key.get((category, slot))
            if row is None:
                slots.append(schemas.FavoriteSlot(slot=slot))
                continue
            slots.append(
                schemas.FavoriteSlot(
                    slot=slot,
                    title=row.title,
                    media_type=row.media_type,
                    external_id=row.external_id,
                    poster_path=row.poster_path,
                    is_number_one=bool(row.is_number_one),
                )
            )
        groups.append(schemas.FavoriteGroup(category=category, slots=slots))
    return groups
