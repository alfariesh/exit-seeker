import * as SystemUI from 'expo-system-ui'
import { useThemeColor } from 'heroui-native/hooks'
import { useEffect } from 'react'
import { Uniwind } from 'uniwind'

/**
 * Exit is dark only (docs/DESIGN.md). Uniwind follows the system theme by default; switching to an explicit
 * theme turns that off, so a phone in light mode still gets the dark tokens.
 */
export function forceDarkTheme() {
  Uniwind.setTheme('dark')
}

export interface UseThemeResult {
  backgroundColor: string
  borderColor: string
  foregroundColor: string
  mutedColor: string
  navigationHeaderOptions: {
    headerShadowVisible: false
    headerStyle: { backgroundColor: string }
    headerTitleAlign: 'left'
    headerTintColor: string
    headerTitleStyle: { color: string }
  }
  tintColor: string
}

/** Theme colours for the places that need a colour value in JS (navigation options, icons). */
export function useTheme(): UseThemeResult {
  const [backgroundColor, borderColor, foregroundColor, mutedColor, tintColor] = useThemeColor([
    'background',
    'separator',
    'foreground',
    'muted',
    'accent',
  ])

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(backgroundColor).catch(() => undefined)
  }, [backgroundColor])

  return {
    backgroundColor,
    borderColor,
    foregroundColor,
    mutedColor,
    navigationHeaderOptions: {
      headerShadowVisible: false,
      headerStyle: { backgroundColor },
      headerTitleAlign: 'left',
      headerTintColor: tintColor,
      headerTitleStyle: { color: foregroundColor },
    },
    tintColor,
  }
}
