'use client';

import type { ReactNode } from 'react';
import { Checkbox, ListItemText, MenuItem, Select } from '@mui/material';
import { SORT_FIELD_ICONS } from '@/lib/icons';
import { useGetUserSettingsQuery } from '@/redux/api';
import { useT } from '@/i18n';
import { sortFieldLabel, statusLabel, typeFilterLabel } from '@/i18n/labels';
import {
  CARD_SIZE_DEFAULT,
  CARD_SIZE_OPTIONS,
  SORT_FIELDS,
  TYPE_FILTERS,
  UNIFIED_STATUS_FILTERS,
  type CardSize,
  type SortField,
  type TypeFilter,
} from '@/types/media';
import { ApplyBar, SettingGroup, SettingRow } from './parts';
import { useSaveUserSettings, useSettingsDraft } from './useSettingsDraft';

// Sort option icon with the spacing used in the dropdown.
function SortOptionIcon({ field }: { field: SortField }) {
  const Icon = SORT_FIELD_ICONS[field];
  return <Icon sx={{ fontSize: 20, mr: 1.25, color: 'text.secondary', verticalAlign: 'middle' }} />;
}

function SelectRow<T extends string | number>({
  title,
  hint,
  value,
  options,
  onChange,
}: {
  title: string;
  hint?: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <SettingRow
      wide
      title={title}
      hint={hint}
      control={
        <Select
          fullWidth
          size="small"
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
          SelectDisplayProps={{ 'aria-label': title }}
        >
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      }
    />
  );
}

// How the library looks when it opens: sorting, media type, grid size and expanded status sections.
export function LibraryViewPage() {
  const t = useT();
  const { data: settings } = useGetUserSettingsQuery();
  const save = useSaveUserSettings();
  // Never configured = all expanded.
  const savedStatuses: readonly string[] = settings?.library_loaded_statuses ?? UNIFIED_STATUS_FILTERS;
  const { current, changes, dirty, change, discard } = useSettingsDraft('library-view', {
    default_sort_field: settings?.default_sort_field ?? 'status',
    default_type_filter: settings?.default_type_filter ?? ('All' as TypeFilter),
    default_card_size: settings?.default_card_size ?? (CARD_SIZE_DEFAULT as CardSize),
    library_loaded_statuses: UNIFIED_STATUS_FILTERS.filter((label) => savedStatuses.includes(label)) as string[],
  });
  const statuses = current.library_loaded_statuses;

  return (
    <>
      <SettingGroup>
        <SelectRow
          title={t('settings.library.sort')}
          value={current.default_sort_field}
          options={SORT_FIELDS.map((field) => ({
            value: field,
            label: (
              <>
                <SortOptionIcon field={field} />
                {sortFieldLabel(t, field)}
              </>
            ),
          }))}
          onChange={(value) => change({ default_sort_field: value })}
        />
        <SelectRow
          title={t('settings.library.type')}
          value={current.default_type_filter}
          options={TYPE_FILTERS.map((filter) => ({ value: filter, label: typeFilterLabel(t, filter) }))}
          onChange={(value) => change({ default_type_filter: value })}
        />
        <SelectRow
          title={t('settings.library.grid')}
          value={current.default_card_size}
          options={CARD_SIZE_OPTIONS}
          onChange={(value) => change({ default_card_size: value })}
        />
        <SettingRow
          wide
          title={t('settings.library.expanded')}
          hint={t('settings.library.expandedHint')}
          control={
            <Select
              multiple
              fullWidth
              displayEmpty
              size="small"
              value={statuses}
              onChange={(event) => {
                const selected = event.target.value;
                change({ library_loaded_statuses: UNIFIED_STATUS_FILTERS.filter((label) => selected.includes(label)) });
              }}
              SelectDisplayProps={{ 'aria-label': t('settings.library.expanded') }}
              renderValue={(selected) =>
                selected.length === UNIFIED_STATUS_FILTERS.length
                  ? t('settings.library.allStatuses')
                  : selected.length === 0
                    ? t('settings.library.noStatuses')
                    : selected.map((label) => statusLabel(t, label)).join(', ')
              }
            >
              {UNIFIED_STATUS_FILTERS.map((label) => (
                <MenuItem key={label} value={label}>
                  <Checkbox checked={statuses.includes(label)} size="small" />
                  <ListItemText primary={statusLabel(t, label)} />
                </MenuItem>
              ))}
            </Select>
          }
        />
      </SettingGroup>
      <ApplyBar
        dirty={dirty}
        onApply={async () => {
          await save(changes);
          discard();
        }}
        onDiscard={discard}
      />
    </>
  );
}
