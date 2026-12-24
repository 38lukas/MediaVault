'use client';

import { Suspense } from 'react';
import { JournalPage } from '@/components/journal/JournalPage';
import { Loader } from '@/components/layout/Loader';
import { useT } from '@/i18n';

// Combined journal of every media entry's logged days; the month comes from ?month= (static export needs Suspense).
export default function JournalRoute() {
  const t = useT();
  return (
    <Suspense fallback={<Loader label={t('loading.journal')} />}>
      <JournalPage />
    </Suspense>
  );
}
