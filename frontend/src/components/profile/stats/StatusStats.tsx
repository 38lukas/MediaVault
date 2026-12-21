'use client';

import { useRouter } from 'next/navigation';
import { Box, ButtonBase, Typography } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useT } from '@/i18n';
import { statusLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { useAppDispatch } from '@/redux/hooks';
import { showOnlyStatus } from '@/redux/slices/libraryUiSlice';
import { UNIFIED_STATUS_FILTERS, unifiedStatusLabel } from '@/types/media';
import { getStatusColor } from '@/utils/mediaStatus';

// Same height as the finished-count chips above.
const CHIP_HEIGHT = 40;

interface StatusStatsProps {
  // Entry count per stored status, as sent by the backend.
  counts: Record<string, number>;
}

// Library entries per unified status (the library's groups); a chip opens the library filtered to it.
export function StatusStats({ counts }: StatusStatsProps) {
  const t = useT();
  const dispatch = useAppDispatch();
  const router = useRouter();

  const unified = new Map<string, number>();
  for (const [status, count] of Object.entries(counts)) {
    const key = unifiedStatusLabel(status);
    unified.set(key, (unified.get(key) ?? 0) + count);
  }
  const total = [...unified.values()].reduce((sum, count) => sum + count, 0);

  const openLibrary = (status: string) => {
    dispatch(showOnlyStatus(status));
    router.push('/library');
  };

  return (
    <Box sx={{ minWidth: 0 }}>
      <SectionDivider label={t('profile.byStatus')} />
      <Box
        sx={{
          // Two tile columns on phones, a wrapping row from sm.
          display: { xs: 'grid', sm: 'flex' },
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          flexWrap: 'wrap',
          alignItems: 'stretch',
          gap: 1,
        }}
      >
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            px: 1.75,
            gridColumn: { xs: '1 / -1', sm: 'auto' },
            height: CHIP_HEIGHT,
            borderRadius: 1.5,
            border: `1px solid ${palette.primary}`,
            backgroundColor: palette.surface,
          }}
        >
          <Typography variant="h6" component="span" sx={{ fontWeight: 700, color: palette.primary, lineHeight: 1.2 }}>
            {total}
          </Typography>
          <Typography variant="h6" component="span" sx={{ fontWeight: 400, color: palette.primary, lineHeight: 1.2 }}>
            {t('profile.total')}
          </Typography>
        </Box>

        {UNIFIED_STATUS_FILTERS.map((status) => {
          const count = unified.get(status) ?? 0;
          const colors = getStatusColor(status);
          const label = statusLabel(t, status);
          return (
            <ButtonBase
              key={status}
              disabled={count === 0}
              onClick={() => openLibrary(status)}
              title={t('profile.openStatus', { status: label })}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1.25,
                minWidth: 0,
                height: CHIP_HEIGHT,
                borderRadius: 1.5,
                border: `1px solid ${palette.borderSubtle}`,
                backgroundColor: palette.fieldBg,
                opacity: count === 0 ? 0.45 : 1,
                transition: 'transform 120ms, border-color 120ms',
                '&:hover': { borderColor: palette.borderStrong, transform: 'translateY(-1px)' },
              }}
            >
              <Typography
                variant="body1"
                component="span"
                sx={{ fontWeight: 700, color: colors.color, lineHeight: 1.2 }}
              >
                {count}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {label}
              </Typography>
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}
