'use client';

import { useRouter } from 'next/navigation';
import { Box } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { useT } from '@/i18n';
import { statusLabel } from '@/i18n/labels';
import { useAppDispatch } from '@/redux/hooks';
import { showOnlyStatus } from '@/redux/slices/libraryUiSlice';
import { UNIFIED_STATUS_FILTERS, unifiedStatusLabel } from '@/types/media';
import { getStatusColor } from '@/utils/mediaStatus';
import { StatTile, StatTiles } from './StatTiles';

interface StatusStatsProps {
  // Entry count per stored status, as sent by the backend.
  counts: Record<string, number>;
}

// Library entries per unified status (the library's groups); a tile opens the library filtered to it.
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
      <StatTiles>
        <StatTile total value={total} label={t('profile.total')} span={{ xs: 2 }} />
        {UNIFIED_STATUS_FILTERS.map((status) => {
          const label = statusLabel(t, status);
          return (
            <StatTile
              key={status}
              value={unified.get(status) ?? 0}
              label={label}
              dotColor={getStatusColor(status).color}
              title={t('profile.openStatus', { status: label })}
              onClick={() => openLibrary(status)}
            />
          );
        })}
      </StatTiles>
    </Box>
  );
}
