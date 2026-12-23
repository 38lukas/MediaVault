'use client';

import { Box, ButtonBase, List, ListItemButton, ListItemIcon, ListItemText } from '@mui/material';
import { ChevronRightIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { useAppSelector } from '@/redux/hooks';
import { SETTINGS_AREAS, areaOf, firstPageOf, type SettingsArea, type SettingsPageId } from './settingsPages';
import type { useSettingsPage } from './useSettingsPage';

type LinkTo = ReturnType<typeof useSettingsPage>['linkTo'];

const focusSx = { '&:focus-visible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 } } as const;

// Dot on every page with changes that are not applied yet.
function DraftDot({ pages }: { pages: readonly SettingsPageId[] }) {
  const t = useT();
  const pending = useAppSelector((state) => pages.some((page) => page in state.settings.drafts));
  if (!pending) return null;
  return (
    <Box
      role="img"
      aria-label={t('settings.unsaved')}
      sx={{ width: 8, height: 8, flexShrink: 0, borderRadius: '50%', backgroundColor: palette.primary }}
    />
  );
}

const pagesOf = (area: SettingsArea): readonly SettingsPageId[] => (area.pages.length > 0 ? area.pages : [area.id]);

// Larger screens: all areas. Their pages are tabs in the panel, so this list never moves.
export function SettingsSidebar({ page, linkTo }: { page: SettingsPageId; linkTo: LinkTo }) {
  const t = useT();
  const active = areaOf(page);
  return (
    <Box component="nav" aria-label={t('settings.title')} sx={{ width: { sm: 200, md: 232 }, flexShrink: 0 }}>
      <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {SETTINGS_AREAS.map((area) => {
          const open = area === active;
          const Icon = area.icon;
          return (
            <li key={area.id}>
              <ListItemButton
                {...linkTo(firstPageOf(area))}
                aria-current={open ? 'true' : undefined}
                sx={{
                  ...focusSx,
                  minHeight: 44,
                  py: 0.5,
                  pr: 1, // Room for the dot beside the longest name.
                  borderRadius: 2,
                  color: open ? 'text.primary' : 'text.secondary',
                  '&[aria-current]': { backgroundColor: palette.selectedBg },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36, color: open ? palette.primary : 'inherit' }}>
                  <Icon fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary={t(`settings.page.${area.id}`)}
                  slotProps={{ primary: { sx: { fontWeight: 600 } } }}
                />
                <DraftDot pages={pagesOf(area)} />
              </ListItemButton>
            </li>
          );
        })}
      </List>
    </Box>
  );
}

// Larger screens: the pages of an area as tabs above the open page.
export function SettingsTabs({ area, page, linkTo }: { area: SettingsArea; page: SettingsPageId; linkTo: LinkTo }) {
  const t = useT();
  return (
    <Box
      component="nav"
      aria-label={t(`settings.page.${area.id}`)}
      sx={{ display: 'flex', gap: 3, mt: 1, mb: 2, overflowX: 'auto', borderBottom: `1px solid ${palette.borderSubtle}` }}
    >
      {area.pages.map((id) => (
        <ButtonBase
          key={id}
          {...linkTo(id)}
          aria-current={page === id ? 'page' : undefined}
          disableRipple
          sx={{
            ...focusSx,
            gap: 1,
            minHeight: 44,
            flexShrink: 0,
            borderBottom: '2px solid transparent',
            fontSize: '0.875rem',
            fontWeight: 600,
            color: 'text.secondary',
            transition: 'color 150ms',
            '&:hover': { color: 'text.primary' },
            '&[aria-current="page"]': { color: palette.primary, borderColor: palette.primary },
          }}
        >
          {t(`settings.page.${id}`)}
          <DraftDot pages={[id]} />
        </ButtonBase>
      ))}
    </Box>
  );
}

// Phones: the areas, or the pages of one area, as a list to tap through.
export function SettingsList({ area, linkTo }: { area: SettingsArea | null; linkTo: LinkTo }) {
  const t = useT();
  const items: { id: SettingsPageId; icon?: SettingsArea['icon']; pages: readonly SettingsPageId[] }[] = area
    ? area.pages.map((id) => ({ id, pages: [id] }))
    : SETTINGS_AREAS.map((item) => ({ id: item.id, icon: item.icon, pages: pagesOf(item) }));
  return (
    <Box component="nav" aria-label={t(area ? `settings.page.${area.id}` : 'settings.title')}>
      <List disablePadding>
        {items.map(({ id, icon: Icon, pages }) => (
          <Box component="li" key={id} sx={{ '& + &': { borderTop: `1px solid ${palette.borderSubtle}` } }}>
            <ListItemButton {...linkTo(id)} sx={{ ...focusSx, minHeight: 68, px: 0.5, gap: 1, borderRadius: 1 }}>
              {Icon && (
                <ListItemIcon sx={{ minWidth: 36, color: palette.primary }}>
                  <Icon />
                </ListItemIcon>
              )}
              <ListItemText
                primary={t(`settings.page.${id}`)}
                secondary={t(`settings.hint.${id}`)}
                slotProps={{ primary: { sx: { fontWeight: 600 } } }}
              />
              <DraftDot pages={pages} />
              <ChevronRightIcon sx={{ color: 'text.secondary' }} />
            </ListItemButton>
          </Box>
        ))}
      </List>
    </Box>
  );
}
