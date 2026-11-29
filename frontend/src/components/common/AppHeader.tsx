'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, Button, Typography } from '@mui/material';
import { BookshelfIcon, CalendarMonthOutlinedIcon, FormatListBulletedOutlinedIcon, PeopleOutlinedIcon, PersonOutlinedIcon, SettingsIcon } from '@/lib/icons';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { useAppSelector } from '@/redux/hooks';
import { useGetUserSettingsQuery } from '@/redux/api';

// Top-level app navigation entries and active-route matchers.
const NAV_ITEMS = [
  {
    id: 'profile',
    label: 'nav.profile',
    href: '/',
    icon: PersonOutlinedIcon,
    isActive: (pathname: string) => pathname === '/',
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
    id: 'settings',
    label: 'nav.settings',
    href: '/settings',
    icon: SettingsIcon,
    isActive: (pathname: string) => pathname.startsWith('/settings'),
    hideWhileViewing: true,
  },
] as const;

// Header nav button layout; colors (gray / selected) come from the theme's outlined style.
const NAV_BUTTON_SX = {
  overflow: 'visible',
  '& .MuiButton-startIcon': { mr: 0.75, ml: 0, overflow: 'visible' },
  '& .MuiButton-startIcon > *:nth-of-type(1)': { fontSize: 20 },
} as const;

// App brand header with profile avatar and section navigation.
export function AppHeader() {
  const pathname = usePathname();
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const { data: settings } = useGetUserSettingsQuery(undefined, {
    skip: !username,
  });
  const avatarSrc = settings?.avatar_path ?? null;

  return (
    <Box
      sx={{
        mb: 4,
        display: 'flex',
        alignItems: { xs: 'stretch', sm: 'center' },
        justifyContent: 'space-between',
        gap: 2,
        flexWrap: 'wrap',
        flexDirection: { xs: 'column', sm: 'row' },
      }}
    >
      <Typography
        variant="h4"
        component={Link}
        href="/"
        sx={{
          fontWeight: 'bold',
          lineHeight: 1,
          color: palette.primary,
          textDecoration: 'none',
          '&:hover': { color: palette.primary },
        }}
      >
        MediaVault
      </Typography>

      <Box
        sx={{
          display: 'flex',
          gap: 1.25,
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: { xs: 'flex-start', sm: 'flex-end' },
        }}
      >
        {NAV_ITEMS.filter((item) => !(viewingAs && item.hideWhileViewing)).map(
          ({ id, label, href, icon: Icon, isActive }) => {
            const active = isActive(pathname);
            const startIcon =
              id === 'profile' && avatarSrc ? (
                <Box
                  component="img"
                  src={avatarSrc}
                  alt=""
                  draggable={false}
                  sx={{
                    width: 26,
                    height: 26,
                    marginBlock: '-3px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
              ) : (
                <Icon />
              );

            return (
              <Button
                key={id}
                variant="outlined"
                component={Link}
                href={href}
                startIcon={startIcon}
                aria-current={active ? 'page' : undefined}
                sx={NAV_BUTTON_SX}
              >
                {t(label)}
              </Button>
            );
          }
        )}
      </Box>
    </Box>
  );
}
