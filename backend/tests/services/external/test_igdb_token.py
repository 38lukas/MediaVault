import httpx
import pytest

from app.services.external import igdb
from tests.fakes import add_user, headers


@pytest.mark.parametrize("path", ["search?name=x", "games/1", "cover?name=x"])
def test_twitch_errors_never_show_the_secret(client, db, monkeypatch, path):
    add_user(db, "alice")
    sent = []

    def post(url, **kwargs):
        request = httpx.Request("POST", url, **{key: value for key, value in kwargs.items() if key != "timeout"})
        sent.append(request)
        return httpx.Response(503, request=request)

    monkeypatch.setattr(igdb, "_access_token", None)
    monkeypatch.setattr(igdb.httpx, "post", post)
    response = client.get(f"/api/igdb/{path}", headers=headers("alice"))
    assert response.status_code == 502
    assert "test-client-secret" not in response.text
    assert b"test-client-secret" in sent[0].content and "secret" not in str(sent[0].url)
