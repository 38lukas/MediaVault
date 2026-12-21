'use client';

import type { ElementType } from 'react';
import { useT, type TranslationKey } from '@/i18n';
import { List, ListItemButton, ListItemIcon, ListItemText, Paper, Tab, Tabs } from '@mui/material';
import { useIsMobile } from '@/lib/useIsMobile';
import { BookshelfIcon, PaletteIcon, SyncIcon, PersonIcon, PersonOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setActiveSection } from '@/redux/slices/settingsSlice';
import type { SettingsSection } from '@/types/media';

// Settings sidebar section list (account, appearance, profile, library, Steam sync). The library section's id stays 'general'.
const SECTIONS: { id: SettingsSection; label: TranslationKey; icon: ElementType }[] = [
  { id: 'account', label: 'settings.section.account', icon: PersonIcon },
  { id: 'appearance', label: 'settings.section.appearance', icon: PaletteIcon },
  { id: 'profile', label: 'settings.section.profile', icon: PersonOutlinedIcon },
  { id: 'general', label: 'settings.section.library', icon: BookshelfIcon },
  { id: 'steam', label: 'settings.section.steam', icon: SyncIcon },
];

// Settings sidebar navigation bound to the active section.
export function SettingsSidebar() {
  const dispatch = useAppDispatch();
  const t = useT();
  const activeSection = useAppSelector((state) => state.settings.activeSection);
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Paper
        sx={{
          width: '100%',
          borderRadius: 2,
          backgroundImage: 'none',
          backgroundColor: palette.surface,
          border: `1px solid ${palette.border}`,
        }}
      >
        <Tabs
          value={activeSection}
          onChange={(_, value: SettingsSection) => dispatch(setActiveSection(value))}
          variant="scrollable"
          scrollButtons={false}
          allowScrollButtonsMobile
        >
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <Tab
              key={id}
              value={id}
              icon={<Icon fontSize="small" />}
              iconPosition="start"
              label={t(label)}
              sx={{ minHeight: 48, minWidth: 0, px: 1.5, textTransform: 'none' }}
            />
          ))}
        </Tabs>
      </Paper>
    );
  }

  return (
    <Paper
      sx={{
        minWidth: { xs: '100%', sm: 220 },
        flexShrink: 0,
        borderRadius: 2,
        backgroundImage: 'none',
        backgroundColor: palette.surface,
        border: `1px solid ${palette.border}`,
      }}
    >
      <List disablePadding>
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <ListItemButton
            key={id}
            selected={activeSection === id}
            onClick={() => dispatch(setActiveSection(id))}
            sx={{
              '&.Mui-selected': {
                backgroundColor: palette.selectedBg,
                '&:hover': { backgroundColor: palette.selectedBg },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: palette.primary }}>
              <Icon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t(label)} />
          </ListItemButton>
        ))}
      </List>
    </Paper>
  );
}
