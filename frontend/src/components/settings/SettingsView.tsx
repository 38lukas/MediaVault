'use client';

import { useEffect, useRef, type ComponentType } from 'react';
import { Box, IconButton, Paper, Typography } from '@mui/material';
import { SectionDivider } from '@/components/common/SectionDivider';
import { Loader } from '@/components/layout/Loader';
import { ArrowBackIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useIsMobile } from '@/lib/useIsMobile';
import { useT } from '@/i18n';
import { useGetUserSettingsQuery } from '@/redux/api';
import { useAppSelector } from '@/redux/hooks';
import { AccountPage } from './AccountPage';
import { AppearancePage } from './AppearancePage';
import { LibraryCardsPage } from './LibraryCardsPage';
import { LibraryViewPage } from './LibraryViewPage';
import { ProfileLookPage } from './ProfileLookPage';
import { ProfileSectionsPage } from './ProfileSectionsPage';
import { SettingsList, SettingsSidebar } from './SettingsNav';
import { LibraryCheckPage } from './libraryCheck/LibraryCheck';
import { areaOf, firstPageOf, type SettingsPageId } from './settingsPages';
import { SteamConnectionPage } from './steamSync/SteamConnectionPage';
import { SteamIgnoredPage } from './steamSync/SteamIgnoredPage';
import { SteamSyncPage } from './steamSync/SteamSyncPage';
import { useSettingsPage } from './useSettingsPage';

// Areas with pages of their own have no content themselves.
const PAGES: Record<Exclude<SettingsPageId, 'profile' | 'library' | 'steam'>, ComponentType> = {
  account: AccountPage,
  appearance: AppearancePage,
  'profile-look': ProfileLookPage,
  'profile-sections': ProfileSectionsPage,
  'library-view': LibraryViewPage,
  'library-cards': LibraryCardsPage,
  'library-check': LibraryCheckPage,
  'steam-connection': SteamConnectionPage,
  'steam-sync': SteamSyncPage,
  'steam-ignored': SteamIgnoredPage,
};

const hasContent = (page: SettingsPageId): page is keyof typeof PAGES => page in PAGES;

// Settings in two levels. Phones tap through lists; larger screens have a sidebar next to the page.
export function SettingsView() {
  const t = useT();
  const isMobile = useIsMobile();
  const { page: urlPage, parent, linkTo, up } = useSettingsPage();
  const { isLoading } = useGetUserSettingsQuery();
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
  ) : Page ? (
    <Page key={page} />
  ) : (
    <SettingsList area={page ? areaOf(page) : null} linkTo={linkTo} />
  );

  if (isMobile) {
    return (
      <>
        <SectionDivider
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
        />
        <Box ref={content} tabIndex={-1} sx={{ outline: 'none' }}>
          {Page && page && (
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
              {t(`settings.hint.${page}`)}
            </Typography>
          )}
          {body}
        </Box>
      </>
    );
  }

  return (
    <Box sx={{ maxWidth: 1080, mx: 'auto' }}>
      <SectionDivider label={t('settings.title')} />
      <Box sx={{ display: 'flex', gap: { sm: 2, md: 4 }, alignItems: 'flex-start' }}>
        {page && <SettingsSidebar page={page} linkTo={linkTo} />}
        <Paper
          ref={content}
          tabIndex={-1}
          sx={{
            flex: 1,
            minWidth: 0,
            p: 3,
            borderRadius: 2,
            backgroundColor: palette.surface,
            border: `1px solid ${palette.border}`,
            outline: 'none',
          }}
        >
          {page && (
            <Box sx={{ mb: 1 }}>
              <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
                {t(`settings.page.${page}`)}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {t(`settings.hint.${page}`)}
              </Typography>
            </Box>
          )}
          {body}
        </Paper>
      </Box>
    </Box>
  );
}
