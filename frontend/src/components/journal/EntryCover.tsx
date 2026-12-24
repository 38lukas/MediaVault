import { Box } from '@mui/material';
import { palette } from '@/lib/palette';

// Small poster in journal rows; the first letter stands in for a missing one.
export function EntryCover({ src, title, width }: { src?: string | null; title: string; width: number }) {
  return (
    <Box
      sx={{
        width,
        aspectRatio: '2 / 3',
        flexShrink: 0,
        borderRadius: 0.5,
        overflow: 'hidden',
        backgroundColor: palette.paper,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '0.8125rem',
        fontWeight: 700,
      }}
    >
      {src ? (
        <Box
          component="img"
          loading="lazy"
          src={src}
          alt=""
          draggable={false}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        title.slice(0, 1)
      )}
    </Box>
  );
}
