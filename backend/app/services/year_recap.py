"""Pure helpers for the yearly recap: activity days, monthly/weekday counts, streaks, top lists."""

import re
from collections import Counter
from datetime import date, datetime, timedelta, timezone

from app import models, schemas
from app.enums import MediaType
from app.services.achievements.xp import RARITY_POINTS
from app.services.profile_stats import FINISHED_STATUSES, ReadingPace, finished_counts, reading_minutes

GAME_TYPES = {MediaType.GAME.value, MediaType.DLC.value}
SCREEN_TYPES = {MediaType.MOVIE.value, MediaType.SERIES.value, MediaType.ANIME.value}
TOP_LIMIT = 5
COVER_LIMIT = 48  # Covers on the intro wall.
# Per-day minutes and episodes are only tracked since Dec 2026; earlier years would be distorted.
PER_DAY_FROM_YEAR = 2027
SHOW_TYPES = {MediaType.SERIES.value, MediaType.ANIME.value}
# A year's recap unlocks at midnight on 1 January of the next year, German time
# (always CET = UTC+1 on 1 January, no daylight saving).
REVEAL_TZ = timezone(timedelta(hours=1))
# Same rules as the frontend's isMatchableExternalId and season id handling.
MATCHABLE_ID = re.compile(r"^(igdb|tmdb|openlibrary)_")
SEASON_ID = re.compile(r"^(tmdb_tv_\d+)_s\d+$")
YEAR_PATTERN = re.compile(r"\b(\d{4})\b")


def reveal_today(now: datetime | None = None) -> date:
    """Today's date in the reveal time zone."""
    return (now or datetime.now(timezone.utc)).astimezone(REVEAL_TZ).date()


def is_revealed(year: int, today: date) -> bool:
    """A year's recap is shown only once that year is over."""
    return year < today.year


def available_years(entries: list[models.MediaEntry], today: date) -> list[int]:
    """Finished years with activity, plus last year so there is always one, newest first."""
    years = {year for year in activity_years(entries) if is_revealed(year, today)}
    return sorted(years | {today.year - 1}, reverse=True)


def to_day(value: datetime) -> date:
    """Calendar day of a stored datetime. Dates are stored as UTC midnight."""
    if value.tzinfo is None:
        return value.date()
    return value.astimezone(timezone.utc).date()


def activity_days(entry: models.MediaEntry, year: int) -> set[date]:
    """Journal days plus start and finish day of an entry that fall in the year."""
    days = set(entry.played_dates or [])
    days.update(to_day(dt) for dt in (entry.started_at, entry.finished_at) if dt is not None)
    return {day for day in days if day.year == year}


def display_title(entry: models.MediaEntry) -> str:
    """Title with the season name (Show: Season), like the frontend's mediaDisplayTitle."""
    season = None if entry.hide_season_name else entry.season_name
    if not season:
        return entry.title
    return f"{entry.title}: {season}" if entry.title.strip() else season


def activity_years(entries: list[models.MediaEntry]) -> set[int]:
    """Every year in which at least one entry has a journal, start or finish day."""
    years: set[int] = set()
    for entry in entries:
        years.update(day.year for day in entry.played_dates or [])
        years.update(to_day(dt).year for dt in (entry.started_at, entry.finished_at) if dt is not None)
    return years


def finish_day(entry: models.MediaEntry, year: int) -> date | None:
    """Finish day of a finished entry, if it falls in the year."""
    if entry.status not in FINISHED_STATUSES or entry.finished_at is None:
        return None
    day = to_day(entry.finished_at)
    return day if day.year == year else None


def months_elapsed(year: int, today: date) -> int:
    """Months of the year that have started by today: 12 for past years, 0 for future ones."""
    if year < today.year:
        return 12
    if year > today.year:
        return 0
    return today.month


def longest_streak(days: set[date]) -> schemas.RecapStreak | None:
    """Longest run of consecutive days. Ties go to the earliest run."""
    best: schemas.RecapStreak | None = None
    for day in sorted(days):
        if day - timedelta(days=1) in days:
            continue  # not the start of a run
        end = day
        while end + timedelta(days=1) in days:
            end += timedelta(days=1)
        length = (end - day).days + 1
        if best is None or length > best.days:
            best = schemas.RecapStreak(days=length, start=day, end=end)
    return best


def top_counts(values: list[str], limit: int = TOP_LIMIT) -> list[schemas.RecapCount]:
    """Most common non-empty values, most frequent first, ties alphabetical."""
    counts = Counter(value.strip() for value in values if value and value.strip())
    ranked = sorted(counts.items(), key=lambda pair: (-pair[1], pair[0].lower()))
    return [schemas.RecapCount(name=name, count=count) for name, count in ranked[:limit]]


def _group(label: str, values: list[str]) -> schemas.RecapCountGroup | None:
    items = top_counts(values)
    return schemas.RecapCountGroup(label=label, items=items) if items else None


def genre_groups(entries: list[models.MediaEntry]) -> list[schemas.RecapCountGroup]:
    """Top genres for games, screen media and books. Each title counts once per genre."""
    groups = [
        _group("Games", [g for e in entries if e.media_type in GAME_TYPES for g in e.genres or []]),
        _group(
            "Movies & TV",
            [g for e in entries if e.media_type in SCREEN_TYPES for g in e.genres or []],
        ),
        _group(
            "Books",
            [g for e in entries if e.media_type == MediaType.BOOK.value for g in e.genres or []],
        ),
    ]
    return [group for group in groups if group is not None]


def creator_groups(entries: list[models.MediaEntry]) -> list[schemas.RecapCountGroup]:
    """Top studios, directors, creators and authors, plus the platforms played on."""
    groups = [
        _group("Studios", [d for e in entries if e.media_type in GAME_TYPES for d in e.developers or []]),
        _group(
            "Directors",
            [d for e in entries if e.media_type == MediaType.MOVIE.value for d in e.directors or []],
        ),
        _group(
            "Creators",
            [c for e in entries if e.media_type in SCREEN_TYPES for c in e.creators or []],
        ),
        _group("Authors", [a for e in entries if e.media_type == MediaType.BOOK.value for a in e.authors or []]),
        _group("Platforms", [e.platform_played_on for e in entries if e.media_type in GAME_TYPES]),
    ]
    return [group for group in groups if group is not None]


def movie_watches(entry: models.MediaEntry, year: int) -> int:
    """How often a movie was watched in the year: journal days, or 1 for a finish without any."""
    journal = sum(1 for day in entry.played_dates or [] if day.year == year)
    if journal:
        return journal
    return 1 if finish_day(entry, year) is not None else 0


def release_year(entry: models.MediaEntry) -> int | None:
    """Release year from release_date, else the first plausible year in Open Library's free text."""
    if entry.release_date is not None:
        return to_day(entry.release_date).year
    for match in YEAR_PATTERN.finditer(entry.first_publish_date or ""):
        value = int(match.group(1))
        if 1000 <= value <= 2100:
            return value
    return None


def release_eras(entries: list[models.MediaEntry], year: int) -> schemas.RecapEras | None:
    """Release-year facts for the entries logged in the year; None if none has a known year."""
    dated = [(entry, value) for entry in entries if (value := release_year(entry)) is not None]
    if not dated:
        return None
    oldest, oldest_year = min(dated, key=lambda pair: (pair[1], pair[0].title.lower()))
    return schemas.RecapEras(
        dated_count=len(dated),
        new_count=sum(1 for _, value in dated if value >= year),
        average_year=round(sum(value for _, value in dated) / len(dated)),
        oldest=schemas.RecapOldest(entry=oldest, release_year=oldest_year),
        decades=top_counts([f"{value // 10 * 10}s" for _, value in dated]),
    )


def year_summary(entries: list[models.MediaEntry], year: int) -> schemas.RecapComparison | None:
    """Headline numbers of a year, for the comparison slide; None without any activity."""
    logs_by_day: Counter[date] = Counter()
    active = 0
    for entry in entries:
        days = activity_days(entry, year)
        if days:
            active += 1
            logs_by_day.update(days)
    if not active:
        return None
    return schemas.RecapComparison(
        year=year,
        active_total=active,
        finished_total=finished_counts(entries, year=year).total,
        logged_days=len(logs_by_day),
        total_logs=sum(logs_by_day.values()),
    )


def title_key(external_id: str | None) -> str | None:
    """Id that matches the same title across users: None for manual ids, seasons fold into the show."""
    value = (external_id or "").strip()
    if not MATCHABLE_ID.match(value):
        return None
    return SEASON_ID.sub(r"\1", value)


def shared_with_friends(
    entries: list[models.MediaEntry],
    friend_entries: dict[str, list[models.MediaEntry]],
    year: int,
) -> list[schemas.RecapFriend]:
    """Every friend who logged the same titles in the year, most shared first, with all shared titles.

    Only IGDB/TMDB/Open Library ids match (manual ids are free text), and every season of
    a show counts as the same title.
    """
    # Per title, the user's entry with the most days.
    own: dict[str, tuple[models.MediaEntry, int]] = {}
    for entry in entries:
        key = title_key(entry.external_id)
        days = len(activity_days(entry, year))
        if key and days and days > own.get(key, (None, 0))[1]:
            own[key] = (entry, days)

    friends = []
    for username, items in friend_entries.items():
        keys = {title_key(item.external_id) for item in items if activity_days(item, year)}
        ids = keys & own.keys()
        shared = sorted((own[i] for i in ids), key=lambda pair: (-pair[1], pair[0].title.lower()))
        if shared:
            friends.append(
                schemas.RecapFriend(
                    username=username,
                    shared_count=len(shared),
                    titles=[entry for entry, _ in shared],
                )
            )
    friends.sort(key=lambda friend: (-friend.shared_count, friend.username.lower()))
    return friends


def year_covers(active: list[tuple[models.MediaEntry, set[date]]], limit: int = COVER_LIMIT) -> list[str]:
    """Unique cover URLs of the active entries, most logged first (ties by title)."""
    covers: list[str] = []
    for entry, _ in sorted(active, key=lambda pair: (-len(pair[1]), pair[0].title.lower())):
        if entry.poster_path and entry.poster_path not in covers:
            covers.append(entry.poster_path)
            if len(covers) == limit:
                break
    return covers


DayValues = list[tuple[models.MediaEntry, dict[date, int]]]


def day_values(values: object, year: int | None = None) -> dict[date, int]:
    """Per-day journal values ("YYYY-MM-DD" -> amount), of one year or all; bad keys and non-positive values are skipped."""
    result: dict[date, int] = {}
    if not isinstance(values, dict):
        return result
    for key, amount in values.items():
        try:
            day = date.fromisoformat(str(key))
        except ValueError:
            continue
        if isinstance(amount, bool) or not isinstance(amount, (int, float)):
            continue
        if (year is None or day.year == year) and int(amount) > 0:
            result[day] = int(amount)
    return result


def record_day(per_day: DayValues) -> schemas.RecapRecordDay | None:
    """The day with the highest sum across entries. Ties go to the earliest day."""
    totals: Counter[date] = Counter()
    for _, values in per_day:
        totals.update(values)
    if not totals:
        return None
    day = min(totals, key=lambda d: (-totals[d], d))
    on_day = sorted(
        ((entry, values[day]) for entry, values in per_day if day in values),
        key=lambda pair: (-pair[1], display_title(pair[0]).lower()),
    )
    return schemas.RecapRecordDay(
        date=day, amount=totals[day], titles=[display_title(entry) for entry, _ in on_day[:TOP_LIMIT]]
    )


def gaming_year(per_day: DayValues, year: int) -> schemas.RecapGaming | None:
    """Year playtime: per-day minutes, or the stored playtime of a game finished without any."""
    play_days: set[date] = set()
    minutes_by_entry: list[tuple[models.MediaEntry, int]] = []
    contributing_days = 0
    for entry, values in per_day:
        days = activity_days(entry, year)
        play_days |= days
        if values:
            minutes = sum(values.values())
            contributing_days += len(values)
        else:
            minutes = (entry.playtime or 0) if finish_day(entry, year) is not None else 0
            if minutes > 0:
                contributing_days += max(len(days), 1)
        if minutes > 0:
            minutes_by_entry.append((entry, minutes))
    total = sum(minutes for _, minutes in minutes_by_entry)
    if not total:
        return None
    minutes_by_entry.sort(key=lambda pair: (-pair[1], pair[0].title.lower()))
    return schemas.RecapGaming(
        minutes=total,
        play_days=len(play_days),
        average_minutes_per_day=round(total / contributing_days) if contributing_days else 0,
        top=[
            schemas.RecapGameTime(entry=entry, minutes=minutes)
            for entry, minutes in minutes_by_entry[:TOP_LIMIT]
        ],
    )


def watching_year(per_day: DayValues) -> schemas.RecapWatching | None:
    """Episodes watched in the year, from the per-day values of series and anime."""
    ranked = sorted(
        ((entry, sum(values.values())) for entry, values in per_day if values),
        key=lambda pair: (-pair[1], pair[0].title.lower()),
    )
    if not ranked:
        return None
    episodes = sum(count for _, count in ranked)
    watch_days = len({day for _, values in per_day for day in values})
    return schemas.RecapWatching(
        episodes=episodes,
        watch_days=watch_days,
        average_episodes_per_day=round(episodes / watch_days, 1),
        top=[schemas.RecapShowEpisodes(entry=entry, episodes=count) for entry, count in ranked[:TOP_LIMIT]],
    )


def finish_tempo(entries: list[models.MediaEntry], year: int) -> schemas.RecapTempo | None:
    """Quickest and slowest finish of the year, start to finish day; movies are a single sitting.

    Ties go to the later finish, then the title. None without two different entries.
    """
    spans = []
    for entry in entries:
        end = finish_day(entry, year)
        if end is None or entry.started_at is None or entry.media_type == MediaType.MOVIE.value:
            continue
        start = to_day(entry.started_at)
        if start <= end:
            spans.append(schemas.RecapSpan(entry=entry, days=(end - start).days + 1, start=start, end=end))
    if len(spans) < 2:
        return None
    fastest = min(spans, key=lambda s: (s.days, -s.end.toordinal(), s.entry.title.lower()))
    longest = min(spans, key=lambda s: (-s.days, -s.end.toordinal(), s.entry.title.lower()))
    if fastest is longest:  # Every span is equally long.
        return None
    return schemas.RecapTempo(fastest=fastest, longest=longest)


def year_achievements(
    achievements: list[schemas.Achievement], year: int, limit: int = 3
) -> schemas.RecapAchievements | None:
    """Tiers unlocked in the year, with the rarest ones (then latest unlock, then id) first."""
    tiers = [
        schemas.RecapAchievementTier(
            id=a.id, kind=a.kind, category=a.category, year=a.year, tier=index,
            threshold=tier.threshold, rarity=tier.rarity, unlocked_at=tier.unlocked_at,
        )
        for a in achievements
        for index, tier in enumerate(a.tiers)
        if tier.unlocked and tier.unlocked_at is not None and tier.unlocked_at.year == year
    ]
    if not tiers:
        return None
    tiers.sort(key=lambda t: (-RARITY_POINTS[t.rarity], -t.unlocked_at.toordinal(), t.id))
    return schemas.RecapAchievements(
        count=len(tiers), rarity_counts=Counter(t.rarity for t in tiers), rarest=tiers[:limit]
    )


def build_recap(
    entries: list[models.MediaEntry],
    year: int,
    today: date,
    friend_entries: dict[str, list[models.MediaEntry]] | None = None,
    achievements: list[schemas.Achievement] | None = None,
    pace: ReadingPace = ReadingPace(),
) -> schemas.YearRecapResponse:
    """Everything the recap slides show for one user's year.

    friend_entries (username -> entries) feeds the friends slide; leave it out in friend view.
    achievements are the user's evaluated tracks; the caller drops what the viewer may not see.
    """
    days_by_entry = [(entry, activity_days(entry, year)) for entry in entries]
    active = [(entry, days) for entry, days in days_by_entry if days]
    active_entries = [entry for entry, _ in active]

    # One "log" = one entry active on one day.
    logs_by_day: Counter[date] = Counter()
    titles_by_day: dict[date, list[str]] = {}
    for entry, days in active:
        for day in days:
            logs_by_day[day] += 1
            titles_by_day.setdefault(day, []).append(display_title(entry))

    finished = finished_counts(entries, year=year)
    finished_by_month = Counter(
        day.month for entry in entries if (day := finish_day(entry, year)) is not None
    )
    logs_by_month: Counter[int] = Counter()
    entries_by_month: dict[int, set[int]] = {}
    for entry, days in active:
        for day in days:
            logs_by_month[day.month] += 1
            entries_by_month.setdefault(day.month, set()).add(entry.id)
    months = [
        schemas.RecapMonth(
            month=month,
            logs=logs_by_month.get(month, 0),
            entries=len(entries_by_month.get(month, set())),
            finished=finished_by_month.get(month, 0),
        )
        for month in range(1, 13)
    ]
    busiest_month = max(months, key=lambda m: (m.logs, -m.month)) if logs_by_day else None

    weekdays = [0] * 7
    for day, count in logs_by_day.items():
        weekdays[day.weekday()] += count

    busiest_day = None
    if logs_by_day:
        day, count = max(logs_by_day.items(), key=lambda pair: (pair[1], -pair[0].toordinal()))
        busiest_day = schemas.RecapBusiestDay(
            date=day, logs=count, titles=sorted(titles_by_day[day], key=str.lower)[:TOP_LIMIT]
        )

    elapsed = months_elapsed(year, today)
    active_by_type = Counter(entry.media_type for entry in active_entries)

    rated = [
        entry
        for entry in entries
        if finish_day(entry, year) is not None and entry.rating
    ]
    rated.sort(key=lambda e: (-e.rating, -to_day(e.finished_at).toordinal(), e.title.lower()))
    average_rating = (
        round(sum(entry.rating for entry in rated) / len(rated), 2) if rated else None
    )

    most_logged = sorted(active, key=lambda pair: (-len(pair[1]), pair[0].title.lower()))
    first_log = min(active, key=lambda pair: (min(pair[1]), pair[0].id), default=None)
    last_log = max(active, key=lambda pair: (max(pair[1]), pair[0].id), default=None)

    rewatch_days = sum(
        1 for entry in entries for day in entry.rewatch_dates or [] if day.year == year
    )
    # Playtime is a lifetime total, so it only counts in the year the game was finished.
    playtime = sum(
        entry.playtime or 0
        for entry in entries
        if entry.media_type in GAME_TYPES and finish_day(entry, year) is not None
    )
    gaming = watching = longest_play_day = biggest_episode_day = None
    if year >= PER_DAY_FROM_YEAR:
        game_days = [
            (entry, day_values(entry.played_minutes, year)) for entry in entries if entry.media_type in GAME_TYPES
        ]
        show_days = [
            (entry, day_values(entry.watched_episodes, year)) for entry in entries if entry.media_type in SHOW_TYPES
        ]
        gaming = gaming_year(game_days, year)
        watching = watching_year(show_days)
        longest_play_day = record_day(game_days)
        biggest_episode_day = record_day(show_days)
        playtime = gaming.minutes if gaming else 0
    movie_minutes = sum(
        (entry.runtime or 0) * movie_watches(entry, year)
        for entry in active_entries
        if entry.media_type == MediaType.MOVIE.value
    )
    # Like playtime: a show's (or season's) total runtime counts in the year it was finished.
    show_minutes: Counter[str] = Counter()
    for entry in entries:
        if entry.media_type in (MediaType.SERIES.value, MediaType.ANIME.value) and finish_day(entry, year) is not None:
            show_minutes[entry.media_type] += entry.total_runtime or 0
    book_minutes = sum(
        reading_minutes(entry, pace)
        for entry in entries
        if entry.media_type == MediaType.BOOK.value and finish_day(entry, year) is not None
    )

    return schemas.YearRecapResponse(
        year=year,
        available_years=available_years(entries, today),
        active_total=len(active_entries),
        active_by_type=schemas.FinishedCounts(
            total=len(active_entries),
            game=active_by_type.get(MediaType.GAME.value, 0),
            dlc=active_by_type.get(MediaType.DLC.value, 0),
            movie=active_by_type.get(MediaType.MOVIE.value, 0),
            series=active_by_type.get(MediaType.SERIES.value, 0),
            anime=active_by_type.get(MediaType.ANIME.value, 0),
            book=active_by_type.get(MediaType.BOOK.value, 0),
        ),
        finished=finished,
        started_count=sum(
            1
            for entry in entries
            if entry.started_at is not None and to_day(entry.started_at).year == year
        ),
        logged_days=len(logs_by_day),
        total_logs=sum(logs_by_day.values()),
        months=months,
        busiest_month=busiest_month.month if busiest_month else None,
        months_elapsed=elapsed,
        average_finished_per_month=round(finished.total / elapsed, 2) if elapsed else 0,
        average_active_per_month=(
            round(sum(m.entries for m in months[:elapsed]) / elapsed, 2) if elapsed else 0
        ),
        weekdays=weekdays,
        busiest_day=busiest_day,
        longest_streak=longest_streak(set(logs_by_day)),
        genres=genre_groups(active_entries),
        creators=creator_groups(active_entries),
        average_rating=average_rating,
        rated_count=len(rated),
        top_rated=rated[:TOP_LIMIT],
        most_logged=[
            schemas.RecapHighlight(entry=entry, days=len(days))
            for entry, days in most_logged[:TOP_LIMIT]
        ],
        first_log=(
            schemas.RecapMoment(entry=first_log[0], date=min(first_log[1])) if first_log else None
        ),
        last_log=(
            schemas.RecapMoment(entry=last_log[0], date=max(last_log[1])) if last_log else None
        ),
        rewatch_days=rewatch_days,
        playtime_minutes=playtime,
        movie_minutes=movie_minutes,
        series_minutes=show_minutes[MediaType.SERIES.value],
        anime_minutes=show_minutes[MediaType.ANIME.value],
        book_minutes=book_minutes,
        previous_year=year_summary(entries, year - 1),
        eras=release_eras(active_entries, year),
        friends=shared_with_friends(entries, friend_entries or {}, year),
        covers=year_covers(active),
        gaming=gaming,
        watching=watching,
        longest_play_day=longest_play_day,
        biggest_episode_day=biggest_episode_day,
        tempo=finish_tempo(entries, year),
        achievements=year_achievements(achievements or [], year),
    )
