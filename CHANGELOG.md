# Changelog

All notable changes to MediaVault. Each version lists the features it added.
New changes collect under **Unreleased** until a new version is named.

## [1.0.1] - 2026-11-29

### Media details and lookups
- Edit mode for the Details tab (pencil icon): edit every detail by hand, with dropdowns that
  suggest values from your library (e.g. genres), date pickers and number fields.

### Fixed
- Cover details: entering a TMDB id for movies, series or anime now loads cover and details
  on Apply (including a season via `tmdb_tv_<id>_s<n>`), like IGDB ids for games.

## [1.0] - 2026-11-29

First complete version.

### Library
- Track six media types: games, DLC, movies, series, anime and books.
- Statuses per type: Playing/Watching/Reading, Finished/Played/Watched/Read, Shelved, Dropped,
  Backlog, Wishlist and Watchlist.
- Log series and anime per season, with an option to hide the season name.
- Ratings from 1 to 10 (0 = unrated), favorites, personal notes, start/finish dates,
  rewatches with a rewatch counter, platform played on and game playtime.
- Sorting by title, status, start/finish date, month, year, rating or last played; the
  library is grouped into collapsible sections to match.
- Filters for media type, status, rating and favorites, plus fuzzy title search.
- Five card sizes.
- Random pick from your library.

### Media details and lookups
- Media modal with Overview, Details, Journal, Notes and Friends tabs.
- Title search with automatic covers and details:
  - IGDB for games and DLC (developers, franchises, genres, platforms and more)
  - TMDB for movies, series and anime, including season selection
  - Open Library for books
- Edit cover URL and external ID by clicking the cover.
- Library check: scans the library for missing details and fills them in after review.

### Journal
- Log the days you played, watched or read something.
- Calendar journal page with every entry of a day, a popover when a day has more than
  three entries, and a year selector.

### Lists
- Custom lists with a name and description.
- Add titles and reorder them by drag and drop.

### Profile and stats
- Profile page with finished counts (total and this year), rating distribution chart
  (click a rating to see its titles), status counts and an unrated counter.
- Highlights: join date, active days, current and longest streak, playtime and time spent.
- Favorites showcase: five slots overall and per media type, with custom covers.
- Recent activity on the profile and a full activity page.
- Avatar upload (S3-compatible storage).
- Animated profile backgrounds and matching avatar frames: Forest, Aurora, City and Ocean.
- Hide individual profile sections.

### Achievements and leveling
- Achievement tracks with Bronze, Silver, Gold, Platinum and Mythic tiers in seven
  categories: collection, completion, time, dedication, critic, explorer and seasons.
- Endless tracks that award bonus stars past their last tier.
- Yearly season challenges that reset every year.
- Secret achievements from your library and hidden easter eggs in the app itself.
- XP from finished titles (+10), journal days (+5), unlocked tiers (+20 to +500)
  and bonus stars (+250).
- Collector level with ranks and medallion metals; each level costs 40 XP more than the one before.
- Achievements page with level overview, highlights, category navigation, filters, sorting,
  search and collapsible categories.

### Year in review
- Animated yearly recap with slides for totals, habits, top genres and creators, covers,
  fun comparisons and friends.
- Downloadable recap card; a year's recap unlocks on 1 January of the next year.

### Friends
- Add friends by username.
- Friend view: browse a friend's profile, library, lists and achievements
  (their unfound secrets stay hidden).
- See which friends logged the same title in the media modal.

### Steam sync
- Connect a Steam account and sync game playtime.
- Review changes before applying them; ignore games you don't want synced.
- Settings for automatic sync, review before applying, status updates, adopting Steam's
  total playtime, adding new games (off, new only, all), journal days (off, new only, all)
  and minimum playtime.

### Settings
- Account: change username and password.
- Appearance: primary color and language (English and German).
- Library defaults: sort order, card size and media type.
- Profile: background, avatar frame and visible sections.

### Accounts and security
- Sign-up and login with bcrypt-hashed passwords and JWT login tokens.
- Every user only sees and changes their own data.

### Operations
- Versioned database migrations with Alembic, run on demand.
- Nightly encrypted database backups with an automatic restore test.
