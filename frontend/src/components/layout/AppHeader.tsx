'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BottomNavigation, BottomNavigationAction, Box, Button, Menu, MenuItem, ListItemIcon, ListItemText, Paper, Tooltip, Typography } from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { useEffect, useRef, useState } from 'react';
import { BookshelfIcon, CalendarMonthOutlinedIcon, EmojiEventsOutlinedIcon, FormatListBulletedOutlinedIcon, PeopleOutlinedIcon, PersonOutlinedIcon, SettingsIcon } from '@/lib/icons';
import { useUnlockSecret } from '@/components/achievements/SecretAchievements';
import { AvatarImage } from '@/components/profile/AvatarImage';
import { useT } from '@/i18n';
import { LogoMark } from '@/components/layout/LogoMark';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { palette } from '@/lib/palette';
import { MOBILE_NAV_HEIGHT, TAB_IDLE } from '@/lib/theme';
import { replaceOverlayEntry, useCloseOnBack } from '@/lib/useCloseOnBack';
import { useAppSelector } from '@/redux/hooks';
import { useGetUserSettingsQuery } from '@/redux/api';
import type { UserSettings } from '@/types/media';

// Top-level app navigation entries and active-route matchers.
const NAV_ITEMS = [
  {
    id: 'profile',
    label: 'nav.profile',
    href: '/',
    icon: PersonOutlinedIcon,
    // Pages opened from the profile keep it lit.
    isActive: (pathname: string) => ['/', '/activity', '/recap', '/stats'].some((path) => pathname === path),
    hideWhileViewing: false,
  },
  {
    id: 'friends',
    label: 'nav.friends',
    href: '/friends',
    icon: PeopleOutlinedIcon,
    isActive: (pathname: string) => pathname.startsWith('/friends'),
    hideWhileViewing: true,
  },
  {
    id: 'library',
    label: 'nav.library',
    href: '/library',
    icon: BookshelfIcon,
    isActive: (pathname: string) => pathname.startsWith('/library'),
    hideWhileViewing: false,
  },
  {
    id: 'lists',
    label: 'nav.lists',
    href: '/lists',
    icon: FormatListBulletedOutlinedIcon,
    isActive: (pathname: string) => pathname.startsWith('/lists'),
    hideWhileViewing: false,
  },
  {
    id: 'journal',
    label: 'nav.journal',
    href: '/journal',
    icon: CalendarMonthOutlinedIcon,
    isActive: (pathname: string) => pathname.startsWith('/journal'),
    hideWhileViewing: false,
  },
  {
    id: 'achievements',
    label: 'nav.achievements',
    href: '/achievements',
    icon: EmojiEventsOutlinedIcon,
    isActive: (pathname: string) => pathname.startsWith('/achievements'),
    hideWhileViewing: false,
  },
  {
    id: 'settings',
    label: 'nav.settings',
    href: '/settings',
    icon: SettingsIcon,
    isActive: (pathname: string) => pathname.startsWith('/settings'),
    hideWhileViewing: true,
  },
] as const;

// Pages a friend can keep to themselves (contract with GET /friends/{name}/settings).
function hiddenPages(settings: UserSettings | undefined): string[] {
  const { hidden_from_others, profile_hidden_sections } = settings ?? {};
  const sections = (profile_hidden_sections ?? []).filter((id) => id === 'achievements' || id === 'recent_activity');
  return [...(hidden_from_others ?? []), ...sections];
}

// Inactive header items: gray without a visible border (kept transparent so nothing shifts when selected).
// The active item keeps the theme's selected style.
const NAV_IDLE_SX = {
  color: TAB_IDLE.color,
  borderColor: 'transparent',
  '&:hover': { color: palette.primary, borderColor: 'transparent', backgroundColor: palette.fieldBg },
} as const;

const FOCUS_RING_SX = { '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 } } as const;

// Header nav button layout.
const NAV_BUTTON_SX = {
  ...FOCUS_RING_SX,
  overflow: 'visible',
  '& .MuiButton-startIcon': { mr: 0.75, ml: 0, overflow: 'visible' },
  '& .MuiButton-startIcon > *:nth-of-type(1)': { fontSize: 20 },
} as const;

// Icon-only variant for tablets: square button, no icon margin.
const NAV_ICON_BUTTON_SX = {
  ...FOCUS_RING_SX,
  overflow: 'visible',
  minWidth: 40,
  width: 40,
  paddingInline: 0,
  '& .MuiButton-startIcon': { m: 0, overflow: 'visible' },
  '& .MuiButton-startIcon > *:nth-of-type(1)': { fontSize: 22 },
} as const;

// Items shown directly in the phone bottom nav; the rest live in the "More" menu.
const BOTTOM_IDS = ['profile', 'library', 'lists', 'journal'];

// App brand header with profile avatar and section navigation.
// lg+: labeled buttons (seven German labels do not fit below), sm to lg: icon-only buttons, phones: logo only plus a fixed bottom navigation bar.
export function AppHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const { data: settings } = useGetUserSettingsQuery(undefined, {
    skip: !username,
  });
  const avatarSrc = settings?.avatar_path ?? null;
  const unlockSecret = useUnlockSecret();
  const [moreAnchor, setMoreAnchor] = useState<HTMLElement | null>(null);
  // Easter egg: seven quick clicks on the logo crack the vault.
  const logoClicks = useRef<number[]>([]);
  const onLogoClick = () => {
    const now = Date.now();
    logoClicks.current = [...logoClicks.current.filter((at) => now - at < 3000), now];
    if (logoClicks.current.length >= 7) {
      logoClicks.current = [];
      unlockSecret('vault_cracker');
    }
  };

  useCloseOnBack(moreAnchor != null, () => setMoreAnchor(null));

  // In friend view these are the friend's settings.
  const hidden = viewingAs ? hiddenPages(settings) : [];
  const items = NAV_ITEMS.filter((item) => !(viewingAs && item.hideWhileViewing) && !hidden.includes(item.id));
  // A menu for a single item is not worth it.
  const inBar = (id: string) => BOTTOM_IDS.includes(id) || items.length <= BOTTOM_IDS.length + 1;
  const bottomItems = items.filter((item) => inBar(item.id));
  const moreItems = items.filter((item) => !inBar(item.id));
  const moreActive = moreItems.some((item) => item.isActive(pathname));
  const activeBottom = bottomItems.find((item) => item.isActive(pathname))?.id;
  const bottomValue = activeBottom ?? (moreActive ? 'more' : false);

  // Reached by a reload or the address bar.
  const pageHidden =
    NAV_ITEMS.some((item) => hidden.includes(item.id) && item.isActive(pathname)) ||
    (hidden.includes('recent_activity') && pathname.startsWith('/activity'));
  useEffect(() => {
    if (pageHidden) router.replace('/');
  }, [pageHidden, router]);

  const renderIcon = (id: string, Icon: (typeof NAV_ITEMS)[number]['icon'], size: number) =>
    id === 'profile' && avatarSrc ? (
      <AvatarImage
        src={avatarSrc}
        still
        sx={{ width: size, height: size, marginBlock: '-3px', borderRadius: '50%' }}
      />
    ) : (
      <Icon />
    );

  return (
    <Box
      sx={{
        mb: { xs: 2, md: 4 },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        flexWrap: 'nowrap',
        // The bell is not there yet while its data loads, and never in the friend view.
        minHeight: 40,
      }}
    >
      <Typography
        variant="h4"
        component={Link}
        href="/"
        onClick={onLogoClick}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4em',
          fontWeight: 'bold',
          lineHeight: 1,
          color: palette.primary,
          textDecoration: 'none',
          fontSize: { xs: '1.5rem', md: undefined },
          '&:hover': { color: palette.primary },
        }}
      >
        <LogoMark />
        MediaVault
      </Typography>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: { sm: 1, lg: 1.25 } }}>
        {/* lg and up: labeled buttons; sm to lg: icon-only buttons with tooltips. */}
        <Box
          component="nav"
          sx={{
            display: { xs: 'none', sm: 'flex' },
            gap: { sm: 1, lg: 1.25 },
            alignItems: 'center',
            flexWrap: 'nowrap',
            justifyContent: 'flex-end',
          }}
        >
          {items.map(({ id, label, href, icon: Icon, isActive }) => {
            const active = isActive(pathname);
            const ariaCurrent = active ? 'page' : undefined;
            return (
              <Box key={id} sx={{ display: 'contents' }}>
                <Button
                  variant="outlined"
                  component={Link}
                  href={href}
                  startIcon={renderIcon(id, Icon, 26)}
                  aria-current={ariaCurrent}
                  sx={{ ...NAV_BUTTON_SX, ...(!active && NAV_IDLE_SX), display: { xs: 'none', lg: 'inline-flex' } }}
                >
                  {t(label)}
                </Button>
                <Tooltip title={t(label)}>
                  <Button
                    variant="outlined"
                    component={Link}
                    href={href}
                    aria-label={t(label)}
                    aria-current={ariaCurrent}
                    startIcon={renderIcon(id, Icon, 26)}
                    sx={{ ...NAV_ICON_BUTTON_SX, ...(!active && NAV_IDLE_SX), display: { sm: 'inline-flex', lg: 'none' } }}
                  />
                </Tooltip>
              </Box>
            );
          })}
        </Box>
        <NotificationBell />
      </Box>

      {/* Phones: fixed bottom navigation. */}
      <Paper
        component="nav"
        square
        elevation={0}
        sx={(theme) => ({
          display: { xs: 'block', sm: 'none' },
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: theme.zIndex.appBar,
          backgroundColor: palette.surface,
          borderTop: `1px solid ${palette.border}`,
          pb: 'env(safe-area-inset-bottom)',
        })}
      >
        <BottomNavigation
          showLabels
          value={bottomValue}
          sx={{
            height: MOBILE_NAV_HEIGHT,
            backgroundColor: 'transparent',
            '& .MuiBottomNavigationAction-root': {
              minWidth: 0,
              px: 0.5,
              color: 'text.secondary',
              '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
            },
            // Same size when selected, so nothing shifts.
            '& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected': {
              fontSize: '0.6875rem',
              whiteSpace: 'nowrap',
            },
            '& .Mui-selected': { color: palette.primary },
          }}
        >
          {bottomItems.map(({ id, label, href, icon: Icon }) => (
            <BottomNavigationAction
              key={id}
              value={id}
              component={Link}
              href={href}
              label={t(label)}
              icon={renderIcon(id, Icon, 24)}
            />
          ))}
          {moreItems.length > 0 && (
            <BottomNavigationAction
              value="more"
              label={t('nav.more')}
              icon={<MoreHorizIcon />}
              aria-haspopup="menu"
              aria-expanded={moreAnchor ? true : undefined}
              onClick={(event) => setMoreAnchor(event.currentTarget)}
            />
          )}
        </BottomNavigation>
        <Menu
          anchorEl={moreAnchor}
          open={moreAnchor != null}
          onClose={() => setMoreAnchor(null)}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          {moreItems.map(({ id, label, href, icon: Icon, isActive }) => (
            <MenuItem
              key={id}
              component={Link}
              href={href}
              replace
              onNavigate={replaceOverlayEntry}
              selected={isActive(pathname)}
              aria-current={isActive(pathname) ? 'page' : undefined}
              onClick={() => setMoreAnchor(null)}
              sx={{ minHeight: 48 }}
            >
              <ListItemIcon sx={{ color: 'inherit' }}>
                <Icon fontSize="small" />
              </ListItemIcon>
              <ListItemText>{t(label)}</ListItemText>
            </MenuItem>
          ))}
        </Menu>
      </Paper>
    </Box>
  );
}
