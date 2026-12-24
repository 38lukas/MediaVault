"""The catalog: every achievement track with its tiers, plus the yearly season tiers."""

from app.enums import MediaStatus, MediaType
from app.services.achievements.context import (
    CORE_TYPES,
    GAME_TYPES,
    HORROR,
    ROMANCE,
    B,
    G,
    M,
    P,
    Progress,
    S,
    Track,
    created_day,
    dated,
)
from app.services.achievements.metrics import (
    all_rounder,
    busy_day,
    classics,
    comeback,
    count_where,
    decades,
    devotion,
    finished_total,
    fresh,
    friday_13th,
    full_scale,
    genres,
    grand_finale,
    hours,
    journal_days,
    logged,
    media_mix,
    on_days,
    platforms,
    rated,
    same_group,
    speedrun,
    streak,
    the_answer,
    ui_secret,
)

PILE_STATUSES = {MediaStatus.BACKLOG.value, MediaStatus.WISHLIST.value, MediaStatus.WATCHLIST.value}

# Easter eggs found in the app itself; the frontend reports them (POST /profile/secrets/{id}).
UI_SECRETS = (
    "konami", "vault_cracker", "night_owl", "mirror", "curious", "easter_egg", "fate",
    "leet", "afk", "vault_whisperer",
)


COUNT_TIERS = ((10, B), (50, S), (100, G), (250, P), (500, M))

TRACKS: tuple[Track, ...] = (
    # Collection
    Track("games_logged", "collection", COUNT_TIERS, logged(MediaType.GAME.value), star_step=250),
    Track("movies_logged", "collection", COUNT_TIERS, logged(MediaType.MOVIE.value), star_step=250),
    Track("series_logged", "collection", COUNT_TIERS, logged(MediaType.SERIES.value), star_step=250),
    Track(
        "anime_logged", "collection", ((10, B), (25, S), (50, G), (100, P), (250, M)),
        logged(MediaType.ANIME.value), star_step=100,
    ),
    Track(
        "books_logged", "collection", ((5, B), (25, S), (50, G), (100, P), (250, M)),
        logged(MediaType.BOOK.value), star_step=100,
    ),
    Track(
        "library_size", "collection", ((100, B), (250, S), (500, G), (1000, P), (2500, M)),
        lambda ctx: dated([created_day(e) for e in ctx.entries]), star_step=1000,
    ),
    Track("favorites", "collection", ((1, B), (10, S), (25, G)), count_where(lambda e: bool(e.is_favorite))),
    # Completion
    Track(
        "finished_total", "completion", ((10, B), (100, S), (250, G), (500, P), (1000, M)),
        finished_total, star_step=500,
    ),
    Track("all_rounder", "completion", ((1, B), (5, S), (10, G), (25, P), (50, M)), all_rounder),
    Track(
        "rewatches", "completion", ((5, B), (20, S), (50, G)),
        lambda ctx: Progress(sum(e.number_of_rewatches or 0 for e in ctx.entries)),
    ),
    # Time (hours)
    Track(
        "hours_total", "time", ((100, B), (500, S), (1500, G), (5000, P), (10000, M)),
        # Without books: the reading pace is a setting.
        hours("game", "movie", "series", "anime"), star_step=5000,
    ),
    Track("hours_games", "time", ((50, B), (250, S), (1000, G), (2500, P), (5000, M)), hours("game")),
    Track(
        "hours_watch", "time", ((50, B), (250, S), (1000, G), (2500, P), (5000, M)),
        hours("movie", "series", "anime"),
    ),
    # Dedication (journal)
    Track("streak", "dedication", ((7, B), (30, S), (100, G), (200, P), (365, M)), streak, star_step=365),
    Track(
        "journal_days", "dedication", ((30, B), (100, S), (250, G), (500, P), (1000, M)),
        journal_days, star_step=500,
    ),
    Track("devotion", "dedication", ((5, B), (10, S), (20, G), (40, P)), devotion),
    Track("busy_day", "dedication", ((3, B), (4, S), (5, G)), busy_day),
    # Critic
    Track(
        "ratings", "critic", ((10, B), (100, S), (250, G), (500, P), (1000, M)),
        lambda ctx: Progress(len(rated(ctx))), star_step=500,
    ),
    Track(
        "perfect_scores", "critic", ((1, B), (10, S), (25, G), (50, P)),
        lambda ctx: Progress(len(rated(ctx, 10))),
    ),
    Track("full_scale", "critic", ((10, G),), full_scale),
    Track("notes", "critic", ((5, B), (20, S), (50, G)), count_where(lambda e: bool((e.notes or "").strip()))),
    # Explorer
    Track("genres", "explorer", ((10, B), (20, S), (35, G), (50, P)), genres),
    Track("decades", "explorer", ((3, B), (4, S), (5, G), (7, P)), decades),
    Track("classics", "explorer", ((20, B), (30, S), (40, G), (50, P), (75, M)), classics),
    Track("fresh", "explorer", ((1, B), (10, S), (25, G), (50, P)), fresh),
    Track("franchise", "explorer", ((3, B), (5, S), (8, G), (12, P)), same_group("franchises")),
    Track(
        "creator", "explorer", ((3, B), (5, S), (10, G), (15, P)),
        same_group("directors", "creators", "developers", "authors"),
    ),
    Track("platforms", "explorer", ((2, B), (3, S), (5, G), (7, P)), platforms),
    # Secrets from the library and journal: hidden until unlocked.
    Track("harsh", "secret", ((1, B),), lambda ctx: Progress(len(rated(ctx, 1))), secret=True),
    Track("pile_of_shame", "secret", ((100, B),), count_where(lambda e: e.status in PILE_STATUSES), secret=True),
    Track("new_year", "secret", ((1, S),), on_days(1, range(1, 2)), secret=True),
    Track("holidays", "secret", ((1, S),), on_days(12, range(24, 27)), secret=True),
    Track("comeback", "secret", ((1, S),), comeback, secret=True),
    Track(
        "sunk_cost", "secret", ((1, S),),
        count_where(
            lambda e: e.media_type in GAME_TYPES
            and e.status == MediaStatus.DROPPED.value
            and (e.playtime or 0) >= 50 * 60
        ),
        secret=True,
    ),
    Track(
        "guilty_pleasure", "secret", ((1, S),),
        count_where(lambda e: (e.number_of_rewatches or 0) >= 1 and bool(e.rating) and e.rating <= 4),
        secret=True,
    ),
    Track(
        "on_repeat", "secret", ((5, S),),
        lambda ctx: Progress(max((e.number_of_rewatches or 0 for e in ctx.entries), default=0)),
        secret=True,
    ),
    Track("speedrun", "secret", ((1, S),), speedrun, secret=True),
    Track("the_answer", "secret", ((1, G),), the_answer, secret=True),
    Track("halloween", "secret", ((1, G),), on_days(10, range(31, 32), HORROR), secret=True),
    Track("valentine", "secret", ((1, G),), on_days(2, range(14, 15), ROMANCE), secret=True),
    Track("friday_13th", "secret", ((1, G),), friday_13th, secret=True),
    Track("media_mix", "secret", ((4, G),), media_mix, secret=True),
    Track("leap_day", "secret", ((1, P),), on_days(2, range(29, 30)), secret=True),
    Track("grand_finale", "secret", ((len(CORE_TYPES), M),), grand_finale, secret=True),
    # Easter eggs hidden in the app itself.
    Track("night_owl", "hidden", ((1, B),), ui_secret("night_owl"), secret=True),
    Track("mirror", "hidden", ((1, B),), ui_secret("mirror"), secret=True),
    Track("curious", "hidden", ((1, B),), ui_secret("curious"), secret=True),
    Track("fate", "hidden", ((1, S),), ui_secret("fate"), secret=True),
    Track("vault_cracker", "hidden", ((1, S),), ui_secret("vault_cracker"), secret=True),
    Track("easter_egg", "hidden", ((1, G),), ui_secret("easter_egg"), secret=True),
    Track("konami", "hidden", ((1, G),), ui_secret("konami"), secret=True),
    Track("leet", "hidden", ((1, P),), ui_secret("leet"), secret=True),
    Track("afk", "hidden", ((1, P),), ui_secret("afk"), secret=True),
    Track("vault_whisperer", "hidden", ((1, M),), ui_secret("vault_whisperer"), secret=True),
)


def secret_rarity(secret_id: str) -> str:
    """Rarity of a single-tier secret track."""
    return next(track.tiers[0][1] for track in TRACKS if track.id == secret_id)


YEAR_FINISHED_TIERS = ((12, B), (26, S), (52, G), (100, P), (200, M))
YEAR_DAYS_TIERS = ((30, B), (100, S), (200, G), (300, P), (365, M))
