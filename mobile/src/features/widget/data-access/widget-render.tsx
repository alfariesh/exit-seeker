'use no memo'
// Kept away from the React Compiler like the widget itself: the element below is handed to the widget library,
// not to React.

import type { WidgetInfo } from 'react-native-android-widget'
import { requestWidgetUpdate } from 'react-native-android-widget'

import { WidgetUiExit } from '../ui/widget-ui-exit'
import { widgetView } from '../util/widget-view'
import { readWidgetSummary } from './widget-store'

// The two entries of the config plugin in app.json: 2 × 2 and 4 × 2 cells.
const WIDGET_NAMES = ['ExitWidgetSmall', 'ExitWidgetWide'] as const

/** The widget for one placement on the home screen, from the last summary kept on the phone. */
export function renderExitWidget(info: WidgetInfo) {
  return (
    <WidgetUiExit
      fontScale={info.screenInfo.fontScale}
      height={info.height}
      view={widgetView(readWidgetSummary(), Date.now())}
      width={info.width}
    />
  )
}

/** Redraws every Exit widget on the home screen. Does nothing when none was added. */
export async function refreshWidgets(): Promise<void> {
  await Promise.all(
    WIDGET_NAMES.map((widgetName) =>
      requestWidgetUpdate({ widgetName, renderWidget: renderExitWidget, widgetNotFound: () => undefined }),
    ),
  ).catch(() => undefined)
}
