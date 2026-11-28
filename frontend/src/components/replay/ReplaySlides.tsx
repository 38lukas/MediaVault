'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { Box, Button, Chip, Typography } from '@mui/material';
import { StarRating } from '@/components/common/StarRating';
import { ReplayShareButton } from '@/components/replay/ReplayShareCard';
import { ReplayIcon, TYPE_FILTER_ICONS } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { mediaDisplayTitle, type MediaItem, type TypeFilter } from '@/types/media';
import type { FinishedCounts, ReplayCountGroup, ReplayFriend, YearReplay } from '@/types/profile';
import { percentChange } from '@/utils/replay';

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

// Display order: this year from softer facts (taste, habits) to the hard totals,
// then the comparison with the previous year, then the wrap-up.
const SLIDE_ORDER = [
  'intro',
  'genres',
  'creators',
  'eras',
  'friends',
  'rhythm',
  'months',
  'most-logged',
  'ratings',
  'types',
  'time',
  'totals',
  'compare',
  'outro',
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

// "played" / "watched" / "read" for an entry's media type.
function verbFor(entry: MediaItem): string {
  return TYPE_ROWS.find(({ key }) => key === entry.media_type.toLowerCase())?.verb ?? 'logged';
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

// One card per media type: icon, big number, label.
function TypeCards({
  rows,
}: {
  rows: { key: string; icon: TypeFilter; value: number; label: string; highlight: boolean }[];
}) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2 }}>
      {rows.map(({ key, icon, value, label, highlight }) => {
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
              border: `1px solid ${highlight ? palette.primary : palette.borderSubtle}`,
              backgroundColor: 'rgba(0,0,0,0.25)',
            }}
          >
            <Icon sx={{ color: palette.primary, fontSize: 30, mb: 0.5 }} />
            <Typography sx={{ fontWeight: 800, fontSize: '2rem', lineHeight: 1.1 }}>{value}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {label}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}

// Horizontal strip that scrolls with the mouse (click and drag) or the themed scrollbar;
// touch devices keep their native swipe.
function DragScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [scrollable, setScrollable] = useState(false);

  // Only show the grab cursor when there is something to scroll.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScrollable(el.scrollWidth > el.clientWidth + 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [children]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !scrollable || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag.current = { x: event.clientX, left: el.scrollLeft };
    el.setPointerCapture(event.pointerId);
    setDragging(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !ref.current) return;
    ref.current.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };

  const thumb = `color-mix(in srgb, ${palette.primary} 55%, transparent)`;
  return (
    <Box
      ref={ref}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      sx={{
        width: '100%',
        display: 'flex',
        justifyContent: 'safe center',
        gap: { xs: 1.5, md: 2.5 },
        overflowX: 'auto',
        pt: 1,
        pb: 2,
        cursor: scrollable ? (dragging ? 'grabbing' : 'grab') : 'default',
        userSelect: 'none',
        '& > *': { flexShrink: 0 },
        // Slim rounded scrollbar in the accent color (WebKit/Blink).
        '&::-webkit-scrollbar': { height: 6 },
        '&::-webkit-scrollbar-track': { backgroundColor: palette.borderSubtle, borderRadius: 3, mx: '10%' },
        '&::-webkit-scrollbar-thumb': { backgroundColor: thumb, borderRadius: 3 },
        '&::-webkit-scrollbar-thumb:hover': { backgroundColor: palette.primary },
        // Firefox has no scrollbar pseudo-elements.
        '@supports not selector(::-webkit-scrollbar)': {
          scrollbarWidth: 'thin',
          scrollbarColor: `${thumb} ${palette.borderSubtle}`,
        },
      }}
    >
      {children}
    </Box>
  );
}

// Row of posters; display only, they cannot be clicked. With scroll the row is a
// drag-to-scroll strip.
function PosterRow({
  items,
  scroll = false,
}: {
  items: { entry: MediaItem; caption: ReactNode }[];
  scroll?: boolean;
}) {
  const posters = items.map(({ entry, caption }, index) => {
    const title = mediaDisplayTitle(entry);
    return (
      <Box
        key={entry.id}
        sx={{
          width: { xs: 110, md: index === 0 && !scroll ? 160 : 136 },
          textAlign: 'center',
          // Hover lift as a visual touch only; the cards are not clickable.
          transition: 'transform 0.2s ease',
          '&:hover': { transform: 'translateY(-4px)' },
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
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
  });

  if (scroll) return <DragScroll>{posters}</DragScroll>;
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 1.5, md: 2.5 } }}>
      {posters}
    </Box>
  );
}

// Friends who logged the same titles: one chip per friend, all shared titles in a scroll strip.
function FriendsSlide({ friends }: { friends: ReplayFriend[] }) {
  const [selected, setSelected] = useState(friends[0].username);
  const friend = friends.find((item) => item.username === selected) ?? friends[0];
  const lead = friend.titles[0];
  return (
    <>
      <SlideHeading
        eyebrow="In good company"
        title={
          <>
            You and <Highlight>{friend.username}</Highlight> both {verbFor(lead)}{' '}
            <Highlight>{mediaDisplayTitle(lead)}</Highlight>
          </>
        }
        subtitle={
          friend.shared_count > 1
            ? `${plural(friend.shared_count, 'title')} you both logged this year.`
            : 'The one title you both logged this year.'
        }
      />
      {friends.length > 1 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1, mb: 3 }}>
          {friends.map((item) => {
            const active = item.username === friend.username;
            return (
              <Chip
                key={item.username}
                label={`${item.username} · ${item.shared_count}`}
                onClick={() => setSelected(item.username)}
                aria-pressed={active}
                variant={active ? 'filled' : 'outlined'}
                sx={{
                  fontWeight: 600,
                  ...(active && {
                    backgroundColor: palette.primary,
                    color: palette.primaryContrast,
                    '&:hover': { backgroundColor: palette.primary },
                  }),
                }}
              />
            );
          })}
        </Box>
      )}
      {/* Keyed by friend so switching friends starts the strip at the beginning. */}
      <PosterRow
        key={friend.username}
        scroll
        items={friend.titles.map((entry) => ({ entry, caption: entry.media_type }))}
      />
    </>
  );
}

// ---------------------------------------------------------------- Slides

// Slides for one replay. Slides without data are left out; an empty year gets a single slide.
export function buildReplaySlides(
  replay: YearReplay,
  name: string,
  actions: { onRestart: () => void },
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
          subtitle={
            replay.first_log
              ? `A look back at everything you played, watched and read. It all started on ${formatDay(replay.first_log.date)}.`
              : 'A look back at everything you played, watched and read.'
          }
        />
        {replay.first_log && (
          <PosterRow
            items={[{ entry: replay.first_log.entry, caption: 'Your first log of the year' }]}
          />
        )}
      </>
    ),
  });

  if (replay.previous_year) {
    const previous = replay.previous_year;
    const finishedChange = percentChange(replay.finished.total, previous.finished_total);
    const dayDiff = replay.logged_days - previous.logged_days;
    const rows = [
      { label: 'Titles logged', now: replay.active_total, before: previous.active_total },
      { label: 'Finished', now: replay.finished.total, before: previous.finished_total },
      { label: 'Active days', now: replay.logged_days, before: previous.logged_days },
      { label: 'Logs', now: replay.total_logs, before: previous.total_logs },
    ];
    slides.push({
      id: 'compare',
      label: 'Year over year',
      content: (
        <>
          <SlideHeading
            eyebrow={`${year} vs ${previous.year}`}
            title={
              finishedChange && finishedChange !== '±0%' ? (
                <>
                  <Highlight>{finishedChange}</Highlight> finished compared with {previous.year}
                </>
              ) : (
                <>
                  How <Highlight>{year}</Highlight> stacks up
                </>
              )
            }
            subtitle={
              dayDiff === 0
                ? `Exactly as many active days as in ${previous.year}.`
                : `${plural(Math.abs(dayDiff), dayDiff > 0 ? 'more active day' : 'fewer active day')} than in ${previous.year}.`
            }
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2, width: '100%' }}>
            {rows.map(({ label, now, before }) => {
              const change = percentChange(now, before);
              return (
                <Box
                  key={label}
                  sx={{
                    flex: '1 1 10rem',
                    maxWidth: 220,
                    px: 2,
                    py: 2.25,
                    borderRadius: 2,
                    textAlign: 'center',
                    border: `1px solid ${now > before ? palette.primary : palette.borderSubtle}`,
                    backgroundColor: 'rgba(0,0,0,0.25)',
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {label}
                  </Typography>
                  <Typography sx={{ fontWeight: 800, fontSize: '2.2rem', lineHeight: 1.15, color: palette.primary }}>
                    {now.toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {before.toLocaleString()} in {previous.year}
                    {change && ` · ${change}`}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </>
      ),
    });
  }

  const typeRows = TYPE_ROWS.filter(({ key }) => replay.active_by_type[key] > 0);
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
        <TypeCards
          rows={typeRows.map(({ key, label, icon }) => ({
            key,
            icon,
            value: replay.active_by_type[key],
            label: `${label} logged`,
            highlight: key === topType.key,
          }))}
        />
      </>
    ),
  });

  // The big reveal: the year's totals, finishes per type.
  const finishedRows = TYPE_ROWS.filter(({ key }) => replay.finished[key] > 0);
  slides.push({
    id: 'totals',
    label: 'The final count',
    content: (
      <>
        <SlideHeading
          eyebrow="The final count"
          title={
            replay.finished.total > 0 ? (
              <>
                <Highlight>{replay.finished.total.toLocaleString()}</Highlight>{' '}
                {replay.finished.total === 1 ? 'title' : 'titles'} finished
              </>
            ) : (
              <>
                <Highlight>{replay.active_total.toLocaleString()}</Highlight> titles on the go
              </>
            )
          }
          subtitle={`${plural(replay.active_total, 'title')} logged on ${plural(replay.logged_days, 'active day')}, ${plural(replay.total_logs, 'log')} in total.`}
        />
        <StatRow>
          <BigStat value={replay.active_total} label="titles logged" />
          <BigStat value={replay.finished.total} label="finished" />
          <BigStat value={replay.logged_days} label="active days" />
        </StatRow>
        {finishedRows.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <TypeCards
              rows={finishedRows.map(({ key, label, icon }) => ({
                key,
                icon,
                value: replay.finished[key],
                label: `${label} finished`,
                highlight: false,
              }))}
            />
          </Box>
        )}
      </>
    ),
  });

  if (replay.busiest_month != null) {
    const busiest = replay.months[replay.busiest_month - 1];
    const quietest = replay.months.reduce((low, month) => (month.logs < low.logs ? month : low));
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
            <FactCard caption="Quietest month">
              {MONTH_NAMES[quietest.month - 1]} · {plural(quietest.logs, 'log')}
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

  // Needs at least two dated titles to say anything about old vs new.
  if (replay.eras && replay.eras.dated_count >= 2) {
    const eras = replay.eras;
    const allNew = eras.new_count === eras.dated_count;
    slides.push({
      id: 'eras',
      label: 'Old vs new',
      content: (
        <>
          <SlideHeading
            eyebrow="Old vs new"
            title={
              allNew ? (
                <>
                  Only the <Highlight>newest</Highlight> for you
                </>
              ) : (
                <>
                  You went back to <Highlight>{eras.oldest.release_year}</Highlight>
                </>
              )
            }
            subtitle={
              allNew
                ? `Every dated title you logged came out in ${year} or later.`
                : `${mediaDisplayTitle(eras.oldest.entry)} was the oldest title you ${verbFor(eras.oldest.entry)} this year.`
            }
          />
          <StatRow>
            <BigStat value={eras.new_count} label={`released in ${year} or later`} />
            <BigStat value={eras.dated_count - eras.new_count} label="older titles" />
            <BigStat value={eras.average_year} label="average release year" />
          </StatRow>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'flex-start',
              gap: { xs: 3, md: 6 },
              mt: 4,
              width: '100%',
            }}
          >
            {!allNew && (
              <PosterRow
                items={[{ entry: eras.oldest.entry, caption: String(eras.oldest.release_year) }]}
              />
            )}
            {eras.decades.length > 1 && <RankList group={{ label: 'By decade', items: eras.decades }} />}
          </Box>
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
          />
        </>
      ),
    });
  }

  if (replay.friends.length > 0) {
    slides.push({
      id: 'friends',
      label: 'Friends',
      content: <FriendsSlide friends={replay.friends} />,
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
          <ReplayShareButton replay={replay} />
          <Button variant="contained" component={Link} href="/">
            Back to profile
          </Button>
        </Box>
      </>
    ),
  });

  return slides.sort((a, b) => SLIDE_ORDER.indexOf(a.id) - SLIDE_ORDER.indexOf(b.id));
}
