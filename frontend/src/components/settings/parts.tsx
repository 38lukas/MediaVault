'use client';

import { Children, useEffect, useId, useState, type ElementType, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Checkbox,
  CircularProgress,
  ListItemText,
  MenuItem,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material';
import { Select } from '@/components/common/Select';
import { Unfold } from '@/components/common/Unfold';
import { CheckIcon, ExpandMoreIcon, InfoOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { CONTROL_RADIUS, MOBILE_NAV_HEIGHT, visuallyHidden } from '@/lib/theme';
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
            boxShadow: palette.shadowFloating,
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

// Rows of one topic in a card. With a summary the card folds, and the summary says what is set while it is closed.
export function SettingGroup({
  title,
  hint,
  icon: Icon,
  summary,
  defaultOpen = false,
  children,
}: {
  title?: string;
  hint?: string;
  icon?: ElementType;
  summary?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const folds = summary !== undefined;
  const [open, setOpen] = useState(!folds || defaultOpen);
  const name = (
    <Typography component="span" sx={{ fontWeight: 600, textAlign: 'left' }}>
      {title}
    </Typography>
  );
  const rows = <Box sx={{ px: 2, pb: title ? 1 : 0.5, pt: title ? 0 : 0.5 }}>{children}</Box>;

  return (
    <Box
      component="section"
      sx={{
        borderRadius: 2,
        border: `1px solid ${palette.borderSubtle}`,
        // Phones have no window around the cards, so they hide the moving background themselves.
        backgroundColor: { xs: palette.surface, sm: palette.fieldBg },
      }}
    >
      {title && (
        <Box
          sx={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            minHeight: 56,
            px: 2,
            borderRadius: 2,
            transition: 'background-color 150ms',
            ...(folds && { '&:hover': { backgroundColor: palette.fieldBg } }),
          }}
        >
          {Icon && <Icon sx={{ fontSize: 20, color: palette.primary }} />}
          <Box component="h3" sx={{ m: 0, display: 'flex', flexShrink: 0 }}>
            {folds ? (
              <ButtonBase
                disableRipple
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                sx={{
                  fontFamily: 'inherit',
                  // The whole header is the button; the i lies above it.
                  '&::after': { content: '""', position: 'absolute', inset: 0, borderRadius: 2 },
                  '&.Mui-focusVisible::after': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
                }}
              >
                {name}
              </ButtonBase>
            ) : (
              name
            )}
          </Box>
          {hint && (
            <Box sx={{ position: 'relative', zIndex: 1, flexShrink: 0 }}>
              <InfoMark text={hint} />
            </Box>
          )}
          {folds && (
            <>
              <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0, textAlign: 'right', color: 'text.secondary' }}>
                {summary}
              </Typography>
              <ExpandMoreIcon
                sx={{
                  fontSize: 20,
                  color: 'text.secondary',
                  transform: open ? 'rotate(180deg)' : 'none',
                  transition: 'transform 200ms',
                }}
              />
            </>
          )}
        </Box>
      )}
      {folds ? <Unfold open={open}>{rows}</Unfold> : rows}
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
    <Box sx={{ py: 1 }}>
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
          <Typography component="div" sx={{ fontWeight: 500, lineHeight: 1.4, overflowWrap: 'anywhere' }}>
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
  note,
  checked,
  disabled = false,
  onChange,
}: {
  title: string;
  hint?: string;
  note?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    // Without htmlFor the label would belong to the i, the first button inside it.
    <Box component="label" htmlFor={id} sx={{ display: 'block', cursor: disabled ? 'default' : 'pointer' }}>
      <SettingRow
        title={title}
        hint={hint}
        note={note}
        control={
          <Switch
            checked={checked}
            disabled={disabled}
            onChange={(event) => onChange(event.target.checked)}
            slotProps={{ input: { id, 'aria-label': title } }}
            sx={{ mr: -1 }}
          />
        }
      />
    </Box>
  );
}

interface Option<T> {
  value: T;
  label: ReactNode;
  // Explains the option in the menu; the i of the row then explains the chosen one.
  hint?: string;
  disabled?: boolean;
}

// Two choices side by side, both visible at once. Native radios bring the arrow keys along.
function Segments<T extends string | number>({
  name,
  value,
  options,
  disabled,
  onChange,
}: {
  name: string;
  value: T;
  options: Option<T>[];
  disabled: boolean;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <Box
      role="radiogroup"
      aria-label={name}
      sx={{ display: 'flex', p: '3px', borderRadius: `${CONTROL_RADIUS + 2}px`, backgroundColor: palette.borderSubtle }}
    >
      {options.map((option) => (
        <Box
          component="label"
          key={option.value}
          sx={{
            position: 'relative',
            flex: 1,
            minWidth: 0,
            px: 1,
            height: 34,
            display: 'grid',
            placeItems: 'center',
            borderRadius: `${CONTROL_RADIUS}px`,
            fontSize: '0.875rem',
            fontWeight: 600,
            color: 'text.secondary',
            cursor: disabled ? 'default' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            transition: 'background-color 150ms, color 150ms',
            '&:hover': { color: 'text.primary' },
            '&:has(:checked)': { color: palette.primaryContrast, backgroundColor: palette.primary },
            '&:has(:focus-visible)': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
          }}
        >
          <Box
            component="input"
            type="radio"
            name={id}
            checked={option.value === value}
            disabled={disabled}
            onChange={() => onChange(option.value)}
            sx={visuallyHidden}
          />
          {option.label}
        </Box>
      ))}
    </Box>
  );
}

// Choice from a short list; two options are shown side by side instead of in a menu.
export function SelectRow<T extends string | number>({
  title,
  hint,
  note,
  value,
  options,
  disabled = false,
  onChange,
}: {
  title: string;
  hint?: string;
  note?: ReactNode;
  value: T;
  options: Option<T>[];
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  const chosen = options.find((option) => option.value === value);
  return (
    <SettingRow
      wide
      title={title}
      hint={hint ?? chosen?.hint}
      note={note}
      control={
        options.length === 2 ? (
          <Segments name={title} value={value} options={options} disabled={disabled} onChange={onChange} />
        ) : (
          <Select
            fullWidth
            size="small"
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value as T)}
            renderValue={() => chosen?.label}
            SelectDisplayProps={{ 'aria-label': title }}
          >
            {options.map((option) => (
              <MenuItem
                key={option.value}
                value={option.value}
                sx={option.hint ? { maxWidth: 380, whiteSpace: 'normal' } : undefined}
              >
                {option.hint ? <ListItemText primary={option.label} secondary={option.hint} /> : option.label}
              </MenuItem>
            ))}
          </Select>
        )
      }
    />
  );
}

// Any number of choices from a list, with checkboxes.
export function MultiSelectRow({
  title,
  hint,
  values,
  options,
  summary,
  onChange,
}: {
  title: string;
  hint?: string;
  values: readonly string[];
  options: Option<string>[];
  // What the closed field says.
  summary: string;
  // Gets the chosen ones in the order of the options.
  onChange: (values: string[]) => void;
}) {
  return (
    <SettingRow
      wide
      title={title}
      hint={hint}
      control={
        <Select
          multiple
          fullWidth
          displayEmpty
          size="small"
          value={[...values]}
          onChange={(event) => {
            const chosen = event.target.value;
            onChange(options.map((option) => option.value).filter((value) => chosen.includes(value)));
          }}
          SelectDisplayProps={{ 'aria-label': title }}
          renderValue={() => summary}
          MenuProps={{ slotProps: { paper: { sx: { maxHeight: 400 } } } }}
        >
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value} disabled={option.disabled} sx={{ py: 0.25 }}>
              <Checkbox checked={values.includes(option.value)} size="small" tabIndex={-1} aria-hidden />
              <ListItemText primary={option.label} />
            </MenuItem>
          ))}
        </Select>
      }
    />
  );
}

const SAVED_NOTE_MS = 2500;

// Bar at the bottom of a page with typed text (name, password, key); only there while something is unsaved,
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
          boxShadow: palette.shadowFloating,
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
