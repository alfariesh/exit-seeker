import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { SectionLabel } from '@/components/screen-header'
import { privacyCopy } from './settings-copy'
import { SettingsUiPage } from './ui/settings-ui-page'

/** Settings → About → Privacy: what Exit keeps, where, and what it never sees. */
export function SettingsFeaturePrivacy() {
  return (
    <SettingsUiPage title={privacyCopy.title}>
      <Typography color="muted" type="body-sm">
        {privacyCopy.intro}
      </Typography>
      {privacyCopy.sections.map((section) => (
        <View className="gap-1" key={section.title}>
          <SectionLabel title={section.title} />
          <View className="rounded-3xl bg-surface p-4">
            <Typography type="body-sm">{section.body}</Typography>
          </View>
        </View>
      ))}
    </SettingsUiPage>
  )
}
