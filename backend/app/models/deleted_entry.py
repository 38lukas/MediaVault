"""Deleted library entries, kept for a while so the user can restore them."""

from sqlalchemy import ARRAY, Column, DateTime, ForeignKey, Index, Integer, String, func
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class DeletedEntry(Base):
    __tablename__ = "deleted_entries"
    __table_args__ = (Index("ix_deleted_entries_user_time", "username", "deleted_at"),)

    id = Column(Integer, primary_key=True)
    username = Column(
        String,
        ForeignKey("user.username", onupdate="CASCADE", ondelete="CASCADE"),
        nullable=False,
    )
    entry = Column(JSONB, nullable=False)  # All columns of the media_entries row.
    list_ids = Column(ARRAY(Integer), nullable=False)  # The lists it was in.
    sync_links = Column(JSONB, nullable=False)  # [playtime_sources.id, was it ignored before] of each link.
    deleted_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
