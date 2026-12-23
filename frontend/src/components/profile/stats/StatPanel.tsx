'use client';

import { Box, ButtonBase, Typography } from '@mui/material';
import { palette } from '@/lib/palette';

export interface StatPart {
  key: string;
  value: number;
  label: string;
  color: string;
  title?: string;
  onClick?: () => void;
}

interface StatPanelProps {
  total: number;
  totalLabel: string;
  parts: StatPart[];
}

// Compact card: the total on the left, beside it a bar with every part's share and the counts below it.
export function StatPanel({ total, totalLabel, parts }: StatPanelProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: { xs: 2, sm: 2.5 },
        px: { xs: 1.5, sm: 2 },
        py: 1.5,
        borderRadius: 2,
        border: `1px solid ${palette.borderSubtle}`,
        backgroundColor: palette.cardBg,
      }}
    >
      <Box sx={{ flexShrink: 0, minWidth: 52 }}>
        <Count value={total} label={totalLabel} color={palette.primary} large />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box
          aria-hidden
          sx={{ display: 'flex', gap: '2px', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: palette.borderSubtle }}
        >
          {parts.map(({ key, value, color }) => (
            // Switching the year slides the shares; tiny ones stay visible.
            <Box
              key={key}
              sx={{
                flex: `${value} 1 0`,
                minWidth: value > 0 ? 4 : 0,
                display: value > 0 ? 'block' : 'none',
                backgroundColor: color,
                transition: 'flex-grow 400ms cubic-bezier(0.2, 0, 0, 1)',
              }}
            />
          ))}
        </Box>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: { xs: 'flex-start', sm: 'space-between' },
            columnGap: { xs: 1.5, sm: 0.5 },
            rowGap: 0.5,
            mt: 0.75,
          }}
        >
          {parts.map(({ key, value, label, color, title, onClick }) =>
            onClick ? (
              <ButtonBase
                key={key}
                disabled={value === 0}
                onClick={onClick}
                title={title}
                sx={{
                  display: 'block',
                  textAlign: 'left',
                  // The hover area reaches past the text without moving it.
                  px: 0.75,
                  mx: -0.75,
                  py: 0.25,
                  borderRadius: 1,
                  transition: 'background-color 150ms',
                  '&:hover': { backgroundColor: palette.selectedBg },
                  '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}` },
                }}
              >
                <Count value={value} label={label} dot={color} />
              </ButtonBase>
            ) : (
              <Box key={key} sx={{ py: 0.25 }}>
                <Count value={value} label={label} dot={color} />
              </Box>
            ),
          )}
        </Box>
      </Box>
    </Box>
  );
}

interface CountProps {
  value: number;
  label: string;
  color?: string;
  dot?: string;
  large?: boolean;
}

function Count({ value, label, color = palette.textOnDark, dot, large = false }: CountProps) {
  return (
    <>
      <Box
        component="span"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          fontSize: large ? '1.75rem' : '1rem',
          fontWeight: 700,
          lineHeight: 1.25,
          fontVariantNumeric: 'tabular-nums',
          color: value === 0 ? palette.textDisabled : color,
        }}
      >
        {dot && (
          <Box
            aria-hidden
            component="span"
            sx={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: dot, opacity: value === 0 ? 0.35 : 1 }}
          />
        )}
        {value}
      </Box>
      <Typography
        component="span"
        sx={{ display: 'block', fontSize: '0.75rem', lineHeight: 1.35, whiteSpace: 'nowrap', color: 'text.secondary' }}
      >
        {label}
      </Typography>
    </>
  );
}
