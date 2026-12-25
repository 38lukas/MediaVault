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
import { LibraryViewPage } from './LibraryViewPage';
import { NotificationsPage } from './NotificationsPage';
import { PrivacyPage } from './PrivacyPage';
import { ProfileSectionsPage } from './ProfileSectionsPage';
import { SettingsList, SettingsSidebar, SettingsTabs } from './SettingsNav';
import { LibraryCheckPage } from './libraryCheck/LibraryCheck';
import { DEVICE_PAGES, areaOf, firstPageOf, type SettingsPageId } from './settingsPages';
import { SteamConnectionPage } from './steamSync/SteamConnectionPage';
import { SteamIgnoredPage } from './steamSync/SteamIgnoredPage';
import { SteamSyncPage } from './steamSync/SteamSyncPage';
import { useSettingsPage } from './useSettingsPage';

// Areas with pages of their own have no content themselves.
const PAGES: Record<Exclude<SettingsPageId, 'library' | 'steam'>, ComponentType> = {
  account: AccountPage,
  privacy: PrivacyPage,
  profile: ProfileSectionsPage,
  design: DesignPage,
  'library-view': LibraryViewPage,
  'library-media': LibraryMediaPage,
  'library-cards': LibraryCardsPage,
  'library-check': LibraryCheckPage,
  'library-history': LibraryHistoryPage,
  notifications: NotificationsPage,
  'steam-connection': SteamConnectionPage,
  'steam-sync': SteamSyncPage,
  'steam-ignored': SteamIgnoredPage,
  data: DataPage,
  about: AboutPage,
};

const hasContent = (page: SettingsPageId): page is keyof typeof PAGES => page in PAGES;

function DeviceNote() {
  const t = useT();
  return (
    <Typography variant="body2" color="textSecondary">
      {t('settings.deviceOnly')}
    </Typography>
  );
}

// Settings in two levels. Phones tap through lists; larger screens have a sidebar next to the page.
export function SettingsView() {
  const t = useT();
  const isMobile = useIsMobile();
  const { page: urlPage, parent, linkTo, up } = useSettingsPage();
  const { data: settings, isLoading, refetch } = useGetOwnSettingsQuery();
  const hasDrafts = useAppSelector((state) => Object.keys(state.settings.drafts).length > 0);
  const content = useRef<HTMLDivElement>(null);

  // Larger screens always show a page: the first one of the area, or of all.
  const page = isMobile || (urlPage && hasContent(urlPage)) ? urlPage : firstPageOf(areaOf(urlPage ?? 'account'));
  const Page = page && hasContent(page) ? PAGES[page] : null;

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
    <SettingsList area={page ? areaOf(page) : null} linkTo={linkTo} />
  ) : settings ? (
    <Page key={page} />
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
                aria-label={t('settings.backTo', { name: t(parent ? `settings.page.${parent}` : 'settings.title') })}
              >
                <ArrowBackIcon />
              </IconButton>
            )
          }
          endAction={Page && page && <InfoMark text={t(`settings.hint.${page}`)} />}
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
      <Box sx={{ display: 'flex', gap: { sm: 2, md: 4 }, alignItems: 'flex-start' }}>
        {page && <SettingsSidebar page={page} linkTo={linkTo} />}
        <Paper
          ref={content}
          tabIndex={-1}
          sx={{
            flex: 1,
            minWidth: 0,
            p: 3,
            ...panelSx,
            outline: 'none',
          }}
        >
          {page && (
            <Box sx={{ mb: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2 }}>
                <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
                  {t(`settings.page.${areaOf(page).id}`)} <InfoMark text={t(`settings.hint.${page}`)} />
                </Typography>
                {onDeviceOnly && <DeviceNote />}
              </Box>
              {areaOf(page).pages.length > 0 && <SettingsTabs area={areaOf(page)} page={page} linkTo={linkTo} />}
            </Box>
          )}
          {body}
        </Paper>
      </Box>
    </Box>
  );
}
