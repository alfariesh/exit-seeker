import { Stack } from 'expo-router/stack'

import type { IconName } from '@/components/icon/icon'
import { devCopy } from '@/features/dev'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiHeaderTitle } from '@/features/shell/ui/shell-ui-page-header'

const screens: { name: string; title: string; icon: IconName }[] = [
  { name: 'diagnostics', title: devCopy.title, icon: 'activity' },
  { name: 'gallery', title: devCopy.galleryTitle, icon: 'palette' },
  { name: 'wallet-actions', title: devCopy.walletToolsTitle, icon: 'wallet' },
  { name: 'cluster', title: devCopy.clusterTitle, icon: 'server' },
]

export default function DevLayout() {
  const { foregroundColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Stack screenOptions={{ gestureEnabled: true, ...navigationHeaderOptions }}>
      {screens.map(({ name, title, icon }) => (
        <Stack.Screen
          key={name}
          name={name}
          options={{
            headerTitle: () => (
              <ShellUiHeaderTitle foregroundColor={foregroundColor} icon={icon} tintColor={tintColor} title={title} />
            ),
            title,
          }}
        />
      ))}
    </Stack>
  )
}
