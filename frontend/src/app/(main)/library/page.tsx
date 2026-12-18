'use client';

import { startTransition, useEffect, useState } from 'react';
import { Loader } from '@/components/layout/Loader';
import { LibraryView } from '@/components/library/LibraryView';
import { useT } from '@/i18n';

// Library page listing the user's media collection.
// Data is preloaded; mounting in a transition keeps the loader animating while the covers render.
export default function LibraryPage() {
  const t = useT();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => startTransition(() => setReady(true)));
    return () => cancelAnimationFrame(frame);
  }, []);

  return ready ? <LibraryView /> : <Loader label={t('loading.library')} />;
}
