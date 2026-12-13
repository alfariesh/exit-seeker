import { useLocalSearchParams } from 'expo-router'

import { AlarmsFeatureRinging } from '@/features/alarms'

export default function Alarm() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>()
  return <AlarmsFeatureRinging eventId={eventId} />
}
