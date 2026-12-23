"""Title matching shared by the interactive lookups: ranking results and spelling a query with other spaces."""

from __future__ import annotations

import re
import unicodedata

EXACT, WORDS, NO_MATCH = 2, 1, 0
MAX_WORDS = 8
MAX_VARIANTS = 30
FEW_RESULTS = 3

_ROMAN = ["ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv", "xv", "xvi"]
ROMAN_TO_DIGIT = {numeral: str(number) for number, numeral in enumerate(_ROMAN, start=2)}
DIGIT_TO_ROMAN = {digit: numeral for numeral, digit in ROMAN_TO_DIGIT.items()}
ARTICLES = {"the", "a", "an", "der", "die", "das"}
_JOINERS = {"and", "und"}
_APOSTROPHES = re.compile(r"['’‘`´]")
_SMALL_WORDS = re.compile(r"(?:^the|(?<=\w)(?:ofthe|of|the|and))(?=\w)")


def raw_words(text: str) -> list[str]:
    """Lower-case words without punctuation, accents kept."""
    text = _APOSTROPHES.sub("", unicodedata.normalize("NFC", text)).lower()
    return re.findall(r"[^\W_]+", text)


def fold(word: str) -> str:
    """The word without accents."""
    decomposed = unicodedata.normalize("NFKD", word.replace("ß", "ss"))
    return "".join(char for char in decomposed if not unicodedata.combining(char))


def _match_words(text: str) -> list[str]:
    """Words for comparing titles: "VII" equals "7", "&" and "and" are ignored."""
    words = [fold(word) for word in raw_words(text)]
    return [
        ROMAN_TO_DIGIT.get(word, word) if index else word
        for index, word in enumerate(words)
        if word not in _JOINERS
    ]


def match_title(query: str, titles: list[str | None]) -> int:
    """How well the best of the titles fits: EXACT, WORDS (every query word starts one or more words) or NO_MATCH."""
    wanted = _match_words(query)
    if not wanted:
        return NO_MATCH
    squashed = "".join(wanted)
    # While typing, "v" may become "vii", so the last word is compared as typed too.
    last_typed = fold(raw_words(query)[-1])
    best = NO_MATCH
    for title in filter(None, titles):
        words = _match_words(title)
        if squashed in ("".join(words), "".join(words[1:]) if words and words[0] in ARTICLES else None):
            return EXACT
        # Text from each word on without spaces, so "ofwar" fits "of war".
        starts = ["".join(words[index:]) for index in range(len(words))]
        typed_starts = [fold(word) for word in raw_words(title)]

        def fits(word: str, is_last: bool) -> bool:
            if is_last and any(start.startswith(last_typed) for start in typed_starts):
                return True
            if word.isdigit():
                return word in words
            return any(start.startswith(word) for start in starts)

        last = len(wanted) - 1
        if any(start.startswith(squashed) for start in starts) or all(
            fits(word, index == last) for index, word in enumerate(wanted)
        ):
            best = WORDS
    return best


def spacing_variants(words: list[str]) -> list[list[str]]:
    """The query with one space moved, added or removed; each inner list may hold phrases like "of war"."""
    variants: list[list[str]] = []
    # "thelastofus" lacks several spaces at once, so small words are cut out everywhere.
    segmented = [re.sub(r"\s+", " ", _SMALL_WORDS.sub(r" \g<0> ", word).replace("ofthe", "of the")).strip() for word in words]
    if segmented != words:
        variants.append(segmented)
    for index in range(len(words) - 1):
        variants.append([*words[:index], words[index] + words[index + 1], *words[index + 2:]])
    for index, word in enumerate(words):
        if len(word) < 4:
            continue
        variants.extend(
            [*words[:index], f"{word[:cut]} {word[cut:]}", *words[index + 1:]]
            # Cuts near the middle are likelier to be real words, so they survive the cap.
            for cut in sorted(range(1, len(word)), key=lambda cut: abs(cut - len(word) / 2))
        )
    return variants[:MAX_VARIANTS]
