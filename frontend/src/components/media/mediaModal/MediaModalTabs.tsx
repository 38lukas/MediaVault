'use client';

import { Tab, Tabs } from '@mui/material';
import {
  CalendarMonthOutlinedIcon,
  InfoOutlinedIcon,
  ListAltIcon,
  NotesOutlinedIcon,
  PeopleOutlinedIcon,
} from '@/lib/icons';
import { useIsLow, useIsMobile } from '@/lib/useIsMobile';
import { useT, type TranslationKey } from '@/i18n';
import { useGetUserSettingsQuery } from '@/redux/api';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setMediaModalTab, type MediaModalTab } from '@/redux/slices/mediaModalSlice';
import { isMatchableExternalId } from './constants';

// Modal tab definitions shown under the header.
const TABS: { id: MediaModalTab; label: TranslationKey; icon: typeof InfoOutlinedIcon }[] = [
  { id: 'overview', label: 'modal.tab.overview', icon: InfoOutlinedIcon },
  { id: 'details', label: 'modal.tab.details', icon: ListAltIcon },
  { id: 'journal', label: 'modal.tab.journal', icon: CalendarMonthOutlinedIcon },
  { id: 'notes', label: 'modal.tab.notes', icon: NotesOutlinedIcon },
  { id: 'friends', label: 'modal.tab.friends', icon: PeopleOutlinedIcon },
];

// Overview / Details / Journal / Notes / Friends tab bar under the modal header; all tabs always visible.
export function MediaModalTabs() {
  const dispatch = useAppDispatch();
  const t = useT();
  // Phones: icon above the label, so all five fit side by side. Hardly any height: labels only, beside the title.
  const isLow = useIsLow();
  const stacked = useIsMobile() && !isLow;
  const activeTab = useAppSelector((state) => state.mediaModal.activeTab);
  const externalId = useAppSelector((state) => state.mediaModal.form.externalId);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  // Friend matches need a provider id; disabled in friend view since the list would be your friends, not theirs.
  const friendsAvailable = !viewingAs && isMatchableExternalId(externalId);
  // Notes are private: the backend never sends a friend's notes.
  const notesAvailable = !viewingAs;

  const { data: friendSettings } = useGetUserSettingsQuery(undefined, { skip: !viewingAs });
  const journalHidden = Boolean(viewingAs && friendSettings?.hidden_from_others?.includes('journal'));

  const isDisabled = (id: MediaModalTab) =>
    (id === 'notes' && !notesAvailable) ||
    (id === 'journal' && journalHidden) ||
    (id === 'friends' && !friendsAvailable);

  return (
    <Tabs
      value={activeTab}
      onChange={(_, id: MediaModalTab) => dispatch(setMediaModalTab(id))}
      variant={stacked ? 'fullWidth' : 'scrollable'}
      scrollButtons={false}
      sx={{ gridArea: 'tabs', mt: isLow ? 0 : stacked ? 0.75 : 1.5, minHeight: 44 }}
    >
      {TABS.map(({ id, label, icon: Icon }) => (
        <Tab
          key={id}
          value={id}
          icon={isLow ? undefined : <Icon fontSize="small" />}
          iconPosition={stacked ? 'top' : 'start'}
          label={t(label)}
          disabled={id !== activeTab && isDisabled(id)}
          sx={{
            minHeight: 44,
            ...(stacked && { minWidth: 0, px: 0, py: 0.75, fontSize: '0.6875rem', '& .MuiTab-icon': { mb: 0.25 } }),
            ...(isLow && { minWidth: 0, px: 1.25, fontSize: '0.8125rem' }),
            textTransform: 'none',
            fontWeight: 600,
            transition: 'color 150ms',
            '&:hover:not(.Mui-selected):not(.Mui-disabled)': { color: 'primary.main' },
          }}
        />
      ))}
    </Tabs>
  );
}
