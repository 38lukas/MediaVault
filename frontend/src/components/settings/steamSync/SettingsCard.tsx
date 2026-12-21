'use client';

import { useState } from 'react';
import { Alert, Box, Button, Divider, Link, MenuItem, Select, Stack, Switch, TextField } from '@mui/material';
import {
  AddIcon,
  BlockIcon,
  BookshelfIcon,
  CalendarTodayOutlinedIcon,
  HistoryOutlinedIcon,
  TuneIcon,
} from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useT, type TranslationKey } from '@/i18n';
import {
  useUpdateSteamSettingsMutation,
  type AddGamesMode,
  type JournalMode,
  type LinkedAccount,
  type SteamSyncSettings,
} from '@/redux/api';
import { formatMinutes } from '@/components/steam/steamSyncUtils';
import { type ModeOption, ModePicker } from './ModePicker';
import { Card, SettingRow } from './parts';

export type BoolSetting = Exclude<keyof SteamSyncSettings, 'min_minutes' | 'add_games' | 'journal_mode'>;

export type SwitchSpec = { key: BoolSetting; title: TranslationKey; hint: TranslationKey };

// Shown above the add-games choice.
export const GENERAL_SWITCHES: SwitchSpec[] = [
  { key: 'require_review', title: 'steam.settings.review', hint: 'steam.settings.reviewHint' },
  { key: 'auto_sync', title: 'steam.settings.autoSync', hint: 'steam.settings.autoSyncHint' },
];

// What a sync may change on games.
export const CHANGE_SWITCHES: SwitchSpec[] = [
  { key: 'update_status', title: 'steam.settings.status', hint: 'steam.settings.statusHint' },
  { key: 'adopt_steam_total', title: 'steam.settings.adopt', hint: 'steam.settings.adoptHint' },
];

export const MIN_MINUTES_OPTIONS = [0, 5, 15, 30, 60, 120];

export const MAX_NEW_PER_SYNC = 100; // Backend playtime_sync.MAX_NEW_ENTRIES_PER_SYNC.

export const ADD_GAMES_OPTIONS: ModeOption<AddGamesMode>[] = [
  { value: 'off', title: 'steam.settings.addGames.off', hint: 'steam.settings.addGames.offHint', icon: BlockIcon },
  { value: 'new', title: 'steam.settings.addGames.new', hint: 'steam.settings.addGames.newHint', icon: AddIcon },
  { value: 'all', title: 'steam.settings.addGames.all', hint: 'steam.settings.addGames.allHint', icon: BookshelfIcon },
];

export const JOURNAL_OPTIONS: ModeOption<JournalMode>[] = [
  { value: 'off', title: 'steam.settings.journal.off', hint: 'steam.settings.journal.offHint', icon: BlockIcon },
  { value: 'new', title: 'steam.settings.journal.new', hint: 'steam.settings.journal.newHint', icon: CalendarTodayOutlinedIcon },
  { value: 'all', title: 'steam.settings.journal.all', hint: 'steam.settings.journal.allHint', icon: HistoryOutlinedIcon },
];

// Sync settings as a draft; nothing is saved until Apply.
export function SettingsCard({ steam }: { steam: LinkedAccount }) {
  const t = useT();
  const [updateSettings, updateState] = useUpdateSteamSettingsMutation();
  const [draft, setDraft] = useState<Partial<SteamSyncSettings>>({});
  const current: SteamSyncSettings = {
    require_review: steam.require_review,
    auto_sync: steam.auto_sync,
    add_games: steam.add_games,
    update_status: steam.update_status,
    journal_mode: steam.journal_mode,
    adopt_steam_total: steam.adopt_steam_total,
    min_minutes: steam.min_minutes,
    ...draft,
  };
  const changes = Object.fromEntries(
    Object.entries(draft).filter(([key, value]) => steam[key as keyof SteamSyncSettings] !== value),
  ) as Partial<SteamSyncSettings>;
  // Typed key: replace; null: remove the saved key; undefined: leave it alone.
  const [keyDraft, setKeyDraft] = useState<string | null>();
  const newKey = keyDraft === null ? null : keyDraft?.trim() || undefined;
  const dirty = Object.keys(changes).length > 0 || newKey !== undefined;

  const handleDiscard = () => {
    setDraft({});
    setKeyDraft(undefined);
  };

  const handleApply = async () => {
    try {
      await updateSettings(newKey === undefined ? changes : { ...changes, api_key: newKey }).unwrap();
      handleDiscard();
    } catch {
      // Keep the draft so the user can try again.
    }
  };

  const renderSwitch = ({ key, title, hint }: SwitchSpec) => (
    <SettingRow
      key={key}
      title={t(title)}
      hint={t(hint)}
      highlight={key === 'require_review'}
      control={
        <Switch
          checked={current[key]}
          onChange={(e) => setDraft((previous) => ({ ...previous, [key]: e.target.checked }))}
          slotProps={{ input: { 'aria-label': t(title) } }}
        />
      }
    />
  );

  const minutesLabel = (minutes: number) =>
    minutes === 0 ? t('steam.settings.minMinutesOff') : formatMinutes(minutes);

  return (
    <Card icon={TuneIcon} title={t('steam.settings.title')} subtitle={t('steam.settings.subtitle')}>
      <Stack divider={<Divider flexItem sx={{ borderColor: palette.borderSubtle }} />}>
        {GENERAL_SWITCHES.map(renderSwitch)}
        <Box>
          <ModePicker
            title={t('steam.settings.addGames')}
            hint={t('steam.settings.addGamesHint')}
            options={ADD_GAMES_OPTIONS}
            value={current.add_games}
            onChange={(value) => setDraft((previous) => ({ ...previous, add_games: value }))}
          />
          {current.add_games === 'all' && steam.add_games !== 'all' && (
            <Alert severity="info" sx={{ mb: 1.5 }}>
              {t('steam.settings.addGames.allNotice', { count: MAX_NEW_PER_SYNC })}
            </Alert>
          )}
        </Box>
        <Box>
          <ModePicker
            title={t('steam.settings.journal')}
            hint={t('steam.settings.journalHint')}
            options={JOURNAL_OPTIONS}
            value={current.journal_mode}
            onChange={(value) => setDraft((previous) => ({ ...previous, journal_mode: value }))}
          />
          {current.journal_mode === 'all' && steam.journal_mode !== 'all' && (
            <Alert severity="warning" sx={{ mb: 1.5 }}>
              {t('steam.settings.journal.allNotice')}
            </Alert>
          )}
        </Box>
        {CHANGE_SWITCHES.map(renderSwitch)}
        <SettingRow
          title={t('steam.settings.minMinutes')}
          hint={t('steam.settings.minMinutesHint')}
          control={
            <Select
              size="small"
              value={current.min_minutes}
              onChange={(e) => setDraft((previous) => ({ ...previous, min_minutes: Number(e.target.value) }))}
              sx={{ minWidth: 110 }}
            >
              {[...new Set([...MIN_MINUTES_OPTIONS, steam.min_minutes])]
                .sort((a, b) => a - b)
                .map((minutes) => (
                  <MenuItem key={minutes} value={minutes}>
                    {minutesLabel(minutes)}
                  </MenuItem>
                ))}
            </Select>
          }
        />
        <SettingRow
          title={t('steam.settings.apiKey')}
          hint={
            <>
              {t('steam.settings.apiKeyHint')}{' '}
              <Link href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener noreferrer">
                {t('steam.settings.apiKeyLink')}
              </Link>
            </>
          }
          control={
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 1 }}>
              <TextField
                size="small"
                type="password"
                autoComplete="new-password"
                value={keyDraft ?? ''}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder={t(steam.has_api_key ? 'steam.settings.apiKeyReplace' : 'steam.settings.apiKeyPlaceholder')}
                helperText={
                  steam.has_api_key
                    ? t(keyDraft === null ? 'steam.settings.apiKeyRemoving' : 'steam.settings.apiKeySaved')
                    : undefined
                }
                slotProps={{ htmlInput: { 'aria-label': t('steam.settings.apiKey'), maxLength: 200 } }}
                sx={{ width: { xs: 'min(230px, 100%)', sm: 230 } }}
              />
              {steam.has_api_key && keyDraft !== null && (
                <Button color="inherit" onClick={() => setKeyDraft(null)} sx={{ color: 'text.secondary' }}>
                  {t('common.remove')}
                </Button>
              )}
            </Box>
          }
        />
      </Stack>
      {updateState.isError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {t('steam.settings.saveFailed')}
        </Alert>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 2 }}>
        <Button variant="contained" disabled={!dirty || updateState.isLoading} onClick={() => void handleApply()}>
          {updateState.isLoading ? t('common.applying') : t('common.apply')}
        </Button>
        {dirty && !updateState.isLoading && (
          <Button color="inherit" onClick={handleDiscard} sx={{ color: 'text.secondary' }}>
            {t('common.discard')}
          </Button>
        )}
      </Box>
    </Card>
  );
}
