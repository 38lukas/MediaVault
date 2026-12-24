import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.core import attempts
from app.core.attempts import client_address, limited_password_check, limit_sign_ups


def request(headers=(), host="10.0.0.1"):
    raw = [(name.encode(), value.encode()) for name, value in headers]
    return Request({"type": "http", "headers": raw, "client": (host, 1)})


def guess(address="1.1.1.1", account="alice", right=False, purpose="login"):
    """True / False as the check says, None when blocked."""
    try:
        return limited_password_check(purpose, account, address, lambda: right)
    except HTTPException as error:
        assert error.status_code == 429 and int(error.headers["Retry-After"]) > 0
        return None


@pytest.fixture
def clock(monkeypatch):
    now = [1000.0]
    monkeypatch.setattr(attempts.time, "monotonic", lambda: now[0])
    return now


def test_wrong_guesses_block_only_that_address_and_account(clock):
    assert [guess() for _ in range(11)] == [False] * 10 + [None]
    assert guess(right=True) is None  # Even the right password, or guessing could go on.
    assert guess(address="2.2.2.2", right=True) is True  # The owner elsewhere.
    assert guess(account="bob") is False
    assert guess(purpose="confirm") is False
    clock[0] += 15 * 60 + 1
    assert guess(right=True) is True


def test_blocked_attempts_do_not_extend_the_block(clock):
    for _ in range(10):
        guess()
    clock[0] += 14 * 60
    assert guess() is None
    clock[0] += 61
    assert guess() is False


def test_right_passwords_never_block():
    assert all(guess(right=True) for _ in range(100))


def test_own_login_does_not_reset_the_guesses_on_others():
    for number in range(30):
        assert guess(account=f"victim{number}") is False
        guess(account="attacker", right=True)
    assert guess(account="victim99") is None


def test_many_addresses_block_strangers_but_not_a_known_address():
    assert guess(address="9.9.9.9", right=True)
    for number in range(50):
        assert guess(address=f"3.3.3.{number}") is False
    assert guess(address="4.4.4.4") is None
    assert guess(address="9.9.9.9", right=True) is True


def test_unknown_address_shares_only_the_account_limit():
    assert [guess(address=None) for _ in range(51)] == [False] * 50 + [None]
    assert guess(address=None, account="bob") is False


def test_sign_ups_per_address(clock):
    for _ in range(10):
        limit_sign_ups("1.1.1.1")
    with pytest.raises(HTTPException):
        limit_sign_ups("1.1.1.1")
    limit_sign_ups("2.2.2.2")
    clock[0] += 3601
    limit_sign_ups("1.1.1.1")


def test_old_attempts_are_dropped(clock, monkeypatch):
    monkeypatch.setattr(attempts, "MAX_REMEMBERED", 5)
    for number in range(10):
        guess(account=f"a{number}")
    clock[0] += 3600
    guess()
    assert len(attempts._attempts) == 3


def test_client_address(monkeypatch):
    forged = [("cf-connecting-ip", "6.6.6.6"), ("x-forwarded-for", "7.7.7.7")]
    monkeypatch.delenv("RENDER", raising=False)
    assert client_address(request(forged)) == "10.0.0.1"
    monkeypatch.setenv("RENDER", "true")
    assert client_address(request(forged)) == "6.6.6.6"
    assert client_address(request([("x-forwarded-for", "7.7.7.7")])) is None
    assert client_address(request([("cf-connecting-ip", "junk")])) is None
    same_network = [request([("cf-connecting-ip", f"2001:db8:1:2::{end}")]) for end in (1, 2)]
    assert client_address(same_network[0]) == client_address(same_network[1]) == "2001:db8:1:2::/64"
    assert client_address(request([("cf-connecting-ip", "::ffff:8.8.8.8")])) == "8.8.8.8"
