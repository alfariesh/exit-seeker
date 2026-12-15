import { Audio } from '@remotion/media'
import { Sequence, interpolate, staticFile } from 'remotion'

// Background music: one Suno instrumental ("Exit — demo bed", 77.9 s, made on the owner's Pro plan, which allows
// commercial use). The video is about twice as long, so the track plays twice: the second copy ends with the video
// (so the track's own ending closes the outro) and cross-fades over the first. Under the narration the music drops
// so the voice stays clear.
const TRACK_SECONDS = 77.92
const BED = 0.26
const UNDER_VOICE = 0.085
const DUCK = 9
const CROSSFADE = 90
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export type Span = [number, number]

const duckAt = (frame: number, voice: Span[]) =>
  Math.min(
    1,
    ...voice.map(([from, to]) => interpolate(frame, [from - DUCK, from, to, to + DUCK * 2], [1, 0, 0, 1], clamp)),
  )

export const Music: React.FC<{ total: number; fps: number; voice: Span[] }> = ({ total, fps, voice }) => {
  const length = Math.floor(TRACK_SECONDS * fps)
  const secondFrom = total - length
  const level = (frame: number) => {
    const duck = duckAt(frame, voice)
    return UNDER_VOICE + (BED - UNDER_VOICE) * duck
  }
  return (
    <>
      <Sequence durationInFrames={length} name="Music 1" layout="none">
        <Audio
          src={staticFile('music/demo-bed.mp3')}
          volume={(f) => level(f) * interpolate(f, [0, 30, secondFrom, secondFrom + CROSSFADE], [0, 1, 1, 0], clamp)}
        />
      </Sequence>
      <Sequence from={secondFrom} durationInFrames={length} name="Music 2" layout="none">
        <Audio
          src={staticFile('music/demo-bed.mp3')}
          volume={(f) =>
            level(f + secondFrom) * interpolate(f, [0, CROSSFADE, length - 75, length], [0, 1, 1, 0], clamp)
          }
        />
      </Sequence>
    </>
  )
}
