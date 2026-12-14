import { createMMKV } from 'react-native-mmkv'

import type { WidgetSummary } from '../util/widget-summary'
import { widgetSummarySchema } from '../util/widget-summary'

// The widget's own small store. The task that draws the widget runs without the app's screens (and without the
// React Query cache in memory), so the last summary is kept where it can be read at once.
const storage = createMMKV({ id: 'exit-widget' })
const SUMMARY_KEY = 'summary'

export function readWidgetSummary(): WidgetSummary | null {
  const raw = storage.getString(SUMMARY_KEY)
  if (raw === undefined) return null
  try {
    const parsed = widgetSummarySchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function writeWidgetSummary(summary: WidgetSummary | null) {
  if (summary === null) storage.remove(SUMMARY_KEY)
  else storage.set(SUMMARY_KEY, JSON.stringify(summary))
}
