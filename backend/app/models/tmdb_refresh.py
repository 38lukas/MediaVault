"""When the TMDB details saved in an entry were last refreshed."""

from sqlalchemy import Column, DateTime, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class TmdbRefresh(Base):
    __tablename__ = "tmdb_refreshes"

    entry_id = Column(Integer, ForeignKey("media_entries.id", ondelete="CASCADE"), primary_key=True)
    checked_at = Column(DateTime(timezone=True), nullable=False)
    details = Column(JSONB, nullable=False)  # TMDB's last answer; an entry field that differs was edited by hand.
