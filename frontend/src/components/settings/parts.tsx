'use client';

import { Children, useEffect, useState, type ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Switch, Typography } from '@mui/material';
import { CheckIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';
import { useT } from '@/i18n';
import { getApiErrorMessage } from '@/utils/apiError';

// Rows of one topic, separated by thin lines; the title is only needed when a page has several topics.
export function SettingGroup({ title, hint, children }: { title?: string; hint?: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ mt: title ? 2.5 : 0, '& + &': { mt: 4 } }}>
      {title && (
        <Typography component="h3" variant="body2" sx={{ fontWeight: 700, color: palette.primary }}>
          {title}
        </Typography>
      )}
      {hint && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {hint}
        </Typography>
      )}
      <Box
        sx={{
          '& > *': { borderBottom: `1px solid ${palette.borderSubtle}` },
          '& > *:last-child': { borderBottom: 'none' },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

interface SettingRowProps {
  title: ReactNode;
  hint?: ReactNode;
  control: ReactNode;
  // Fields and selects get their own line on phones.
  wide?: boolean;
  // Extra content over the full width, below the row.
  children?: ReactNode;
}

// The one row layout of the settings: label left, control right, short help text below the label.
export function SettingRow({ title, hint, control, wide = false, children }: SettingRowProps) {
  return (
    <Box sx={{ py: 1.75 }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: wide ? { xs: 'column', sm: 'row' } : 'row',
          alignItems: wide ? { xs: 'stretch', sm: 'center' } : 'center',
          justifyContent: 'space-between',
          columnGap: 3,
          rowGap: 1.25,
          minHeight: 40,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="div" sx={{ fontWeight: 600, lineHeight: 1.4, overflowWrap: 'anywhere' }}>
            {title}
          </Typography>
          {hint && (
            <Typography component="div" variant="body2" sx={{ color: 'text.secondary', mt: 0.25, maxWidth: 520 }}>
              {hint}
            </Typography>
          )}
        </Box>
        <Box sx={{ flexShrink: 0, ...(wide && { width: { xs: '100%', sm: 240 } }) }}>{control}</Box>
      </Box>
      {/* Conditional children leave false behind, which must not add an empty gap. */}
      {Children.toArray(children).length > 0 && (
        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>{children}</Box>
      )}
    </Box>
  );
}

// On/off setting; the whole row is the click target.
export function SwitchRow({
  title,
  hint,
  checked,
  onChange,
}: {
  title: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Box component="label" sx={{ display: 'block', cursor: 'pointer' }}>
      <SettingRow
        title={title}
        hint={hint}
        control={
          <Switch
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            slotProps={{ input: { 'aria-label': title } }}
            sx={{ mr: -1 }}
          />
        }
      />
    </Box>
  );
}

const SAVED_NOTE_MS = 2500;

// Bar at the bottom of a page with settings kept on the server; only there while something is unsaved,
// plus a moment to confirm that saving worked.
export function ApplyBar({
  dirty,
  valid = true,
  errorText,
  onApply,
  onDiscard,
}: {
  dirty: boolean;
  valid?: boolean;
  // Replaces the server's own error message.
  errorText?: string;
  onApply: () => Promise<void>;
  onDiscard: () => void;
}) {
  const t = useT();
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (state !== 'saved') return;
    const timer = window.setTimeout(() => setState('idle'), SAVED_NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  const apply = async () => {
    setState('saving');
    setError(null);
    try {
      await onApply();
      setState('saved');
    } catch (failure) {
      // The draft stays, so the user can try again.
      setError(errorText ?? getApiErrorMessage(failure, t('common.saveFailed'), t));
      setState('idle');
    }
  };

  const discard = () => {
    setError(null);
    onDiscard();
  };

  const saving = state === 'saving';
  const visible = dirty || saving || state === 'saved';

  return (
    <Box
      role="status"
      sx={{
        position: 'sticky',
        bottom: { xs: `calc(${MOBILE_NAV_HEIGHT + 12}px + env(safe-area-inset-bottom))`, sm: 16 },
        zIndex: 2,
        ...(visible && {
          mt: 2,
          borderRadius: 2,
          border: `1px solid ${palette.borderStrong}`,
          backgroundColor: palette.surfaceElevated,
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
          p: 1.5,
        }),
      }}
    >
      {visible && error && dirty && (
        <Alert severity="error" sx={{ mb: 1.5 }}>
          {error}
        </Alert>
      )}
      {visible && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 40 }}>
          <Typography variant="body2" sx={{ flex: 1, minWidth: 0, pl: 0.5, color: 'text.secondary' }}>
            {dirty || saving ? t('settings.unsaved') : t('settings.saved')}
          </Typography>
          {dirty || saving ? (
            <>
              <Button color="inherit" disabled={saving} onClick={discard} sx={{ color: 'text.secondary' }}>
                {t('common.discard')}
              </Button>
              <Button
                variant="contained"
                disabled={!valid || saving}
                startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}
                onClick={() => void apply()}
              >
                {t('common.apply')}
              </Button>
            </>
          ) : (
            <CheckIcon sx={{ color: palette.primary, mr: 0.5 }} />
          )}
        </Box>
      )}
    </Box>
  );
}
