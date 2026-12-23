'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Badge, Box, ButtonBase, IconButton, Popover, Tooltip, Typography } from '@mui/material';
import { NotificationsOutlinedIcon, SettingsIcon, TYPE_FILTER_ICONS } from '@/lib/icons';
import { useLocale, useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { palette } from '@/lib/palette';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  useGetNotificationsQuery,
  useLazyGetMediaEntriesQuery,
  useMarkNotificationsReadMutation,
} from '@/redux/api';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import type { AppNotification } from '@/types/notifications';

// The daily search takes up to a minute in a big library; after that an open app only looks once an hour.
const CHECKING_POLL_MS = 10_000;
const CHECKING_FOR_MS = 2 * 60_000;
const IDLE_POLL_MS = 60 * 60_000;

function NotificationRow({ item, onOpen }: { item: AppNotification; onOpen: () => void }) {
  const t = useT();
  const locale = useLocale();
  const Icon = TYPE_FILTER_ICONS[item.media_type === 'Game' || item.media_type === 'DLC' ? 'Game/DLC' : item.media_type];
  const date = new Date(`${item.event_date}T00:00:00Z`).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const news =
    item.kind === 'sale'
      ? t('notifications.sale', {
          percent: item.discount_percent ?? 0,
          price: ((item.price_cents ?? 0) / 100).toLocaleString(locale, { style: 'currency', currency: 'EUR' }),
        })
      : item.kind === 'season'
        ? t('notifications.season', { number: item.season_number ?? 0 })
        : t('notifications.release');

  return (
    <ButtonBase
      onClick={onOpen}
      {...(item.kind === 'sale' && {
        component: 'a',
        href: `https://store.steampowered.com/app/${item.steam_app_id}`,
        target: '_blank',
        rel: 'noopener noreferrer',
      })}
      sx={{
        display: 'flex',
        width: '100%',
        justifyContent: 'flex-start',
        gap: 1.5,
        p: 1,
        borderRadius: 1.5,
        textAlign: 'left',
        fontFamily: 'inherit',
        transition: 'background-color 150ms',
        '&:hover': { backgroundColor: palette.selectedBg },
        '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
      }}
    >
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 42,
          height: 62,
          flexShrink: 0,
          overflow: 'hidden',
          borderRadius: 1,
          color: 'text.secondary',
          backgroundColor: palette.surfaceElevated,
        }}
      >
        {item.poster_path ? (
          <Box
            component="img"
            src={item.poster_path}
            alt=""
            loading="lazy"
            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <Icon sx={{ fontSize: 20 }} />
        )}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" noWrap sx={{ display: 'block', fontSize: '0.9375rem', fontWeight: 700 }}>
          {item.title}
        </Typography>
        <Typography component="span" sx={{ display: 'block', fontSize: '0.8125rem', color: palette.textOnDark }}>
          {news}
        </Typography>
        <Typography component="span" sx={{ display: 'block', fontSize: '0.75rem', color: 'text.secondary' }}>
          {mediaTypeLabel(t, item.media_type)} · {date}
        </Typography>
      </Box>
      {!item.read && (
        <Box
          role="img"
          aria-label={t('notifications.new')}
          sx={{
            width: 8,
            height: 8,
            mr: 0.5,
            flexShrink: 0,
            borderRadius: '50%',
            backgroundColor: palette.primary,
            boxShadow: `0 0 8px ${palette.primary}`,
          }}
        />
      )}
    </ButtonBase>
  );
}

// Bell in the header with the number of unread notifications; opens the list. Hidden in the friend view.
export function NotificationBell() {
  const t = useT();
  const dispatch = useAppDispatch();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [checking, setChecking] = useState(false);
  const { data, refetch } = useGetNotificationsQuery(undefined, {
    skip: !username || viewingAs != null,
    pollingInterval: checking ? CHECKING_POLL_MS : IDLE_POLL_MS,
  });
  const [markRead] = useMarkNotificationsReadMutation();
  const [loadEntries] = useLazyGetMediaEntriesQuery();
  // The server only says that a search has started, not when it is done.
  if (data?.checking && !checking) setChecking(true);
  useEffect(() => {
    if (!checking) return;
    const timer = window.setTimeout(() => setChecking(false), CHECKING_FOR_MS);
    return () => window.clearTimeout(timer);
  }, [checking]);

  // Also covers a backend that does not know notifications yet.
  if (!data || viewingAs) return null;

  const label = data.unread > 0 ? t('notifications.unread', { count: data.unread }) : t('notifications.title');
  const close = () => {
    setAnchor(null);
    refetch();
  };
  const open = async (item: AppNotification) => {
    close();
    if (item.kind === 'sale') return; // The row itself links to the store.
    const { data: entries } = await loadEntries(undefined, true);
    const entry = entries?.find(({ id }) => id === item.entry_id);
    if (entry) dispatch(openEditMediaModal(entry));
  };

  return (
    <>
      <Tooltip title={t('notifications.title')}>
        <IconButton
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={anchor ? true : undefined}
          onClick={(event) => {
            setAnchor(event.currentTarget);
            if (data.unread > 0) markRead();
          }}
          sx={{
            width: 40,
            height: 40,
            color: anchor ? palette.primary : 'text.secondary',
            '&:hover': { color: palette.primary, backgroundColor: palette.fieldBg },
            '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
          }}
        >
          <Badge
            badgeContent={data.unread}
            max={9}
            color="primary"
            sx={{ '& .MuiBadge-badge': { height: 17, minWidth: 17, px: 0.5, fontSize: '0.6875rem', fontWeight: 700 } }}
          >
            <NotificationsOutlinedIcon sx={{ fontSize: 24 }} />
          </Badge>
        </IconButton>
      </Tooltip>
      <Popover
        open={anchor != null}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': t('notifications.title'),
            sx: { width: 380, maxWidth: 'calc(100vw - 24px)', maxHeight: 'min(560px, 75vh)', mt: 1, p: 1, borderRadius: 2 },
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pl: 1, mb: 0.5 }}>
          <Typography component="h2" sx={{ fontSize: '1rem', fontWeight: 700 }}>
            {t('notifications.title')}
          </Typography>
          <Tooltip title={t('nav.settings')}>
            <IconButton
              component={Link}
              href="/settings?page=notifications"
              aria-label={t('nav.settings')}
              onClick={close}
              sx={{ color: 'text.secondary' }}
            >
              <SettingsIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        </Box>
        {data.items.length === 0 ? (
          <Box sx={{ px: 1, pt: 2, pb: 3, textAlign: 'center' }}>
            <Typography sx={{ fontWeight: 600 }}>{t('notifications.empty')}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t('notifications.emptyHint')}
            </Typography>
          </Box>
        ) : (
          data.items.map((item) => <NotificationRow key={item.id} item={item} onOpen={() => open(item)} />)
        )}
      </Popover>
    </>
  );
}
