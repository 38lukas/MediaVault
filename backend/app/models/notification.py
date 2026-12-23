"""Notifications about releases, new seasons and Steam sales, and each user's choice of kinds."""

from sqlalchemy import (
    Boolean, CheckConstraint, Column, Date, DateTime, ForeignKey, Integer, String, UniqueConstraint, false, func, true,
)

from app.core.database import Base

# Same values as migrations/versions/0018_sale_notifications.py.
NOTIFICATION_KINDS = ("release", "season", "sale")
DEFAULT_MIN_DISCOUNT = 50


class Notification(Base):
    """One piece of news about a library entry; event_key keeps it from being reported twice."""

    __tablename__ = "notifications"
    __table_args__ = (
        UniqueConstraint("username", "event_key", name="uq_notifications_user_event"),
        CheckConstraint(
            "kind IN ({})".format(", ".join(f"'{kind}'" for kind in NOTIFICATION_KINDS)), name="ck_notifications_kind"
        ),
    )

    id = Column(Integer, primary_key=True)
    username = Column(
        String,
        ForeignKey("user.username", onupdate="CASCADE", ondelete="CASCADE"),
        nullable=False,
    )
    entry_id = Column(Integer, ForeignKey("media_entries.id", ondelete="CASCADE"), nullable=False, index=True)
    kind = Column(String, nullable=False)
    event_key = Column(String, nullable=False)
    season_number = Column(Integer, nullable=True)
    event_date = Column(Date, nullable=False)  # The day it came out, or the sale was found.
    # Only for sales:
    discount_percent = Column(Integer, nullable=True)
    price_cents = Column(Integer, nullable=True)  # Reduced price in euros.
    steam_app_id = Column(Integer, nullable=True)
    read = Column(Boolean, nullable=False, default=False, server_default=false())
    # Removed by the user. The row stays, or the next check would report the same news again.
    dismissed = Column(Boolean, nullable=False, default=False, server_default=false())
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())


class NotificationSettings(Base):
    """A user's notification choices and how far the search for news has come. No row = all kinds on."""

    __tablename__ = "notification_settings"

    username = Column(
        String,
        ForeignKey("user.username", onupdate="CASCADE", ondelete="CASCADE"),
        primary_key=True,
    )
    releases = Column(Boolean, nullable=False, default=True, server_default=true())
    seasons = Column(Boolean, nullable=False, default=True, server_default=true())
    sales = Column(Boolean, nullable=False, default=True, server_default=true())
    min_discount = Column(
        Integer, nullable=False, default=DEFAULT_MIN_DISCOUNT, server_default=str(DEFAULT_MIN_DISCOUNT)
    )  # Percent.
    checked_at = Column(DateTime(timezone=True), nullable=True)  # Start of the last check.
    covered_until = Column(Date, nullable=True)  # Last day a check looked at without errors.
