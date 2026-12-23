"""What a game costs on Steam; shared by all users."""

from sqlalchemy import Column, DateTime, Integer

from app.core.database import Base


class GamePrice(Base):
    """Cached regular Steam price of one IGDB game."""

    __tablename__ = "game_prices"

    igdb_id = Column(Integer, primary_key=True, autoincrement=False)
    cents = Column(Integer, nullable=True)  # Euro cents without a discount; NULL: free or not sold on Steam.
    steam_app_id = Column(Integer, nullable=True)  # 0: IGDB knows no Steam page; NULL: not looked up yet.
    checked_at = Column(DateTime(timezone=True), nullable=False)
