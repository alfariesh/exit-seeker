import { useLocalSearchParams } from 'expo-router'

import { ExitFeatureScreen } from '@/features/exit'

export default function Exit() {
  const { mint } = useLocalSearchParams<{ mint: string }>()
  return <ExitFeatureScreen mint={mint} />
}
