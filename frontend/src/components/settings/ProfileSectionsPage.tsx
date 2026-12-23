'use client';

import { useGetUserSettingsQuery } from '@/redux/api';
import { useT, type TranslationKey } from '@/i18n';
import { PROFILE_SECTIONS, PROFILE_SECTION_SWITCHES } from '@/types/profile';
import { ApplyBar, SettingGroup, SwitchRow } from './parts';
import { useSaveUserSettings, useSettingsDraft } from './useSettingsDraft';

// Which parts of the profile page are shown, to the owner and to friends.
export function ProfileSectionsPage() {
  const t = useT();
  const { data: settings } = useGetUserSettingsQuery();
  const save = useSaveUserSettings();
  const savedHidden = settings?.profile_hidden_sections ?? [];
  const { current, changes, dirty, change, discard } = useSettingsDraft('profile-sections', {
    // Fixed order, so switching something off and on again counts as unchanged.
    profile_hidden_sections: PROFILE_SECTIONS.filter((id) => savedHidden.includes(id)),
  });
  const hidden = current.profile_hidden_sections;

  return (
    <>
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
                change({
                  profile_hidden_sections: PROFILE_SECTIONS.filter((id) =>
                    ids.includes(id) ? !visible : hidden.includes(id),
                  ),
                })
              }
            />
          );
        })}
      </SettingGroup>
      <ApplyBar
        dirty={dirty}
        onApply={async () => {
          await save(changes);
          discard();
        }}
        onDiscard={discard}
      />
    </>
  );
}
