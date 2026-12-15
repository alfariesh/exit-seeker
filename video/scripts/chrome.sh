#!/bin/bash
# Google Chrome for Remotion renders (remotion.config.ts), with flags Remotion has no setting for: finish every
# compositor stage before a frame is captured. Without them some zoom frames were captured before all layers of the
# phone were painted (the spotlight or the phone's frame missing), which showed as blinking (D-058).
exec "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$@" \
  --run-all-compositor-stages-before-draw \
  --disable-checker-imaging \
  --disable-new-content-rendering-timeout
