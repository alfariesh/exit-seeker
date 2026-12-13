import { Redirect } from 'expo-router'

import { DevFeatureGallery } from '@/features/dev'

// Development builds only: a release build sends anyone who opens exit://dev/gallery to the start screen.
export default function Gallery() {
  if (!__DEV__) return <Redirect href="/" />
  return <DevFeatureGallery />
}
