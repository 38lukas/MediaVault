"""Limits on password guesses and sign-ups, kept in memory (the app runs as one process).

A stranger must not be able to lock the owner out, so the strict limits belong to a client address.
The limit for an account as a whole only stops guessing from many addresses at once; it does not
apply to addresses that gave the right password before. Blocked attempts do not extend a block.
"""

import ipaddress
import os
import threading
import time
from typing import Callable, Literal

from fastapi import HTTPException, Request, status

# (attempts, seconds)
PER_ACCOUNT_AND_ADDRESS = (10, 15 * 60)
PER_ADDRESS = (30, 15 * 60)
PER_ACCOUNT = (50, 15 * 60)
SIGN_UPS_PER_ADDRESS = (10, 60 * 60)

# Fixed texts, so the frontend can translate them.
TOO_MANY_PASSWORDS = "Too many attempts. Please try again in a few minutes."
TOO_MANY_SIGN_UPS = "Too many new accounts from this connection. Please try again later."

MAX_REMEMBERED = 10_000

Rule = tuple[tuple, tuple[int, int]]

_lock = threading.Lock()
_attempts: dict[tuple, list[float]] = {}  # When each attempt stops counting.
_known: dict[tuple[str, str], None] = {}  # (account, address) pairs that gave the right password.


def client_address(request: Request) -> str | None:
    """Address of the visitor, or None if unknown. IPv6 visitors own a whole /64, so that counts as one."""
    # Cloudflare sits in front of Render and sets this header itself. X-Forwarded-For would keep what
    # the visitor sent, and anywhere else than on Render this header could be forged as well.
    if os.getenv("RENDER"):
        raw = request.headers.get("cf-connecting-ip")
    else:
        raw = request.client.host if request.client else None
    try:
        address = ipaddress.ip_address((raw or "").strip())
    except ValueError:
        return None
    if address.version == 6:
        if address.ipv4_mapped:
            return str(address.ipv4_mapped)
        return str(ipaddress.ip_network((int(address), 64), strict=False))
    return str(address)


def _reserve(rules: list[Rule], detail: str) -> list[tuple[tuple, float]]:
    """Count one attempt for every rule, or answer 429 if one is used up."""
    now = time.monotonic()
    with _lock:
        if len(_attempts) > MAX_REMEMBERED:
            for key in [key for key, ends in _attempts.items() if not ends or ends[-1] <= now]:
                del _attempts[key]
        for key, (limit, _) in rules:
            running = [end for end in _attempts.get(key, ()) if end > now]
            if len(running) >= limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=detail,
                    headers={"Retry-After": str(int(running[0] - now) + 1)},
                )
            _attempts[key] = running
        reserved = [(key, now + seconds) for key, (_, seconds) in rules]
        for key, end in reserved:
            _attempts[key].append(end)
    return reserved


def limited_password_check(
    purpose: Literal["login", "confirm"], account: str, address: str | None, check: Callable[[], bool]
) -> bool:
    """Run a password check; 429 instead after too many wrong ones. Right passwords do not count.

    @param purpose: "confirm" (password asked while logged in) counts apart from logins.
    """
    rules: list[Rule] = []
    if address is not None:
        rules += [((purpose, account, address), PER_ACCOUNT_AND_ADDRESS), (("address", address), PER_ADDRESS)]
    if (account, address) not in _known:
        rules.append(((purpose, account), PER_ACCOUNT))
    # Counted before the slow check, so parallel guesses cannot all slip through.
    reserved = _reserve(rules, TOO_MANY_PASSWORDS)
    if not check():
        return False
    with _lock:
        for key, end in reserved:
            if end in _attempts.get(key, ()):
                _attempts[key].remove(end)
            if not _attempts.get(key):
                _attempts.pop(key, None)
        if address is not None:
            _known.pop((account, address), None)  # Back to the end: the oldest is dropped first.
            _known[account, address] = None
            if len(_known) > MAX_REMEMBERED:
                del _known[next(iter(_known))]
    return True


def limit_sign_ups(address: str | None) -> None:
    """Count one sign-up; 429 after too many from one address."""
    _reserve([(("sign-up", address), SIGN_UPS_PER_ADDRESS)], TOO_MANY_SIGN_UPS)


def reset() -> None:
    """Forget everything; for tests."""
    with _lock:
        _attempts.clear()
        _known.clear()
