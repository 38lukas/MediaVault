'use client';

import { Alert } from '@mui/material';
import { Loader } from '@/components/layout/Loader';
import { SectionDivider } from '@/components/common/SectionDivider';
import { ActivityLogList } from '@/components/profile/activity/ActivityLogList';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useGetMediaEntriesQuery } from '@/redux/api';
import { openEditMediaModal } from '@/redux/slices/mediaModalSlice';
import { getApiErrorMessage } from '@/utils/apiError';
import { useT } from '@/i18n';

// Full recent-activity list, one row per logged title.
export default function ActivityPage() {
  const dispatch = useAppDispatch();
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const { data, isLoading, isError, error } = useGetMediaEntriesQuery(undefined, {
    skip: !username,
  });

  return (
    <>
      <SectionDivider label={t('activity.title')} />
      {isLoading && (
        <Loader label={t('loading.activity')} />
      )}
      {isError && (
        <Alert severity="error">{getApiErrorMessage(error, t('activity.loadFailed'), t)}</Alert>
      )}
      {data && (
        <ActivityLogList
          items={data}
          onItemClick={(item) => dispatch(openEditMediaModal(item))}
        />
      )}
    </>
  );
}
