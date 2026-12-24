"""SQLAlchemy engine and session helpers for PostgreSQL."""

from pathlib import Path
import os
import time

from dotenv import load_dotenv
from fastapi import Request
from sqlalchemy import create_engine, event
from sqlalchemy.exc import InvalidatePoolError
from sqlalchemy.orm import sessionmaker, declarative_base

# backend/app/core/database.py → repo root .env
_ROOT_DIR = Path(__file__).resolve().parents[3]
load_dotenv(_ROOT_DIR / ".env")

DATABASE_URL = os.getenv("DATABASE_URL")

# SQLAlchemy engine, session and base setup
# lifo: reuses the connection that was busy last, so the ping below is rarely needed.
engine = create_engine(DATABASE_URL, pool_use_lifo=True)
# Shares the pool, but every statement stands alone: no round trips for BEGIN and ROLLBACK.
autocommit_engine = engine.execution_options(isolation_level="AUTOCOMMIT")
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

PING_AFTER_SECONDS = 30


@event.listens_for(engine, "checkin")
def _note_idle_start(_connection, record):
    record.info["idle_since"] = time.monotonic()


@event.listens_for(engine, "checkout")
def _ping_idle_connection(connection, record, _fairy):
    """Neon drops idle connections (after minutes); without a check the first request after a pause fails.
    pool_pre_ping would do this before every request, one round trip each. A new connection has no idle_since."""
    idle_since = record.info.get("idle_since")
    if idle_since is None or time.monotonic() - idle_since < PING_AFTER_SECONDS:
        return
    try:
        engine.dialect.do_ping(connection)
    except engine.dialect.loaded_dbapi.Error as error:
        raise InvalidatePoolError() from error  # The pool reconnects, for its other idle connections too.


def get_db(request: Request):
    """Yield a request-scoped SQLAlchemy session and close it afterwards.

    GET requests run without a transaction. The few that store something (cached prices, the daily
    check) write rows that are fine on their own; a route whose writes belong together must not be a GET.
    """
    db = SessionLocal(bind=autocommit_engine if request.method == "GET" else engine)
    try:
        yield db
    finally:
        db.close()
