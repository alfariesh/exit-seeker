import { Redirect } from 'expo-router'

import { DevFeatureDiagnostics } from '@/features/dev'

// Development builds only: a release build sends anyone who opens exit://dev/diagnostics to the start screen.
export default function Diagnostics() {
  if (!__DEV__) return <Redirect href="/" />
  return <DevFeatureDiagnostics />
}
