'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import { Box, Button, Typography } from '@mui/material';
import { AchievementBadge, HEX_CLIP } from '@/components/achievements/AchievementBadge';
import { RarityLabel, trackTitle } from '@/components/achievements/AchievementParts';
import { kindIcon } from '@/components/achievements/catalog';
import type { RatingFormat } from '@/lib/useRatingFormat';
import { StarRating } from '@/components/common/StarRating';
import { RecapShareButton } from '@/components/recap/RecapShareCard';
import { CountUp } from '@/components/recap/CountUp';
import { CoverWall } from '@/components/recap/CoverWall';
import { FunEquivalents } from '@/components/recap/FunEquivalents';
import { ReplayIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { LANGUAGE_LOCALES, type Language, type TFunction } from '@/i18n';
import { mediaPluralLabel } from '@/i18n/labels';
import { richText } from '@/i18n/rich';
import { mediaDisplayTitle } from '@/types/media';
import { ACHIEVEMENT_RARITIES, type YearRecap } from '@/types/profile';
import { percentChange } from '@/utils/recap';
import { FriendsSlide } from './FriendsSlide';
import { PosterRow } from './PosterRow';
import { SlideHeading, Highlight, BigStat, StatRow, FactCard, ColumnChart, RankList, GroupColumns, TypeCards, FillBar, YearTimeline, stagger, flipIn, shineSweep } from './SlideParts';
import { TYPE_ROWS, formatDay, monthName, weekdayName, oneDecimal, formatHours, verbFor } from './format';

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
  'tempo',
  'ratings',
  'types',
  'time',
  'gaming',
  'watching',
  'marathon',
  'achievements',
  'totals',
  'compare',
  'outro',
];

export interface RecapSlide {
  id: string;
  label: string;
  content: ReactNode;
  background?: ReactNode; // Fills the whole slideshow box behind the content.
  celebrate?: boolean; // Fire confetti when the slide is shown.
}

// Slides for one recap in the given language. Slides without data are left out; an empty year gets a single slide.
export function buildRecapSlides(
  recap: YearRecap,
  name: string,
  actions: { onRestart: () => void },
  i18n: { t: TFunction; language: Language; ratingLabel: RatingFormat['label'] },
): RecapSlide[] {
  const { t, language, ratingLabel } = i18n;
  const locale = LANGUAGE_LOCALES[language];
  const { year } = recap;
  const slides: RecapSlide[] = [];
  const num = (value: number) => value.toLocaleString(locale);
  // Counting numbers (whole values / hours from minutes).
  const count = (value: number, delayMs = 0) => (
    <CountUp value={value} format={(v) => num(Math.round(v))} delayMs={delayMs} />
  );
  const hours = (minutes: number, delayMs = 0) => (
    <CountUp value={minutes} format={(v) => formatHours(v, locale)} delayMs={delayMs} />
  );

  if (recap.active_total === 0) {
    return [
      {
        id: 'empty',
        label: t('recap.empty.label'),
        content: (
          <SlideHeading
            eyebrow={t('recap.empty.eyebrow', { year })}
            title={t('recap.empty.title')}
            subtitle={t('recap.empty.subtitle', { year })}
          />
        ),
      },
    ];
  }

  slides.push({
    id: 'intro',
    label: t('recap.intro.label'),
    background: recap.covers?.length ? <CoverWall covers={recap.covers} /> : undefined,
    content: (
      <>
        <SlideHeading
          eyebrow={t('recap.intro.eyebrow')}
          title={richText(name ? t('recap.friendName', { name }) : t('recap.ownName'), {
            year: <Highlight>{year}</Highlight>,
          })}
          subtitle={
            recap.first_log
              ? t('recap.intro.subtitleStart', { date: formatDay(recap.first_log.date, locale) })
              : t('recap.intro.subtitle')
          }
        />
        {recap.first_log && (
          <PosterRow
            items={[{ entry: recap.first_log.entry, caption: t('recap.intro.firstLog') }]}
          />
        )}
      </>
    ),
  });

  if (recap.previous_year) {
    const previous = recap.previous_year;
    const finishedChange = percentChange(t, recap.finished.total, previous.finished_total);
    const dayDiff = recap.logged_days - previous.logged_days;
    const rows = [
      { label: t('recap.compare.titlesLogged'), now: recap.active_total, before: previous.active_total },
      { label: t('recap.compare.finished'), now: recap.finished.total, before: previous.finished_total },
      { label: t('recap.compare.activeDays'), now: recap.logged_days, before: previous.logged_days },
      { label: t('recap.compare.logs'), now: recap.total_logs, before: previous.total_logs },
    ];
    const dayDiffText = t('recap.n.activeDay', { count: Math.abs(dayDiff) });
    slides.push({
      id: 'compare',
      label: t('recap.compare.label'),
      celebrate: rows.some(({ now, before }) => now > before),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.compare.eyebrow', { year, previous: previous.year })}
            title={
              finishedChange && !finishedChange.startsWith('±')
                ? richText(t('recap.compare.changeTitle', { previous: previous.year }), {
                    change: <Highlight>{finishedChange}</Highlight>,
                  })
                : richText(t('recap.compare.stacksUp'), { year: <Highlight>{year}</Highlight> })
            }
            subtitle={
              dayDiff === 0
                ? t('recap.compare.sameDays', { previous: previous.year })
                : t(dayDiff > 0 ? 'recap.compare.moreDays' : 'recap.compare.fewerDays', {
                    days: dayDiffText,
                    previous: previous.year,
                  })
            }
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 1.5, md: 2 }, width: '100%' }}>
            {rows.map(({ label, now, before }, rowIndex) => {
              const change = percentChange(t, now, before);
              const top = Math.max(now, before, 1);
              const barDelay = rowIndex * 100 + 400;
              return (
                <Box
                  key={label}
                  sx={{
                    position: 'relative',
                    flex: '1 1 10rem',
                    maxWidth: 220,
                    px: 2,
                    py: { xs: 1.25, md: 2.25 },
                    borderRadius: 2,
                    textAlign: 'center',
                    border: `1px solid ${now > before ? palette.primary : palette.borderSubtle}`,
                    backgroundColor: 'rgba(0,0,0,0.25)',
                    ...stagger(rowIndex + 1),
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {label}
                  </Typography>
                  {now > before && (
                    <Box
                      component="span"
                      sx={{
                        position: 'absolute',
                        top: -11,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        px: 1,
                        py: 0.25,
                        borderRadius: 999,
                        fontSize: '0.6875rem',
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                        color: palette.primaryContrast,
                        backgroundColor: palette.primary,
                      }}
                    >
                      {t('recap.compare.beat', { year: previous.year })}
                    </Box>
                  )}
                  <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.5rem', sm: '2.2rem' }, lineHeight: 1.15, color: palette.primary }}>
                    {count(now, rowIndex * 150)}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {t('recap.compare.before', { value: num(before), year: previous.year })}
                    {change && ` · ${change}`}
                  </Typography>
                  {/* This year above the previous one; the longer bar hops once. */}
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 1 }}>
                    <FillBar ratio={now / top} delayMs={barDelay} hop={now > before} height={4} highlight />
                    <FillBar ratio={before / top} delayMs={barDelay} hop={before > now} height={4} />
                  </Box>
                </Box>
              );
            })}
          </Box>
        </>
      ),
    });
  }

  const typeRows = TYPE_ROWS.filter(({ key }) => recap.active_by_type[key] > 0);
  const topType = [...typeRows].sort(
    (a, b) => recap.active_by_type[b.key] - recap.active_by_type[a.key],
  )[0];
  const topTypeLabel = mediaPluralLabel(t, topType.mediaType);
  slides.push({
    id: 'types',
    label: t('recap.types.label'),
    content: (
      <>
        <SlideHeading
          eyebrow={t('recap.types.eyebrow')}
          title={richText(t('recap.types.title'), {
            // German nouns stay capitalized.
            type: <Highlight>{language === 'en' ? topTypeLabel.toLowerCase() : topTypeLabel}</Highlight>,
          })}
          subtitle={t('recap.types.subtitle', {
            titles: t('recap.n.title', { count: recap.active_by_type[topType.key] }),
            verb: t(topType.verb),
            started: t('recap.n.title', { count: recap.started_count }),
          })}
        />
        <TypeCards
          rows={typeRows.map(({ key, mediaType, icon }) => ({
            key,
            icon,
            value: recap.active_by_type[key],
            label: t('recap.types.logged', { type: mediaPluralLabel(t, mediaType) }),
            highlight: key === topType.key,
          }))}
        />
      </>
    ),
  });

  // The big reveal: the year's totals, finishes per type.
  const finishedRows = TYPE_ROWS.filter(({ key }) => recap.finished[key] > 0);
  slides.push({
    id: 'totals',
    label: t('recap.totals.label'),
    content: (
      <>
        <SlideHeading
          eyebrow={t('recap.totals.eyebrow')}
          title={
            recap.finished.total > 0
              ? richText(t('recap.totals.finished', { count: recap.finished.total }), {
                  value: <Highlight>{count(recap.finished.total)}</Highlight>,
                })
              : richText(t('recap.totals.onTheGo'), {
                  value: <Highlight>{count(recap.active_total)}</Highlight>,
                })
          }
          subtitle={t('recap.totals.subtitle', {
            titles: t('recap.n.title', { count: recap.active_total }),
            days: t('recap.n.activeDayDat', { count: recap.logged_days }),
            logs: t('recap.n.log', { count: recap.total_logs }),
          })}
        />
        <StatRow>
          <BigStat value={count(recap.active_total, 300)} label={t('recap.titlesLogged')} />
          <BigStat value={count(recap.finished.total, 450)} label={t('recap.finished')} />
          <BigStat value={count(recap.logged_days, 600)} label={t('recap.activeDays')} />
        </StatRow>
        {finishedRows.length > 0 && (
          <Box sx={{ mt: { xs: 2, md: 4 } }}>
            <TypeCards
              start={4}
              rows={finishedRows.map(({ key, mediaType, icon }) => ({
                key,
                icon,
                value: recap.finished[key],
                label: t('recap.types.finished', { type: mediaPluralLabel(t, mediaType) }),
                highlight: false,
              }))}
            />
          </Box>
        )}
      </>
    ),
  });

  if (recap.busiest_month != null) {
    const busiest = recap.months[recap.busiest_month - 1];
    const quietest = recap.months.reduce((low, month) => (month.logs < low.logs ? month : low));
    slides.push({
      id: 'months',
      label: t('recap.months.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.months.eyebrow')}
            title={richText(t('recap.months.title'), {
              month: <Highlight>{monthName(busiest.month, locale)}</Highlight>,
            })}
            subtitle={t('recap.months.subtitle', {
              titles: t('recap.n.title', { count: busiest.entries }),
              logs: t('recap.n.log', { count: busiest.logs }),
            })}
          />
          <ColumnChart
            bars={recap.months.map((month) => ({
              label: monthName(month.month, locale, 'short'),
              value: month.logs,
              title: t('recap.months.barTitle', {
                month: monthName(month.month, locale),
                logs: t('recap.n.log', { count: month.logs }),
                finished: month.finished,
              }),
            }))}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1, md: 1.5 }, mt: { xs: 2, md: 3 }, width: '100%' }}>
            <FactCard start={3} caption={t('recap.months.quietest')}>
              {monthName(quietest.month, locale)} · {t('recap.n.log', { count: quietest.logs })}
            </FactCard>
            <FactCard start={3} caption={t('recap.months.avgActive')}>
              {oneDecimal(recap.average_active_per_month, locale)}
            </FactCard>
            <FactCard start={3} caption={t('recap.months.logsTotal')}>{num(recap.total_logs)}</FactCard>
          </Box>
        </>
      ),
    });
  }

  if (recap.busiest_day) {
    const day = recap.busiest_day;
    const topWeekday = recap.weekdays.indexOf(Math.max(...recap.weekdays));
    const streak = recap.longest_streak;
    slides.push({
      id: 'rhythm',
      label: t('recap.rhythm.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.rhythm.eyebrow')}
            title={richText(t('recap.rhythm.title'), {
              weekday: <Highlight>{weekdayName(topWeekday, locale)}</Highlight>,
            })}
            subtitle={t('recap.rhythm.subtitle')}
          />
          <ColumnChart
            bars={recap.weekdays.map((value, index) => ({
              label: weekdayName(index, locale, 'short'),
              value,
              title: `${weekdayName(index, locale)}: ${t('recap.n.log', { count: value })}`,
            }))}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1, md: 1.5 }, mt: { xs: 2, md: 3 }, width: '100%' }}>
            <FactCard
              start={3}
              caption={t('recap.rhythm.busiestDay', {
                date: formatDay(day.date, locale),
                titles: t('recap.n.title', { count: day.logs }),
              })}
            >
              {day.titles.join(', ')}
            </FactCard>
            {streak && (
              <FactCard start={3} caption={t('recap.rhythm.longestStreak')}>
                <CountUp
                  value={streak.days}
                  format={(v) => t('recap.n.day', { count: Math.round(v) })}
                  delayMs={400}
                />
                {streak.days > 1 &&
                  ` · ${formatDay(streak.start, locale)} – ${formatDay(streak.end, locale)}`}
              </FactCard>
            )}
          </Box>
        </>
      ),
    });
  }

  if (recap.genres.length > 0) {
    const lead = [...recap.genres].sort((a, b) => b.items[0].count - a.items[0].count)[0];
    slides.push({
      id: 'genres',
      label: t('recap.genres.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.genres.eyebrow')}
            title={richText(t('recap.genres.title'), {
              genre: <Highlight>{lead.items[0].name}</Highlight>,
            })}
            subtitle={t('recap.genres.subtitle')}
          />
          <GroupColumns groups={recap.genres} />
        </>
      ),
    });
  }

  if (recap.creators.length > 0) {
    slides.push({
      id: 'creators',
      label: t('recap.creators.label'),
      content: (
        <>
          <SlideHeading eyebrow={t('recap.creators.eyebrow')} title={t('recap.creators.title')} />
          <GroupColumns groups={recap.creators} />
        </>
      ),
    });
  }

  // Needs at least two dated titles to say anything about old vs new.
  if (recap.eras && recap.eras.dated_count >= 2) {
    const eras = recap.eras;
    const allNew = eras.new_count === eras.dated_count;
    slides.push({
      id: 'eras',
      label: t('recap.eras.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.eras.eyebrow')}
            title={
              allNew
                ? richText(t('recap.eras.allNew'), {
                    newest: <Highlight>{t('recap.eras.newest')}</Highlight>,
                  })
                : richText(t('recap.eras.wentBack'), {
                    year: <Highlight>{eras.oldest.release_year}</Highlight>,
                  })
            }
            subtitle={
              allNew
                ? t('recap.eras.allNewSubtitle', { year })
                : t('recap.eras.oldestSubtitle', {
                    title: mediaDisplayTitle(eras.oldest.entry),
                    verb: verbFor(t, eras.oldest.entry),
                  })
            }
          />
          <YearTimeline from={eras.oldest.release_year} to={year} marker={eras.average_year} />
          <StatRow>
            <BigStat value={count(eras.new_count)} label={t('recap.eras.releasedSince', { year })} />
            <BigStat value={count(eras.dated_count - eras.new_count, 150)} label={t('recap.eras.older')} />
            <BigStat value={eras.average_year} label={t('recap.eras.averageYear')} />
          </StatRow>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'flex-start',
              gap: { xs: 2, md: 6 },
              mt: { xs: 2, md: 4 },
              width: '100%',
            }}
          >
            {!allNew && (
              <PosterRow
                start={4}
                items={[{ entry: eras.oldest.entry, caption: String(eras.oldest.release_year) }]}
              />
            )}
            {eras.decades.length > 1 && (
              <RankList start={4} group={{ label: t('recap.eras.byDecade'), items: eras.decades }} />
            )}
          </Box>
        </>
      ),
    });
  }

  if (
    recap.playtime_minutes > 0 ||
    recap.movie_minutes > 0 ||
    recap.series_minutes > 0 ||
    recap.anime_minutes > 0 ||
    recap.book_minutes > 0 ||
    recap.rewatch_days > 0
  ) {
    slides.push({
      id: 'time',
      label: t('recap.time.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.time.eyebrow')}
            title={t('recap.time.title')}
            subtitle={t('recap.time.subtitle')}
          />
          <StatRow>
            {recap.playtime_minutes > 0 && (
              <BigStat value={hours(recap.playtime_minutes)} label={t('recap.time.games')} />
            )}
            {recap.movie_minutes > 0 && (
              <BigStat value={hours(recap.movie_minutes, 150)} label={t('recap.time.movies')} />
            )}
            {recap.series_minutes > 0 && (
              <BigStat value={hours(recap.series_minutes, 300)} label={t('recap.time.series')} />
            )}
            {recap.anime_minutes > 0 && (
              <BigStat value={hours(recap.anime_minutes, 450)} label={t('recap.time.anime')} />
            )}
            {recap.book_minutes > 0 && (
              <BigStat value={hours(recap.book_minutes, 600)} label={t('recap.time.books')} />
            )}
            {recap.rewatch_days > 0 && (
              <BigStat value={count(recap.rewatch_days, 750)} label={t('recap.time.rewatches')} />
            )}
          </StatRow>
          <FunEquivalents
            totalMinutes={
              recap.playtime_minutes +
              recap.movie_minutes +
              recap.series_minutes +
              recap.anime_minutes +
              recap.book_minutes
            }
            seed={year * 1009 + recap.active_total}
          />
        </>
      ),
    });
  }

  if (recap.gaming) {
    const gaming = recap.gaming;
    slides.push({
      id: 'gaming',
      label: t('recap.gaming.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.gaming.eyebrow')}
            title={richText(t('recap.gaming.title'), {
              hours: <Highlight>{hours(gaming.minutes)}</Highlight>,
            })}
            subtitle={t('recap.gaming.subtitle')}
          />
          <StatRow>
            <BigStat value={count(gaming.play_days, 150)} label={t('recap.gaming.playDays')} />
            <BigStat value={hours(gaming.average_minutes_per_day, 300)} label={t('recap.gaming.average')} />
          </StatRow>
          <Box sx={{ mt: { xs: 2, md: 4 }, width: '100%' }}>
            <PosterRow
              start={3}
              reveal="countdown"
              items={gaming.top.map(({ entry, minutes }) => ({
                entry,
                caption: t('recap.n.hour', { hours: formatHours(minutes, locale) }),
              }))}
            />
          </Box>
        </>
      ),
    });
  }

  if (recap.watching) {
    const watching = recap.watching;
    slides.push({
      id: 'watching',
      label: t('recap.watching.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.watching.eyebrow')}
            title={richText(t('recap.watching.title', { count: watching.episodes }), {
              value: <Highlight>{count(watching.episodes)}</Highlight>,
            })}
            subtitle={t('recap.watching.subtitle')}
          />
          <StatRow>
            <BigStat value={count(watching.watch_days, 150)} label={t('recap.watching.watchDays')} />
            <BigStat
              value={oneDecimal(watching.average_episodes_per_day, locale)}
              label={t('recap.watching.average')}
            />
          </StatRow>
          <Box sx={{ mt: { xs: 2, md: 4 }, width: '100%' }}>
            <PosterRow
              start={3}
              reveal="countdown"
              items={watching.top.map(({ entry, episodes }) => ({
                entry,
                caption: t('recap.n.episode', { count: episodes }),
              }))}
            />
          </Box>
        </>
      ),
    });
  }

  const playDay = recap.longest_play_day;
  const episodeDay = recap.biggest_episode_day;
  if (playDay || episodeDay) {
    slides.push({
      id: 'marathon',
      label: t('recap.marathon.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.marathon.eyebrow')}
            title={
              playDay
                ? richText(t('recap.marathon.playTitle'), {
                    hours: <Highlight>{hours(playDay.amount)}</Highlight>,
                  })
                : richText(t('recap.marathon.episodeTitle', { count: episodeDay?.amount ?? 0 }), {
                    value: <Highlight>{count(episodeDay?.amount ?? 0)}</Highlight>,
                  })
            }
            subtitle={t('recap.marathon.subtitle')}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, width: '100%' }}>
            {playDay && (
              <FactCard
                caption={t('recap.marathon.playDay', {
                  date: formatDay(playDay.date, locale),
                  amount: t('recap.n.hour', { hours: formatHours(playDay.amount, locale) }),
                })}
              >
                {playDay.titles.join(', ')}
              </FactCard>
            )}
            {episodeDay && (
              <FactCard
                caption={t('recap.marathon.episodeDay', {
                  date: formatDay(episodeDay.date, locale),
                  amount: t('recap.n.episode', { count: episodeDay.amount }),
                })}
              >
                {episodeDay.titles.join(', ')}
              </FactCard>
            )}
          </Box>
        </>
      ),
    });
  }

  if (recap.top_rated.length > 0 && recap.average_rating != null) {
    slides.push({
      id: 'ratings',
      label: t('recap.ratings.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.ratings.eyebrow')}
            title={richText(t('recap.ratings.title'), { year: <Highlight>{year}</Highlight> })}
            subtitle={t('recap.ratings.subtitle', {
              rating: ratingLabel(recap.average_rating),
              finishes: t('recap.n.ratedFinish', { count: recap.rated_count }),
            })}
          />
          <PosterRow
            reveal="countdown"
            items={recap.top_rated.map((entry) => ({
              entry,
              caption: <StarRating value={entry.rating} readOnly size="small" />,
            }))}
          />
        </>
      ),
    });
  }

  // Only worth a slide when something was logged on more than one day.
  if (recap.most_logged.length > 0 && recap.most_logged[0].days > 1) {
    const lead = recap.most_logged[0];
    slides.push({
      id: 'most-logged',
      label: t('recap.mostLogged.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.mostLogged.eyebrow')}
            title={richText(t('recap.mostLogged.title'), {
              title: <Highlight>{mediaDisplayTitle(lead.entry)}</Highlight>,
            })}
            subtitle={t('recap.mostLogged.subtitle', {
              days: t('recap.n.dayDat', { count: lead.days }),
            })}
          />
          <PosterRow
            reveal="countdown"
            items={recap.most_logged.map(({ entry, days }) => ({
              entry,
              caption: t('recap.n.day', { count: days }),
            }))}
          />
        </>
      ),
    });
  }

  if (recap.tempo) {
    const { fastest, longest } = recap.tempo;
    // Days up to two months, then months; dative for the German "In ... abgeschlossen".
    const span = (days: number, dative = false) =>
      days < 60
        ? t(dative ? 'recap.n.dayDat' : 'recap.n.day', { count: days })
        : t(dative ? 'recap.n.monthDat' : 'recap.n.month', { count: Math.round(days / 30.44) });
    slides.push({
      id: 'tempo',
      label: t('recap.tempo.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.tempo.eyebrow')}
            title={richText(t('recap.tempo.title'), {
              title: <Highlight>{mediaDisplayTitle(fastest.entry)}</Highlight>,
            })}
            subtitle={t('recap.tempo.subtitle', {
              title: mediaDisplayTitle(longest.entry),
              span: span(longest.days),
            })}
          />
          <PosterRow
            items={[
              { entry: fastest.entry, caption: t('recap.tempo.fastest', { span: span(fastest.days, true) }) },
              { entry: longest.entry, caption: t('recap.tempo.longest', { span: span(longest.days) }) },
            ]}
          />
        </>
      ),
    });
  }

  if (recap.achievements) {
    const unlocked = recap.achievements;
    slides.push({
      id: 'achievements',
      label: t('recap.achievements.label'),
      content: (
        <>
          <SlideHeading
            eyebrow={t('recap.achievements.eyebrow')}
            title={richText(t('recap.achievements.title', { count: unlocked.count }), {
              value: <Highlight>{count(unlocked.count)}</Highlight>,
            })}
            subtitle={t('recap.achievements.subtitle')}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2.5, mb: { xs: 2, md: 4 }, ...stagger(1) }}>
            {[...ACHIEVEMENT_RARITIES].reverse().map((rarity) =>
              unlocked.rarity_counts[rarity] ? (
                <Box key={rarity} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <AchievementBadge rarity={rarity} size={18} animated={false} />
                  <Typography component="span" sx={{ fontWeight: 800 }}>
                    {num(unlocked.rarity_counts[rarity] ?? 0)}
                  </Typography>
                  <RarityLabel rarity={rarity} />
                </Box>
              ) : null,
            )}
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 2, md: 4 } }}>
            {unlocked.rarest.map((item, index) => (
              <Box
                key={`${item.id}-${item.tier}`}
                sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75, width: { xs: 130, sm: 150 }, textAlign: 'center', ...flipIn(200 + index * 180) }}
              >
                <Box sx={{ position: 'relative' }}>
                  <AchievementBadge rarity={item.rarity} icon={kindIcon(item.kind)} size={84} />
                  {index === 0 && <Box aria-hidden sx={shineSweep(800, HEX_CLIP)} />}
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {trackTitle(t, item, item.tier)}
                </Typography>
                <RarityLabel rarity={item.rarity} />
                <Typography variant="caption" color="textSecondary">
                  {formatDay(item.unlocked_at, locale)}
                </Typography>
              </Box>
            ))}
          </Box>
        </>
      ),
    });
  }

  if (recap.friends.length > 0) {
    slides.push({
      id: 'friends',
      label: t('recap.friends.label'),
      content: <FriendsSlide friends={recap.friends} />,
    });
  }

  slides.push({
    id: 'outro',
    label: t('recap.outro.label'),
    celebrate: true,
    content: (
      <>
        <SlideHeading
          eyebrow={t('recap.outro.eyebrow')}
          title={richText(t('recap.outro.title'), { year: <Highlight>{year}</Highlight> })}
          subtitle={t('recap.outro.subtitle', {
            titles: t('recap.n.title', { count: recap.active_total }),
            days: t('recap.n.activeDayDat', { count: recap.logged_days }),
            finished: recap.finished.total,
          })}
        />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, width: '100%', mb: { xs: 2, md: 4 } }}>
          {recap.last_log && (
            <FactCard caption={t('recap.outro.latestLog', { date: formatDay(recap.last_log.date, locale) })}>
              {mediaDisplayTitle(recap.last_log.entry)}
            </FactCard>
          )}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1.5, ...stagger(2) }}>
          <Button variant="outlined" startIcon={<ReplayIcon />} onClick={actions.onRestart}>
            {t('recap.outro.watchAgain')}
          </Button>
          <RecapShareButton recap={recap} />
          <Button variant="contained" component={Link} href="/">
            {t('recap.backToProfile')}
          </Button>
        </Box>
      </>
    ),
  });

  return slides.sort((a, b) => SLIDE_ORDER.indexOf(a.id) - SLIDE_ORDER.indexOf(b.id));
}
