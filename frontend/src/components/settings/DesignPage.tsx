'use client';

import { useState } from 'react';
import { Alert, Box, Button, Typography } from '@mui/material';
import { ParticleCanvas } from '@/components/ambient/ParticleCanvas';
import { AvatarImage } from '@/components/profile/AvatarImage';
import { ProfileBackground } from '@/components/profile/backgrounds/ProfileBackground';
import { AvatarFrame } from '@/components/profile/frames/AvatarFrame';
import { useT } from '@/i18n';
import { DEFAULT_PRIMARY_COLOR, palette } from '@/lib/palette';
import { useGetUserSettingsQuery, useUpdateUserSettingsMutation, type UserSettingsUpdate } from '@/redux/api';
import { userEndpoints } from '@/redux/api/userEndpoints';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setParticles, setPrimaryColor } from '@/redux/slices/settingsSlice';
import { AVATAR_FRAMES, PROFILE_BACKGROUNDS } from '@/types/profile';
import { getApiErrorMessage } from '@/utils/apiError';
import { PreviewGrid, PreviewOption } from './PreviewOption';
import { SettingGroup, SettingRow } from './parts';

const AVATAR_PREVIEW_SX = { width: 56, height: 56, borderRadius: 1.5, backgroundColor: palette.surfaceElevated };

// Everything about the look in one place; each choice applies at once. Color and moving background stay on
// this device, profile background and avatar frame are saved to the account.
export function DesignPage() {
  const dispatch = useAppDispatch();
  const t = useT();
  const particles = useAppSelector((state) => state.settings.particles);
  const primaryColor = useAppSelector((state) => state.settings.primaryColor);
  const { data: settings } = useGetUserSettingsQuery();
  const [update] = useUpdateUserSettingsMutation();
  const [error, setError] = useState<string | null>(null);

  // Shown as chosen right away; taken back if saving fails.
  const choose = async (change: UserSettingsUpdate) => {
    setError(null);
    const shown = dispatch(
      userEndpoints.util.updateQueryData('getUserSettings', undefined, (draft) => void Object.assign(draft, change)),
    );
    try {
      await update(change).unwrap();
    } catch (failure) {
      shown.undo();
      setError(getApiErrorMessage(failure, t('common.saveFailed'), t));
    }
  };

  return (
    <>
      <SettingGroup>
        <SettingRow
          wide
          title={t('settings.design.colorTitle')}
          hint={t('settings.design.colorHint')}
          control={
            <Box sx={{ display: 'flex', flexDirection: { xs: 'row', sm: 'row-reverse' }, alignItems: 'center', gap: 1.5 }}>
              <Box
                component="input"
                type="color"
                value={primaryColor}
                aria-label={t('settings.design.selectColorAria')}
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
                  {t('settings.design.reset')}
                </Button>
              )}
            </Box>
          }
        />
      </SettingGroup>
      <SettingGroup title={t('settings.design.particlesTitle')} hint={t('settings.design.particlesHint')}>
        <PreviewGrid>
          {PROFILE_BACKGROUNDS.map((id) => (
            <PreviewOption
              key={id}
              label={t(`profileBackground.${id}`)}
              preview={id !== 'none' && <ParticleCanvas theme={id} />}
              selected={id === particles}
              onSelect={() => dispatch(setParticles(id))}
            />
          ))}
        </PreviewGrid>
      </SettingGroup>
      <SettingGroup title={t('settings.profile.backgroundTitle')} hint={t('settings.profile.backgroundHint')}>
        <PreviewGrid>
          {PROFILE_BACKGROUNDS.map((id) => (
            <PreviewOption
              key={id}
              label={t(`profileBackground.${id}`)}
              preview={<ProfileBackground id={id} dimmed={false} />}
              selected={id === (settings?.profile_background ?? 'none')}
              onSelect={() => choose({ profile_background: id })}
            />
          ))}
        </PreviewGrid>
      </SettingGroup>
      <SettingGroup title={t('settings.profile.frameTitle')} hint={t('settings.profile.frameHint')}>
        <PreviewGrid>
          {AVATAR_FRAMES.map((id) => (
            <PreviewOption
              key={id}
              label={t(`avatarFrame.${id}`)}
              preview={
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AvatarFrame id={id}>
                    {settings?.avatar_path ? (
                      <AvatarImage src={settings.avatar_path} sx={AVATAR_PREVIEW_SX} />
                    ) : (
                      <Box sx={AVATAR_PREVIEW_SX} />
                    )}
                  </AvatarFrame>
                </Box>
              }
              selected={id === (settings?.profile_avatar_frame ?? 'none')}
              onSelect={() => choose({ profile_avatar_frame: id })}
            />
          ))}
        </PreviewGrid>
      </SettingGroup>
      {error && (
        <Alert severity="error" sx={{ position: 'sticky', bottom: { xs: 88, sm: 16 }, mt: 2 }}>
          {error}
        </Alert>
      )}
    </>
  );
}
