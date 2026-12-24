"""Auth routes under /api/auth."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.attempts import client_address, limit_sign_ups, limited_password_check
from app.core.database import get_db
from app.core.security import (
    burn_password_check,
    check_user_password,
    create_access_token,
    hash_password,
    password_problem,
    username_problem,
    username_taken,
)
from app import models, schemas

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_response(user: models.User) -> schemas.TokenResponse:
    return schemas.TokenResponse(
        username=user.username,
        joined_date=user.joined_date,
        access_token=create_access_token(user),
    )


def _clean_credentials(credentials: schemas.LoginRequest) -> tuple[str, str]:
    """Trimmed username and raw password; 400 when either is empty."""
    username = credentials.username.strip()
    if not username or not credentials.password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username and password are required",
        )
    return username, credentials.password


@router.post("/register", response_model=schemas.TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    credentials: schemas.RegisterRequest,
    db: Session = Depends(get_db),
    address: str | None = Depends(client_address),
):
    """Create a new account with a hashed password and log it in."""
    username, password = _clean_credentials(credentials)

    problem = username_problem(username) or password_problem(password)
    if problem:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=problem)

    limit_sign_ups(address)
    if username_taken(db, username):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username is already taken")

    user = models.User(
        username=username,
        password_hash=hash_password(password),
        joined_date=datetime.now(timezone.utc),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username is already taken")
    db.refresh(user)
    return _token_response(user)


@router.post("/login", response_model=schemas.TokenResponse)
def login(
    credentials: schemas.LoginRequest,
    db: Session = Depends(get_db),
    address: str | None = Depends(client_address),
):
    """Log in with username/password and get a bearer token. Unknown usernames are rejected."""
    username, password = _clean_credentials(credentials)

    user = db.query(models.User).filter(models.User.username == username).first()

    def password_matches() -> bool:
        if user is None:
            burn_password_check(password)
            return False
        return check_user_password(user, password)

    # Same message for unknown user and wrong password, so logins don't reveal usernames.
    if not limited_password_check("login", username, address, password_matches):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    return _token_response(user)
