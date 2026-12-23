'use client';

import { Children, useEffect, useId, useState, type ReactNode } from 'react';
import { Alert, Box, Button, ButtonBase, CircularProgress, MenuItem, Select, Switch, Tooltip, Typography } from '@mui/material';
import { CheckIcon, InfoOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { MOBILE_NAV_HEIGHT } from '@/lib/theme';
import { useT } from '@/i18n';
import { getApiErrorMessage } from '@/utils/apiError';

// The i beside a name; hovering, focusing or tapping it shows what the setting does.
export function InfoMark({ text }: { text: ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <Tooltip
      title={text}
      describeChild
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      placement="right"
      enterTouchDelay={0}
      leaveTouchDelay={6000}
      slotProps={{
        popper: { modifiers: [{ name: 'flip', options: { fallbackPlacements: ['top', 'bottom'] } }] },
        tooltip: {
          sx: {
            maxWidth: 280,
            px: 1.5,
            py: 1,
            fontSize: '0.8125rem',
            fontWeight: 400,
            lineHeight: 1.45,
            color: palette.textOnDark,
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${palette.borderStrong}`,
            borderRadius: 1.5,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
          },
        },
      }}
    >
      {/* A button, so a tap does not flip the switch whose label it sits in. */}
      <ButtonBase
        aria-label={t('settings.info')}
        disableRipple
        // A short tap does not count as hovering.
        onClick={() => setOpen(true)}
        sx={{
          // Finger-sized without making the row taller.
          p: 1,
          m: -1,
          ml: -0.25,
          verticalAlign: 'middle',
          borderRadius: '50%',
          color: 'text.secondary',
          opacity: 0.75,
          transition: 'color 150ms, opacity 150ms',
          '&:hover, &.Mui-focusVisible': { color: palette.textOnDark, opacity: 1 },
          '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: -4 },
        }}
      >
        <InfoOutlinedIcon sx={{ fontSize: 17 }} />
      </ButtonBase>
    </Tooltip>
  );
}

// Rows of one topic, separated by thin lines; the title is only needed when a page has several topics.
export function SettingGroup({ title, hint, children }: { title?: string; hint?: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ mt: title ? 2.5 : 0, '& + &': { mt: 4 } }}>
      {title && (
        <Typography component="h3" variant="body2" sx={{ fontWeight: 700, color: palette.primary }}>
          {title} {hint && <InfoMark text={hint} />}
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
  // What the setting does, behind the i.
  hint?: string;
  // State or rule that has to stay visible, below the title.
  note?: ReactNode;
  control: ReactNode;
  // Fields and selects get their own line on phones.
  wide?: boolean;
  // Extra content over the full width, below the row.
  children?: ReactNode;
}

// The one row layout of the settings: label left, control right.
export function SettingRow({ title, hint, note, control, wide = false, children }: SettingRowProps) {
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
            {title} {hint && <InfoMark text={hint} />}
          </Typography>
          {note && (
            <Typography component="div" variant="body2" sx={{ color: 'text.secondary', mt: 0.25, maxWidth: 520 }}>
              {note}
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
  const id = useId();
  return (
    // Without htmlFor the label would belong to the i, the first button inside it.
    <Box component="label" htmlFor={id} sx={{ display: 'block', cursor: 'pointer' }}>
      <SettingRow
        title={title}
        hint={hint}
        control={
          <Switch
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            slotProps={{ input: { id, 'aria-label': title } }}
            sx={{ mr: -1 }}
          />
        }
      />
    </Box>
  );
}

// Choice from a short list.
export function SelectRow<T extends string | number>({
  title,
  hint,
  value,
  options,
  onChange,
}: {
  title: string;
  hint?: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <SettingRow
      wide
      title={title}
      hint={hint}
      control={
        <Select
          fullWidth
          size="small"
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
          SelectDisplayProps={{ 'aria-label': title }}
        >
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      }
    />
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
