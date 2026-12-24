from app import models
from app.services import library_repair
from app.services.external import tmdb
from tests.fakes import add_entry, add_user, headers


def setup(db):
    add_user(db, "alice")
    add_user(db, "bob")


def test_scan_lists_only_own_incomplete_entries_worst_first(client, db):
    setup(db)
    add_entry(db, "alice", title="B partial", poster_path="/p.jpg")
    add_entry(db, "alice", title="A empty", external_id="manual_1")
    add_entry(db, "bob", title="Not mine")
    response = client.get("/api/library/scan", headers=headers("alice"))
    assert response.status_code == 200
    body = response.json()
    assert [(i["title"], i["severity"], i["has_id"]) for i in body] == [
        ("A empty", "missing", False),
        ("B partial", "incomplete", True),
    ]


def test_preview_ignores_other_users_entries(client, db, monkeypatch):
    setup(db)
    mine = add_entry(db, "alice")
    theirs = add_entry(db, "bob")
    monkeypatch.setattr(library_repair, "preview_entry", lambda e, language: {"entry_id": e.id, "status": "nothing_new"})
    response = client.post(
        "/api/library/repair/preview", json={"entry_ids": [mine.id, theirs.id]}, headers=headers("alice")
    )
    assert response.status_code == 200
    assert {(i["entry_id"], i["status"]) for i in response.json()} == {
        (mine.id, "nothing_new"), (theirs.id, "error"),
    }


def test_preview_caps_batch_size(client, db):
    setup(db)
    response = client.post("/api/library/repair/preview", json={"entry_ids": list(range(11))}, headers=headers("alice"))
    assert response.status_code == 422


def test_apply_fills_empty_fields_and_skips_duplicates(client, db):
    setup(db)
    filled = add_entry(db, "alice", external_id="manual_1", genres=["Mine"])
    add_entry(db, "alice", external_id="igdb_5")
    dup = add_entry(db, "alice", external_id="manual_2")
    theirs = add_entry(db, "bob", external_id="manual_3")
    response = client.post(
        "/api/library/repair/apply",
        json={"items": [
            {"entry_id": filled.id, "external_id": "igdb_4", "fields": {"genres": ["New"], "platforms": ["PC"]}},
            {"entry_id": dup.id, "external_id": "igdb_5", "fields": {}},
            {"entry_id": theirs.id, "fields": {"platforms": ["PC"]}},
        ]},
        headers=headers("alice"),
    )
    assert response.status_code == 200
    assert response.json() == {
        "updated": 1,
        "skipped": [
            {"entry_id": dup.id, "reason": "duplicate_id"},
            {"entry_id": theirs.id, "reason": "not_found"},
        ],
    }
    assert filled.genres == ["Mine"] and filled.platforms == ["PC"] and filled.external_id == "igdb_4"
    assert dup.external_id == "manual_2" and theirs.platforms is None


def test_apply_rejects_values_out_of_range(client, db):
    setup(db)
    entry = add_entry(db, "alice")
    for item in ({"fields": {"runtime": 2**31}}, {"fields": {"genres": ["x"] * 501}}, {"external_id": "x" * 201}):
        body = {"items": [{"entry_id": entry.id, **item}]}
        assert client.post("/api/library/repair/apply", json=body, headers=headers("alice")).status_code == 422


NAMES = {
    (True, 1): {"title": "Der Pate", "known_titles": ["Der Pate", "The Godfather"], "seasons": {}},
    (False, 2): {
        "title": "Haus des Geldes",
        "known_titles": ["Haus des Geldes", "Money Heist"],
        "seasons": {1: {"name": "Staffel 1", "known_names": ["Season 1", "Staffel 1"]}},
    },
}


def test_titles_change_to_the_chosen_language_but_own_names_are_marked(client, db, monkeypatch):
    add_user(db, "alice", title_language="de")
    add_user(db, "bob")
    movie = add_entry(db, "alice", title="The Godfather", media_type="Movie", status="Watched", external_id="tmdb_movie_1")
    show = {"media_type": "Series", "status": "Watched", "season_number": 1, "season_name": "Season 1"}
    season = add_entry(db, "alice", title="Money Heist", external_id="tmdb_tv_2_s1", **show)
    own = add_entry(db, "alice", title="Geld!", external_id="tmdb_tv_2_s1", **show)
    done = add_entry(db, "alice", title="Der Pate", media_type="Movie", status="Watched", external_id="tmdb_movie_1")
    gone = add_entry(db, "alice", title="Gone", media_type="Movie", status="Watched", external_id="tmdb_movie_9")
    game = add_entry(db, "alice")
    theirs = add_entry(db, "bob", title="The Godfather", media_type="Movie", status="Watched", external_id="tmdb_movie_1")
    calls = []

    def fetch(tmdb_id, is_movie, language):
        calls.append((is_movie, tmdb_id, language))
        if (is_movie, tmdb_id) not in NAMES:
            raise LookupError
        return NAMES[is_movie, tmdb_id]

    monkeypatch.setattr(tmdb, "fetch_names", fetch)
    ids = [e.id for e in (movie, season, own, done, gone, game, theirs)]
    response = client.post("/api/library/titles/preview", json={"entry_ids": ids}, headers=headers("alice"))
    assert response.status_code == 200
    assert [(i["entry_id"], i["status"], i["title"], i["season_name"]) for i in response.json()] == [
        (movie.id, "ok", "Der Pate", None),
        (season.id, "ok", "Haus des Geldes", "Staffel 1"),
        (own.id, "edited", "Haus des Geldes", "Staffel 1"),
        (done.id, "same", None, None),
        (gone.id, "error", None, None),
        (game.id, "error", None, None),
    ]
    assert sorted(calls) == [(False, 2, "de"), (True, 1, "de"), (True, 9, "de")]  # One lookup per title.
    assert movie.title == "The Godfather"


def test_applying_titles_renames_own_entries_and_their_favorites(client, db):
    add_user(db, "alice")
    add_user(db, "bob")
    movie = {"title": "The Godfather", "media_type": "Movie", "external_id": "tmdb_movie_1"}
    mine = add_entry(db, "alice", status="Watched", rating=9, **movie)
    theirs = add_entry(db, "bob", status="Watched", **movie)
    game = add_entry(db, "alice")
    favorites = [
        models.ProfileFavorite(username="alice", category="All", slot=0, **movie),
        models.ProfileFavorite(username="alice", category="Movie", slot=0, **{**movie, "title": "My favorite"}),
        models.ProfileFavorite(username="bob", category="All", slot=0, **movie),
    ]
    db.add_all(favorites)
    items = [{"entry_id": e.id, "title": "Der Pate"} for e in (mine, theirs, game)]
    response = client.post("/api/library/titles/apply", json={"items": items}, headers=headers("alice"))
    assert response.json() == {"updated": 1}
    assert (mine.title, mine.rating, theirs.title, game.title) == ("Der Pate", 9, "The Godfather", "Some Game")
    assert [f.title for f in favorites] == ["Der Pate", "My favorite", "The Godfather"]
