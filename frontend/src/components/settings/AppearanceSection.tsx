'use client';

import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { LANGUAGES, LANGUAGE_NAMES, isLanguage, useLanguage, useT } from '@/i18n';
import { DEFAULT_PRIMARY_COLOR } from '@/lib/palette';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setLanguage, setPrimaryColor } from '@/redux/slices/settingsSlice';

// Appearance settings: UI language and primary accent color.
export function AppearanceSection() {
  const dispatch = useAppDispatch();
  const t = useT();
  const language = useLanguage();
  const primaryColor = useAppSelector((state) => state.settings.primaryColor);

  return (
    <Stack spacing={4} sx={{ minWidth: 0 }}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {t('settings.appearance.languageTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {t('settings.appearance.languageHint')}
          </Typography>
        </Box>
        <TextField
          select
          label={t('settings.appearance.languageTitle')}
          value={language}
          onChange={(event) => {
            if (isLanguage(event.target.value)) dispatch(setLanguage(event.target.value));
          }}
          sx={{ width: { xs: '100%', sm: 220 } }}
        >
          {LANGUAGES.map((code) => (
            <MenuItem key={code} value={code}>
              {LANGUAGE_NAMES[code]}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Stack spacing={2.5}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {t('settings.appearance.colorTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {t('settings.appearance.colorHint')}
          </Typography>
        </Box>
        <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <TextField
            label={t('settings.appearance.selectColor')}
            type="color"
            value={primaryColor}
            onChange={(event) => dispatch(setPrimaryColor(event.target.value))}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: {
                'aria-label': t('settings.appearance.selectColorAria'),
                sx: { width: 76, height: 52, p: 0.5, cursor: 'pointer' },
              },
            }}
            sx={{ width: { xs: '100%', sm: 140 } }}
          />
          <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
            {primaryColor.toUpperCase()}
          </Typography>
          <Button
            variant="text"
            onClick={() => dispatch(setPrimaryColor(DEFAULT_PRIMARY_COLOR))}
            disabled={primaryColor.toLowerCase() === DEFAULT_PRIMARY_COLOR}
          >
            {t('settings.appearance.reset')}
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}
