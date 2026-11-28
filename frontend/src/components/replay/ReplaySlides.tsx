'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Box, Button, Typography } from '@mui/material';
import { StarRating } from '@/components/common/StarRating';
import { ReplayIcon, TYPE_FILTER_ICONS } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { mediaDisplayTitle, type MediaItem, type TypeFilter } from '@/types/media';
import type { FinishedCounts, ReplayCountGroup, YearReplay } from '@/types/profile';

const FALLBACK_POSTER = 'https://via.placeholder.com/300x450?text=No+Cover';
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Media types in display order, with the FinishedCounts key, labels and filter icon.
const TYPE_ROWS: {
  key: keyof Omit<FinishedCounts, 'total'>;
  label: string;
  verb: string;
  icon: TypeFilter;
}[] = [
  { key: 'game', label: 'Games', verb: 'played', icon: 'Game/DLC' },
  { key: 'dlc', label: 'DLC', verb: 'played', icon: 'Game/DLC' },
  { key: 'movie', label: 'Movies', verb: 'watched', icon: 'Movie' },
  { key: 'series', label: 'Series', verb: 'watched', icon: 'Series' },
  { key: 'anime', label: 'Anime', verb: 'watched', icon: 'Anime' },
  { key: 'book', label: 'Books', verb: 'read', icon: 'Book' },
];

export interface ReplaySlide {
  id: string;
  label: string;
  content: ReactNode;
}

// "March 4" for a YYYY-MM-DD day; UTC so the day never shifts with the browser's time zone.
function formatDay(value: string): string {
  return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatHours(minutes: number): string {
  const hours = minutes / 60;
  return hours >= 10 ? Math.round(hours).toLocaleString() : hours.toFixed(1);
}

function plural(count: number, word: string, many = `${word}s`): string {
  return `${count.toLocaleString()} ${count === 1 ? word : many}`;
}

// ---------------------------------------------------------------- Building blocks

function SlideHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: ReactNode; subtitle?: ReactNode }) {
  return (
    <Box sx={{ textAlign: 'center', mb: { xs: 3, md: 4 } }}>
      <Typography
        variant="overline"
        sx={{ color: palette.primary, fontWeight: 700, letterSpacing: 2, lineHeight: 1.5 }}
      >
        {eyebrow}
      </Typography>
      <Typography
        variant="h4"
        component="h2"
        sx={{ fontWeight: 800, lineHeight: 1.15, fontSize: { xs: '1.6rem', md: '2.2rem' } }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

function Highlight({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ color: palette.primary }}>
      {children}
    </Box>
  );
}

function BigStat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <Box sx={{ textAlign: 'center', minWidth: 120 }}>
      <Typography
        component="p"
        sx={{
          fontWeight: 800,
          color: palette.primary,
          lineHeight: 1,
          fontSize: { xs: '2.6rem', md: '3.6rem' },
        }}
      >
        {value}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.75 }}>
        {label}
      </Typography>
    </Box>
  );
}

function StatRow({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: { xs: 3, md: 6 },
      }}
    >
      {children}
    </Box>
  );
}

// Card with a small caption, used for the secondary facts under a chart.
function FactCard({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <Box
      sx={{
        flex: '1 1 12rem',
        minWidth: 0,
        px: 2,
        py: 1.5,
        borderRadius: 2,
        border: `1px solid ${palette.borderSubtle}`,
        backgroundColor: 'rgba(0,0,0,0.25)',
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.25 }}>
        {caption}
      </Typography>
      <Typography sx={{ fontWeight: 700 }}>{children}</Typography>
    </Box>
  );
}

// Vertical bars with labels; the highest bar is drawn in the primary color.
function ColumnChart({ bars }: { bars: { label: string; value: number; title: string }[] }) {
  const max = Math.max(0, ...bars.map((bar) => bar.value));
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: { xs: 0.5, sm: 1 }, height: 180, width: '100%' }}>
      {bars.map((bar) => {
        const top = max > 0 && bar.value === max;
        return (
          <Box
            key={bar.label}
            title={bar.title}
            sx={{
              flex: 1,
              minWidth: 0,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 0.5,
            }}
          >
            <Typography variant="caption" sx={{ color: top ? palette.primary : 'text.secondary', fontWeight: 600 }}>
              {bar.value > 0 ? bar.value : ''}
            </Typography>
            <Box
              sx={{
                width: '100%',
                maxWidth: 36,
                height: `${max === 0 ? 0 : (bar.value / max) * 100}%`,
                minHeight: 3,
                borderRadius: '4px 4px 1px 1px',
                backgroundColor: top ? palette.primary : bar.value > 0 ? 'rgba(255,255,255,0.28)' : palette.borderMuted,
                transition: 'height 0.4s ease',
              }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2 }}>
              {bar.label}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}

// Ranked top list with horizontal bars, one per name.
function RankList({ group }: { group: ReplayCountGroup }) {
  const max = Math.max(1, ...group.items.map((item) => item.count));
  return (
    <Box sx={{ flex: '1 1 15rem', minWidth: 0, maxWidth: 360 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.25, color: palette.primary }}>
        {group.label}
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {group.items.map((item, index) => (
          <Box key={item.name}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.4 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: index === 0 ? 700 : 500 }}>
                {index + 1}. {item.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {item.count}
              </Typography>
            </Box>
            <Box sx={{ height: 6, borderRadius: 3, backgroundColor: palette.borderSubtle, overflow: 'hidden' }}>
              <Box
                sx={{
                  width: `${(item.count / max) * 100}%`,
                  height: '100%',
                  borderRadius: 3,
                  backgroundColor: index === 0 ? palette.primary : 'rgba(255,255,255,0.35)',
                }}
              />
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function GroupColumns({ groups }: { groups: ReplayCountGroup[] }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 3, md: 5 }, width: '100%' }}>
      {groups.map((group) => (
        <RankList key={group.label} group={group} />
      ))}
    </Box>
  );
}

// Row of posters; each opens the entry in the media modal.
function PosterRow({
  items,
  onOpen,
}: {
  items: { entry: MediaItem; caption: ReactNode }[];
  onOpen: (item: MediaItem) => void;
}) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 1.5, md: 2.5 } }}>
      {items.map(({ entry, caption }, index) => {
        const title = mediaDisplayTitle(entry);
        return (
          <Box
            key={entry.id}
            component="button"
            type="button"
            onClick={() => onOpen(entry)}
            aria-label={`Open ${title}`}
            sx={{
              width: { xs: 110, md: index === 0 ? 160 : 136 },
              p: 0,
              border: 'none',
              background: 'none',
              color: 'inherit',
              font: 'inherit',
              cursor: 'pointer',
              textAlign: 'center',
              transition: 'transform 0.2s ease',
              '&:hover': { transform: 'translateY(-4px)' },
            }}
          >
            <Box
              sx={{
                aspectRatio: '2 / 3',
                borderRadius: 1.5,
                overflow: 'hidden',
                border: `1px solid ${index === 0 ? palette.primary : palette.border}`,
                boxShadow: '0 8px 18px rgba(0,0,0,0.35)',
                backgroundColor: palette.paper,
              }}
            >
              <Box
                component="img"
                src={entry.poster_path || FALLBACK_POSTER}
                alt={title}
                draggable={false}
                sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </Box>
            <Typography variant="body2" noWrap sx={{ mt: 1, fontWeight: 600 }}>
              {title}
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'center', color: 'text.secondary', fontSize: '0.8rem' }}>
              {caption}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

// ---------------------------------------------------------------- Slides

// Slides for one replay. Slides without data are left out; an empty year gets a single slide.
export function buildReplaySlides(
  replay: YearReplay,
  name: string,
  actions: { onOpen: (item: MediaItem) => void; onRestart: () => void },
): ReplaySlide[] {
  const { year } = replay;
  const slides: ReplaySlide[] = [];

  if (replay.active_total === 0) {
    return [
      {
        id: 'empty',
        label: 'Nothing yet',
        content: (
          <SlideHeading
            eyebrow={`${year} in review`}
            title="Nothing logged yet"
            subtitle={`Add journal days, start or finish dates to entries and your ${year} replay fills up.`}
          />
        ),
      },
    ];
  }

  slides.push({
    id: 'intro',
    label: 'Intro',
    content: (
      <>
        <SlideHeading
          eyebrow="Year in review"
          title={
            <>
              {name ? `${name}'s ` : 'Your '}
              <Highlight>{year}</Highlight>
            </>
          }
          subtitle="A look back at everything you played, watched and read."
        />
        <StatRow>
          <BigStat value={replay.active_total} label="titles logged" />
          <BigStat value={replay.finished.total} label="finished" />
          <BigStat value={replay.logged_days} label="active days" />
        </StatRow>
      </>
    ),
  });

  const typeRows = TYPE_ROWS.filter(
    ({ key }) => replay.active_by_type[key] > 0 || replay.finished[key] > 0,
  );
  const topType = [...typeRows].sort(
    (a, b) => replay.active_by_type[b.key] - replay.active_by_type[a.key],
  )[0];
  slides.push({
    id: 'types',
    label: 'Media types',
    content: (
      <>
        <SlideHeading
          eyebrow="What filled your year"
          title={
            <>
              Mostly <Highlight>{topType.label.toLowerCase()}</Highlight>
            </>
          }
          subtitle={`${plural(replay.active_by_type[topType.key], 'title')} ${topType.verb}, ${plural(replay.started_count, 'title')} started this year.`}
        />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2 }}>
          {typeRows.map(({ key, label, icon }) => {
            const Icon = TYPE_FILTER_ICONS[icon];
            return (
              <Box
                key={key}
                sx={{
                  width: 150,
                  px: 2,
                  py: 2.25,
                  borderRadius: 2,
                  textAlign: 'center',
                  border: `1px solid ${key === topType.key ? palette.primary : palette.borderSubtle}`,
                  backgroundColor: 'rgba(0,0,0,0.25)',
                }}
              >
                <Icon sx={{ color: palette.primary, fontSize: 30, mb: 0.5 }} />
                <Typography sx={{ fontWeight: 800, fontSize: '2rem', lineHeight: 1.1 }}>
                  {replay.finished[key]}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {label} finished
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {replay.active_by_type[key]} logged
                </Typography>
              </Box>
            );
          })}
        </Box>
      </>
    ),
  });

  if (replay.busiest_month != null) {
    const busiest = replay.months[replay.busiest_month - 1];
    slides.push({
      id: 'months',
      label: 'Months',
      content: (
        <>
          <SlideHeading
            eyebrow="Month by month"
            title={
              <>
                <Highlight>{MONTH_NAMES[busiest.month - 1]}</Highlight> was your busiest month
              </>
            }
            subtitle={`${plural(busiest.entries, 'title')} on ${plural(busiest.logs, 'log')} that month.`}
          />
          <ColumnChart
            bars={replay.months.map((month) => ({
              label: MONTH_NAMES[month.month - 1].slice(0, 3),
              value: month.logs,
              title: `${MONTH_NAMES[month.month - 1]}: ${plural(month.logs, 'log')}, ${month.finished} finished`,
            }))}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 3, width: '100%' }}>
            <FactCard caption="Finished per month (avg.)">
              {replay.average_finished_per_month.toFixed(1)}
            </FactCard>
            <FactCard caption="Titles active per month (avg.)">
              {replay.average_active_per_month.toFixed(1)}
            </FactCard>
            <FactCard caption="Logs in total">{replay.total_logs.toLocaleString()}</FactCard>
          </Box>
        </>
      ),
    });
  }

  if (replay.busiest_day) {
    const day = replay.busiest_day;
    const topWeekday = replay.weekdays.indexOf(Math.max(...replay.weekdays));
    const streak = replay.longest_streak;
    slides.push({
      id: 'rhythm',
      label: 'Rhythm',
      content: (
        <>
          <SlideHeading
            eyebrow="Your rhythm"
            title={
              <>
                <Highlight>{WEEKDAY_NAMES[topWeekday]}s</Highlight> were your day
              </>
            }
            subtitle="Logs per weekday across the whole year."
          />
          <ColumnChart
            bars={replay.weekdays.map((value, index) => ({
              label: WEEKDAY_NAMES[index].slice(0, 3),
              value,
              title: `${WEEKDAY_NAMES[index]}: ${plural(value, 'log')}`,
            }))}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 3, width: '100%' }}>
            <FactCard caption={`Busiest day: ${formatDay(day.date)} (${plural(day.logs, 'title')})`}>
              {day.titles.join(', ')}
            </FactCard>
            {streak && (
              <FactCard caption="Longest streak">
                {plural(streak.days, 'day')}
                {streak.days > 1 && ` · ${formatDay(streak.start)} – ${formatDay(streak.end)}`}
              </FactCard>
            )}
          </Box>
        </>
      ),
    });
  }

  if (replay.genres.length > 0) {
    const lead = [...replay.genres].sort((a, b) => b.items[0].count - a.items[0].count)[0];
    slides.push({
      id: 'genres',
      label: 'Genres',
      content: (
        <>
          <SlideHeading
            eyebrow="Top genres"
            title={
              <>
                You couldn&apos;t get enough of <Highlight>{lead.items[0].name}</Highlight>
              </>
            }
            subtitle="Counted once per title you logged this year."
          />
          <GroupColumns groups={replay.genres} />
        </>
      ),
    });
  }

  if (replay.creators.length > 0) {
    slides.push({
      id: 'creators',
      label: 'Creators',
      content: (
        <>
          <SlideHeading
            eyebrow="Studios, people & platforms"
            title="The names behind your year"
          />
          <GroupColumns groups={replay.creators} />
        </>
      ),
    });
  }

  if (replay.playtime_minutes > 0 || replay.movie_minutes > 0 || replay.rewatch_days > 0) {
    slides.push({
      id: 'time',
      label: 'Time',
      content: (
        <>
          <SlideHeading
            eyebrow="Time well spent"
            title="Hours on the clock"
            subtitle="Playtime of the games finished this year and the runtime of every movie watch."
          />
          <StatRow>
            {replay.playtime_minutes > 0 && (
              <BigStat value={formatHours(replay.playtime_minutes)} label="hours in finished games" />
            )}
            {replay.movie_minutes > 0 && (
              <BigStat value={formatHours(replay.movie_minutes)} label="hours of movies" />
            )}
            {replay.rewatch_days > 0 && (
              <BigStat value={replay.rewatch_days} label="rewatches & replays" />
            )}
          </StatRow>
        </>
      ),
    });
  }

  if (replay.top_rated.length > 0 && replay.average_rating != null) {
    slides.push({
      id: 'ratings',
      label: 'Top rated',
      content: (
        <>
          <SlideHeading
            eyebrow="Best of the year"
            title={
              <>
                Your top rated in <Highlight>{year}</Highlight>
              </>
            }
            subtitle={`Average of ${(replay.average_rating / 2).toFixed(1)} stars over ${plural(replay.rated_count, 'rated finish', 'rated finishes')}.`}
          />
          <PosterRow
            items={replay.top_rated.map((entry) => ({
              entry,
              caption: <StarRating value={entry.rating} readOnly size="small" />,
            }))}
            onOpen={actions.onOpen}
          />
        </>
      ),
    });
  }

  // Only worth a slide when something was logged on more than one day.
  if (replay.most_logged.length > 0 && replay.most_logged[0].days > 1) {
    const lead = replay.most_logged[0];
    slides.push({
      id: 'most-logged',
      label: 'Most logged',
      content: (
        <>
          <SlideHeading
            eyebrow="Can't stop, won't stop"
            title={
              <>
                <Highlight>{mediaDisplayTitle(lead.entry)}</Highlight> kept you coming back
              </>
            }
            subtitle={`Logged on ${plural(lead.days, 'day')} this year.`}
          />
          <PosterRow
            items={replay.most_logged.map(({ entry, days }) => ({ entry, caption: plural(days, 'day') }))}
            onOpen={actions.onOpen}
          />
        </>
      ),
    });
  }

  slides.push({
    id: 'outro',
    label: 'Wrap-up',
    content: (
      <>
        <SlideHeading
          eyebrow="That's a wrap"
          title={
            <>
              What a <Highlight>{year}</Highlight>
            </>
          }
          subtitle={`${plural(replay.active_total, 'title')}, ${plural(replay.logged_days, 'active day')} and ${replay.finished.total} finished.`}
        />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, width: '100%', mb: 4 }}>
          {replay.first_log && (
            <FactCard caption={`First log · ${formatDay(replay.first_log.date)}`}>
              {mediaDisplayTitle(replay.first_log.entry)}
            </FactCard>
          )}
          {replay.last_log && (
            <FactCard caption={`Latest log · ${formatDay(replay.last_log.date)}`}>
              {mediaDisplayTitle(replay.last_log.entry)}
            </FactCard>
          )}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1.5 }}>
          <Button variant="outlined" startIcon={<ReplayIcon />} onClick={actions.onRestart}>
            Watch again
          </Button>
          <Button variant="contained" component={Link} href="/">
            Back to profile
          </Button>
        </Box>
      </>
    ),
  });

  return slides;
}
