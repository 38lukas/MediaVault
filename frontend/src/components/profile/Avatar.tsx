'use client';

import { ChangeEvent, useEffect, useRef } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { useUnlockSecret } from '@/components/achievements/SecretAchievements';
import { EditOutlinedIcon } from '@/lib/icons';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { useGetUserSettingsQuery, useUploadAvatarMutation } from '@/redux/api';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

interface AvatarProps {
  username: string | null;
  readOnly?: boolean;
}

// Profile avatar with optional click-to-upload overlay.
export function Avatar({ username, readOnly = false }: AvatarProps) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: settings } = useGetUserSettingsQuery(undefined, {
    skip: !username,
  });
  const [uploadAvatar, uploadState] = useUploadAvatarMutation();

  const imageSrc = settings?.avatar_path ?? null;

  // Easter egg: admire your own avatar for eight seconds.
  const unlockSecret = useUnlockSecret();
  const admireTimer = useRef<number | null>(null);
  const stopAdmiring = () => {
    if (admireTimer.current !== null) window.clearTimeout(admireTimer.current);
    admireTimer.current = null;
  };
  const startAdmiring = () => {
    if (readOnly) return;
    stopAdmiring();
    admireTimer.current = window.setTimeout(() => unlockSecret('mirror'), 8000);
  };
  useEffect(() => stopAdmiring, []);

  const openPicker = () => {
    if (readOnly || uploadState.isLoading) return;
    inputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (readOnly || !file || !username) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > MAX_IMAGE_BYTES) return;
    void uploadAvatar(file);
  };

  const content = (
    <>
      <Box
        onMouseEnter={startAdmiring}
        onMouseLeave={stopAdmiring}
        sx={{
          // Smaller on phones so avatar and name fit side by side or stacked at 320px.
          width: { xs: 120, sm: 160 },
          height: { xs: 120, sm: 160 },
          borderRadius: 2,
          overflow: 'hidden',
          backgroundColor: palette.surfaceElevated,
          border: `1px solid ${palette.border}`,
        }}
      >
        {imageSrc ? (
          <Box
            component="img"
            src={imageSrc}
            alt={username ? t('profile.avatarAlt', { name: username }) : t('profile.avatar')}
            draggable={false}
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : null}
      </Box>

      {!readOnly && (
        <Box
          className="avatar-overlay"
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 2,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            opacity: 0,
            transition: 'opacity 0.15s ease',
            color: palette.textOnDark,
          }}
        >
          <EditOutlinedIcon sx={{ fontSize: 36 }} />
        </Box>
      )}

      {!readOnly && uploadState.isLoading && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 2,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
          }}
        >
          <CircularProgress size={32} thickness={5} sx={{ color: palette.primary }} />
        </Box>
      )}

      {!readOnly && (
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          hidden
        />
      )}
    </>
  );

  if (readOnly) {
    return (
      <Box
        sx={{
          position: 'relative',
          borderRadius: 2,
          lineHeight: 0,
        }}
      >
        {content}
      </Box>
    );
  }

  return (
    <Box
      component="button"
      type="button"
      onClick={openPicker}
      disabled={uploadState.isLoading}
      aria-label={t('profile.changeAvatar')}
      sx={{
        position: 'relative',
        p: 0,
        border: 'none',
        background: 'none',
        cursor: uploadState.isLoading ? 'wait' : 'pointer',
        borderRadius: 2,
        lineHeight: 0,
        '&:hover .avatar-overlay, &:focus-visible .avatar-overlay': {
          opacity: uploadState.isLoading ? 0 : 1,
        },
        '&:focus-visible': {
          outline: `2px solid ${palette.primary}`,
          outlineOffset: 2,
        },
      }}
    >
      {content}
    </Box>
  );
}
