'use client';

import { Alert, Button, type AlertProps } from '@mui/material';
import { useT } from '@/i18n';

// Error of a page whose data could not be loaded, with a button to try again.
export function LoadError({ message, onRetry, sx }: { message: string; onRetry: () => unknown; sx?: AlertProps['sx'] }) {
  const t = useT();
  return (
    <Alert
      severity="error"
      sx={sx}
      action={
        <Button color="inherit" size="small" onClick={() => void onRetry()}>
          {t('common.retry')}
        </Button>
      }
    >
      {message}
    </Alert>
  );
}
