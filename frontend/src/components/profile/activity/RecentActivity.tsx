'use client';

import Link from 'next/link';
import { ArrowRightAltIcon } from '@/lib/icons';
import { Box, IconButton } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { MediaGrid } from '@/components/media/MediaGrid';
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
      <MediaGrid
        items={items}
        cardSize={1}
        emptyMessage={t('activity.empty')}
        onItemClick={(item) => dispatch(openEditMediaModal(item))}
      />
    </Box>
  );
}
