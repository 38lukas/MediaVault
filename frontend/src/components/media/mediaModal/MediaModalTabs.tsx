'use client';

import { Box, Button } from '@mui/material';
import { CalendarMonthOutlinedIcon, InfoOutlinedIcon, ListAltIcon, PeopleOutlinedIcon } from '@/lib/icons';
import { useT, type TranslationKey } from '@/i18n';
import { TAB_IDLE } from '@/lib/theme';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setMediaModalTab, type MediaModalTab } from '@/redux/slices/mediaModalSlice';
import { isMatchableExternalId } from './constants';

// Modal tab definitions shown under the cover.
const TABS: { id: MediaModalTab; label: TranslationKey; icon: typeof InfoOutlinedIcon }[] = [
  { id: 'overview', label: 'modal.tab.overview', icon: InfoOutlinedIcon },
  { id: 'details', label: 'modal.tab.details', icon: ListAltIcon },
  { id: 'journal', label: 'modal.tab.journal', icon: CalendarMonthOutlinedIcon },
  { id: 'friends', label: 'modal.tab.friends', icon: PeopleOutlinedIcon },
];

// Overview / Details / Journal / Friends switcher under the media cover; all tabs always visible.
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

  const isDisabled = (id: MediaModalTab) =>
    (id === 'details' && !detailsAvailable) || (id === 'friends' && !friendsAvailable);

  return (
    <Box
      sx={{
        mt: 2,
        width: { xs: '100%', md: 148 },
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: '1fr' },
        gap: 1,
      }}
    >
      {TABS.map(({ id, label, icon: Icon }) => {
        const active = id === activeTab;
        return (
          <Button
            key={id}
            type="button"
            variant="outlined"
            startIcon={<Icon />}
            disabled={!active && isDisabled(id)}
            aria-pressed={active}
            onClick={() => dispatch(setMediaModalTab(id))}
            sx={{
              justifyContent: 'flex-start',
              ...(!active && TAB_IDLE),
            }}
          >
            {t(label)}
          </Button>
        );
      })}
    </Box>
  );
}
