"""Who may see a user, and what stays hidden. Every place that shows another person's data asks here."""

from __future__ import annotations

from typing import Any, Iterable, Literal, NamedTuple

from sqlalchemy.orm import Session

from app import models, schemas

Access = Literal["open", "waiting", "closed"]  # waiting: opens once the owner adds the viewer too.

# Hiding the first also hides the others, because they are made of the same data (or stand in the same place).
_IMPLIED = {"journal": {"recent_activity", "replay"}, "avatar": {"library_value"}}  # "replay" is the recap.


class Friend(NamedTuple):
    user: models.User
    access: Access


def access_to(owner: models.User, owner_added_viewer: bool) -> Access:
    if owner.visible_to == "everyone":
        return "open"
    if owner.visible_to == "mutual":
        return "open" if owner_added_viewer else "waiting"
    return "closed"


def followers(db: Session, username: str) -> set[str]:
    """Who added this user."""
    rows = db.query(models.Friendship).filter(models.Friendship.friend_username == username).all()
    return {row.owner_username for row in rows}


def added_by(db: Session, username: str) -> set[str]:
    """Whom this user added."""
    rows = db.query(models.Friendship).filter(models.Friendship.owner_username == username).all()
    return {row.friend_username for row in rows}


def users_named(db: Session, names: Iterable[str]) -> list[models.User]:
    return db.query(models.User).filter(models.User.username.in_(names)).order_by(models.User.username.asc()).all()


def friends(db: Session, username: str) -> list[Friend]:
    """Everyone the user added, by name, and whether they let the user see them."""
    names = added_by(db, username)
    if not names:
        return []
    added_back = followers(db, username)
    return [Friend(user, access_to(user, user.username in added_back)) for user in users_named(db, names)]


def visible_friends(db: Session, username: str) -> dict[str, models.User]:
    return {friend.user.username: friend.user for friend in friends(db, username) if friend.access == "open"}


def hidden_parts(owner: models.User) -> set[str]:
    """Ids of the profile sections and data (schemas.user.ProfileSection, HiddenData) others never get."""
    chosen = {*(owner.profile_hidden_sections or []), *(owner.hidden_from_others or [])}
    return chosen.union(*(_IMPLIED.get(part, set()) for part in chosen))


# --- Taking the hidden parts out --------------------------------------------------------


def _without_journal(entry: models.MediaEntry) -> models.MediaEntry:
    """A copy outside the session, so that nothing here can ever be saved."""
    copy = models.MediaEntry(**{c.key: getattr(entry, c.key) for c in models.MediaEntry.__table__.columns})
    # The episode total stays right without the days it is made of.
    days = entry.watched_episodes if isinstance(entry.watched_episodes, dict) else {}
    episodes = sum(value for value in days.values() if isinstance(value, int))
    copy.episodes_adjustment = (entry.episodes_adjustment or 0) + episodes or None
    copy.played_dates = copy.rewatch_dates = copy.played_minutes = copy.watched_episodes = None
    copy.updated_at = None  # Logging a day changes the entry, so this would give the day away.
    return copy


def shown_entries(entries: list[models.MediaEntry], hidden: set[str]) -> list[models.MediaEntry]:
    """The entries others may see. Everything calculated from them cannot give away a hidden journal."""
    return [_without_journal(entry) for entry in entries] if "journal" in hidden else entries


def shown_achievements(earned: list[schemas.Achievement], hidden: set[str]) -> list[schemas.Achievement]:
    """Leaves out the tracks that only count journal days, which would all read 0 with a hidden journal."""
    if "journal" not in hidden:
        return earned
    return [a for a in earned if a.category != "dedication" and a.kind != "year_days"]


_NO_COUNTS = dict.fromkeys(schemas.FinishedCounts.model_fields, 0)


def _blank(data: Any, fields: dict[str, Any]) -> None:
    for name, value in fields.items():
        setattr(data, name, value)


def blank_profile(stats: schemas.ProfileStatsResponse, hidden: set[str]) -> None:
    """Empty the fields of every hidden section (in place). What the statistics page leaves out is
    in library_stats.HIDDEN_WITH."""
    blanks: dict[str, dict[str, Any]] = {
        "avatar": {
            "highlights": schemas.ProfileHighlights(
                joined_date=None, active_days=0, current_streak=0, longest_streak=0, playtime_minutes=0,
                consumed=dict.fromkeys(schemas.ConsumedMinutes.model_fields, 0),
            ),
            "profile_avatar_frame": None,
        },
        "rating": {"rating_distribution": [], "unrated_count": 0},
        "achievements": {"achievements": [], "achievement_summary": None},
        "finished_all_time": {"finished": schemas.FinishedCounts(**_NO_COUNTS)},
        "finished_year": {"finished_this_year": schemas.FinishedCounts(**_NO_COUNTS), "finished_by_year": {}},
        "favorites": {"favorites": []},
        "recent_activity": {"recent_activity": []},
        "statuses": {"status_counts": {}},
    }
    for part in hidden:
        _blank(stats, blanks.get(part, {}))


def blank_recap(recap: schemas.YearRecapResponse, hidden: set[str]) -> None:
    """The recap has its own switch; ratings and finished titles stay out of it when their section is hidden."""
    if "rating" in hidden:
        _blank(recap, {"average_rating": None, "rated_count": 0, "top_rated": []})
    if "finished_year" in hidden:
        _blank(recap, {"finished": schemas.FinishedCounts(**_NO_COUNTS), "average_finished_per_month": 0, "tempo": None})
        for month in recap.months:
            month.finished = 0
        if recap.previous_year:
            recap.previous_year.finished_total = 0
