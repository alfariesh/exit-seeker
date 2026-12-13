import Constants from 'expo-constants'

// Version and build number as set in app.json (the same values the APK carries).
export const appVersion: string | undefined = Constants.expoConfig?.version
export const appBuild: number | undefined = Constants.expoConfig?.android?.versionCode
