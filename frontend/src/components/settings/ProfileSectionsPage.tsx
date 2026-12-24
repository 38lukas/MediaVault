'use client';

import { useGetOwnSettingsQuery } from '@/redux/api';
import { useT, type TranslationKey } from '@/i18n';
import { PROFILE_SECTIONS, PROFILE_SECTION_SWITCHES } from '@/types/profile';
import { useSaveSettings } from './SaveFeedback';
import { SettingGroup, SwitchRow } from './parts';

// Which parts of the profile page are shown, to the owner and to friends.
export function ProfileSectionsPage() {
  const t = useT();
  const { data: settings } = useGetOwnSettingsQuery();
  const save = useSaveSettings();
  const hidden = settings?.profile_hidden_sections ?? [];

  return (
    <SettingGroup>
      {PROFILE_SECTION_SWITCHES.map((ids) => {
        const label: TranslationKey =
          ids[0] === 'finished_all_time' ? 'settings.profile.finished' : `profileSection.${ids[0]}`;
        return (
          <SwitchRow
            key={ids[0]}
            title={t(label)}
            checked={!ids.every((id) => hidden.includes(id))}
            onChange={(visible) =>
              save({
                profile_hidden_sections: PROFILE_SECTIONS.filter((id) =>
                  ids.includes(id) ? !visible : hidden.includes(id),
                ),
              })
            }
          />
        );
      })}
    </SettingGroup>
  );
}
