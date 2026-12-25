'use client';

import { Box, ButtonBase, CircularProgress, Typography } from '@mui/material';
import { MediaCover } from '@/components/media/MediaCover';
import { useT } from '@/i18n';
import { AddIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import type { ListTitle } from '@/types/lists';

// Fades a cover that stands for a title outside the library.
export const missingCoverSx = { filter: 'grayscale(1)', opacity: 0.4 } as const;

// Place of a title that is not in the library: a faded cover, and a plus for the owner that adds it.
export function MissingCard({
  missing,
  loading,
  onAdd,
}: {
  missing: ListTitle;
  loading: boolean;
  onAdd?: () => void;
}) {
  const t = useT();
  const content = (
    <>
      <Box className="missing-cover" sx={{ height: '100%', transition: 'opacity 0.22s, filter 0.22s', ...missingCoverSx }}>
        <MediaCover src={missing.poster_path} title={missing.title} mediaType={missing.media_type} decorative lazy />
      </Box>
      {onAdd && (
        <Box
          className="missing-add"
          sx={{
            position: 'absolute',
            // Small covers leave the lower part to the title.
            inset: { xs: '0 0 38% 0', sm: 0 },
            m: 'auto',
            width: { xs: 34, sm: 44 },
            height: { xs: 34, sm: 44 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            color: palette.primary,
            border: `1px solid ${palette.primary}`,
            backgroundColor: 'rgba(0,0,0,0.75)',
            transition: 'box-shadow 0.22s',
          }}
        >
          {loading ? <CircularProgress size={20} color="inherit" /> : <AddIcon />}
        </Box>
      )}
      <Typography
        variant="caption"
        sx={{
          position: 'absolute',
          insetInline: 0,
          bottom: 0,
          px: { xs: 0.5, sm: 1 },
          pt: 3,
          pb: 1,
          color: '#fff',
          fontWeight: 600,
          lineHeight: 1.3,
          textAlign: 'center',
          overflowWrap: 'anywhere',
          background: 'linear-gradient(transparent, rgba(0,0,0,0.9))',
        }}
      >
        <Box
          component="span"
          sx={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
        >
          {missing.title}
        </Box>
      </Typography>
    </>
  );
  const sx = {
    position: 'relative',
    display: 'block',
    width: '100%',
    aspectRatio: '2 / 3',
    borderRadius: 2,
    overflow: 'hidden',
    outline: `1.5px dashed ${palette.border}`,
    outlineOffset: -1.5,
    backgroundColor: palette.paper,
  } as const;

  if (!onAdd) {
    return (
      <Box role="group" aria-label={`${missing.title}, ${t('lists.missing')}`} sx={sx}>
        {content}
      </Box>
    );
  }
  return (
    <ButtonBase
      aria-label={t('lists.addMissingAria', { title: missing.title })}
      aria-busy={loading}
      onClick={onAdd}
      sx={{
        ...sx,
        '&:hover, &:focus-visible': {
          '& .missing-cover': { filter: 'none', opacity: 0.75 },
          '& .missing-add': { boxShadow: `0 0 18px ${palette.primary}99` },
        },
        '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 3 },
      }}
    >
      {content}
    </ButtonBase>
  );
}
