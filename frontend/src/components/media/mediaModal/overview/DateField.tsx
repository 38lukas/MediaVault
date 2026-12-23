'use client';

import { useEffect, useRef } from 'react';
import { CalendarTodayOutlinedIcon } from '@/lib/icons';
import { Box, IconButton, InputAdornment, TextField } from '@mui/material';
import { useT } from '@/i18n';
import { useDateDraft } from './dateDraft';

interface DateFieldProps {
  label: string;
  // ISO date (YYYY-MM-DD) or '' when empty.
  value: string;
  // Only called with a complete, real date or '' for an emptied field.
  onChange: (value: string) => void;
  // Called when the form can't be submitted because the typed date is unfinished or impossible.
  onInvalid?: () => void;
}

// Date input that always shows the German format, independent of the browser/OS locale.
export function DateField({ label, value, onChange, onInvalid }: DateFieldProps) {
  const t = useT();
  const { text, invalid, type, commit, pick } = useDateDraft(value, onChange);
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);

  // Blocks saving through the browser's form validation, so an unfinished date never overwrites the stored one.
  useEffect(() => {
    inputRef.current?.setCustomValidity(invalid ? t('modal.dateInvalid') : '');
  }, [invalid, t]);

  return (
    <Box sx={{ position: 'relative' }}>
      <TextField
        label={label}
        size="small"
        fullWidth
        value={text}
        placeholder={t('modal.datePlaceholder')}
        error={invalid}
        inputRef={inputRef}
        onChange={(e) => type(e.target as HTMLInputElement)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        slotProps={{
          inputLabel: { shrink: true },
          htmlInput: { inputMode: 'numeric', autoComplete: 'off', onInvalid },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  edge="end"
                  aria-label={t('modal.pickDate', { label })}
                  onClick={() => pickerRef.current?.showPicker?.()}
                >
                  <CalendarTodayOutlinedIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />
      {/* Native picker only supplies the calendar popup; the visible value stays German. */}
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={value}
        onChange={(e) => pick(e.target.value)}
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: 0,
          height: 0,
          opacity: 0,
          pointerEvents: 'none',
          border: 0,
          padding: 0,
        }}
      />
    </Box>
  );
}
