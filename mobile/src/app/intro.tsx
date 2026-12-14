import { router } from 'expo-router'

import { OnboardingFeatureIntro } from '@/features/onboarding'

// The introduction opened again from Settings → About.
export default function Intro() {
  return <OnboardingFeatureIntro onDone={() => router.back()} />
}
