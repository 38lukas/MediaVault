'use client';

import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { Box, Chip, IconButton, Typography } from '@mui/material';
import { ArrowForwardIcon, CalendarTodayOutlinedIcon } from '@/lib/icons';
import { useT } from '@/i18n';
import { palette } from '@/lib/palette';
import { toDateKey } from '@/utils/calendar';
import { bareInputSx, compactFieldSx } from './compactField';
import { useDateDraft } from './dateDraft';

export interface DatePart {
  label: string;
  // Short word shown while the date is missing.
  placeholder: string;
  // ISO date (YYYY-MM-DD) or '' when empty.
  value: string;
  // Only called with a complete, real date or '' for an emptied field.
  onChange: (value: string) => void;
}

interface DateInputProps {
  part: DatePart;
  draft: ReturnType<typeof useDateDraft>;
  // Set while the date can't be saved.
  error: string;
  showError: boolean;
  focused: boolean;
  pickerRef: RefObject<HTMLInputElement | null>;
  onInvalid: () => void;
  onFocusChange: (focused: boolean) => void;
}

function DateInput({ part, draft, error, showError, focused, pickerRef, onInvalid, onFocusChange }: DateInputProps) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);

  // Blocks saving through the browser's form validation, so an unfinished date never overwrites the stored one.
  useEffect(() => {
    inputRef.current?.setCustomValidity(error);
  }, [error]);

  const placeholder = focused ? t('modal.datePlaceholder') : part.placeholder;
  return (
    <Box component="span" sx={{ position: 'relative', display: 'inline-flex' }}>
      <Box
        component="input"
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={part.label}
        aria-invalid={showError}
        value={draft.text}
        placeholder={placeholder}
        onChange={(e) => draft.type(e.target)}
        onFocus={() => onFocusChange(true)}
        onBlur={() => {
          draft.commit();
          onFocusChange(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') draft.commit();
        }}
        onInvalid={onInvalid}
        sx={{
          ...bareInputSx,
          width: draft.text ? '9.6ch' : `${placeholder.length + 1}ch`,
          color: showError ? 'error.main' : 'inherit',
        }}
      />
      {/* Native picker only supplies the calendar popup; the visible value stays German. */}
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={part.value}
        max={toDateKey(new Date())}
        onChange={(e) => draft.pick(e.target.value)}
        style={{ position: 'absolute', left: 0, bottom: 0, width: 0, height: 0, opacity: 0, pointerEvents: 'none', border: 0, padding: 0 }}
      />
    </Box>
  );
}

interface DateRangeFieldProps {
  start?: DatePart;
  end?: DatePart;
  // The date the status asks for; "Today" and "Yesterday" fill it while it is missing.
  wanted: 'start' | 'end';
  readOnly?: boolean;
  // Called when the form can't be submitted because of one of the dates.
  onInvalid: () => void;
}

// Leaving an empty date shrinks the field, which would move the button away under the pointer.
const keepFocus = (event: MouseEvent) => event.preventDefault();

const NO_PART: DatePart = { label: '', placeholder: '', value: '', onChange: () => {} };

// One compact "start → end" field, or a single date when only one part is given.
export function DateRangeField({ start, end, wanted, readOnly = false, onInvalid }: DateRangeFieldProps) {
  const t = useT();
  const startPart = start ?? NO_PART;
  const endPart = end ?? NO_PART;
  const startDraft = useDateDraft(startPart.value, startPart.onChange);
  const endDraft = useDateDraft(endPart.value, endPart.onChange);
  const startPicker = useRef<HTMLInputElement>(null);
  const endPicker = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState<'start' | 'end' | null>(null);
  const [lastFocused, setLastFocused] = useState<'start' | 'end' | null>(null);

  const today = toDateKey(new Date());
  const wrongOrder = Boolean(start?.value && end?.value && end.value < start.value);
  const startError = start && startDraft.invalid
    ? t('modal.dateInvalid')
    : start && start.value > today
      ? t('modal.dateFuture')
      : '';
  const endError = !end
    ? ''
    : endDraft.invalid
      ? t('modal.dateInvalid')
      : end.value > today
        ? t('modal.dateFuture')
        : wrongOrder
          ? t('modal.dateOrder')
          : '';
  // Unfinished typing is only marked once the user leaves the field.
  const showStartError = startError !== '' && (focused !== 'start' || startDraft.text.length === 10);
  const showEndError = endError !== '' && (focused !== 'end' || endDraft.text.length === 10);
  const message = showStartError ? startError : showEndError ? endError : '';

  // The one calendar button serves the date last worked on, otherwise the missing one.
  const missing = start && !start.value ? 'start' : end ? 'end' : 'start';
  const target = lastFocused && (lastFocused === 'start' ? start : end) ? lastFocused : missing;
  const wantedPart = wanted === 'start' ? start : end;
  const wantedDraft = wanted === 'start' ? startDraft : endDraft;
  const pickDaysAgo = (days: number) => {
    const day = new Date();
    day.setDate(day.getDate() - days);
    wantedDraft.pick(toDateKey(day));
  };
  const handleFocus = (name: 'start' | 'end') => (isFocused: boolean) => {
    setFocused(isFocused ? name : null);
    if (isFocused) setLastFocused(name);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <Box
          sx={{
            ...compactFieldSx,
            gap: 1,
            pl: 1.375,
            pr: readOnly ? 1.375 : 0,
            ...(message && { '&&&': { borderColor: 'error.main' } }),
          }}
        >
          {start && (
            <DateInput
              part={start}
              draft={startDraft}
              error={startError}
              showError={showStartError}
              focused={focused === 'start'}
              pickerRef={startPicker}
              onInvalid={onInvalid}
              onFocusChange={handleFocus('start')}
            />
          )}
          {start && end && <ArrowForwardIcon aria-hidden sx={{ fontSize: 16, color: 'text.secondary' }} />}
          {end && (
            <DateInput
              part={end}
              draft={endDraft}
              error={endError}
              showError={showEndError}
              focused={focused === 'end'}
              pickerRef={endPicker}
              onInvalid={onInvalid}
              onFocusChange={handleFocus('end')}
            />
          )}
          {!readOnly && (
            <IconButton
              aria-label={t('modal.pickDate', { label: (target === 'start' ? startPart : endPart).label })}
              title={t('modal.pickDate', { label: (target === 'start' ? startPart : endPart).label })}
              onMouseDown={keepFocus}
              onClick={() => (target === 'start' ? startPicker : endPicker).current?.showPicker?.()}
              sx={{ width: { xs: 40, sm: 34 }, height: '100%', borderRadius: '7px', ml: -0.5, color: 'text.secondary' }}
            >
              <CalendarTodayOutlinedIcon sx={{ fontSize: 17 }} />
            </IconButton>
          )}
        </Box>
        {!readOnly && wantedPart && !wantedDraft.text && (
          <Box sx={{ display: 'flex', gap: 1 }}>
            {[t('modal.today'), t('modal.yesterday')].map((label, daysAgo) => (
              <Chip
                key={label}
                component="button"
                type="button"
                variant="outlined"
                label={label}
                aria-label={`${wantedPart.label}: ${label}`}
                onMouseDown={keepFocus}
                onClick={() => pickDaysAgo(daysAgo)}
                sx={{
                  height: { xs: 36, sm: 32 },
                  color: 'text.secondary',
                  borderColor: palette.borderMuted,
                  '&&:hover': { borderColor: 'primary.main', color: 'primary.main', backgroundColor: 'transparent' },
                }}
              />
            ))}
          </Box>
        )}
      </Box>
      {message && (
        <Typography role="alert" variant="caption" sx={{ color: 'error.main', display: 'block', mt: 0.75 }}>
          {message}
        </Typography>
      )}
    </Box>
  );
}
