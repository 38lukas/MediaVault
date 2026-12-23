import { palette } from '@/lib/palette';

export const COMPACT_HEIGHT = { xs: 40, sm: 36 };

// Outlined box around small inline controls, only as wide as its content.
export const compactFieldSx = {
  display: 'inline-flex',
  alignItems: 'center',
  height: COMPACT_HEIGHT,
  border: `1px solid ${palette.borderStrong}`,
  borderRadius: '8px',
  fontSize: { xs: '1rem', sm: '0.875rem' },
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
  transition: 'border-color 150ms',
  'fieldset:not(:disabled) &:hover, &:focus-within': { borderColor: palette.primary },
} as const;

// Input without its own frame, for use inside a compact field. 1rem on phones stops the iOS focus zoom.
export const bareInputSx = {
  p: 0,
  border: 0,
  outline: 0,
  background: 'none',
  color: 'inherit',
  font: 'inherit',
  fontVariantNumeric: 'inherit',
  '&::placeholder': { color: 'rgba(255,255,255,0.5)', opacity: 1 },
} as const;
