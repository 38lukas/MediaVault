'use client';

import { useGetNotificationSettingsQuery, useUpdateNotificationSettingsMutation } from '@/redux/api';
import { useT } from '@/i18n';
import { ApplyBar, SettingGroup, SwitchRow } from './parts';
import { useSettingsDraft } from './useSettingsDraft';

// Which news about the library ends up under the bell.
export function NotificationsPage() {
  const t = useT();
  const { data: settings } = useGetNotificationSettingsQuery();
  const [update] = useUpdateNotificationSettingsMutation();
  const { current, changes, dirty, change, discard } = useSettingsDraft('notifications', {
    releases: settings?.releases ?? true,
    seasons: settings?.seasons ?? true,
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
