'use client';

import { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader } from '@/components/layout/Loader';
import { SaveFeedback } from '@/components/settings/SaveFeedback';
import { SettingsView } from '@/components/settings/SettingsView';
import { useT } from '@/i18n';
import { useAppSelector } from '@/redux/hooks';

// Settings; the open page comes from ?page= (static export needs the Suspense boundary). Not in friend view.
export default function SettingsPage() {
  const router = useRouter();
  const t = useT();
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);

  useEffect(() => {
    if (viewingAs) {
      router.replace('/');
    }
  }, [viewingAs, router]);

  if (viewingAs) return null;

  return (
    <Suspense fallback={<Loader label={t('loading.settings')} />}>
      <SaveFeedback>
        <SettingsView />
      </SaveFeedback>
    </Suspense>
  );
}
