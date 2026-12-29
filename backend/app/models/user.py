from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Integer, String
from sqlalchemy.dialects.postgresql import ARRAY

from app.core.database import Base


class User(Base):
    __tablename__ = "user"

    username = Column(String, primary_key=True)
    password_hash = Column(String, nullable=True)  # bcrypt
    joined_date = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    default_sort_field = Column(String, nullable=False, default="status")
    default_card_size = Column(Integer, nullable=False, default=2)
    default_type_filter = Column(String, nullable=False, default="All")
    avatar_path = Column(String, nullable=True)
    # Unified status labels whose library sections start expanded; NULL = all of them.
    library_loaded_statuses = Column(ARRAY(String), nullable=True)
    # Profile page elements the user hid (ids like 'achievements'); NULL = nothing hidden.
    profile_hidden_sections = Column(ARRAY(String), nullable=True)
    # Animated profile header background id (see schemas.user.ProfileBackground); NULL = none.
    profile_background = Column(String, nullable=True)
    # Animated avatar frame id (see schemas.user.AvatarFrame); NULL = none.
    profile_avatar_frame = Column(String, nullable=True)
    # Who may see this user (schemas.user.Visibility); checked in services/privacy.py only.
    visible_to = Column(String, nullable=False, default="mutual", server_default="mutual")
    # Data others never get (schemas.user.HiddenData); NULL = nothing hidden.
    hidden_from_others = Column(ARRAY(String), nullable=True)
    # Library type filters the user does not use; NULL = uses all.
    hidden_media_types = Column(ARRAY(String), nullable=True)
    fill_end_date = Column(Boolean, nullable=False, default=True, server_default="true")  # When finishing a title.
    # Names of the user's streaming services; NULL = none chosen. Ids differ between a service and its ad tier.
    streaming_services = Column(ARRAY(String), nullable=True)
    new_entry_status = Column(String, nullable=False, default="active", server_default="active")
    title_language = Column(String, nullable=False, default="en", server_default="en")  # Movies and shows.
    rating_display = Column(String, nullable=False, default="stars", server_default="stars")
    # False: the user does not see their own ratings; others still do.
    show_own_ratings = Column(Boolean, nullable=False, default=True, server_default="true")
    # Seconds the user needs for a page; turns the pages of read books into hours.
    book_page_seconds = Column(Integer, nullable=False, default=90, server_default="90")
    manga_page_seconds = Column(Integer, nullable=False, default=15, server_default="15")
