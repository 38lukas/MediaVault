'use client';

import { useState } from 'react';
import { useLocale, useT } from '@/i18n';
import { typeFilterLabel } from '@/i18n/labels';
import { useGetLibraryStreamingQuery, useGetMediaEntriesQuery, useGetOwnSettingsQuery } from '@/redux/api';
import { TYPE_FILTERS } from '@/types/media';
import { countServices } from '@/utils/streaming';
import { useSaveSettings } from './SaveFeedback';
import { TitleLanguageRow } from './libraryCheck/TitleLanguageRow';
import { MultiSelectRow, SelectRow, SettingGroup, SwitchRow } from './parts';

// Same values as BookPageSeconds and MangaPageSeconds in the backend.
const BOOK_PACES = [45, 60, 75, 90, 105, 120, 150, 180];
const MANGA_PACES = [5, 10, 15, 20, 30, 45, 60];

const TYPES = TYPE_FILTERS.filter((type) => type !== 'All');

// The streaming services the library has titles on. By name: one service has another id for its ad tier.
function StreamingRow({ chosen, onChange }: { chosen: string[]; onChange: (names: string[]) => void }) {
  const t = useT();
  const { data: entries = [] } = useGetMediaEntriesQuery();
  const { data: streaming } = useGetLibraryStreamingQuery();
  // Chosen ones come first, but only from the next opening on, so the list does not move under the pointer.
  const [first, setFirst] = useState(chosen);
  const names = [...new Set([...first, ...countServices(entries, streaming).map(({ service }) => service.name), ...chosen])];

  return (
    <MultiSelectRow
      title={t('settings.media.streaming')}
      hint={t('settings.media.streamingHint')}
      values={chosen}
      options={names.map((name) => ({ value: name, label: name }))}
      summary={chosen.join(', ') || t('settings.media.allServices')}
      empty={t('settings.media.noServices')}
      onOpen={() => setFirst(chosen)}
      onChange={onChange}
    />
  );
}

// Which media the user has to do with, how they are rated, and what a new entry starts with.
export function LibraryMediaPage() {
  const t = useT();
  const { data: settings } = useGetOwnSettingsQuery();
  const locale = useLocale();
  const save = useSaveSettings();
  if (!settings) return null;

  const unused = settings.hidden_media_types ?? [];
  const used = TYPES.filter((type) => !unused.includes(type));
  const paceOptions = (paces: number[]) =>
    paces.map((seconds) => ({
      value: seconds,
      label:
        seconds < 60
          ? t('settings.media.secondsPerPage', { count: seconds })
          : t('settings.media.minutesPerPage', { count: seconds === 60 ? 1 : (seconds / 60).toLocaleString(locale) }),
    }));

  return (
    <>
      <SettingGroup>
        <MultiSelectRow
          title={t('settings.media.types')}
          hint={t('settings.media.typesHint')}
          values={used}
          options={TYPES.map((type) => ({
            value: type,
            label: typeFilterLabel(t, type),
            // One has to stay.
            disabled: used.length === 1 && used[0] === type,
          }))}
          summary={
            unused.length === 0 ? t('settings.media.allTypes') : used.map((type) => typeFilterLabel(t, type)).join(', ')
          }
          onChange={(values) => save({ hidden_media_types: TYPES.filter((type) => !values.includes(type)) })}
        />
        <StreamingRow
          chosen={settings.streaming_services ?? []}
          onChange={(streaming_services) => save({ streaming_services })}
        />
        <SelectRow
          title={t('settings.media.rating')}
          hint={t('settings.media.ratingHint')}
          value={settings.rating_display}
          options={(['stars', 'points'] as const).map((id) => ({ value: id, label: t(`settings.media.${id}`) }))}
          onChange={(rating_display) => save({ rating_display })}
        />
      </SettingGroup>
      {used.includes('Book') && (
        <SettingGroup title={t('settings.media.readingPace')} hint={t('settings.media.readingPaceHint')}>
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
      <SettingGroup title={t('settings.media.newEntries')}>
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
    </>
  );
}
