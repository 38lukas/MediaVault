'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  IconButton,
  InputAdornment,
  Popover,
  Stack,
  TextField,
  Typography,
  type PopoverActions,
} from '@mui/material';
import { sanitizeIntegerInput, skipToMinutes } from '@/components/media/mediaModal/constants';
import { EmptyState } from '@/components/common/EmptyState';
import {
  AddIcon,
  ArrowBackIcon,
  CalendarTodayOutlinedIcon,
  CheckIcon,
  CloseIcon,
  RemoveIcon,
  SearchIcon,
} from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useIsMobile } from '@/lib/useIsMobile';
import { useLocale, useT } from '@/i18n';
import { statusLabel } from '@/i18n/labels';
import { useUpdateMediaEntryMutation } from '@/redux/api';
import { isGameType, matchesStatusFilter, mediaDisplayTitle, type MediaItem } from '@/types/media';
import { getApiErrorMessage } from '@/utils/apiError';
import { fuzzyFilter } from '@/utils/fuzzySearch';
import { EntrySummary } from './EntrySummary';
import { isLogged, statusAfterLog, withDay } from './logEntry';

const MAX_RESULTS = 50;
const MAX_DAY_MINUTES = 24 * 60; // Mirrors the backend limit.
const MIN_DATE = '1900-01-01';

function rankForLogging(items: MediaItem[]): MediaItem[] {
  return items
    .map((item) => ({
      item,
      active: matchesStatusFilter(item.status, 'Active') ? 1 : 0,
      last: (item.played_dates ?? []).reduce((max, date) => (date > max ? date : max), ''),
    }))
    .sort((a, b) => b.active - a.active || b.last.localeCompare(a.last) || b.item.id - a.item.id)
    .map((entry) => entry.item);
}

interface LogDayDialogProps {
  open: boolean;
  dateKey: string;
  todayKey: string;
  // Day cell the popover sits next to; phones show a full-screen dialog with a date choice instead.
  anchorEl: HTMLElement;
  items: MediaItem[];
  onDateChange: (key: string) => void;
  onReload: () => Promise<unknown>;
  onLogged: (saved: MediaItem, before: MediaItem) => void;
  // The title is not in the library yet: add it, already logged on this day.
  onAddTitle: (title: string) => void;
  onClose: () => void;
  onExited: () => void;
}

// Log one title on one journal day: pick the title, optionally give an amount, save.
export function LogDayDialog({
  open,
  dateKey,
  todayKey,
  anchorEl,
  items,
  onDateChange,
  onReload,
  onLogged,
  onAddTitle,
  onClose,
  onExited,
}: LogDayDialogProps) {
  const t = useT();
  const locale = useLocale();
  const isMobile = useIsMobile();
  const baseId = useId();
  const popoverActions = useRef<PopoverActions>(null);
  const [updateMediaEntry, saveState] = useUpdateMediaEntryMutation();
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [episodes, setEpisodes] = useState('1');
  const [errorText, setErrorText] = useState<string | null>(null);

  const ranked = useMemo(() => rankForLogging(items), [items]);
  const results = useMemo(
    () => fuzzyFilter(ranked, query, mediaDisplayTitle).slice(0, MAX_RESULTS),
    [ranked, query],
  );
  const selectable = results.filter((item) => !isLogged(item, dateKey));
  const active = selectable.find((item) => item.id === activeId) ?? selectable[0];
  // Looked up by id, so a reload after a conflict continues with the newest version.
  const selected = items.find((item) => item.id === selectedId);

  const isGame = selected != null && isGameType(selected.media_type);
  const isShow = selected?.media_type === 'Series' || selected?.media_type === 'Anime';
  const amount = isGame ? Number(hours) * 60 + Number(minutes) : isShow ? Number(episodes) : 0;
  const tooLong = isGame && amount > MAX_DAY_MINUTES;
  const alreadyLogged = selected != null && !saveState.isSuccess && isLogged(selected, dateKey);
  const dateAllowed = dateKey >= MIN_DATE && dateKey <= todayKey;
  const newStatus = selected ? statusAfterLog(selected) : undefined;
  const canSave = selected != null && dateAllowed && !tooLong && !alreadyLogged;

  // The two steps differ in height; keep the popover inside the window.
  useEffect(() => popoverActions.current?.updatePosition(), [selected?.id, errorText]);

  const heading = new Date(`${dateKey}T00:00:00`).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: dateKey.slice(0, 4) === todayKey.slice(0, 4) ? undefined : 'numeric',
  });
  const optionId = (item: MediaItem) => `${baseId}-option-${item.id}`;

  const select = (item: MediaItem | undefined) => {
    if (!item || isLogged(item, dateKey)) return;
    setErrorText(null);
    setSelectedId(item.id);
  };

  const backToSearch = () => {
    if (saveState.isLoading) return;
    setErrorText(null);
    setSelectedId(null);
    setHours('');
    setMinutes('');
    setEpisodes('1');
  };

  const close = () => {
    if (!saveState.isLoading) onClose();
  };

  useCloseOnBack(open, close);

  const handleSearchKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!event.nativeEvent.isComposing) select(active);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (!active) return;
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = selectable[selectable.indexOf(active) + step];
    if (!next) return;
    setActiveId(next.id);
    document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!open || !selected || !canSave || saveState.isLoading) return;
    setErrorText(null);
    try {
      const saved = await updateMediaEntry({
        id: selected.id,
        body: withDay(selected, dateKey, amount),
        expectedUpdatedAt: selected.updated_at,
      }).unwrap();
      onLogged(saved, selected);
    } catch (error) {
      if ((error as { status?: unknown }).status !== 412) {
        setErrorText(getApiErrorMessage(error, t('journal.log.failed'), t));
        return;
      }
      try {
        await onReload();
        setErrorText(t('journal.log.conflict'));
      } catch (reloadError) {
        setErrorText(getApiErrorMessage(reloadError, t('journal.log.failed'), t));
      }
    }
  };

  const unit = (text: string) => ({
    endAdornment: (
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {text}
      </Typography>
    ),
  });
  const numberInput = (label: string) => ({
    inputMode: 'numeric' as const,
    autoComplete: 'off',
    'aria-label': label,
    onFocus: (event: React.FocusEvent<HTMLInputElement>) => event.target.select(),
  });

  let amountFields: ReactNode = null;
  if (isGame) {
    amountFields = (
      <Stack data-playtime direction="row" spacing={1}>
        <TextField
          autoFocus
          value={hours}
          error={tooLong}
          onChange={(e) => {
            setHours(sanitizeIntegerInput(e.target.value).slice(0, 2));
            skipToMinutes(e.target);
          }}
          slotProps={{
            htmlInput: numberInput(t('modal.playtimeHours')),
            input: unit(t('details.hoursUnit')),
          }}
          sx={{ width: 88 }}
        />
        <TextField
          value={minutes}
          error={tooLong}
          onChange={(e) => setMinutes(sanitizeIntegerInput(e.target.value).slice(0, 4))}
          slotProps={{
            htmlInput: numberInput(t('modal.playtimeMinutes')),
            input: unit(t('details.minutesUnit')),
          }}
          sx={{ width: 88 }}
        />
      </Stack>
    );
  } else if (isShow) {
    const stepEpisodes = (step: number) =>
      setEpisodes(String(Math.min(9999, Math.max(1, Number(episodes) + step))));
    amountFields = (
      <TextField
        autoFocus
        value={episodes}
        onChange={(e) => setEpisodes(sanitizeIntegerInput(e.target.value).slice(0, 4))}
        slotProps={{
          htmlInput: { ...numberInput(t('journal.log.episodes')), style: { textAlign: 'center' } },
          input: {
            sx: { px: 0.5 },
            startAdornment: (
              <IconButton
                size="small"
                aria-label={t('journal.log.episodesLess')}
                disabled={Number(episodes) <= 1}
                onClick={() => stepEpisodes(-1)}
              >
                <RemoveIcon fontSize="small" />
              </IconButton>
            ),
            endAdornment: (
              <IconButton
                size="small"
                aria-label={t('journal.log.episodesMore')}
                onClick={() => stepEpisodes(1)}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            ),
          },
        }}
        sx={{ width: 136 }}
      />
    );
  }

  const header = (
    <Stack direction="row" sx={{ alignItems: 'center', minHeight: 32, gap: 1 }}>
      <Box
        sx={{
          position: 'relative',
          flex: 1,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          minHeight: { xs: 40, sm: 0 },
          borderRadius: 1,
          '&:has(input:focus-visible)': { outline: `2px solid ${palette.primary}`, outlineOffset: 2 },
        }}
      >
        <Typography id={`${baseId}-title`} component="h2" variant="subtitle1" sx={{ fontWeight: 700 }}>
          {heading}
        </Typography>
        {isMobile && (
          <>
            <CalendarTodayOutlinedIcon fontSize="small" sx={{ color: palette.primary }} />
            {/* Invisible native date input over the heading: tapping the date opens the picker. */}
            <Box
              component="input"
              type="date"
              aria-label={t('journal.log.date')}
              value={dateKey}
              min={MIN_DATE}
              max={todayKey}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                if (e.target.value && !saveState.isLoading) onDateChange(e.target.value);
              }}
              onClick={(e: React.MouseEvent<HTMLInputElement>) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Not allowed here; the browser's own tap handling still opens it.
                }
              }}
              sx={{ position: 'absolute', inset: 0, width: '100%', opacity: 0, cursor: 'pointer' }}
            />
          </>
        )}
      </Box>
      <IconButton aria-label={t('common.close')} onClick={close} edge="end" size={isMobile ? 'medium' : 'small'}>
        <CloseIcon fontSize={isMobile ? 'medium' : 'small'} />
      </IconButton>
    </Stack>
  );

  const search = (
    <>
      <TextField
        autoFocus
        fullWidth
        value={query}
        placeholder={t('journal.log.search')}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveId(null);
        }}
        onKeyDown={handleSearchKey}
        slotProps={{
          htmlInput: {
            role: 'combobox',
            autoComplete: 'off',
            'aria-label': t('journal.log.search'),
            'aria-autocomplete': 'list',
            'aria-expanded': results.length > 0,
            'aria-controls': `${baseId}-list`,
            'aria-activedescendant': active ? optionId(active) : undefined,
          },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
      />
      <Box
        // A new query starts at the top of the list again.
        key={query}
        id={`${baseId}-list`}
        role="listbox"
        aria-label={t('journal.log.titles')}
        sx={{
          mx: -1,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          ...(isMobile ? { flex: 1, minHeight: 0 } : { height: 'min(312px, 45vh)' }),
        }}
      >
        {results.map((item) => {
          const logged = isLogged(item, dateKey);
          return (
            <Box
              key={item.id}
              id={optionId(item)}
              role="option"
              aria-selected={item === active}
              aria-disabled={logged}
              // Keep the focus in the search field.
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => !logged && item !== active && setActiveId(item.id)}
              onClick={() => select(item)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                px: 1,
                py: 0.5,
                minHeight: 52,
                borderRadius: 1,
                cursor: logged ? 'default' : 'pointer',
                backgroundColor: item === active ? palette.borderMuted : 'transparent',
              }}
            >
              <Box
                sx={{ display: 'contents', '& > *': { opacity: logged ? 0.5 : 1 } }}
              >
                <EntrySummary item={item} coverWidth={28} />
              </Box>
              {logged && (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                    flexShrink: 0,
                    fontSize: '0.75rem',
                    color: 'text.secondary',
                  }}
                >
                  <CheckIcon sx={{ fontSize: '1rem', color: palette.primary }} />
                  {t('journal.log.logged')}
                </Box>
              )}
            </Box>
          );
        })}
        {results.length === 0 && (
          <EmptyState
            small
            title={t(items.length === 0 ? 'lists.libraryEmpty' : 'journal.log.noMatch')}
            action={
              <Button variant="outlined" startIcon={<AddIcon />} onClick={() => onAddTitle(query.trim())}>
                {query.trim() ? t('journal.log.addTitle', { title: query.trim() }) : t('modal.addMedia')}
              </Button>
            }
          />
        )}
      </Box>
    </>
  );

  const details = selected && (
    <Stack
      component="form"
      noValidate
      spacing={2}
      onSubmit={handleSubmit}
      // Holding Enter from the title search must not save right away.
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === 'Enter' && event.repeat) event.preventDefault();
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1.25 }}>
        <IconButton size="small" edge="start" aria-label={t('journal.log.change')} onClick={backToSearch}>
          <ArrowBackIcon fontSize="small" />
        </IconButton>
        <EntrySummary item={selected} coverWidth={40} />
      </Stack>
      <Box>
        {amountFields && (
          <Typography
            component="div"
            variant="caption"
            sx={{ mb: 0.75, fontWeight: 600, color: 'text.secondary' }}
          >
            {isGame ? t('journal.log.playtime') : t('journal.log.episodes')}
          </Typography>
        )}
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          {amountFields}
          <Button
            type="submit"
            variant="contained"
            autoFocus={!amountFields}
            fullWidth={!amountFields}
            disabled={!canSave && !saveState.isSuccess}
            // Not `disabled` while saving: that would drop the keyboard focus.
            aria-disabled={saveState.isLoading}
            sx={{ px: 2, opacity: saveState.isLoading ? 0.6 : 1 }}
          >
            {saveState.isLoading ? t('common.saving') : t('journal.log.save')}
          </Button>
        </Stack>
        {(tooLong || alreadyLogged || !dateAllowed) && (
          <Typography variant="caption" role="status" sx={{ display: 'block', mt: 1, color: 'error.light' }}>
            {!dateAllowed
              ? t('journal.log.badDate')
              : alreadyLogged
                ? t('journal.log.alreadyLogged')
                : t('journal.log.tooLong')}
          </Typography>
        )}
        {(isGame || newStatus !== selected.status) && (
          <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>
            {[
              isGame && t(selected.playtime_synced ? 'journal.log.steamTotal' : 'journal.log.countsToTotal'),
              newStatus !== selected.status &&
                t('journal.log.newStatus', { status: statusLabel(t, newStatus ?? '') }),
            ]
              .filter(Boolean)
              .join(' ')}
          </Typography>
        )}
      </Box>
    </Stack>
  );

  const content = (
    <Stack spacing={1.5} sx={{ p: 2, ...(isMobile && { flex: 1, minHeight: 0 }) }}>
      {header}
      {errorText && (
        <Alert severity="error" sx={{ py: 0.25 }}>
          {errorText}
        </Alert>
      )}
      {details || search}
    </Stack>
  );

  if (isMobile) {
    return (
      <Dialog
        open={open}
        onClose={close}
        fullScreen
        aria-labelledby={`${baseId}-title`}
        slotProps={{ transition: { onExited } }}
      >
        <Box sx={{ pt: 'env(safe-area-inset-top)', height: '100%', display: 'flex', flexDirection: 'column' }}>
          {content}
        </Box>
      </Dialog>
    );
  }

  // Open towards the middle of the calendar, so the day itself stays visible.
  const rect = anchorEl.getBoundingClientRect();
  const toRight = rect.left + rect.width / 2 < window.innerWidth / 2;
  return (
    <Popover
      open={open}
      onClose={close}
      action={popoverActions}
      anchorEl={anchorEl}
      anchorOrigin={{ vertical: 'top', horizontal: toRight ? 'right' : 'left' }}
      transformOrigin={{ vertical: 'top', horizontal: toRight ? 'left' : 'right' }}
      slotProps={{
        transition: { onExited },
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': `${baseId}-title`,
          sx: {
            width: 360,
            borderRadius: 2,
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${palette.borderMuted}`,
            boxShadow: palette.shadowFloating,
          },
        },
      }}
    >
      {content}
    </Popover>
  );
}
