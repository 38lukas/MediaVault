'use client';

import { Alert, ListItemText, MenuItem, Select } from '@mui/material';
import { useT, type TranslationKey } from '@/i18n';
import type { AddGamesMode, JournalMode, LinkedAccount, SteamSyncSettings } from '@/redux/api';
import { formatMinutes } from '@/components/steam/steamSyncUtils';
import { ApplyBar, SettingGroup, SettingRow, SwitchRow } from '../parts';
import { useSettingsDraft } from '../useSettingsDraft';
import { SteamConnected } from './SteamConnected';
import { useSaveSteamSettings } from './useSaveSteamSettings';

type ModeOption<T extends string> = { value: T; title: TranslationKey; hint: TranslationKey };

const MIN_MINUTES_OPTIONS = [0, 5, 15, 30, 60, 120];

const MAX_NEW_PER_SYNC = 100; // Backend playtime_sync.MAX_NEW_ENTRIES_PER_SYNC.

const ADD_GAMES_OPTIONS: ModeOption<AddGamesMode>[] = [
  { value: 'off', title: 'steam.settings.addGames.off', hint: 'steam.settings.addGames.offHint' },
  { value: 'new', title: 'steam.settings.addGames.new', hint: 'steam.settings.addGames.newHint' },
  { value: 'all', title: 'steam.settings.addGames.all', hint: 'steam.settings.addGames.allHint' },
];

const JOURNAL_OPTIONS: ModeOption<JournalMode>[] = [
  { value: 'off', title: 'steam.settings.journal.off', hint: 'steam.settings.journal.offHint' },
  { value: 'new', title: 'steam.settings.journal.new', hint: 'steam.settings.journal.newHint' },
  { value: 'all', title: 'steam.settings.journal.all', hint: 'steam.settings.journal.allHint' },
];

// Choice between modes: the menu explains each one, the row explains the chosen one.
function ModeRow<T extends string>({
  title,
  options,
  value,
  onChange,
  notice,
}: {
  title: string;
  options: ModeOption<T>[];
  value: T;
  onChange: (value: T) => void;
  notice?: { severity: 'info' | 'warning'; text: string } | false;
}) {
  const t = useT();
  const selected = options.find((option) => option.value === value);
  return (
    <SettingRow
      wide
      title={title}
      hint={selected && t(selected.hint)}
      control={
        <Select
          fullWidth
          size="small"
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
          renderValue={() => selected && t(selected.title)}
          SelectDisplayProps={{ 'aria-label': title }}
        >
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value} sx={{ maxWidth: 380, whiteSpace: 'normal' }}>
              <ListItemText primary={t(option.title)} secondary={t(option.hint)} />
            </MenuItem>
          ))}
        </Select>
      }
    >
      {notice && <Alert severity={notice.severity}>{notice.text}</Alert>}
    </SettingRow>
  );
}

function SyncSettings({ steam }: { steam: LinkedAccount }) {
  const t = useT();
  const saveSettings = useSaveSteamSettings();
  const { current, changes, dirty, change, discard } = useSettingsDraft<SteamSyncSettings>('steam-sync', {
    require_review: steam.require_review,
    auto_sync: steam.auto_sync,
    add_games: steam.add_games,
    update_status: steam.update_status,
    journal_mode: steam.journal_mode,
    adopt_steam_total: steam.adopt_steam_total,
    min_minutes: steam.min_minutes,
  });

  return (
    <>
      <SettingGroup title={t('settings.steam.groupFlow')}>
        <SwitchRow
          title={t('steam.settings.review')}
          hint={t('steam.settings.reviewHint')}
          checked={current.require_review}
          onChange={(require_review) => change({ require_review })}
        />
        <SwitchRow
          title={t('steam.settings.autoSync')}
          hint={t('steam.settings.autoSyncHint')}
          checked={current.auto_sync}
          onChange={(auto_sync) => change({ auto_sync })}
        />
      </SettingGroup>
      <SettingGroup title={t('settings.steam.groupChanges')}>
        <ModeRow
          title={t('steam.settings.addGames')}
          options={ADD_GAMES_OPTIONS}
          value={current.add_games}
          onChange={(add_games) => change({ add_games })}
          notice={
            changes.add_games === 'all' && {
              severity: 'info',
              text: t('steam.settings.addGames.allNotice', { count: MAX_NEW_PER_SYNC }),
            }
          }
        />
        <ModeRow
          title={t('steam.settings.journal')}
          options={JOURNAL_OPTIONS}
          value={current.journal_mode}
          onChange={(journal_mode) => change({ journal_mode })}
          notice={changes.journal_mode === 'all' && { severity: 'warning', text: t('steam.settings.journal.allNotice') }}
        />
        <SwitchRow
          title={t('steam.settings.status')}
          hint={t('steam.settings.statusHint')}
          checked={current.update_status}
          onChange={(update_status) => change({ update_status })}
        />
        <SwitchRow
          title={t('steam.settings.adopt')}
          hint={t('steam.settings.adoptHint')}
          checked={current.adopt_steam_total}
          onChange={(adopt_steam_total) => change({ adopt_steam_total })}
        />
        <SettingRow
          wide
          title={t('steam.settings.minMinutes')}
          hint={t('steam.settings.minMinutesHint')}
          control={
            <Select
              fullWidth
              size="small"
              value={current.min_minutes}
              onChange={(event) => change({ min_minutes: Number(event.target.value) })}
              SelectDisplayProps={{ 'aria-label': t('steam.settings.minMinutes') }}
            >
              {[...new Set([...MIN_MINUTES_OPTIONS, steam.min_minutes])]
                .sort((a, b) => a - b)
                .map((minutes) => (
                  <MenuItem key={minutes} value={minutes}>
                    {minutes === 0 ? t('steam.settings.minMinutesOff') : formatMinutes(minutes)}
                  </MenuItem>
                ))}
            </Select>
          }
        />
      </SettingGroup>
      <ApplyBar
        dirty={dirty}
        errorText={t('steam.settings.saveFailed')}
        onApply={async () => {
          await saveSettings(changes);
          discard();
        }}
        onDiscard={discard}
      />
    </>
  );
}

// What a Steam sync may do.
export function SteamSyncPage() {
  return <SteamConnected>{(steam) => <SyncSettings steam={steam} />}</SteamConnected>;
}
