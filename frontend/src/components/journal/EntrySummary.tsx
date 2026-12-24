'use client';

import { Box, Typography } from '@mui/material';
import { StatusLabel } from '@/components/common/StatusLabel';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { mediaDisplayTitle, type MediaItem } from '@/types/media';
import { EntryCover } from './EntryCover';

// Cover, title, type and status of a library entry in a search result row.
export function EntrySummary({ item, coverWidth }: { item: MediaItem; coverWidth: number }) {
  const t = useT();
  const title = mediaDisplayTitle(item);
  return (
    <>
      <EntryCover src={item.poster_path} title={title} width={coverWidth} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" noWrap title={title} sx={{ fontWeight: 600, lineHeight: 1.4 }}>
          {title}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            fontSize: '0.75rem',
            lineHeight: 1.5,
            color: 'text.secondary',
          }}
        >
          {mediaTypeLabel(t, item.media_type)}
          <StatusLabel status={item.status} />
        </Box>
      </Box>
    </>
  );
}
