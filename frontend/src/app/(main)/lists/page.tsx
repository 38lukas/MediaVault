'use client';

import { Suspense } from 'react';
import { Loader } from '@/components/layout/Loader';
import { ListsPage } from '@/components/lists/ListsPage';
import { useT } from '@/i18n';

// Named collections of library media; the open list comes from ?list= (static export needs Suspense).
export default function ListsRoute() {
  const t = useT();
  return (
    <Suspense fallback={<Loader label={t('loading.lists')} />}>
      <ListsPage />
    </Suspense>
  );
}
