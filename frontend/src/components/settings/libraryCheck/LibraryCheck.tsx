'use client';

import { useState } from 'react';
import { Button } from '@mui/material';
import { ManageSearchIcon } from '@/lib/icons';
import { useT } from '@/i18n';
import { SettingGroup, SettingRow } from '../parts';
import { LibraryCheckDialog } from './LibraryCheckDialog';
import { UnpricedGames } from './UnpricedGames';

// Page with the library check and the games without a Steam price.
export function LibraryCheckPage() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <SettingGroup>
        <SettingRow
          title={t('settings.check.rowTitle')}
          hint={t('settings.check.rowHint')}
          control={
            <Button variant="outlined" startIcon={<ManageSearchIcon />} onClick={() => setOpen(true)}>
              {t('settings.check.start')}
            </Button>
          }
        />
        <UnpricedGames />
      </SettingGroup>
      <LibraryCheckDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
