'use client';

import { useT } from '@/i18n';
import { useGetOwnSettingsQuery } from '@/redux/api';
import { useSaveSettings } from './SaveFeedback';
import { SelectRow, SettingGroup, SwitchRow } from './parts';

const VISIBILITIES = ['everyone', 'mutual', 'nobody'] as const;
const SHAREABLE = ['journal', 'lists', 'library_value'] as const;

// Who may open the user's profile and what they get to see there.
export function PrivacyPage() {
  const t = useT();
  const { data: settings } = useGetOwnSettingsQuery();
  const save = useSaveSettings();
  if (!settings) return null;
  const hidden = settings.hidden_from_others ?? [];

  return (
    <>
      <SettingGroup>
        <SelectRow
          title={t('settings.privacy.visibleTo')}
          value={settings.visible_to}
          options={VISIBILITIES.map((id) => ({
            value: id,
            label: t(`settings.privacy.${id}`),
            hint: t(`settings.privacy.${id}Hint`),
          }))}
          onChange={(visible_to) => save({ visible_to })}
        />
      </SettingGroup>
      <SettingGroup title={t('settings.privacy.shared')} hint={t('settings.privacy.sharedHint')}>
        {SHAREABLE.map((id) => (
          <SwitchRow
            key={id}
            title={t(`settings.privacy.${id}`)}
            hint={t(`settings.privacy.${id}Hint`)}
            checked={!hidden.includes(id)}
            disabled={settings.visible_to === 'nobody'}
            onChange={(shown) =>
              save({ hidden_from_others: SHAREABLE.filter((other) => (other === id ? !shown : hidden.includes(other))) })
            }
          />
        ))}
      </SettingGroup>
    </>
  );
}
