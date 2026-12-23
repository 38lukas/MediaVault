"""Schemas for the streaming services of movies and shows."""

from typing import Optional

from pydantic import BaseModel


class StreamingService(BaseModel):
    id: int
    name: str
    logo: Optional[str] = None


class StreamingInfo(BaseModel):
    services: list[StreamingService]
    rentable: bool
    link: Optional[str] = None


class LibraryStreamingResponse(BaseModel):
    """Streaming info by title key ("movie_603", "tv_1399")."""

    titles: dict[str, StreamingInfo]
    complete: bool  # False: more titles are waiting to be looked up, ask again.
