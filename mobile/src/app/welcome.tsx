import { AuthFeatureWelcome } from '@/features/auth'
import { markIntroSeen, OnboardingFeatureIntro, useIntroSeen } from '@/features/onboarding'

// The first launch shows the introduction in Welcome's place; once it is done, Welcome rises in over it.
export default function Welcome() {
  const hasSeenIntro = useIntroSeen()
  return hasSeenIntro ? <AuthFeatureWelcome /> : <OnboardingFeatureIntro onDone={markIntroSeen} />
}
