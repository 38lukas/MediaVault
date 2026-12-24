'use client';

import type { ReactNode } from 'react';
import { Box, ButtonBase, IconButton, Typography } from '@mui/material';
import { AvatarImage } from '@/components/profile/AvatarImage';
import { CloseIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { panelSx } from '@/lib/theme';

// All cards of a page in equal columns.
export const FRIEND_GRID_SX = {
  display: 'grid',
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
  gap: { xs: 1.25, md: 2 },
} as const;

interface FriendCardProps {
  name: string;
  avatar: string | null;
  small?: boolean;
  // Nothing to see there (yet).
  muted?: boolean;
  // Below the name: one grey line or a small button.
  children: ReactNode;
  // Left out when there is nothing to see.
  onOpen?: () => void;
  removeLabel: string;
  onRemove: () => void;
}

// One person: picture, name and a line below it; the whole card opens the profile, the X takes them out of the list.
export function FriendCard({ name, avatar, small = false, muted = false, children, onOpen, removeLabel, onRemove }: FriendCardProps) {
  const content = (
    <>
      <AvatarImage
        src={avatar}
        sx={{ width: small ? 40 : 56, height: small ? 40 : 56, borderRadius: '50%', opacity: muted ? 0.6 : 1 }}
      />
      <Box component="span" sx={{ display: 'block', flex: 1, minWidth: 0 }}>
        <Typography component="span" noWrap sx={{ display: 'block', fontWeight: 600 }}>
          {name}
        </Typography>
        <Typography component="span" variant="body2" color="textSecondary" sx={{ display: 'block' }}>
          {children}
        </Typography>
      </Box>
    </>
  );
  const contentSx = { display: 'flex', alignItems: 'center', gap: 2, width: '100%', p: small ? 1.5 : 2, pr: 7, minHeight: small ? 72 : 88 } as const;

  return (
    <Box
      sx={{
        ...panelSx,
        position: 'relative',
        transition: 'border-color 200ms, box-shadow 200ms',
        ...(onOpen && {
          '&:has(> .open:hover), &:has(> .open:focus-visible)': {
            borderColor: palette.primary,
            boxShadow: `0 0 18px color-mix(in srgb, ${palette.primary} 22%, transparent)`,
          },
        }),
      }}
    >
      {onOpen ? (
        <ButtonBase
          className="open"
          onClick={onOpen}
          sx={{ ...contentSx, justifyContent: 'flex-start', textAlign: 'left', fontFamily: 'inherit', borderRadius: 'inherit' }}
        >
          {content}
        </ButtonBase>
      ) : (
        <Box sx={contentSx}>{content}</Box>
      )}
      <IconButton
        aria-label={removeLabel}
        onClick={onRemove}
        sx={{
          position: 'absolute',
          top: '50%',
          right: 8,
          width: 40,
          height: 40,
          mt: '-20px',
          color: 'text.secondary',
          '&:hover': { color: palette.textOnDark },
        }}
      >
        <CloseIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}
