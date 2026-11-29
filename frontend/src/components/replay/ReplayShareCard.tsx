'use client';

import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Box, Button, Typography } from '@mui/material';
import { useT } from '@/i18n';
import { richText } from '@/i18n/rich';
import { DownloadIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useAppSelector } from '@/redux/hooks';
import { mediaDisplayTitle } from '@/types/media';
import type { YearReplay } from '@/types/profile';
import { percentChange } from '@/utils/replay';

const CARD_WIDTH = 600;

function CardStat({ value, label }: { value: number | string; label: string }) {
  return (
    <Box sx={{ px: 2, py: 1.75, borderRadius: 2, border: `1px solid ${palette.borderStrong}`, backgroundColor: 'rgba(0,0,0,0.3)' }}>
      <Typography sx={{ fontWeight: 800, fontSize: '2.4rem', lineHeight: 1, color: palette.primary }}>
        {value}
      </Typography>
      <Typography sx={{ mt: 0.5, color: 'rgba(255,255,255,0.7)', fontSize: '0.95rem' }}>{label}</Typography>
    </Box>
  );
}

function CardLine({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderBottom: `1px solid ${palette.borderMuted}` }}>
      <Typography sx={{ color: 'rgba(255,255,255,0.6)', whiteSpace: 'nowrap' }}>{label}</Typography>
      <Typography sx={{ fontWeight: 700, textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {value}
      </Typography>
    </Box>
  );
}

// Text-only summary card. No posters: cross-origin images would break the PNG export.
function ShareCard({ replay, name }: { replay: YearReplay; name: string }) {
  const t = useT();
  const genre = [...replay.genres].sort((a, b) => b.items[0].count - a.items[0].count)[0]?.items[0];
  const mostLogged = replay.most_logged[0];
  const topRated = replay.top_rated[0];
  const previous = replay.previous_year;
  const finishedChange = previous ? percentChange(replay.finished.total, previous.finished_total) : null;
  // Same rule as the eras slide: an oldest title only means something next to newer ones.
  const eras = replay.eras && replay.eras.dated_count >= 2 && replay.eras.new_count < replay.eras.dated_count ? replay.eras : null;
  return (
    <Box
      sx={{
        width: CARD_WIDTH,
        p: 5,
        color: palette.textOnDark,
        fontFamily: 'inherit',
        background: `radial-gradient(90% 70% at 0% 0%, color-mix(in srgb, ${palette.primary} 28%, transparent), transparent 65%), radial-gradient(80% 60% at 100% 100%, color-mix(in srgb, ${palette.primary} 14%, transparent), transparent 70%), ${palette.surface}`,
      }}
    >
      <Typography sx={{ color: palette.primary, fontWeight: 700, letterSpacing: 3, fontSize: '0.8rem' }}>
        {t('replay.card.header')}
      </Typography>
      <Typography sx={{ fontWeight: 800, fontSize: '3rem', lineHeight: 1.1, mt: 1, mb: 4 }}>
        {richText(name ? t('replay.friendName', { name }) : t('replay.myCard'), {
          year: (
            <Box component="span" sx={{ color: palette.primary }}>
              {replay.year}
            </Box>
          ),
        })}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, mb: 3.5 }}>
        <CardStat value={replay.active_total} label={t('replay.titlesLogged')} />
        <CardStat value={replay.finished.total} label={t('replay.finished')} />
        <CardStat value={replay.logged_days} label={t('replay.activeDays')} />
        <CardStat value={replay.longest_streak?.days ?? 0} label={t('replay.dayStreak')} />
      </Box>
      {genre && <CardLine label={t('replay.card.topGenre')} value={genre.name} />}
      {mostLogged && <CardLine label={t('replay.card.mostLogged')} value={mediaDisplayTitle(mostLogged.entry)} />}
      {topRated && <CardLine label={t('replay.card.topRated')} value={mediaDisplayTitle(topRated)} />}
      {eras && (
        <CardLine
          label={t('replay.card.oldest')}
          value={`${mediaDisplayTitle(eras.oldest.entry)} (${eras.oldest.release_year})`}
        />
      )}
      {previous && finishedChange && (
        <CardLine label={t('replay.card.finishedVs', { year: previous.year })} value={finishedChange} />
      )}
    </Box>
  );
}

// "Download card" button; renders the card off-screen and saves it as a PNG.
export function ReplayShareButton({ replay }: { replay: YearReplay }) {
  const t = useT();
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const username = useAppSelector((state) => state.auth.username);

  const download = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    setFailed(false);
    try {
      const url = await toPng(cardRef.current, { pixelRatio: 2, width: CARD_WIDTH });
      const link = document.createElement('a');
      link.href = url;
      link.download = t('replay.card.fileName', { year: replay.year });
      link.click();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outlined" startIcon={<DownloadIcon />} onClick={download} disabled={busy}>
        {busy ? t('replay.card.creating') : t('replay.card.download')}
      </Button>
      {failed && (
        <Typography variant="caption" color="error" sx={{ width: '100%', textAlign: 'center' }}>
          {t('replay.card.failed')}
        </Typography>
      )}
      {/* Off-screen source for the image; not visible or read out. */}
      <Box aria-hidden sx={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
        <Box ref={cardRef}>
          <ShareCard replay={replay} name={viewingAs ?? username ?? ''} />
        </Box>
      </Box>
    </>
  );
}
