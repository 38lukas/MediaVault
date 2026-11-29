'use client';

import { Suspense } from 'react';
import { PageLoader } from '@/components/layout/PageLoader';
import { YearRecap } from '@/components/recap/YearRecap';

// Year recap slideshow; the year comes from ?year= (static export needs the Suspense boundary).
export default function RecapPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <YearRecap />
    </Suspense>
  );
}
