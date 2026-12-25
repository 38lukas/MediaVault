from sqlalchemy import CheckConstraint, Column, ForeignKey, Integer, String, UniqueConstraint

from app.core.database import Base


class MediaList(Base):
    __tablename__ = "media_lists"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(
        String,
        ForeignKey("user.username", onupdate="CASCADE", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)


class MediaListItem(Base):
    __tablename__ = "media_list_items"
    __table_args__ = (
        UniqueConstraint("list_id", "entry_id", name="uq_media_list_items_list_entry"),
        UniqueConstraint("list_id", "external_id", name="uq_media_list_items_list_external"),
        CheckConstraint(
            "entry_id IS NOT NULL OR (external_id IS NOT NULL AND title IS NOT NULL AND media_type IS NOT NULL)",
            name="ck_media_list_items_entry_or_title",
        ),
    )

    id = Column(Integer, primary_key=True)
    list_id = Column(
        Integer,
        ForeignKey("media_lists.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    entry_id = Column(
        Integer,
        ForeignKey("media_entries.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    # Only set without entry_id: a title that need not be in the library. As soon as it is, the place shows
    # the entry with the same external_id (services/list_titles.py).
    external_id = Column(String, nullable=True)
    title = Column(String, nullable=True)
    media_type = Column(String, nullable=True)
    poster_path = Column(String, nullable=True)
    position = Column(Integer, nullable=False)
