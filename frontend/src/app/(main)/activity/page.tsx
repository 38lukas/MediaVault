'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { Alert, IconButton } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { SectionDivider } from '@/components/common/SectionDivider';
import { ActivityLogList } from '@/components/profile/activity/ActivityLogList';
import { ArrowBackIcon } from '@/lib/icons';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useGetMediaEntriesQuery } from '@/redux/api';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';
import type { MediaItem } from '@/types/media';

// Full recent-activity list, one row per logged title.
export default function ActivityPage() {
  const dispatch = useAppDispatch();
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const { data, isLoading, isError, error } = useGetMediaEntriesQuery(undefined, {
    skip: !username,
  });

  const openEntry = useCallback((item: MediaItem) => dispatch(openEditMediaModal(item)), [dispatch]);

  return (
    <>
      <SectionDivider
        level="page"
        label={t('activity.title')}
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
      />
      {isLoading && (
        <Loader label={t('loading.activity')} />
      )}
      {isError && (
        <Alert severity="error">{getApiErrorMessage(error, t('activity.loadFailed'), t)}</Alert>
      )}
      {data && (
        <ActivityLogList items={data} onItemClick={openEntry} />
      )}
    </>
  );
}
