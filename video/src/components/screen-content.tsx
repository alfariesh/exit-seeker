import { Video } from '@remotion/media'
import {
  AbsoluteFill,
  Easing,
  Img,
  getStaticFiles,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import { SHOTS, type ShotId } from '../shots'
import { SCREEN_H, SCREEN_W } from './phone'

export const hasRecording = (id: ShotId): boolean => getStaticFiles().some((file) => file.name === SHOTS[id].recording)

export const ScreenContent: React.FC<{ id: ShotId }> = ({ id }) => {
  const shot = SHOTS[id]
  const { fps } = useVideoConfig()

  if (hasRecording(id)) {
    return (
      <Video
        src={staticFile(shot.recording)}
        trimBefore={Math.round(shot.trimBefore * fps)}
        playbackRate={shot.playbackRate}
        muted={!shot.audio}
        objectFit="cover"
        style={{ width: SCREEN_W, height: SCREEN_H }}
      />
    )
  }
  return <Stills stills={shot.stills} />
}

const FADE = 12

const Stills: React.FC<{ stills: string[] }> = ({ stills }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const each = durationInFrames / stills.length

  return (
    <AbsoluteFill style={{ background: '#070f21' }}>
      {stills.map((src, i) => {
        const start = i * each
        const opacity =
          i === 0
            ? 1
            : interpolate(frame, [start - FADE / 2, start + FADE / 2], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
        // A slow push-in keeps a still frame from looking frozen.
        const scale = interpolate(frame, [start, start + each], [1, 1.035], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.quad),
        })
        return (
          <AbsoluteFill key={src} style={{ opacity }}>
            <Img
              src={staticFile(src)}
              style={{ width: SCREEN_W, height: SCREEN_H, objectFit: 'cover', scale: String(scale) }}
            />
          </AbsoluteFill>
        )
      })}
    </AbsoluteFill>
  )
}
