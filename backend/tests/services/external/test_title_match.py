import pytest

from app.services.external.title_match import EXACT, NO_MATCH, WORDS, match_title, spacing_variants


@pytest.mark.parametrize("query, title, expected", [
    ("spiderman", "Spider-Man", EXACT),
    ("last of us", "The Last of Us", EXACT),
    ("final fantasy 7", "Final Fantasy VII", EXACT),
    ("ratchet und clank", "Ratchet & Clank", EXACT),
    ("pokemon", "Pokémon", EXACT),
    ("hollow kni", "Hollow Knight", WORDS),
    ("god ofwar", "God of War Ragnarök", WORDS),
    ("final fantasy vi", "Final Fantasy VII", WORDS),
    ("assassins creed 2", "Assassin's Creed II: Deluxe", WORDS),
    ("final fantasy 7", "Final Fantasy VIII", NO_MATCH),
    ("it", "Little Nightmares", NO_MATCH),
    ("halo", "Hollow Knight", NO_MATCH),
    ("...", "Anything", NO_MATCH),
])
def test_match_title(query, title, expected):
    assert match_title(query, [None, title]) == expected


def test_spacing_variants_move_one_space():
    assert ["star wars"] in spacing_variants(["starwars"])
    assert ["god", "of war"] in spacing_variants(["god", "ofwar"])
    assert ["the last of us"] in spacing_variants(["thelastofus"])
    assert ["overwatch", "2"] in spacing_variants(["over", "watch", "2"])
    assert spacing_variants(["ff7"]) == []
