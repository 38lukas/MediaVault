import { Box } from '@mui/material';

// The monogram (an M whose V is lit) in the current text color, sized to sit beside the word mark.
// Same shape as app/icon.svg.
export function LogoMark() {
  return (
    <Box
      component="svg"
      viewBox="5 10 54 48"
      aria-hidden
      sx={{
        height: '0.86em',
        width: 'auto',
        flexShrink: 0,
        overflow: 'visible',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        filter: 'drop-shadow(0 0 5px color-mix(in srgb, currentColor 45%, transparent))',
      }}
    >
      <path d="M10 53V15M54 53V15" opacity={0.6} />
      <path d="M10 15L32 53L54 15" />
    </Box>
  );
}
