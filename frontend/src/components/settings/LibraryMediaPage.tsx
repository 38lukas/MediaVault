'use client';

import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useLocale, useT } from '@/i18n';
import { typeFilterLabel } from '@/i18n/labels';
import { AddCircleOutlinedIcon, CategoryOutlinedIcon, LiveTvOutlinedIcon, MenuBookOutlinedIcon } from '@/lib/icons';
import { useGetLibraryStreamingQuery, useGetMediaEntriesQuery, useGetOwnSettingsQuery } from '@/redux/api';
import { TYPE_FILTERS } from '@/types/media';
import { countServices } from '@/utils/streaming';
import { useSaveSettings } from './SaveFeedback';
import { TitleLanguageRow } from './libraryCheck/TitleLanguageRow';
import { SelectRow, SettingGroup, SwitchRow } from './parts';

// Same values as BookPageSeconds and MangaPageSeconds in the backend.
const BOOK_PACES = [45, 60, 75, 90, 105, 120, 150, 180];
const MANGA_PACES = [5, 10, 15, 20, 30, 45, 60];

const TYPES = TYPE_FILTERS.filter((type) => type !== 'All');

// The streaming services the library has titles on. By name: one service has another id for its ad tier.
function StreamingGroup({ chosen, onChange }: { chosen: string[]; onChange: (names: string[]) => void }) {
  const t = useT();
  const { data: entries = [] } = useGetMediaEntriesQuery();
  const { data: streaming } = useGetLibraryStreamingQuery();
  // The ones chosen when the page opened come first; the list does not move under the pointer.
  const [first] = useState(chosen);
  const names = [...new Set([...first, ...countServices(entries, streaming).map(({ service }) => service.name), ...chosen])];

  return (
    <SettingGroup
      icon={LiveTvOutlinedIcon}
      title={t('settings.media.streaming')}
      hint={t('settings.media.streamingHint')}
      summary={chosen.join(', ') || t('settings.media.allServices')}
    >
      {names.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', py: 1.5 }}>
          {t('settings.media.noServices')}
        </Typography>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, columnGap: 5 }}>
        {names.map((name) => (
          <SwitchRow
            key={name}
            title={name}
            checked={chosen.includes(name)}
            onChange={(on) => onChange(names.filter((other) => (other === name ? on : chosen.includes(other))))}
          />
        ))}
      </Box>
    </SettingGroup>
  );
}

// Which media the user has to do with, and what a new entry starts with.
export function LibraryMediaPage() {
  const t = useT();
  const { data: settings } = useGetOwnSettingsQuery();
  const locale = useLocale();
  const save = useSaveSettings();
  if (!settings) return null;

  const unused = settings.hidden_media_types ?? [];
  const used = TYPES.filter((type) => !unused.includes(type));
  const paceLabel = (seconds: number) =>
    seconds < 60
      ? t('settings.media.secondsPerPage', { count: seconds })
      : t('settings.media.minutesPerPage', { count: seconds === 60 ? 1 : (seconds / 60).toLocaleString(locale) });
  const paceOptions = (paces: number[]) => paces.map((seconds) => ({ value: seconds, label: paceLabel(seconds) }));

  return (
    <>
      <SettingGroup
        icon={CategoryOutlinedIcon}
        title={t('settings.media.types')}
        hint={t('settings.media.typesHint')}
        summary={
          unused.length === 0 ? t('settings.media.allTypes') : used.map((type) => typeFilterLabel(t, type)).join(', ')
        }
      >
        {TYPES.map((type) => (
          <SwitchRow
            key={type}
            title={typeFilterLabel(t, type)}
            checked={used.includes(type)}
            // One has to stay.
            disabled={used.length === 1 && used[0] === type}
            onChange={(on) =>
              save({ hidden_media_types: TYPES.filter((other) => (other === type ? !on : unused.includes(other))) })
            }
          />
        ))}
      </SettingGroup>
      <StreamingGroup
        chosen={settings.streaming_services ?? []}
        onChange={(streaming_services) => save({ streaming_services })}
      />
      <SettingGroup
        icon={AddCircleOutlinedIcon}
        title={t('settings.media.newEntries')}
        summary={`${t(`settings.media.${settings.new_entry_status}`)} · ${t(`settings.media.${settings.title_language}`)}`}
        defaultOpen
      >
        <SelectRow
          title={t('settings.media.newStatus')}
          hint={t('settings.media.newStatusHint')}
          value={settings.new_entry_status}
          options={(['active', 'planned'] as const).map((id) => ({ value: id, label: t(`settings.media.${id}`) }))}
          onChange={(new_entry_status) => save({ new_entry_status })}
        />
        <SelectRow
          title={t('settings.media.titleLanguage')}
          hint={t('settings.media.titleLanguageHint')}
          value={settings.title_language}
          options={(['en', 'de'] as const).map((id) => ({ value: id, label: t(`settings.media.${id}`) }))}
          onChange={(title_language) => save({ title_language })}
        />
        <TitleLanguageRow language={settings.title_language} />
        <SwitchRow
          title={t('settings.media.endDate')}
          hint={t('settings.media.endDateHint')}
          checked={settings.fill_end_date}
          onChange={(fill_end_date) => save({ fill_end_date })}
        />
      </SettingGroup>
      {used.includes('Book') && (
        <SettingGroup
          icon={MenuBookOutlinedIcon}
          title={t('settings.media.readingPace')}
          hint={t('settings.media.readingPaceHint')}
          summary={t('settings.media.perPage', { time: paceLabel(settings.book_page_seconds) })}
        >
          <SelectRow
            title={t('settings.media.bookPace')}
            value={settings.book_page_seconds}
            options={paceOptions(BOOK_PACES)}
            onChange={(book_page_seconds) => save({ book_page_seconds })}
          />
          <SelectRow
            title={t('settings.media.mangaPace')}
            hint={t('settings.media.mangaPaceHint')}
            value={settings.manga_page_seconds}
            options={paceOptions(MANGA_PACES)}
            onChange={(manga_page_seconds) => save({ manga_page_seconds })}
          />
        </SettingGroup>
      )}
    </>
  );
}
