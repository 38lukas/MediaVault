'use client';

import { Suspense } from 'react';
import { PageLoader } from '@/components/common/PageLoader';
import { YearReplay } from '@/components/replay/YearReplay';

// Year in review slideshow; the year comes from ?year= (static export needs the Suspense boundary).
export default function ReplayPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <YearReplay />
    </Suspense>
  );
}
