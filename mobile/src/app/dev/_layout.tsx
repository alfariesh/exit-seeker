import { Stack } from 'expo-router/stack'

import { devCopy } from '@/features/dev'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiHeaderTitle } from '@/features/shell/ui/shell-ui-page-header'

export default function DevLayout() {
  const { foregroundColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Stack screenOptions={{ gestureEnabled: true, ...navigationHeaderOptions }}>
      <Stack.Screen
        name="diagnostics"
        options={{
          headerTitle: () => (
            <ShellUiHeaderTitle
              foregroundColor={foregroundColor}
              icon="pulse-outline"
              tintColor={tintColor}
              title={devCopy.title}
            />
          ),
          title: devCopy.title,
        }}
      />
      <Stack.Screen
        name="gallery"
        options={{
          headerTitle: () => (
            <ShellUiHeaderTitle
              foregroundColor={foregroundColor}
              icon="color-palette-outline"
              tintColor={tintColor}
              title={devCopy.galleryTitle}
            />
          ),
          title: devCopy.galleryTitle,
        }}
      />
    </Stack>
  )
}
