'use client';

import { useState } from 'react';
import { Alert, Box, Button, ButtonBase, Checkbox, Stack, Typography } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { ProfileBackground } from '@/components/profile/backgrounds/ProfileBackground';
import { AvatarFrame } from '@/components/profile/frames/AvatarFrame';
import { VisibilityIcon, VisibilityOffIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useAppSelector } from '@/redux/hooks';
import { useGetUserSettingsQuery, useUpdateUserSettingsMutation } from '@/redux/api';
import { useT } from '@/i18n';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  AVATAR_FRAMES,
  PROFILE_BACKGROUNDS,
  PROFILE_SECTIONS,
  type AvatarFrameId,
  type ProfileBackgroundId,
} from '@/types/profile';

// One profile element as a card: title on the left, an eye checkbox on the right (open eye = shown).
// Cards are separate so more per-element options can be added to each later.
function ProfileElementCard({
  label,
  visible,
  onToggle,
}: {
  label: string;
  visible: boolean;
  onToggle: (visible: boolean) => void;
}) {
  const t = useT();
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        px: 2,
        py: 1,
        borderRadius: 2,
        border: `1px solid ${visible ? palette.border : palette.borderSubtle}`,
        backgroundColor: palette.fieldBg,
      }}
    >
      <Typography sx={{ fontWeight: 600, color: visible ? 'text.primary' : 'text.secondary' }}>
        {label}
      </Typography>
      <Checkbox
        checked={visible}
        onChange={(e) => onToggle(e.target.checked)}
        icon={<VisibilityOffIcon />}
        checkedIcon={<VisibilityIcon />}
        slotProps={{
          input: {
            'aria-label': t(visible ? 'settings.profile.hideAria' : 'settings.profile.showAria', {
              label,
            }),
          },
        }}
        sx={{ color: 'text.secondary', '&.Mui-checked': { color: palette.primary } }}
      />
    </Box>
  );
}

// Picker tile: a live mini preview with its name; the selected one gets a primary border.
function PreviewOption({
  label,
  preview,
  selected,
  disabled,
  onSelect,
}: {
  label: string;
  preview: React.ReactNode;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  return (
    <ButtonBase
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        width: { xs: 'calc(50% - 8px)', sm: 180 },
        minWidth: 0,
        borderRadius: 2,
        overflow: 'hidden',
        border: `2px solid ${selected ? palette.primary : palette.borderSubtle}`,
        backgroundColor: palette.fieldBg,
        transition: 'border-color 150ms',
        '&:hover': { borderColor: selected ? palette.primary : palette.borderStrong },
      }}
    >
      <Box sx={{ position: 'relative', height: 96, backgroundColor: palette.surface }}>{preview}</Box>
      <Typography
        variant="body2"
        sx={{ py: 0.75, fontWeight: 600, color: selected ? palette.primary : 'text.primary' }}
      >
        {label}
      </Typography>
    </ButtonBase>
  );
}

// Profile settings: header background, avatar frame and visible elements. All changes are a draft until Apply.
export function ProfileSection() {
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const { data: settings, isLoading } = useGetUserSettingsQuery(undefined, { skip: !username });
  const [updateUserSettings, updateState] = useUpdateUserSettingsMutation();
  const [draft, setDraft] = useState<string[] | null>(null);
  const [backgroundDraft, setBackgroundDraft] = useState<ProfileBackgroundId | null>(null);

  const savedHidden = settings?.profile_hidden_sections ?? [];
  const hidden = draft ?? savedHidden;
  const hiddenDirty =
    draft != null &&
    (draft.length !== savedHidden.length || draft.some((id) => !savedHidden.includes(id)));

  const savedBackground = (settings?.profile_background ?? 'none') as ProfileBackgroundId;
  const background = backgroundDraft ?? savedBackground;
  const backgroundDirty = backgroundDraft != null && backgroundDraft !== savedBackground;

  const [frameDraft, setFrameDraft] = useState<AvatarFrameId | null>(null);
  const savedFrame = (settings?.profile_avatar_frame ?? 'none') as AvatarFrameId;
  const frame = frameDraft ?? savedFrame;
  const frameDirty = frameDraft != null && frameDraft !== savedFrame;

  const dirty = hiddenDirty || backgroundDirty || frameDirty;

  const handleToggle = (id: string, visible: boolean) => {
    const without = hidden.filter((hiddenId) => hiddenId !== id);
    setDraft(visible ? without : [...without, id]);
  };

  const handleDiscard = () => {
    setDraft(null);
    setBackgroundDraft(null);
    setFrameDraft(null);
  };

  const handleApply = async () => {
    if (!dirty) return;
    try {
      await updateUserSettings({
        ...(hiddenDirty && draft ? { profile_hidden_sections: draft } : {}),
        ...(backgroundDirty && backgroundDraft ? { profile_background: backgroundDraft } : {}),
        ...(frameDirty && frameDraft ? { profile_avatar_frame: frameDraft } : {}),
      }).unwrap();
      handleDiscard();
    } catch {
      // Keep the draft so the user can try again.
    }
  };

  if (isLoading && !settings) {
    return (
      <Loader label={t('loading.settings')} size="section" />
    );
  }

  return (
    <Stack spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontWeight: 700 }}>{t('settings.profile.backgroundTitle')}</Typography>
      <Typography variant="body2" color="text.secondary">
        {t('settings.profile.backgroundHint')}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, pb: 2 }}>
        {PROFILE_BACKGROUNDS.map((id) => (
          <PreviewOption
            key={id}
            label={t(`profileBackground.${id}`)}
            preview={<ProfileBackground id={id} dimmed={false} />}
            selected={id === background}
            disabled={updateState.isLoading}
            onSelect={() => setBackgroundDraft(id)}
          />
        ))}
      </Box>

      <Typography sx={{ fontWeight: 700 }}>{t('settings.profile.frameTitle')}</Typography>
      <Typography variant="body2" color="text.secondary">
        {t('settings.profile.frameHint')}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, pb: 2 }}>
        {AVATAR_FRAMES.map((id) => (
          <PreviewOption
            key={id}
            label={t(`avatarFrame.${id}`)}
            preview={
              <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AvatarFrame id={id}>
                  <Box
                    component={settings?.avatar_path ? 'img' : 'div'}
                    src={settings?.avatar_path ?? undefined}
                    alt=""
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: 1.5,
                      objectFit: 'cover',
                      display: 'block',
                      backgroundColor: palette.surfaceElevated,
                    }}
                  />
                </AvatarFrame>
              </Box>
            }
            selected={id === frame}
            disabled={updateState.isLoading}
            onSelect={() => setFrameDraft(id)}
          />
        ))}
      </Box>

      <Typography sx={{ fontWeight: 700 }}>{t('settings.profile.elementsTitle')}</Typography>
      <Typography variant="body2" color="text.secondary">
        {t('settings.profile.hint')}
      </Typography>

      {PROFILE_SECTIONS.map((id) => (
        <ProfileElementCard
          key={id}
          label={t(`profileSection.${id}`)}
          visible={!hidden.includes(id)}
          onToggle={(visible) => handleToggle(id, visible)}
        />
      ))}

      {updateState.isError && (
        <Alert severity="error">{getApiErrorMessage(updateState.error, t('common.saveFailed'), t)}</Alert>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pt: 1.5 }}>
        <Button
          variant="contained"
          disabled={!dirty || updateState.isLoading}
          onClick={() => void handleApply()}
        >
          {updateState.isLoading ? t('common.applying') : t('common.apply')}
        </Button>
        {dirty && !updateState.isLoading && (
          <Button color="inherit" onClick={handleDiscard} sx={{ color: 'text.secondary' }}>
            {t('common.discard')}
          </Button>
        )}
      </Box>
    </Stack>
  );
}
