import * as Haptics from 'expo-haptics'

// DESIGN.md §7: light on primary actions, warning on the alarm, success on a completed exit. Android's own haptic
// constants are preferred (Expo docs): they follow the phone's touch-feedback setting and need no permission.
// A phone without a vibrator, or one that refuses, simply stays still.
function ignore() {
  return undefined
}

export const haptics = {
  primary: () => {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Virtual_Key).catch(ignore)
  },
  success: () => {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(ignore)
  },
  warning: () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(ignore)
  },
}
