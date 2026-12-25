'use client';

import { useState } from 'react';
import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { useT } from '@/i18n';
import { useAppDispatch } from '@/redux/hooks';
import { getApiErrorMessage } from '@/utils/apiError';
import { exportData, type DataScope } from '@/utils/dataExport';
import { ImportButton } from './ImportButton';
import { SettingGroup, SettingRow } from './parts';

// Data: save the library or the lists as a file, and bring such a file in.
export function DataPage() {
  return (
    <SettingGroup>
      <DataRow scope="library" />
      <DataRow scope="lists" />
    </SettingGroup>
  );
}

function DataRow({ scope }: { scope: DataScope }) {
  const t = useT();
  const dispatch = useAppDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      await exportData(dispatch, scope);
    } catch (failure) {
      setError(getApiErrorMessage(failure, t('settings.data.exportFailed'), t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingRow
      wide
      title={t(`settings.data.${scope}`)}
      hint={t(`settings.data.${scope}.hint`)}
      note={t(`settings.data.${scope}.note`)}
      control={
        <Box sx={{ display: 'flex', gap: 1, '& > button': { flex: 1, minWidth: 0, px: 1 } }}>
          <Button
            variant="outlined"
            disabled={busy}
            aria-label={t(`settings.data.${scope}.export`)}
            onClick={() => void download()}
          >
            {/* Same width while it works, so nothing jumps. */}
            <Box component="span" sx={{ visibility: busy ? 'hidden' : 'visible' }}>
              {t('settings.data.export')}
            </Box>
            {busy && <CircularProgress size={16} color="inherit" sx={{ position: 'absolute' }} />}
          </Button>
          <ImportButton scope={scope} />
        </Box>
      }
    >
      {error && <Alert severity="error">{error}</Alert>}
    </SettingRow>
  );
}
