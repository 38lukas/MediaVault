'use client';

import { Suspense } from 'react';
import { Loader } from '@/components/layout/Loader';
import { YearRecap } from '@/components/recap/YearRecap';
import { useT } from '@/i18n';

// Year recap slideshow; the year comes from ?year= (static export needs the Suspense boundary).
export default function RecapPage() {
  const t = useT();
  return (
    <Suspense fallback={<Loader label={t('loading.recap')} />}>
      <YearRecap />
    </Suspense>
  );
}
