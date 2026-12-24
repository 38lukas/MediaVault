'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Alert, Box, IconButton, Stack } from '@mui/material';
import { EmptyState } from '@/components/common/EmptyState';
import { PillSelect } from '@/components/common/PillSelect';
import { SectionDivider } from '@/components/common/SectionDivider';
import { Unfold } from '@/components/common/Unfold';
import { Loader } from '@/components/layout/Loader';
import { InfoMark } from '@/components/settings/parts';
import { useT } from '@/i18n';
import { typeFilterLabel } from '@/i18n/labels';
import { ArrowBackIcon } from '@/lib/icons';
import { useIsMobile } from '@/lib/useIsMobile';
import { useGetLibraryStatsQuery, useGetMediaEntriesQuery } from '@/redux/api';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import { TYPE_FILTERS, type TypeFilter } from '@/types/media';
import { getApiErrorMessage } from '@/utils/apiError';
import { LibraryValueFigures, StatFigures } from './StatFigures';
import { StatTables } from './StatTables';
import { statText } from './format';

// Every number that can be derived from the library, as plain lists; opened from the profile.
export function StatsPage() {
  const t = useT();
  const dispatch = useAppDispatch();
  const username = useAppSelector((state) => state.auth.username);
  const [type, setType] = useState<TypeFilter>('All');
  // Sections the user folded or opened. Phones start with the first one only, everything open is a very long page.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const isMobile = useIsMobile();
  const { data, isFetching, isError, error } = useGetLibraryStatsQuery(type, { skip: !username });
  // Already loaded at app start; the numbers only carry the id of a title.
  const { data: entries } = useGetMediaEntriesQuery(undefined, { skip: !username });

  const openEntry = (id: number) => {
    const entry = entries?.find((item) => item.id === id);
    if (entry) dispatch(openEditMediaModal(entry));
  };

  return (
    <>
      <SectionDivider
        level="page"
        label={t('stats.title')}
        startAction={
          <IconButton
            component={Link}
            href="/"
            size="small"
            aria-label={t('recap.backToProfile')}
            sx={{ p: { xs: 1.25, md: 0.5 }, m: { xs: -0.75, md: 0 } }}
          >
            <ArrowBackIcon fontSize="small" />
          </IconButton>
        }
        endAction={
          <PillSelect
            value={type}
            options={TYPE_FILTERS.map((filter) => ({ value: filter, label: typeFilterLabel(t, filter) }))}
            onChange={setType}
            ariaLabel={t('favorites.mediaType')}
          />
        }
      />

      {isError && <Alert severity="error">{getApiErrorMessage(error, t('stats.loadFailed'), t)}</Alert>}
      {!isError && !data && <Loader label={t('loading.stats')} />}
      {!isError && data?.sections.length === 0 && (
        <EmptyState title={t('stats.empty')} />
      )}
      {!isError && data && (
        // The previous type's numbers stay, dimmed, until the new ones are there.
        <Stack spacing={{ xs: 1.5, sm: 3 }} sx={{ opacity: isFetching ? 0.5 : 1, transition: 'opacity 150ms' }}>
          {data.sections.map(({ id, figures, tables }) => {
            const info = statText(t, 'info', id);
            const open = toggled[id] ?? (!isMobile || id === 'overview');
            return (
              <Box component="section" key={id}>
                <SectionDivider
                  label={statText(t, 'section', id) ?? id}
                  collapsed={!open}
                  onLabelClick={() => setToggled((current) => ({ ...current, [id]: !open }))}
                  endAction={info && <InfoMark text={info} />}
                />
                <Unfold open={open}>
                  <Stack spacing={3} sx={{ pt: 1, pb: 1 }}>
                    {figures.length > 0 && (
                      <StatFigures figures={figures} onOpenEntry={openEntry}>
                        {id === 'collection' && data.show_library_value && <LibraryValueFigures />}
                      </StatFigures>
                    )}
                    {tables.length > 0 && <StatTables tables={tables} onOpenEntry={openEntry} />}
                  </Stack>
                </Unfold>
              </Box>
            );
          })}
        </Stack>
      )}
    </>
  );
}
