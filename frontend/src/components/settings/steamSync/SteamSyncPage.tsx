'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useT } from '@/i18n';
import {
  useUpdateSteamSettingsMutation,
  type AddGamesMode,
  type JournalMode,
  type LinkedAccount,
  type SteamSyncSettings,
} from '@/redux/api';
import { formatDuration } from '@/utils/duration';
import { useSaveFeedback } from '../SaveFeedback';
import { SelectRow, SettingGroup, SwitchRow } from '../parts';
import { SteamConnected } from './SteamConnected';

const MIN_MINUTES_OPTIONS = [0, 5, 15, 30, 60, 120];

const MAX_NEW_PER_SYNC = 100; // Backend playtime_sync.MAX_NEW_ENTRIES_PER_SYNC.

const ADD_GAMES_MODES: AddGamesMode[] = ['off', 'new', 'all'];
const JOURNAL_MODES: JournalMode[] = ['off', 'new', 'all'];

type FarReaching = 'addGames' | 'journal';

function SyncSettings({ steam }: { steam: LinkedAccount }) {
  const t = useT();
  const [update] = useUpdateSteamSettingsMutation();
  const report = useSaveFeedback();
  const save = (changes: Partial<SteamSyncSettings>) => report(update(changes).unwrap());
  // "All" reaches far back, so it is explained before it is saved.
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState<FarReaching>('addGames');
  const ask = (about: FarReaching) => {
    setQuestion(about);
    setAsking(true);
  };

  return (
    <>
      <SettingGroup title={t('settings.steam.groupFlow')}>
        <SwitchRow
          title={t('steam.settings.review')}
          hint={t('steam.settings.reviewHint')}
          checked={steam.require_review}
          onChange={(require_review) => save({ require_review })}
        />
        <SwitchRow
          title={t('steam.settings.autoSync')}
          hint={t('steam.settings.autoSyncHint')}
          checked={steam.auto_sync}
          onChange={(auto_sync) => save({ auto_sync })}
        />
      </SettingGroup>
      <SettingGroup title={t('settings.steam.groupChanges')}>
        <SelectRow
          title={t('steam.settings.addGames')}
          value={steam.add_games}
          options={ADD_GAMES_MODES.map((mode) => ({
            value: mode,
            label: t(`steam.settings.addGames.${mode}`),
            hint: t(`steam.settings.addGames.${mode}Hint`),
          }))}
          onChange={(add_games) => (add_games === 'all' ? ask('addGames') : save({ add_games }))}
        />
        <SelectRow
          title={t('steam.settings.journal')}
          value={steam.journal_mode}
          options={JOURNAL_MODES.map((mode) => ({
            value: mode,
            label: t(`steam.settings.journal.${mode}`),
            hint: t(`steam.settings.journal.${mode}Hint`),
          }))}
          onChange={(journal_mode) => (journal_mode === 'all' ? ask('journal') : save({ journal_mode }))}
        />
        <SwitchRow
          title={t('steam.settings.status')}
          hint={t('steam.settings.statusHint')}
          checked={steam.update_status}
          onChange={(update_status) => save({ update_status })}
        />
        <SwitchRow
          title={t('steam.settings.adopt')}
          hint={t('steam.settings.adoptHint')}
          checked={steam.adopt_steam_total}
          onChange={(adopt_steam_total) => save({ adopt_steam_total })}
        />
        <SelectRow
          title={t('steam.settings.minMinutes')}
          hint={t('steam.settings.minMinutesHint')}
          value={steam.min_minutes}
          options={[...new Set([...MIN_MINUTES_OPTIONS, steam.min_minutes])]
            .sort((a, b) => a - b)
            .map((minutes) => ({
              value: minutes,
              label: minutes === 0 ? t('steam.settings.minMinutesOff') : formatDuration(t, minutes),
            }))}
          onChange={(min_minutes) => save({ min_minutes })}
        />
      </SettingGroup>
      <ConfirmDialog
        open={asking}
        title={`${t(`steam.settings.${question}`)}: ${t(`steam.settings.${question}.all`)}`}
        text={t(`steam.settings.${question}.allNotice`, { count: MAX_NEW_PER_SYNC })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.apply')}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          save(question === 'journal' ? { journal_mode: 'all' } : { add_games: 'all' });
        }}
      />
    </>
  );
}

// What a Steam sync may do.
export function SteamSyncPage() {
  return <SteamConnected>{(steam) => <SyncSettings steam={steam} />}</SteamConnected>;
}
