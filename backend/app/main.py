import logging

from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DataError
from sqlalchemy.orm import Session
from sqlalchemy import text
from starlette.datastructures import MutableHeaders

from app.core.database import get_db
from app import models  # noqa: F401
from app.routers import auth, backup, entries, friend_view, friends, igdb, integrations, library, lists, notifications, openlibrary, profile, tmdb, users

logger = logging.getLogger(__name__)

app = FastAPI(title="Media Tracker API", redirect_slashes=True)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    # Named, not "*": the answer to the first GET then also covers saving to the same address.
    allow_headers=["Authorization", "Content-Type"],
    max_age=86400,  # Seconds browsers may remember this; Chrome stops at 2 hours.
)


@app.exception_handler(DataError)
@app.exception_handler(UnicodeEncodeError)
def invalid_data(request: Request, error: Exception):
    """Values the database cannot store (NUL characters, too large numbers, broken Unicode)."""
    # Without the text: it can contain what the user typed.
    logger.warning("Invalid data in %s %s: %s", request.method, request.url.path, type(error).__name__)
    return JSONResponse(status_code=400, content={"detail": "Invalid input"})


class PrivateAnswers:
    """Marks every answer as private, so no cache between browser and API ever keeps personal data."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        async def send_private(message):
            if message["type"] == "http.response.start":
                MutableHeaders(scope=message)["Cache-Control"] = "private, no-store"
            await send(message)

        await self.app(scope, receive, send_private)


app.add_middleware(PrivateAnswers)

app.include_router(auth.router, prefix="/api")
app.include_router(entries.router, prefix="/api")
app.include_router(backup.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(friends.router, prefix="/api")
app.include_router(friend_view.router, prefix="/api")
app.include_router(library.router, prefix="/api")
app.include_router(lists.router, prefix="/api")
app.include_router(notifications.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(igdb.router, prefix="/api")
app.include_router(integrations.router, prefix="/api")
app.include_router(openlibrary.router, prefix="/api")
app.include_router(tmdb.router, prefix="/api")


@app.get("/")
def root():
    return {"message": "Willkommen zur Media Tracker API!"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/ping-db")
def ping_db(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "success", "message": "Erfolgreich mit PostgreSQL verbunden!"}
    except Exception:
        logger.exception("Database check failed")
        raise HTTPException(status_code=500, detail="Datenbankverbindung fehlgeschlagen")
