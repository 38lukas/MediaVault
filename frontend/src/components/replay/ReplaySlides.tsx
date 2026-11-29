'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { Box, Button, Chip, Typography } from '@mui/material';
import { StarRating } from '@/components/common/StarRating';
import { ReplayShareButton } from '@/components/replay/ReplayShareCard';
import { ReplayIcon, TYPE_FILTER_ICONS } from '@/lib/icons';
import { palette } from '@/lib/palette';
import {
  LANGUAGE_LOCALES,
  isTranslationKey,
  useT,
  type Language,
  type TFunction,
  type TranslationKey,
} from '@/i18n';
import { mediaPluralLabel, mediaTypeLabel } from '@/i18n/labels';
import { richText } from '@/i18n/rich';
import { mediaDisplayTitle, type MediaItem, type TypeFilter } from '@/types/media';
import type { FinishedCounts, ReplayCountGroup, ReplayFriend, YearReplay } from '@/types/profile';
import { percentChange } from '@/utils/replay';

const FALLBACK_POSTER = 'https://via.placeholder.com/300x450?text=No+Cover';

// Media types in display order, with the FinishedCounts key, media type (for labels), verb and filter icon.
const TYPE_ROWS: {
  key: keyof Omit<FinishedCounts, 'total'>;
  mediaType: string;
  verb: TranslationKey;
  icon: TypeFilter;
}[] = [
  { key: 'game', mediaType: 'Game', verb: 'replay.verb.played', icon: 'Game/DLC' },
  { key: 'dlc', mediaType: 'DLC', verb: 'replay.verb.played', icon: 'Game/DLC' },
  { key: 'movie', mediaType: 'Movie', verb: 'replay.verb.watched', icon: 'Movie' },
  { key: 'series', mediaType: 'Series', verb: 'replay.verb.watched', icon: 'Series' },
  { key: 'anime', mediaType: 'Anime', verb: 'replay.verb.watched', icon: 'Anime' },
  { key: 'book', mediaType: 'Book', verb: 'replay.verb.read', icon: 'Book' },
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

// "March 4" / "4. März" for a YYYY-MM-DD day; UTC so the day never shifts with the browser's time zone.
function formatDay(value: string, locale: string): string {
  return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString(locale, {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

// Month name for 1-12.
function monthName(month: number, locale: string, format: 'long' | 'short' = 'long'): string {
  return new Date(Date.UTC(2000, month - 1, 1)).toLocaleDateString(locale, {
    month: format,
    timeZone: 'UTC',
  });
}

// Weekday name for 0-6, Monday first (1 January 2024 was a Monday).
function weekdayName(index: number, locale: string, format: 'long' | 'short' = 'long'): string {
  return new Date(Date.UTC(2024, 0, 1 + index)).toLocaleDateString(locale, {
    weekday: format,
    timeZone: 'UTC',
  });
}

function oneDecimal(value: number, locale: string): string {
  return value.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function formatHours(minutes: number, locale: string): string {
  const hours = minutes / 60;
  return hours >= 10 ? Math.round(hours).toLocaleString(locale) : oneDecimal(hours, locale);
}

// "played" / "watched" / "read" for an entry's media type.
function verbFor(t: TFunction, entry: MediaItem): string {
  const row = TYPE_ROWS.find(({ key }) => key === entry.media_type.toLowerCase());
  return t(row?.verb ?? 'replay.verb.logged');
}

// Translated label of a backend replay group ("Studios"); unknown labels are shown as sent.
function groupLabel(t: TFunction, label: string): string {
  const key = `replay.group.${label}`;
  return isTranslationKey(key) ? t(key) : label;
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
  const t = useT();
  const max = Math.max(1, ...group.items.map((item) => item.count));
  return (
    <Box sx={{ flex: '1 1 15rem', minWidth: 0, maxWidth: 360 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.25, color: palette.primary }}>
        {groupLabel(t, group.label)}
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
  const t = useT();
  const [selected, setSelected] = useState(friends[0].username);
  const friend = friends.find((item) => item.username === selected) ?? friends[0];
  const lead = friend.titles[0];
  return (
    <>
      <SlideHeading
        eyebrow={t('replay.friends.eyebrow')}
        title={richText(t('replay.friends.title', { verb: verbFor(t, lead) }), {
          friend: <Highlight>{friend.username}</Highlight>,
          title: <Highlight>{mediaDisplayTitle(lead)}</Highlight>,
        })}
        subtitle={
          friend.shared_count > 1
            ? t('replay.friends.shared', {
                titles: t('replay.n.title', { count: friend.shared_count }),
              })
            : t('replay.friends.sharedOne')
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
        items={friend.titles.map((entry) => ({ entry, caption: mediaTypeLabel(t, entry.media_type) }))}
      />
    </>
  );
}

// ---------------------------------------------------------------- Slides

// Slides for one replay in the given language. Slides without data are left out; an empty year gets a single slide.
export function buildReplaySlides(
  replay: YearReplay,
  name: string,
  actions: { onRestart: () => void },
  i18n: { t: TFunction; language: Language },
): ReplaySlide[] {
  const { t, language } = i18n;
  const locale = LANGUAGE_LOCALES[language];
  const { year } = replay;
  const slides: ReplaySlide[] = [];
  const num = (value: number) => value.toLocaleString(locale);

  if (replay.active_total === 0) {
    return [
      {
        id: 'empty',
        label: t('replay.empty.label'),
        content: (
          <SlideHeading
            eyebrow={t('replay.empty.eyebrow', { year })}
            title={t('replay.empty.title')}
            subtitle={t('replay.empty.subtitle', { year })}
          />
        ),
      },
    ];
  }

  slides.push({
    id: 'intro',
    label: t('replay.intro.label'),
    content: (
      <>
        <SlideHeading
          eyebrow={t('replay.intro.eyebrow')}
          title={richText(name ? t('replay.friendName', { name }) : t('replay.ownName'), {
            year: <Highlight>{year}</Highlight>,
          })}
          subtitle={
            replay.first_log
              ? t('replay.intro.subtitleStart', { date: formatDay(replay.first_log.date, locale) })
              : t('replay.intro.subtitle')
          }
        />
        {replay.first_log && (
          <PosterRow
            items={[{ entry: replay.first_log.entry, caption: t('replay.intro.firstLog') }]}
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
      { label: t('replay.compare.titlesLogged'), now: replay.active_total, before: previous.active_total },
      { label: t('replay.compare.finished'), now: replay.finished.total, before: previous.finished_total },
      { label: t('replay.compare.activeDays'), now: replay.logged_days, before: previous.logged_days },
      { label: t('replay.compare.logs'), now: replay.total_logs, before: previous.total_logs },
    ];
    const dayDiffText = t('replay.n.activeDay', { count: Math.abs(dayDiff) });
    slides.push({
      id: 'compare',
      label: t('replay.compare.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('replay.compare.eyebrow', { year, previous: previous.year })}
            title={
              finishedChange && finishedChange !== '±0%'
                ? richText(t('replay.compare.changeTitle', { previous: previous.year }), {
                    change: <Highlight>{finishedChange}</Highlight>,
                  })
                : richText(t('replay.compare.stacksUp'), { year: <Highlight>{year}</Highlight> })
            }
            subtitle={
              dayDiff === 0
                ? t('replay.compare.sameDays', { previous: previous.year })
                : t(dayDiff > 0 ? 'replay.compare.moreDays' : 'replay.compare.fewerDays', {
                    days: dayDiffText,
                    previous: previous.year,
                  })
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
                    {num(now)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t('replay.compare.before', { value: num(before), year: previous.year })}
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
  const topTypeLabel = mediaPluralLabel(t, topType.mediaType);
  slides.push({
    id: 'types',
    label: t('replay.types.label'),
    content: (
      <>
        <SlideHeading
          eyebrow={t('replay.types.eyebrow')}
          title={richText(t('replay.types.title'), {
            // German nouns stay capitalized.
            type: <Highlight>{language === 'en' ? topTypeLabel.toLowerCase() : topTypeLabel}</Highlight>,
          })}
          subtitle={t('replay.types.subtitle', {
            titles: t('replay.n.title', { count: replay.active_by_type[topType.key] }),
            verb: t(topType.verb),
            started: t('replay.n.title', { count: replay.started_count }),
          })}
        />
        <TypeCards
          rows={typeRows.map(({ key, mediaType, icon }) => ({
            key,
            icon,
            value: replay.active_by_type[key],
            label: t('replay.types.logged', { type: mediaPluralLabel(t, mediaType) }),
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
    label: t('replay.totals.label'),
    content: (
      <>
        <SlideHeading
          eyebrow={t('replay.totals.eyebrow')}
          title={
            replay.finished.total > 0
              ? richText(t('replay.totals.finished', { count: replay.finished.total }), {
                  value: <Highlight>{num(replay.finished.total)}</Highlight>,
                })
              : richText(t('replay.totals.onTheGo'), {
                  value: <Highlight>{num(replay.active_total)}</Highlight>,
                })
          }
          subtitle={t('replay.totals.subtitle', {
            titles: t('replay.n.title', { count: replay.active_total }),
            days: t('replay.n.activeDayDat', { count: replay.logged_days }),
            logs: t('replay.n.log', { count: replay.total_logs }),
          })}
        />
        <StatRow>
          <BigStat value={replay.active_total} label={t('replay.titlesLogged')} />
          <BigStat value={replay.finished.total} label={t('replay.finished')} />
          <BigStat value={replay.logged_days} label={t('replay.activeDays')} />
        </StatRow>
        {finishedRows.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <TypeCards
              rows={finishedRows.map(({ key, mediaType, icon }) => ({
                key,
                icon,
                value: replay.finished[key],
                label: t('replay.types.finished', { type: mediaPluralLabel(t, mediaType) }),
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
      label: t('replay.months.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('replay.months.eyebrow')}
            title={richText(t('replay.months.title'), {
              month: <Highlight>{monthName(busiest.month, locale)}</Highlight>,
            })}
            subtitle={t('replay.months.subtitle', {
              titles: t('replay.n.title', { count: busiest.entries }),
              logs: t('replay.n.logDat', { count: busiest.logs }),
            })}
          />
          <ColumnChart
            bars={replay.months.map((month) => ({
              label: monthName(month.month, locale, 'short'),
              value: month.logs,
              title: t('replay.months.barTitle', {
                month: monthName(month.month, locale),
                logs: t('replay.n.log', { count: month.logs }),
                finished: month.finished,
              }),
            }))}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 3, width: '100%' }}>
            <FactCard caption={t('replay.months.quietest')}>
              {monthName(quietest.month, locale)} · {t('replay.n.log', { count: quietest.logs })}
            </FactCard>
            <FactCard caption={t('replay.months.avgActive')}>
              {oneDecimal(replay.average_active_per_month, locale)}
            </FactCard>
            <FactCard caption={t('replay.months.logsTotal')}>{num(replay.total_logs)}</FactCard>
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
      label: t('replay.rhythm.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('replay.rhythm.eyebrow')}
            title={richText(t('replay.rhythm.title'), {
              weekday: <Highlight>{weekdayName(topWeekday, locale)}</Highlight>,
            })}
            subtitle={t('replay.rhythm.subtitle')}
          />
          <ColumnChart
            bars={replay.weekdays.map((value, index) => ({
              label: weekdayName(index, locale, 'short'),
              value,
              title: `${weekdayName(index, locale)}: ${t('replay.n.log', { count: value })}`,
            }))}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 3, width: '100%' }}>
            <FactCard
              caption={t('replay.rhythm.busiestDay', {
                date: formatDay(day.date, locale),
                titles: t('replay.n.title', { count: day.logs }),
              })}
            >
              {day.titles.join(', ')}
            </FactCard>
            {streak && (
              <FactCard caption={t('replay.rhythm.longestStreak')}>
                {t('replay.n.day', { count: streak.days })}
                {streak.days > 1 &&
                  ` · ${formatDay(streak.start, locale)} – ${formatDay(streak.end, locale)}`}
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
      label: t('replay.genres.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('replay.genres.eyebrow')}
            title={richText(t('replay.genres.title'), {
              genre: <Highlight>{lead.items[0].name}</Highlight>,
            })}
            subtitle={t('replay.genres.subtitle')}
          />
          <GroupColumns groups={replay.genres} />
        </>
      ),
    });
  }

  if (replay.creators.length > 0) {
    slides.push({
      id: 'creators',
      label: t('replay.creators.label'),
      content: (
        <>
          <SlideHeading eyebrow={t('replay.creators.eyebrow')} title={t('replay.creators.title')} />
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
      label: t('replay.eras.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('replay.eras.eyebrow')}
            title={
              allNew
                ? richText(t('replay.eras.allNew'), {
                    newest: <Highlight>{t('replay.eras.newest')}</Highlight>,
                  })
                : richText(t('replay.eras.wentBack'), {
                    year: <Highlight>{eras.oldest.release_year}</Highlight>,
                  })
            }
            subtitle={
              allNew
                ? t('replay.eras.allNewSubtitle', { year })
                : t('replay.eras.oldestSubtitle', {
                    title: mediaDisplayTitle(eras.oldest.entry),
                    verb: verbFor(t, eras.oldest.entry),
                  })
            }
          />
          <StatRow>
            <BigStat value={eras.new_count} label={t('replay.eras.releasedSince', { year })} />
            <BigStat value={eras.dated_count - eras.new_count} label={t('replay.eras.older')} />
            <BigStat value={eras.average_year} label={t('replay.eras.averageYear')} />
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
            {eras.decades.length > 1 && (
              <RankList group={{ label: t('replay.eras.byDecade'), items: eras.decades }} />
            )}
          </Box>
        </>
      ),
    });
  }

  if (
    replay.playtime_minutes > 0 ||
    replay.movie_minutes > 0 ||
    replay.series_minutes > 0 ||
    replay.anime_minutes > 0 ||
    replay.rewatch_days > 0
  ) {
    slides.push({
      id: 'time',
      label: t('replay.time.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('replay.time.eyebrow')}
            title={t('replay.time.title')}
            subtitle={t('replay.time.subtitle')}
          />
          <StatRow>
            {replay.playtime_minutes > 0 && (
              <BigStat value={formatHours(replay.playtime_minutes, locale)} label={t('replay.time.games')} />
            )}
            {replay.movie_minutes > 0 && (
              <BigStat value={formatHours(replay.movie_minutes, locale)} label={t('replay.time.movies')} />
            )}
            {replay.series_minutes > 0 && (
              <BigStat value={formatHours(replay.series_minutes, locale)} label={t('replay.time.series')} />
            )}
            {replay.anime_minutes > 0 && (
              <BigStat value={formatHours(replay.anime_minutes, locale)} label={t('replay.time.anime')} />
            )}
            {replay.rewatch_days > 0 && (
              <BigStat value={replay.rewatch_days} label={t('replay.time.rewatches')} />
            )}
          </StatRow>
        </>
      ),
    });
  }

  if (replay.top_rated.length > 0 && replay.average_rating != null) {
    slides.push({
      id: 'ratings',
      label: t('replay.ratings.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('replay.ratings.eyebrow')}
            title={richText(t('replay.ratings.title'), { year: <Highlight>{year}</Highlight> })}
            subtitle={t('replay.ratings.subtitle', {
              stars: oneDecimal(replay.average_rating / 2, locale),
              finishes: t('replay.n.ratedFinish', { count: replay.rated_count }),
            })}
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
      label: t('replay.mostLogged.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('replay.mostLogged.eyebrow')}
            title={richText(t('replay.mostLogged.title'), {
              title: <Highlight>{mediaDisplayTitle(lead.entry)}</Highlight>,
            })}
            subtitle={t('replay.mostLogged.subtitle', {
              days: t('replay.n.dayDat', { count: lead.days }),
            })}
          />
          <PosterRow
            items={replay.most_logged.map(({ entry, days }) => ({
              entry,
              caption: t('replay.n.day', { count: days }),
            }))}
          />
        </>
      ),
    });
  }

  if (replay.friends.length > 0) {
    slides.push({
      id: 'friends',
      label: t('replay.friends.label'),
      content: <FriendsSlide friends={replay.friends} />,
    });
  }

  slides.push({
    id: 'outro',
    label: t('replay.outro.label'),
    content: (
      <>
        <SlideHeading
          eyebrow={t('replay.outro.eyebrow')}
          title={richText(t('replay.outro.title'), { year: <Highlight>{year}</Highlight> })}
          subtitle={t('replay.outro.subtitle', {
            titles: t('replay.n.title', { count: replay.active_total }),
            days: t('replay.n.activeDay', { count: replay.logged_days }),
            finished: replay.finished.total,
          })}
        />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, width: '100%', mb: 4 }}>
          {replay.last_log && (
            <FactCard caption={t('replay.outro.latestLog', { date: formatDay(replay.last_log.date, locale) })}>
              {mediaDisplayTitle(replay.last_log.entry)}
            </FactCard>
          )}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1.5 }}>
          <Button variant="outlined" startIcon={<ReplayIcon />} onClick={actions.onRestart}>
            {t('replay.outro.watchAgain')}
          </Button>
          <ReplayShareButton replay={replay} />
          <Button variant="contained" component={Link} href="/">
            {t('replay.backToProfile')}
          </Button>
        </Box>
      </>
    ),
  });

  return slides.sort((a, b) => SLIDE_ORDER.indexOf(a.id) - SLIDE_ORDER.indexOf(b.id));
}
