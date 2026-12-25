'use client';

import { Box } from '@mui/material';
import { useT } from '@/i18n';
import type { MediaListItem } from '@/types/lists';

// "39 titles · 74%": how many titles a list has and how much of it is in the library, green when it is complete.
export function TitleCount({ items }: { items: MediaListItem[] }) {
  const t = useT();
  if (items.length === 0) return t('lists.empty');
  const owned = items.filter((item) => item.entry).length;
  const complete = owned === items.length;
  return (
    <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums' }}>
      {t('lists.titleCount', { count: items.length })}
      {' · '}
      <Box
        component="span"
        title={t('lists.inLibraryCount', { owned, count: items.length })}
        sx={complete ? { color: 'success.main', fontWeight: 600 } : undefined}
      >
        {/* Rounded down, so only a complete list says 100. */}
        {t('common.percent', { value: Math.floor((owned / items.length) * 100) })}
      </Box>
    </Box>
  );
}
