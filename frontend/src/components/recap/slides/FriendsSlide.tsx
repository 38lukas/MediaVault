'use client';

import { useState } from 'react';
import { Box, Chip } from '@mui/material';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { richText } from '@/i18n/rich';
import { mediaDisplayTitle } from '@/types/media';
import type { RecapFriend } from '@/types/profile';
import { PosterRow } from './PosterRow';
import { SlideHeading, Highlight, stagger } from './SlideParts';
import { verbFor } from './format';

// Friends who logged the same titles: one chip per friend, all shared titles in a scroll strip.
export function FriendsSlide({ friends }: { friends: RecapFriend[] }) {
  const t = useT();
  const [selected, setSelected] = useState(friends[0].username);
  const friend = friends.find((item) => item.username === selected) ?? friends[0];
  const lead = friend.titles[0];
  return (
    <>
      <SlideHeading
        eyebrow={t('recap.friends.eyebrow')}
        title={richText(t('recap.friends.title', { verb: verbFor(t, lead) }), {
          friend: <Highlight>{friend.username}</Highlight>,
          title: <Highlight>{mediaDisplayTitle(lead)}</Highlight>,
        })}
        subtitle={
          friend.shared_count > 1
            ? t('recap.friends.shared', {
                titles: t('recap.n.title', { count: friend.shared_count }),
              })
            : t('recap.friends.sharedOne')
        }
      />
      {friends.length > 1 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1, mb: 3, ...stagger(1) }}>
          {friends.map((item) => {
            const active = item.username === friend.username;
            return (
              <Chip
                key={item.username}
                label={`${item.username} · ${item.shared_count}`}
                onClick={() => setSelected(item.username)}
                aria-pressed={active}
                variant={active ? 'filled' : 'outlined'}
                sx={{
                  fontWeight: 600,
                  height: { xs: 40, sm: 32 },
                  maxWidth: '100%',
                  ...(active && {
                    backgroundColor: palette.primary,
                    color: palette.primaryContrast,
                    '&:hover': { backgroundColor: palette.primary },
                  }),
                }}
              />
            );
          })}
        </Box>
      )}
      {/* Keyed by friend so switching friends starts the strip at the beginning. */}
      <PosterRow
        key={friend.username}
        scroll
        start={friends.length > 1 ? 2 : 1}
        items={friend.titles.map((entry) => ({ entry, caption: mediaTypeLabel(t, entry.media_type) }))}
      />
    </>
  );
}

