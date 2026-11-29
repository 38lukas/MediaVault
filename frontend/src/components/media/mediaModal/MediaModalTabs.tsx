'use client';

import { Tab, Tabs } from '@mui/material';
import {
  CalendarMonthOutlinedIcon,
  InfoOutlinedIcon,
  ListAltIcon,
  NotesOutlinedIcon,
  PeopleOutlinedIcon,
} from '@/lib/icons';
import { useT, type TranslationKey } from '@/i18n';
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
  const activeTab = useAppSelector((state) => state.mediaModal.activeTab);
  const isEdit = useAppSelector((state) => state.mediaModal.editingItem != null);
  const lookupSelected = useAppSelector((state) => state.mediaModal.lookupSelected);
  const externalId = useAppSelector((state) => state.mediaModal.form.externalId);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const detailsAvailable = isEdit || lookupSelected;
  // Friend matches need a provider id; disabled in friend view since the list would be your friends, not theirs.
  const friendsAvailable = !viewingAs && isMatchableExternalId(externalId);
  // Notes are private: the backend never sends a friend's notes.
  const notesAvailable = !viewingAs;

  const isDisabled = (id: MediaModalTab) =>
    (id === 'details' && !detailsAvailable) ||
    (id === 'notes' && !notesAvailable) ||
    (id === 'friends' && !friendsAvailable);

  return (
    <Tabs
      value={activeTab}
      onChange={(_, id: MediaModalTab) => dispatch(setMediaModalTab(id))}
      variant="scrollable"
      scrollButtons={false}
      sx={{ mt: 1.5, minHeight: 44 }}
    >
      {TABS.map(({ id, label, icon: Icon }) => (
        <Tab
          key={id}
          value={id}
          icon={<Icon fontSize="small" />}
          iconPosition="start"
          label={t(label)}
          disabled={id !== activeTab && isDisabled(id)}
          sx={{ minHeight: 44, textTransform: 'none', fontWeight: 600, transition: 'color 150ms', '&:hover:not(.Mui-selected):not(.Mui-disabled)': { color: 'primary.main' } }}
        />
      ))}
    </Tabs>
  );
}
