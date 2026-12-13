import { StatusBar } from 'expo-status-bar'

/** The app is dark only, so the status bar always uses light content. */
export function ShellUiThemeStatusBar() {
  return <StatusBar animated style="light" />
}
