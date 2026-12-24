'use client';

import { Loader } from '@/components/layout/Loader';
import { useGetNotificationSettingsQuery, useUpdateNotificationSettingsMutation } from '@/redux/api';
import type { NotificationSettings } from '@/types/notifications';
import { useT } from '@/i18n';
import { useSaveFeedback } from './SaveFeedback';
import { SelectRow, SettingGroup, SwitchRow } from './parts';

const KINDS = ['releases', 'seasons', 'sales'] as const;
const MIN_DISCOUNTS = [1, 25, 50, 75];

// Which news about the library ends up under the bell.
export function NotificationsPage() {
  const t = useT();
  const { data: settings, isLoading } = useGetNotificationSettingsQuery();
  const [update] = useUpdateNotificationSettingsMutation();
  const report = useSaveFeedback();
  const save = (changes: Partial<NotificationSettings>) => report(update(changes).unwrap());

  if (isLoading) return <Loader label={t('loading.settings')} size="section" />;

  return (
    <SettingGroup>
      {KINDS.map((kind) => (
        <SwitchRow
          key={kind}
          title={t(`settings.notifications.${kind}`)}
          hint={t(`settings.notifications.${kind}Hint`)}
          checked={settings?.[kind] ?? true}
          onChange={(on) => save({ [kind]: on })}
        />
      ))}
      <SelectRow
        title={t('settings.notifications.minDiscount')}
        disabled={settings?.sales === false}
        value={settings?.min_discount ?? 50}
        options={MIN_DISCOUNTS.map((percent) => ({
          value: percent,
          label:
            percent === 1
              ? t('settings.notifications.anyDiscount')
              : t('settings.notifications.fromDiscount', { percent }),
        }))}
        onChange={(min_discount) => save({ min_discount })}
      />
    </SettingGroup>
  );
}
