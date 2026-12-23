'use client';

import { useGetNotificationSettingsQuery, useUpdateNotificationSettingsMutation } from '@/redux/api';
import { useT } from '@/i18n';
import { ApplyBar, SelectRow, SettingGroup, SwitchRow } from './parts';
import { useSettingsDraft } from './useSettingsDraft';

const MIN_DISCOUNTS = [1, 25, 50, 75];

// Which news about the library ends up under the bell.
export function NotificationsPage() {
  const t = useT();
  const { data: settings } = useGetNotificationSettingsQuery();
  const [update] = useUpdateNotificationSettingsMutation();
  const { current, changes, dirty, change, discard } = useSettingsDraft('notifications', {
    releases: settings?.releases ?? true,
    seasons: settings?.seasons ?? true,
    sales: settings?.sales ?? true,
    min_discount: settings?.min_discount ?? 50,
  });

  return (
    <>
      <SettingGroup>
        <SwitchRow
          title={t('settings.notifications.releases')}
          hint={t('settings.notifications.releasesHint')}
          checked={current.releases}
          onChange={(releases) => change({ releases })}
        />
        <SwitchRow
          title={t('settings.notifications.seasons')}
          hint={t('settings.notifications.seasonsHint')}
          checked={current.seasons}
          onChange={(seasons) => change({ seasons })}
        />
        <SwitchRow
          title={t('settings.notifications.sales')}
          hint={t('settings.notifications.salesHint')}
          checked={current.sales}
          onChange={(sales) => change({ sales })}
        />
        {current.sales && (
          <SelectRow
            title={t('settings.notifications.minDiscount')}
            value={current.min_discount}
            options={MIN_DISCOUNTS.map((percent) => ({
              value: percent,
              label:
                percent === 1
                  ? t('settings.notifications.anyDiscount')
                  : t('settings.notifications.fromDiscount', { percent }),
            }))}
            onChange={(min_discount) => change({ min_discount })}
          />
        )}
      </SettingGroup>
      <ApplyBar
        dirty={dirty}
        onApply={async () => {
          await update(changes).unwrap();
          discard();
        }}
        onDiscard={discard}
      />
    </>
  );
}
