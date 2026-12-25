'use client';

import { useEffect, useRef, type ComponentType } from 'react';
import { Alert, Box, Button, IconButton, Paper, Typography } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { Loader } from '@/components/layout/Loader';
import { ArrowBackIcon } from '@/lib/icons';
import { panelSx } from '@/lib/theme';
import { useIsMobile } from '@/lib/useIsMobile';
import { useT } from '@/i18n';
import { useGetOwnSettingsQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import { AboutPage } from './AboutPage';
import { AccountPage } from './AccountPage';
import { DataPage } from './DataPage';
import { DesignPage } from './DesignPage';
import { InfoMark } from './parts';
import { LibraryCardsPage } from './LibraryCardsPage';
import { LibraryHistoryPage } from './LibraryHistoryPage';
import { LibraryMediaPage } from './LibraryMediaPage';
import { LibraryRatingPage } from './LibraryRatingPage';
import { LibraryViewPage } from './LibraryViewPage';
import { NotificationsPage } from './NotificationsPage';
import { PrivacyPage } from './PrivacyPage';
import { ProfileSectionsPage } from './ProfileSectionsPage';
import { SettingsList, SettingsSidebar } from './SettingsNav';
import { LibraryCheckPage } from './libraryCheck/LibraryCheck';
import { DEVICE_PAGES, type SettingsPageId } from './settingsPages';
import { SteamPage } from './steamSync/SteamPage';
import { useSettingsPage } from './useSettingsPage';

const PAGES: Record<SettingsPageId, ComponentType> = {
  account: AccountPage,
  privacy: PrivacyPage,
  notifications: NotificationsPage,
  data: DataPage,
  design: DesignPage,
  profile: ProfileSectionsPage,
  'library-view': LibraryViewPage,
  'library-media': LibraryMediaPage,
  'library-rating': LibraryRatingPage,
  'library-cards': LibraryCardsPage,
  'library-check': LibraryCheckPage,
  'library-history': LibraryHistoryPage,
  steam: SteamPage,
  about: AboutPage,
};

function DeviceNote() {
  const t = useT();
  return (
    <Typography variant="body2" color="textSecondary">
      {t('settings.deviceOnly')}
    </Typography>
  );
}

// Settings: phones tap through a list, larger screens have list and page in one window.
export function SettingsView() {
  const t = useT();
  const isMobile = useIsMobile();
  const { page: urlPage, linkTo, up } = useSettingsPage();
  const { data: settings, isLoading, refetch } = useGetOwnSettingsQuery();
  const hasDrafts = useAppSelector((state) => Object.keys(state.settings.drafts).length > 0);
  const content = useRef<HTMLDivElement>(null);

  // Larger screens always show a page.
  const page = urlPage ?? (isMobile ? null : 'account');
  const Page = page && PAGES[page];

  // Drafts survive moving around in the app, but not closing or reloading it.
  useEffect(() => {
    if (!hasDrafts) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasDrafts]);

  // On phones the tapped link disappears; keep the keyboard and screen reader position in the new page.
  const shownPage = useRef(page);
  useEffect(() => {
    if (shownPage.current === page) return;
    shownPage.current = page;
    if (document.activeElement === document.body) content.current?.focus({ preventScroll: true });
  }, [page]);

  const body = isLoading ? (
    <Loader label={t('loading.settings')} size="section" />
  ) : !Page ? (
    <SettingsList linkTo={linkTo} />
  ) : settings ? (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      <Page key={page} />
    </Box>
  ) : (
    // Without them the controls would show defaults as if they were saved.
    <Alert
      severity="error"
      action={
        <Button color="inherit" onClick={() => void refetch()}>
          {t('common.retry')}
        </Button>
      }
    >
      {t('settings.loadFailed')}
    </Alert>
  );
  const onDeviceOnly = page != null && DEVICE_PAGES.includes(page);

  if (isMobile) {
    return (
      <>
        <SectionDivider
          level="page"
          label={t(page ? `settings.page.${page}` : 'settings.title')}
          startAction={
            page && (
              <IconButton
                edge="start"
                onClick={up}
                aria-label={t('settings.backTo', { name: t('settings.title') })}
              >
                <ArrowBackIcon />
              </IconButton>
            )
          }
          endAction={page && <InfoMark text={t(`settings.hint.${page}`)} />}
        />
        <Box ref={content} tabIndex={-1} sx={{ outline: 'none' }}>
          {onDeviceOnly && <DeviceNote />}
          {body}
        </Box>
      </>
    );
  }

  return (
    <Box sx={{ maxWidth: 1080, mx: 'auto' }}>
      <SectionDivider level="page" label={t('settings.title')} />
      {/* One window; at least as tall as the list, so short pages do not make it jump. */}
      <Paper sx={{ ...panelSx, display: 'flex' }}>
        {page && <SettingsSidebar page={page} linkTo={linkTo} />}
        <Box ref={content} tabIndex={-1} sx={{ flex: 1, minWidth: 0, p: { sm: 2, md: 2.5 }, outline: 'none' }}>
          {page && (
            <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2, mb: 2 }}>
              <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
                {t(`settings.page.${page}`)} <InfoMark text={t(`settings.hint.${page}`)} />
              </Typography>
              {onDeviceOnly && <DeviceNote />}
            </Box>
          )}
          {body}
        </Box>
      </Paper>
    </Box>
  );
}
