import { useLocalSearchParams } from 'expo-router'

import { TokenFeatureScreen } from '@/features/token'

export default function Token() {
  const { mint } = useLocalSearchParams<{ mint: string }>()
  return <TokenFeatureScreen mint={mint} />
}
