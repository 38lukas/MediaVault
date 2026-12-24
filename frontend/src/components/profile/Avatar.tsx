'use client';

import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useUnlockSecret } from '@/components/achievements/SecretAchievements';
import { EditOutlinedIcon } from '@/lib/icons';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { useGetUserSettingsQuery, useUploadAvatarMutation } from '@/redux/api';
import { AvatarImage } from './AvatarImage';

// Keep types and both limits in sync with backend/app/services/avatars.py.
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_MB = 2;
const MAX_ANIMATED_MB = 8;
const ERROR_MS = 8000;

type UploadError = 'tooLarge' | 'wrongType' | 'failed';

// Covers the picture; clicks go through to the button.
const LAYER_SX = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 0.75,
  p: 1,
  borderRadius: 2,
  textAlign: 'center',
  color: palette.textOnDark,
  pointerEvents: 'none',
} as const;

// Largest size for the picked file. Only the server can tell a still WebP from an animated one.
function maxMegabytes(type: string): number {
  return type === 'image/gif' || type === 'image/webp' ? MAX_ANIMATED_MB : MAX_IMAGE_MB;
}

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

  // The picked file is shown from memory, so the new picture is there before it is stored.
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  const imageSrc = (!readOnly && preview) || settings?.avatar_path;

  const [error, setError] = useState<UploadError | null>(null);
  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(null), ERROR_MS);
    return () => window.clearTimeout(timer);
  }, [error]);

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

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (readOnly || !file || !username) return;
    setError(null);
    if (!ACCEPTED_TYPES.includes(file.type)) return setError('wrongType');
    if (file.size > maxMegabytes(file.type) * 1024 * 1024) return setError('tooLarge');
    setPreview(URL.createObjectURL(file));
    const result = await uploadAvatar(file);
    if (!result.error) return;
    setPreview(null);
    const status = 'status' in result.error ? result.error.status : null;
    setError(status === 413 ? 'tooLarge' : status === 415 ? 'wrongType' : 'failed');
  };

  const picture = (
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
        // Themed frames switch the plain border off.
        border: `var(--avatar-border, 1px solid ${palette.border})`,
      }}
    >
      {/* Not before the settings are there, or the icon would flash up first. */}
      {settings && (
        <AvatarImage
          src={imageSrc}
          alt={username ? t('profile.avatarAlt', { name: username }) : t('profile.avatar')}
          sx={{ width: '100%', height: '100%', border: 0 }}
        />
      )}
    </Box>
  );

  if (readOnly) return <Box sx={{ position: 'relative', borderRadius: 2, lineHeight: 0 }}>{picture}</Box>;

  const limits = [
    t('profile.avatarImageLimit', { mb: MAX_IMAGE_MB }),
    t('profile.avatarGifLimit', { mb: MAX_ANIMATED_MB }),
  ];
  const errorText = error && {
    tooLarge: [t('profile.avatarTooLarge'), ...limits],
    wrongType: [t('profile.avatarWrongType'), t('profile.avatarTypes')],
    failed: [t('profile.avatarFailed'), t('profile.avatarRetry')],
  }[error];

  return (
    <Box sx={{ position: 'relative', borderRadius: 2, lineHeight: 0 }}>
      <Box
        component="button"
        type="button"
        onClick={openPicker}
        // Not `disabled`: that would drop the keyboard focus during the upload.
        aria-disabled={uploadState.isLoading}
        aria-label={[t('profile.changeAvatar'), ...limits].join(', ')}
        sx={{
          position: 'relative',
          display: 'block',
          p: 0,
          border: 'none',
          background: 'none',
          cursor: uploadState.isLoading ? 'wait' : 'pointer',
          borderRadius: 2,
          lineHeight: 0,
          '&:hover .avatar-overlay, &:focus-visible .avatar-overlay': {
            opacity: uploadState.isLoading || error ? 0 : 1,
          },
          '&:focus-visible': {
            outline: `2px solid ${palette.primary}`,
            outlineOffset: 2,
          },
        }}
      >
        {picture}
        <Box
          className="avatar-overlay"
          sx={{ ...LAYER_SX, backgroundColor: 'rgba(0, 0, 0, 0.6)', opacity: 0, transition: 'opacity 0.15s ease' }}
        >
          <EditOutlinedIcon sx={{ fontSize: 30 }} />
          <Box>
            {limits.map((line) => (
              <Typography key={line} variant="caption" component="div" sx={{ lineHeight: 1.4 }}>
                {line}
              </Typography>
            ))}
          </Box>
        </Box>
      </Box>

      <Box role="status">
        {uploadState.isLoading && (
          <Box sx={{ ...LAYER_SX, backgroundColor: 'rgba(0, 0, 0, 0.45)' }}>
            <CircularProgress size={32} thickness={5} aria-label={t('profile.avatarUploading')} sx={{ color: palette.primary }} />
          </Box>
        )}
      </Box>
      <Box role="alert">
        {errorText && (
          <Box sx={{ ...LAYER_SX, backgroundColor: 'rgba(0, 0, 0, 0.8)' }}>
            <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.25, color: 'error.light' }}>
              {errorText[0]}
            </Typography>
            <Box>
              {errorText.slice(1).map((line) => (
                <Typography key={line} variant="caption" component="div" sx={{ lineHeight: 1.4 }}>
                  {line}
                </Typography>
              ))}
            </Box>
          </Box>
        )}
      </Box>

      <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(',')} onChange={handleFileChange} hidden />
    </Box>
  );
}
