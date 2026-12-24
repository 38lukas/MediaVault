'use client';

import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { ParticleCanvas } from '@/components/ambient/ParticleCanvas';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { AvatarImage } from '@/components/profile/AvatarImage';
import { ProfileBackground } from '@/components/profile/backgrounds/ProfileBackground';
import { AvatarFrame } from '@/components/profile/frames/AvatarFrame';
import { useT } from '@/i18n';
import { DEFAULT_PRIMARY_COLOR, palette } from '@/lib/palette';
import { useGetOwnSettingsQuery, useRemoveAvatarMutation } from '@/redux/api';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setParticles, setPrimaryColor } from '@/redux/slices/settingsSlice';
import { AVATAR_FRAMES, PROFILE_BACKGROUNDS } from '@/types/profile';
import { PreviewGrid, PreviewOption } from './PreviewOption';
import { useSaveFeedback, useSaveSettings } from './SaveFeedback';
import { SettingGroup, SettingRow } from './parts';

const AVATAR_PREVIEW_SX = { width: 56, height: 56, borderRadius: 1.5 };

// Everything about looks in one place; accent colour and moving background belong to this device.
export function DesignPage() {
  const t = useT();
  const dispatch = useAppDispatch();
  const particles = useAppSelector((state) => state.settings.particles);
  const primaryColor = useAppSelector((state) => state.settings.primaryColor);
  const { data: settings } = useGetOwnSettingsQuery();
  const save = useSaveSettings();
  const report = useSaveFeedback();
  const [removeAvatar, { isLoading: removing }] = useRemoveAvatarMutation();
  const [asking, setAsking] = useState(false);

  const remove = async () => {
    const request = removeAvatar().unwrap();
    report(request);
    await request.catch(() => undefined);
    setAsking(false);
  };

  return (
    <>
      <SettingGroup>
        <SettingRow
          wide
          title={t('settings.design.colorTitle')}
          hint={t('settings.design.colorHint')}
          note={t('settings.deviceOnly')}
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
        <SettingRow
          title={t('settings.profile.picture')}
          hint={t('settings.profile.pictureHint')}
          control={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <AvatarImage src={settings?.avatar_path} still sx={{ width: 48, height: 48, borderRadius: 1.5 }} />
              <Button
                variant="outlined"
                color="error"
                disabled={!settings?.avatar_path}
                onClick={() => setAsking(true)}
              >
                {t('common.delete')}
              </Button>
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
              onSelect={() => save({ profile_background: id })}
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
                    <AvatarImage src={settings?.avatar_path} sx={AVATAR_PREVIEW_SX} />
                  </AvatarFrame>
                </Box>
              }
              selected={id === (settings?.profile_avatar_frame ?? 'none')}
              onSelect={() => save({ profile_avatar_frame: id })}
            />
          ))}
        </PreviewGrid>
      </SettingGroup>
      <ConfirmDialog
        open={asking}
        title={t('settings.profile.pictureDelete')}
        text={t('settings.profile.pictureDeleteText')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        pending={removing}
        onCancel={() => setAsking(false)}
        onConfirm={() => void remove()}
      />
    </>
  );
}
