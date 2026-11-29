from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, UniqueConstraint, func

from app.core.database import Base


class AchievementUnlock(Base):
    """An achievement unlocked by an action in the app (UI easter eggs), not derived from entries."""

    __tablename__ = "achievement_unlocks"
    __table_args__ = (
        UniqueConstraint("username", "achievement_id", name="uq_achievement_unlocks_user_achievement"),
    )

    id = Column(Integer, primary_key=True)
    username = Column(
        String,
        ForeignKey("user.username", onupdate="CASCADE", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    achievement_id = Column(String, nullable=False)
    unlocked_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
