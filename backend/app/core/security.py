"""Password hashing (bcrypt) and signed login tokens (JWT, HS256)."""

import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
import jwt
from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models

# bcrypt only looks at the first 72 bytes; longer passwords are rejected, not truncated.
MAX_PASSWORD_BYTES = 72
MIN_PASSWORD_LENGTH = 8
BCRYPT_ROUNDS = 12  # Work factor; tests lower it to keep the suite fast.


def hash_password(password: str) -> str:
    """Return a salted bcrypt hash for a password.

    @param password: Plain-text password, at most 72 bytes in UTF-8.
    @returns The hash as a string, e.g. "$2b$12$...".
    """
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=BCRYPT_ROUNDS)).decode("ascii")


def verify_password(password: str, password_hash: str) -> bool:
    """Check a password against a stored bcrypt hash; False for any malformed input."""
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("ascii"))
    except ValueError:
        return False


_DUMMY_HASH: str | None = None


def burn_password_check(password: str) -> None:
    """Spend the same bcrypt time as a real check, so unknown usernames aren't faster."""
    global _DUMMY_HASH
    if _DUMMY_HASH is None:
        _DUMMY_HASH = hash_password("dummy-password")
    verify_password(password, _DUMMY_HASH)


def check_user_password(user: models.User, password: str) -> bool:
    """Check a password against the user's hash; False for a user without one."""
    return bool(user.password_hash) and verify_password(password, user.password_hash)


def username_problem(username: str) -> str | None:
    """Reason a new username is not acceptable, or None if it is fine. Not for logins: old names stay valid."""
    if len(username) > MAX_USERNAME_LENGTH:
        return f"Username must be at most {MAX_USERNAME_LENGTH} characters"
    # A slash breaks the /friends/{username} routes.
    if "/" in username or not username.isprintable():
        return "Username contains characters that are not allowed"
    if username in (".", ".."):  # Browsers remove these from addresses.
        return "This username is not allowed"
    return None


def username_taken(db: Session, username: str, except_for: str | None = None) -> bool:
    """Whether somebody has this name already, in any spelling ("Anna" and "anna" look like one person).

    @param except_for: The user's current name, who may change only its upper and lower case.
    """
    # shortcut: two such sign-ups at the same moment both pass, add a unique index on lower(username) if it matters.
    query = db.query(models.User).filter(func.lower(models.User.username) == func.lower(username))
    if except_for is not None:
        query = query.filter(models.User.username != except_for)
    return query.first() is not None


def password_problem(password: str) -> str | None:
    """Reason a new password is not acceptable, or None if it is fine."""
    if len(password) < MIN_PASSWORD_LENGTH:
        return f"Password must be at least {MIN_PASSWORD_LENGTH} characters"
    if len(password.encode("utf-8")) > MAX_PASSWORD_BYTES:
        return f"Password must be at most {MAX_PASSWORD_BYTES} bytes"
    return None


MAX_USERNAME_LENGTH = 32
TOKEN_LIFETIME = timedelta(days=60)
TOKEN_ALGORITHM = "HS256"
MIN_SECRET_LENGTH = 32


def _auth_secret() -> str:
    """Signing key from AUTH_SECRET; 503 when it is missing or too short."""
    secret = (os.getenv("AUTH_SECRET") or "").strip()
    if len(secret) < MIN_SECRET_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Login is not configured (AUTH_SECRET missing or shorter than 32 characters)",
        )
    return secret


def password_stamp(user: models.User) -> str:
    """Short keyed fingerprint of the user's current password.

    Stored in every token, so changing the password invalidates all older tokens.
    Keyed with the secret, so the readable token payload reveals nothing about the password.
    """
    source = (user.password_hash or "").encode("utf-8")
    return hmac.new(_auth_secret().encode("utf-8"), source, hashlib.sha256).hexdigest()[:16]


def create_access_token(user: models.User, now: datetime | None = None) -> str:
    """Signed token naming the user, valid for TOKEN_LIFETIME."""
    issued = now or datetime.now(timezone.utc)
    payload = {
        "sub": user.username,
        "pwd": password_stamp(user),
        "iat": issued,
        "exp": issued + TOKEN_LIFETIME,
    }
    return jwt.encode(payload, _auth_secret(), algorithm=TOKEN_ALGORITHM)


def read_access_token(token: str) -> dict[str, Any] | None:
    """Payload of a valid, unexpired token; None for anything else."""
    try:
        return jwt.decode(
            token,
            _auth_secret(),
            algorithms=[TOKEN_ALGORITHM],
            options={"require": ["sub", "exp"]},
        )
    except jwt.PyJWTError:
        return None
