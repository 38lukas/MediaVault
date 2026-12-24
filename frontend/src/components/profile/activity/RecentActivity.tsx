'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { ArrowRightAltIcon } from '@/lib/icons';
import { Box, IconButton } from '@mui/material';
import { EmptyState } from '@/components/common/EmptyState';
import { SectionDivider } from '@/components/common/SectionDivider';
import { MediaCard } from '@/components/media/MediaCard';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { useAppDispatch } from '@/redux/hooks';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import type { MediaItem } from '@/types/media';

interface RecentActivityProps {
  items: MediaItem[];
}

// Recent activity section with a compact media card grid.
export function RecentActivity({ items }: RecentActivityProps) {
  const dispatch = useAppDispatch();
  const t = useT();
  const openEntry = useCallback((item: MediaItem) => dispatch(openEditMediaModal(item)), [dispatch]);

  return (
    <Box>
      <SectionDivider
        label={t('activity.title')}
        endAction={
          <IconButton
            component={Link}
            href="/activity"
            size="small"
            aria-label={t('activity.showAll')}
            sx={{
              p: 0,
              // 40px tap target on phones.
              width: { xs: 40, sm: 'auto' },
              height: { xs: 40, sm: 'auto' },
              color: palette.textOnDark,
              '&:hover': { backgroundColor: 'transparent', color: palette.textOnDark },
            }}
          >
            <ArrowRightAltIcon sx={{ fontSize: '1.75rem' }} />
          </IconButton>
        }
      />
      {items.length === 0 ? (
        <EmptyState small title={t('activity.empty')} />
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(3, minmax(0, 1fr))',
              sm: 'repeat(4, minmax(0, 1fr))',
              md: 'repeat(6, minmax(0, 1fr))',
              lg: 'repeat(8, minmax(0, 1fr))',
            },
            gap: { xs: 1.25, md: 2 },
            // Eight titles arrive; three or six columns show only the full rows.
            '& > :nth-of-type(n + 7)': { display: { xs: 'none', sm: 'block', md: 'none', lg: 'block' } },
          }}
        >
          {items.map((item) => (
            <Box key={item.id} sx={{ minWidth: 0 }}>
              <MediaCard item={item} onSelect={openEntry} />
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
