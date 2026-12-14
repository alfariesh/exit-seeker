import type { WidgetTaskHandlerProps } from 'react-native-android-widget'
import { registerWidgetTaskHandler } from 'react-native-android-widget'

import { renderExitWidget } from './widget-render'

/**
 * Answers Android when a widget needs drawing (ARCHITECTURE.md §8): when it is added or resized, and every 30
 * minutes. It runs without the app's screens, also when the app is closed, and always draws the last known
 * values — never a blank "Loading".
 */
async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(renderExitWidget(props.widgetInfo))
      break
    // Nothing is kept per widget, so a removed one needs no clean-up. Taps never arrive here: opening the app
    // and opening a token are done by Android itself (OPEN_APP, OPEN_URI).
    case 'WIDGET_DELETED':
    case 'WIDGET_CLICK':
      break
  }
}

// Must run at start, before the router loads: `index.js` imports this file.
registerWidgetTaskHandler(widgetTaskHandler)
