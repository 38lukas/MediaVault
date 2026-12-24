import { palette } from '@/lib/palette';

// Small grey line that can be clicked (streaming services, lists).
export const quietLineSx = {
  gap: 0.75,
  minHeight: { xs: 40, sm: 28 },
  borderRadius: 1,
  color: 'text.secondary',
  transition: 'color 150ms',
  '&:hover': { color: palette.textOnDark },
  '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
} as const;
