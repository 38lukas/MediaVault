'use client';

import { Box, List, ListItemButton, ListItemIcon, ListItemText } from '@mui/material';
import { SideNavItem } from '@/components/common/SideNavItem';
import { ChevronRightIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { panelSx } from '@/lib/theme';
import { useT } from '@/i18n';
import { useAppSelector } from '@/redux/hooks';
import { SETTINGS_GROUPS, type SettingsPageId } from './settingsPages';
import type { useSettingsPage } from './useSettingsPage';

type LinkTo = ReturnType<typeof useSettingsPage>['linkTo'];

// Dot on a page with changes that are not applied yet.
function DraftDot({ page }: { page: SettingsPageId }) {
  const t = useT();
  const pending = useAppSelector((state) => page in state.settings.drafts);
  if (!pending) return null;
  return (
    <Box
      role="img"
      aria-label={t('settings.unsaved')}
      sx={{ width: 8, height: 8, flexShrink: 0, borderRadius: '50%', backgroundColor: palette.primary }}
    />
  );
}

// Larger screens: every page at the left edge of the window.
export function SettingsSidebar({ page, linkTo }: { page: SettingsPageId; linkTo: LinkTo }) {
  const t = useT();
  return (
    <Box
      component="nav"
      aria-label={t('settings.title')}
      sx={{ width: { sm: 212, md: 236 }, flexShrink: 0, borderRight: `1px solid ${palette.border}` }}
    >
      {/* Stays in view beside long pages. */}
      <Box sx={{ position: 'sticky', top: 0, maxHeight: '100vh', overflowY: 'auto', p: 1.5 }}>
        {SETTINGS_GROUPS.map((group) => (
          <List
            key={group[0].id}
            disablePadding
            sx={{ '& + &': { borderTop: `1px solid ${palette.border}`, mt: 1, pt: 1 } }}
          >
            {group.map(({ id, icon }) => (
              <li key={id}>
                <SideNavItem
                  neutral
                  {...linkTo(id)}
                  label={t(`settings.page.${id}`)}
                  icon={icon}
                  selected={id === page}
                  end={<DraftDot page={id} />}
                />
              </li>
            ))}
          </List>
        ))}
      </Box>
    </Box>
  );
}

// Phones: every page as a list to tap through.
export function SettingsList({ linkTo }: { linkTo: LinkTo }) {
  const t = useT();
  return (
    <Box component="nav" aria-label={t('settings.title')} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {SETTINGS_GROUPS.map((group) => (
        <List key={group[0].id} disablePadding sx={{ ...panelSx, overflow: 'hidden' }}>
          {group.map(({ id, icon: Icon }) => (
            <Box component="li" key={id} sx={{ '& + &': { borderTop: `1px solid ${palette.borderSubtle}` } }}>
              <ListItemButton
                {...linkTo(id)}
                sx={{
                  minHeight: 64,
                  px: 1.75,
                  gap: 1,
                  '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
                }}
              >
                <ListItemIcon sx={{ minWidth: 32, color: palette.primary }}>
                  <Icon sx={{ fontSize: 22 }} />
                </ListItemIcon>
                <ListItemText
                  primary={t(`settings.page.${id}`)}
                  secondary={t(`settings.hint.${id}`)}
                  slotProps={{ primary: { sx: { fontWeight: 600 } }, secondary: { noWrap: true } }}
                />
                <DraftDot page={id} />
                <ChevronRightIcon sx={{ color: 'text.secondary' }} />
              </ListItemButton>
            </Box>
          ))}
        </List>
      ))}
    </Box>
  );
}
