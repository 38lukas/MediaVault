'use client';

import { Box } from '@mui/material';
import { useT } from '@/i18n';
import type { MediaListItem } from '@/types/lists';
import { unifiedStatusLabel } from '@/types/media';

// "39 titles · 74%": how many titles a list has and how many of them are finished or played, green when all are.
export function TitleCount({ items }: { items: MediaListItem[] }) {
  const t = useT();
  if (items.length === 0) return t('lists.empty');
  const done = items.filter(
    (item) => item.entry && ['Finished', 'Played'].includes(unifiedStatusLabel(item.entry.status)),
  ).length;
  const complete = done === items.length;
  return (
    <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums' }}>
      {t('lists.titleCount', { count: items.length })}
      {' · '}
      <Box
        component="span"
        title={t('lists.finishedCount', { done, count: items.length })}
        sx={complete ? { color: 'success.main', fontWeight: 600 } : undefined}
      >
        {/* Rounded down, so only a complete list says 100. */}
        {t('common.percent', { value: Math.floor((done / items.length) * 100) })}
      </Box>
    </Box>
  );
}
