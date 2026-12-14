// The full-screen alarm (`modules/exit-alarm`, ARCHITECTURE.md §7 stage 2) answers Firebase pushes with its own
// service, which extends expo-notifications' service and falls back to it. Android hands a push to one service
// only, so expo-notifications' entry is taken out of the app manifest here (the app manifest wins the merge).
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins')

const EXPO_SERVICE = 'expo.modules.notifications.service.ExpoFirebaseMessagingService'

module.exports = function withExitAlarm(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest
    manifest.$ = { ...manifest.$, 'xmlns:tools': 'http://schemas.android.com/tools' }
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults)
    const services = application.service ?? []
    if (!services.some((service) => service.$?.['android:name'] === EXPO_SERVICE)) {
      application.service = [...services, { $: { 'android:name': EXPO_SERVICE, 'tools:node': 'remove' } }]
    }
    return mod
  })
}
