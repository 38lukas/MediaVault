"""Where a movie or show can be streamed; shared by all users."""

from sqlalchemy import Boolean, Column, DateTime, String
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class StreamingTitle(Base):
    """Cached TMDB answer for one title in Germany; key is "movie_<id>" or "tv_<id>"."""

    __tablename__ = "streaming_titles"

    key = Column(String, primary_key=True)
    services = Column(JSONB, nullable=False)  # [{"id", "name", "logo"}], included in a subscription or free.
    rentable = Column(Boolean, nullable=False)  # Can be rented or bought somewhere.
    link = Column(String, nullable=True)  # TMDB page with the links to the services.
    checked_at = Column(DateTime(timezone=True), nullable=False)
