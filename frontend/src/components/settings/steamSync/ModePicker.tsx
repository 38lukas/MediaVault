'use client';

import { type ElementType } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { palette } from '@/lib/palette';
import { useT, type TranslationKey } from '@/i18n';

export type ModeOption<T extends string> = { value: T; title: TranslationKey; hint: TranslationKey; icon: ElementType };

// A setting with three selectable cards (radio group).
export function ModePicker<T extends string>({
  title: heading,
  hint: description,
  options,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  options: ModeOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const t = useT();
  return (
    <Box sx={{ py: 1.5 }}>
      <Typography variant="body1" sx={{ fontWeight: 600 }}>
        {heading}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
        {description}
      </Typography>
      <Box
        role="radiogroup"
        aria-label={heading}
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 1.25 }}
      >
        {options.map(({ value: option, title, hint, icon: Icon }) => {
          const selected = option === value;
          return (
            <ButtonBase
              key={option}
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option)}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                textAlign: 'left',
                gap: 0.75,
                p: 1.5,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: selected ? palette.primary : palette.borderMuted,
                backgroundColor: selected ? `color-mix(in srgb, ${palette.primary} 10%, transparent)` : palette.fieldBg,
                transition: 'border-color 150ms ease, background-color 150ms ease',
                '&:hover': { borderColor: selected ? palette.primary : palette.borderSelected },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                <Icon sx={{ fontSize: 18, color: selected ? palette.primary : 'text.secondary' }} />
                <Typography variant="body2" sx={{ fontWeight: 700, flex: 1 }}>
                  {t(title)}
                </Typography>
                <Box
                  sx={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    border: '2px solid',
                    borderColor: selected ? palette.primary : palette.borderStrong,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {selected && <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: palette.primary }} />}
                </Box>
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.45 }}>
                {t(hint)}
              </Typography>
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}
