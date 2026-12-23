'use client';

import { Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import { LANGUAGES, LANGUAGE_NAMES, isLanguage, useLanguage, useT } from '@/i18n';
import { DEFAULT_PRIMARY_COLOR, palette } from '@/lib/palette';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setLanguage, setPrimaryColor } from '@/redux/slices/settingsSlice';
import { SettingGroup, SettingRow } from './parts';

// UI language and accent color; both apply at once and stay on this device.
export function AppearancePage() {
  const dispatch = useAppDispatch();
  const t = useT();
  const language = useLanguage();
  const primaryColor = useAppSelector((state) => state.settings.primaryColor);

  return (
    <SettingGroup>
      <SettingRow
        wide
        title={t('settings.appearance.languageTitle')}
        control={
          <TextField
            select
            fullWidth
            value={language}
            onChange={(event) => {
              if (isLanguage(event.target.value)) dispatch(setLanguage(event.target.value));
            }}
            slotProps={{ select: { SelectDisplayProps: { 'aria-label': t('settings.appearance.languageTitle') } } }}
          >
            {LANGUAGES.map((code) => (
              <MenuItem key={code} value={code}>
                {LANGUAGE_NAMES[code]}
              </MenuItem>
            ))}
          </TextField>
        }
      />
      <SettingRow
        wide
        title={t('settings.appearance.colorTitle')}
        hint={t('settings.appearance.colorHint')}
        control={
          <Box sx={{ display: 'flex', flexDirection: { xs: 'row', sm: 'row-reverse' }, alignItems: 'center', gap: 1.5 }}>
            <Box
              component="input"
              type="color"
              value={primaryColor}
              aria-label={t('settings.appearance.selectColorAria')}
              onChange={(event) => dispatch(setPrimaryColor(event.target.value))}
              sx={{
                width: 40,
                height: 40,
                p: 0,
                flexShrink: 0,
                border: `1px solid ${palette.borderStrong}`,
                borderRadius: '50%',
                overflow: 'hidden',
                background: 'none',
                cursor: 'pointer',
                '&::-webkit-color-swatch-wrapper': { p: 0 },
                '&::-webkit-color-swatch': { border: 'none' },
                '&::-moz-color-swatch': { border: 'none' },
                '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
              }}
            />
            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
              {primaryColor.toUpperCase()}
            </Typography>
            {primaryColor.toLowerCase() !== DEFAULT_PRIMARY_COLOR && (
              <Button onClick={() => dispatch(setPrimaryColor(DEFAULT_PRIMARY_COLOR))}>
                {t('settings.appearance.reset')}
              </Button>
            )}
          </Box>
        }
      />
    </SettingGroup>
  );
}
