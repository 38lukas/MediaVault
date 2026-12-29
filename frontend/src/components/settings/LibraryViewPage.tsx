'use client';

import { useState } from 'react';
import { SORT_FIELD_ICONS } from '@/lib/icons';
import { getLibraryMemory, setLibraryMemory } from '@/lib/devicePrefs';
import { useGetOwnSettingsQuery } from '@/redux/api';
import { useT } from '@/i18n';
import { sortFieldLabel, statusLabel, typeFilterLabel } from '@/i18n/labels';
import { CARD_SIZE_OPTIONS, SORT_FIELDS, TYPE_FILTERS, UNIFIED_STATUS_FILTERS, type SortField } from '@/types/media';
import { useSaveFeedback, useSaveSettings } from './SaveFeedback';
import { MultiSelectRow, SelectRow, SettingGroup, SwitchRow } from './parts';

// Sort option icon with the spacing used in the dropdown.
function SortOptionIcon({ field }: { field: SortField }) {
  const Icon = SORT_FIELD_ICONS[field];
  return <Icon sx={{ fontSize: 20, mr: 1.25, color: 'text.secondary', verticalAlign: 'middle' }} />;
}

// How the library looks when it opens: as it was left, or with a fixed sorting, media type and card size.
export function LibraryViewPage() {
  const t = useT();
  const { data: settings } = useGetOwnSettingsQuery();
  const save = useSaveSettings();
  const report = useSaveFeedback();
  const [remember, setRemember] = useState(getLibraryMemory);
  if (!settings) return null;

  const unusedTypes: readonly string[] = settings.hidden_media_types ?? [];
  const types = TYPE_FILTERS.filter((type) => !unusedTypes.includes(type));
  // Nothing is sorted by ratings the user does not want to see.
  const sortFields = SORT_FIELDS.filter((field) => field !== 'rating' || settings.show_own_ratings !== false);
  // Never configured = all expanded.
  const statuses: readonly string[] = settings.library_loaded_statuses ?? UNIFIED_STATUS_FILTERS;

  return (
    <SettingGroup>
      <SwitchRow
        title={t('settings.library.remember')}
        hint={t('settings.library.rememberHint')}
        note={t('settings.deviceOnly')}
        checked={remember}
        onChange={(value) => {
          setLibraryMemory(value);
          setRemember(value);
          report();
        }}
      />
      <SelectRow
        title={t('settings.library.sort')}
        disabled={remember}
        value={sortFields.includes(settings.default_sort_field) ? settings.default_sort_field : 'status'}
        options={sortFields.map((field) => ({
          value: field,
          label: (
            <>
              <SortOptionIcon field={field} />
              {sortFieldLabel(t, field)}
            </>
          ),
        }))}
        onChange={(value) => save({ default_sort_field: value })}
      />
      <SelectRow
        title={t('settings.library.type')}
        disabled={remember}
        // A type that is not used any more counts as "All".
        value={types.includes(settings.default_type_filter) ? settings.default_type_filter : 'All'}
        options={types.map((filter) => ({ value: filter, label: typeFilterLabel(t, filter) }))}
        onChange={(value) => save({ default_type_filter: value })}
      />
      <SelectRow
        title={t('settings.library.grid')}
        disabled={remember}
        value={settings.default_card_size}
        options={CARD_SIZE_OPTIONS}
        onChange={(value) => save({ default_card_size: value })}
      />
      <MultiSelectRow
        title={t('settings.library.expanded')}
        hint={t('settings.library.expandedHint')}
        values={UNIFIED_STATUS_FILTERS.filter((status) => statuses.includes(status))}
        options={UNIFIED_STATUS_FILTERS.map((status) => ({ value: status, label: statusLabel(t, status) }))}
        summary={
          UNIFIED_STATUS_FILTERS.every((status) => statuses.includes(status))
            ? t('settings.library.allStatuses')
            : statuses.map((status) => statusLabel(t, status)).join(', ') || t('settings.library.noStatuses')
        }
        onChange={(values) => save({ library_loaded_statuses: values })}
      />
    </SettingGroup>
  );
}
