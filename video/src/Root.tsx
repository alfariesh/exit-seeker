import { Composition } from 'remotion'
import { ExitDemo, TOTAL_FRAMES } from './exit-demo'
import { FPS, HEIGHT, WIDTH } from './theme'

export const RemotionRoot: React.FC = () => (
  <Composition
    id="ExitDemo"
    component={ExitDemo}
    durationInFrames={TOTAL_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
)
