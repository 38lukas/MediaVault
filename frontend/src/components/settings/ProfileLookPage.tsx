'use client';

import type { ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { ProfileBackground } from '@/components/profile/backgrounds/ProfileBackground';
import { AvatarImage } from '@/components/profile/AvatarImage';
import { AvatarFrame } from '@/components/profile/frames/AvatarFrame';
import { palette } from '@/lib/palette';
import { useGetUserSettingsQuery } from '@/redux/api';
import { useT } from '@/i18n';
import { AVATAR_FRAMES, PROFILE_BACKGROUNDS } from '@/types/profile';
import { ApplyBar, SettingGroup } from './parts';
import { useSaveUserSettings, useSettingsDraft } from './useSettingsDraft';

const AVATAR_PREVIEW_SX = { width: 56, height: 56, borderRadius: 1.5, backgroundColor: palette.surfaceElevated };

// Tiles side by side: three, or all six in one row on large screens.
function PreviewGrid({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))', lg: 'repeat(6, minmax(0, 1fr))' },
        gap: { xs: 1, sm: 1.5 },
        pt: 1.5,
      }}
    >
      {children}
    </Box>
  );
}

// Picker tile: a live mini preview with its name; the selected one gets a primary border.
function PreviewOption({
  label,
  preview,
  selected,
  onSelect,
}: {
  label: string;
  preview: ReactNode;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <ButtonBase
      onClick={onSelect}
      aria-pressed={selected}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        minWidth: 0,
        borderRadius: 2,
        overflow: 'hidden',
        border: `2px solid ${selected ? palette.primary : palette.borderSubtle}`,
        backgroundColor: palette.fieldBg,
        transition: 'border-color 150ms',
        '&:hover': { borderColor: selected ? palette.primary : palette.borderStrong },
        '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
      }}
    >
      <Box sx={{ position: 'relative', height: 96, backgroundColor: palette.surface }}>{preview}</Box>
      <Typography
        variant="body2"
        sx={{ px: 0.25, py: 0.75, fontWeight: 600, overflowWrap: 'anywhere', color: selected ? palette.primary : 'text.primary' }}
      >
        {label}
      </Typography>
    </ButtonBase>
  );
}

// Header background and avatar frame of the profile.
export function ProfileLookPage() {
  const t = useT();
  const { data: settings } = useGetUserSettingsQuery();
  const save = useSaveUserSettings();
  const { current, changes, dirty, change, discard } = useSettingsDraft('profile-look', {
    profile_background: settings?.profile_background ?? 'none',
    profile_avatar_frame: settings?.profile_avatar_frame ?? 'none',
  });

  return (
    <>
      <SettingGroup title={t('settings.profile.backgroundTitle')} hint={t('settings.profile.backgroundHint')}>
        <PreviewGrid>
          {PROFILE_BACKGROUNDS.map((id) => (
            <PreviewOption
              key={id}
              label={t(`profileBackground.${id}`)}
              preview={<ProfileBackground id={id} dimmed={false} />}
              selected={id === current.profile_background}
              onSelect={() => change({ profile_background: id })}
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
              selected={id === current.profile_avatar_frame}
              onSelect={() => change({ profile_avatar_frame: id })}
            />
          ))}
        </PreviewGrid>
      </SettingGroup>
      <ApplyBar
        dirty={dirty}
        onApply={async () => {
          await save(changes);
          discard();
        }}
        onDiscard={discard}
      />
    </>
  );
}
