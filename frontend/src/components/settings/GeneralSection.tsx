'use client';

import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Divider,
  FormControl,
  FormHelperText,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Stack,
} from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { LibraryCheckCard } from '@/components/settings/libraryCheck/LibraryCheck';
import { SORT_FIELD_ICONS } from '@/lib/icons';
import { useAppSelector } from '@/redux/hooks';
import {
  useGetUserSettingsQuery,
  useUpdateUserSettingsMutation,
  type UserSettingsUpdate,
} from '@/redux/api';
import { useT } from '@/i18n';
import { getApiErrorMessage } from '@/utils/apiError';
import { sortFieldLabel, statusLabel, typeFilterLabel } from '@/i18n/labels';
import {
  CARD_SIZE_OPTIONS,
  SORT_FIELDS,
  TYPE_FILTERS,
  UNIFIED_STATUS_FILTERS,
  isCardSize,
  type SortField,
  type TypeFilter,
} from '@/types/media';

// Sort option icon with the spacing used in the settings dropdown.
function SortOptionIcon({ field }: { field: SortField }) {
  const Icon = SORT_FIELD_ICONS[field];
  return <Icon sx={{ fontSize: 20, mr: 1.25, color: 'text.secondary' }} />;
}

// Library settings: default sort, media type, grid size and which status sections start expanded.
// Changing a field only edits a local draft (cheap); the Apply button saves all changes in one request.
export function GeneralSection() {
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const { data: settings, isLoading } = useGetUserSettingsQuery(undefined, {
    skip: !username,
  });
  const [updateUserSettings, updateState] = useUpdateUserSettingsMutation();
  const [draft, setDraft] = useState<UserSettingsUpdate>({});

  const saved = {
    default_sort_field: settings?.default_sort_field ?? 'status',
    default_card_size: settings?.default_card_size ?? 2,
    default_type_filter: settings?.default_type_filter ?? 'All',
    // Statuses whose library sections start expanded; never configured = all.
    library_loaded_statuses: settings?.library_loaded_statuses ?? [...UNIFIED_STATUS_FILTERS],
  };
  const current = { ...saved, ...draft };

  // Only the fields whose draft differs from what is saved.
  const changes: UserSettingsUpdate = {};
  if (current.default_sort_field !== saved.default_sort_field) {
    changes.default_sort_field = current.default_sort_field;
  }
  if (current.default_card_size !== saved.default_card_size) {
    changes.default_card_size = current.default_card_size;
  }
  if (current.default_type_filter !== saved.default_type_filter) {
    changes.default_type_filter = current.default_type_filter;
  }
  if (
    current.library_loaded_statuses.length !== saved.library_loaded_statuses.length ||
    current.library_loaded_statuses.some((label) => !saved.library_loaded_statuses.includes(label))
  ) {
    changes.library_loaded_statuses = current.library_loaded_statuses;
  }
  const dirty = Object.keys(changes).length > 0;

  const handleStatusesChange = (value: string | string[]) => {
    const selected = typeof value === 'string' ? value.split(',') : value;
    setDraft((previous) => ({
      ...previous,
      library_loaded_statuses: UNIFIED_STATUS_FILTERS.filter((label) => selected.includes(label)),
    }));
  };

  const handleApply = async () => {
    try {
      await updateUserSettings(changes).unwrap();
      setDraft({});
    } catch {
      // Keep the draft so the user can try again.
    }
  };

  if (isLoading && !settings) {
    return (
      <Loader label={t('loading.settings')} size="section" />
    );
  }

  return (
    <Stack spacing={3} sx={{ flex: 1, minWidth: 0 }}>
      <FormControl fullWidth>
        <InputLabel id="default-sort-label">{t('settings.library.defaultSort')}</InputLabel>
        <Select
          labelId="default-sort-label"
          label={t('settings.library.defaultSort')}
          value={current.default_sort_field}
          onChange={(e) =>
            setDraft((previous) => ({ ...previous, default_sort_field: e.target.value as SortField }))
          }
        >
          {SORT_FIELDS.map((field) => (
            <MenuItem key={field} value={field}>
              <SortOptionIcon field={field} />
              {sortFieldLabel(t, field)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl fullWidth>
        <InputLabel id="default-type-filter-label">{t('settings.library.defaultType')}</InputLabel>
        <Select
          labelId="default-type-filter-label"
          label={t('settings.library.defaultType')}
          value={current.default_type_filter}
          onChange={(e) =>
            setDraft((previous) => ({
              ...previous,
              default_type_filter: e.target.value as TypeFilter,
            }))
          }
        >
          {TYPE_FILTERS.map((filter) => (
            <MenuItem key={filter} value={filter}>
              {typeFilterLabel(t, filter)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl fullWidth>
        <InputLabel id="default-grid-size-label">{t('settings.library.defaultGrid')}</InputLabel>
        <Select
          labelId="default-grid-size-label"
          label={t('settings.library.defaultGrid')}
          value={current.default_card_size}
          onChange={(e) => {
            const size = Number(e.target.value);
            if (isCardSize(size)) setDraft((previous) => ({ ...previous, default_card_size: size }));
          }}
        >
          {CARD_SIZE_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl fullWidth>
        <InputLabel id="loaded-statuses-label">{t('settings.library.expanded')}</InputLabel>
        <Select
          multiple
          labelId="loaded-statuses-label"
          label={t('settings.library.expanded')}
          value={current.library_loaded_statuses}
          onChange={(e) => handleStatusesChange(e.target.value)}
          renderValue={(selected) =>
            selected.length === UNIFIED_STATUS_FILTERS.length
              ? t('settings.library.allStatuses')
              : selected.length === 0
                ? t('settings.library.noStatuses')
                : UNIFIED_STATUS_FILTERS.filter((label) => selected.includes(label))
                    .map((label) => statusLabel(t, label))
                    .join(', ')
          }
        >
          {UNIFIED_STATUS_FILTERS.map((label) => (
            <MenuItem key={label} value={label}>
              <Checkbox checked={current.library_loaded_statuses.includes(label)} size="small" />
              <ListItemText primary={statusLabel(t, label)} />
            </MenuItem>
          ))}
        </Select>
        <FormHelperText>
          {t('settings.library.expandedHint')}
        </FormHelperText>
      </FormControl>

      {updateState.isError && (
        <Alert severity="error">{getApiErrorMessage(updateState.error, t('common.saveFailed'), t)}</Alert>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Button
          variant="contained"
          disabled={!dirty || updateState.isLoading}
          onClick={() => void handleApply()}
        >
          {updateState.isLoading ? t('common.applying') : t('common.apply')}
        </Button>
        {dirty && !updateState.isLoading && (
          <Button color="inherit" onClick={() => setDraft({})} sx={{ color: 'text.secondary' }}>
            {t('common.discard')}
          </Button>
        )}
      </Box>

      <Divider sx={{ borderColor: 'divider' }} />
      <LibraryCheckCard />
    </Stack>
  );
}
