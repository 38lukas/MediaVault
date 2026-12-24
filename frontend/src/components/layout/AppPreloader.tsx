'use client';

import type { ReactNode } from 'react';
import { Loader } from '@/components/layout/Loader';
import { useT } from '@/i18n';
import { useAppPreload } from './useAppPreload';

// Shows a loading screen while the app's data is fetched and cached, then renders the app.
export function AppPreloader({
  username,
  viewingAs,
  hold,
  children,
}: {
  username: string;
  viewingAs: string | null;
  // Keeps the loading screen although everything is loaded.
  hold: boolean;
  children: ReactNode;
}) {
  const t = useT();
  const { ready, progress, step } = useAppPreload(username, viewingAs);

  if (!ready || hold) {
    return (
      <Loader
        size="screen"
        label={
          viewingAs ? t('loading.friendLibrary', { name: viewingAs }) : t('loading.ownLibrary')
        }
        detail={step ? t(`loading.step.${step}`) : undefined}
        progress={progress}
      />
    );
  }
  return <>{children}</>;
}
