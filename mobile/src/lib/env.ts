// Expo inlines EXPO_PUBLIC_* values at bundle time, and only for the literal `process.env.EXPO_PUBLIC_X` form:
// do not destructure or index process.env here. This is the app's only variable (ARCHITECTURE.md §3.5).
export const apiUrl: string | undefined = process.env.EXPO_PUBLIC_API_URL
