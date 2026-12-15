import { Audio } from '@remotion/media'
import { AbsoluteFill, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Background } from './components/background'
import { Music, type Span } from './components/music'
import { Phone, phoneGeometry } from './components/phone'
import { ScreenContent, hasRecording } from './components/screen-content'
import { Spotlight, zoomAt } from './components/zoom'
import { CHAPTERS, ChapterText } from './scenes/chapters'
import { HOOK_FRAMES, Hook } from './scenes/hook'
import { OUTRO_FRAMES, Outro } from './scenes/outro'
import { FPS, color, font } from './theme'
import { VOICE_SECONDS } from './voiceover'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const ease = Easing.bezier(0.16, 1, 0.3, 1)

const starts = CHAPTERS.reduce<number[]>(
  (acc, chapter, i) => [...acc, i === 0 ? HOOK_FRAMES : acc[i - 1] + CHAPTERS[i - 1].frames],
  [],
)
const OUTRO_START = starts[starts.length - 1] + CHAPTERS[CHAPTERS.length - 1].frames
export const TOTAL_FRAMES = OUTRO_START + OUTRO_FRAMES

const PHONE_H = 940
const PHONE_CX = 1410
const SCREEN_FADE = 10
// Where a zoomed region's centre lands: the middle of the phone's column, at mid-height.
const FOCUS = { x: PHONE_CX, y: 540 }
// "This is Exit" lands as the mark appears (hook frame 308).
const HOOK_VOICE_DELAY = 20
const VOICE_DELAY = 24
const OUTRO_VOICE_DELAY = 10

// When the narration speaks, in frames of the whole video; the music ducks under these.
const VOICE_SPANS: Span[] = [
  [HOOK_VOICE_DELAY, HOOK_VOICE_DELAY + VOICE_SECONDS.hook * FPS],
  ...CHAPTERS.map((c, i): Span => [starts[i] + VOICE_DELAY, starts[i] + VOICE_DELAY + VOICE_SECONDS[c.id] * FPS]),
  [OUTRO_START + OUTRO_VOICE_DELAY, OUTRO_START + OUTRO_VOICE_DELAY + VOICE_SECONDS.outro * FPS],
]

for (const chapter of CHAPTERS) {
  if (VOICE_DELAY + VOICE_SECONDS[chapter.id] * FPS > chapter.frames - 10) {
    throw new Error(`Chapter ${chapter.index} is shorter than its narration`)
  }
}

const chapterAt = (frame: number) => {
  let index = 0
  starts.forEach((start, i) => {
    if (frame >= start) index = i
  })
  return index
}

export const ExitDemo: React.FC = () => {
  const frame = useCurrentFrame()
  const current = chapterAt(frame)
  const inChapters = frame >= HOOK_FRAMES && frame < OUTRO_START

  // The room warms towards red while the chapter is about the door closing.
  const danger = interpolate(
    frame,
    starts.flatMap((s, i) => [s, s + CHAPTERS[i].frames - 1]),
    CHAPTERS.flatMap((c) => [c.danger, c.danger]),
    clamp,
  )

  return (
    <AbsoluteFill style={{ background: color.backgroundDeep }}>
      <Background danger={inChapters ? danger : 0} />

      <Sequence durationInFrames={HOOK_FRAMES}>
        <Hook />
      </Sequence>

      <Music total={TOTAL_FRAMES} fps={FPS} voice={VOICE_SPANS} />

      {/* Narration (src/voiceover.ts): each clip starts a moment after its chapter, so the picture leads. */}
      <Sequence from={HOOK_VOICE_DELAY} name="Voice hook" layout="none">
        <Audio src={staticFile('voiceover/hook.mp3')} />
      </Sequence>
      {CHAPTERS.map((chapter, i) => (
        <Sequence key={chapter.id} from={starts[i] + VOICE_DELAY} name={`Voice ${chapter.index}`} layout="none">
          <Audio src={staticFile(`voiceover/${chapter.id}.mp3`)} />
        </Sequence>
      ))}
      <Sequence from={OUTRO_START + OUTRO_VOICE_DELAY} name="Voice outro" layout="none">
        <Audio src={staticFile('voiceover/outro.mp3')} />
      </Sequence>

      {CHAPTERS.map((chapter, i) => (
        <Sequence key={chapter.id} from={starts[i]} durationInFrames={chapter.frames} name={`Text ${chapter.index}`}>
          <ChapterText chapter={chapter} />
        </Sequence>
      ))}

      <PhoneStage frame={frame} />

      {/* CoinGecko attribution whenever the screen shows its data (DESIGN §9). */}
      <div
        style={{
          position: 'absolute',
          left: 150,
          bottom: 56,
          fontFamily: font.text,
          fontSize: 26,
          color: color.muted,
          opacity: inChapters && CHAPTERS[current].coinGecko ? 1 : 0,
        }}
      >
        Data by Coingecko API
      </div>

      <Sequence from={OUTRO_START} durationInFrames={OUTRO_FRAMES}>
        <Outro />
      </Sequence>
    </AbsoluteFill>
  )
}

const PhoneStage: React.FC<{ frame: number }> = ({ frame }) => {
  const enterStart = HOOK_FRAMES - 10
  const enter = interpolate(frame, [enterStart, enterStart + 50], [0, 1], {
    ...clamp,
    easing: Easing.spring({ damping: 18 }),
  })
  const leave = interpolate(frame, [OUTRO_START - 6, OUTRO_START + 24], [0, 1], { ...clamp, easing: ease })
  if (frame < enterStart || leave >= 1) return null

  const float = Math.sin(frame / 45) * 8
  const turn = Math.sin(frame / 160) * 2.5
  const current = chapterAt(frame)
  const chapter = CHAPTERS[current]
  const recorded = hasRecording(chapter.id)

  // Camera move: scale around the region's centre and slide that centre to FOCUS, flattening the 3D turn.
  const zoom = zoomAt(chapter.zooms, frame - starts[current], FPS)
  const geo = phoneGeometry(PHONE_H)
  const left = PHONE_CX - geo.width / 2
  const top = (1080 - PHONE_H) / 2 - 10
  const rect = zoom.zoom?.rect
  const originX = rect ? geo.screenLeft + (rect.x + rect.w / 2) * geo.scale : geo.width / 2
  const originY = rect ? geo.screenTop + (rect.y + rect.h / 2) * geo.scale : PHONE_H / 2
  const z = zoom.amount
  const zoomScale = 1 + ((zoom.zoom?.scale ?? 1) - 1) * z
  const fullScale = zoom.zoom?.scale ?? 1
  let targetY = FOCUS.y - (top + originY)
  // Keep the grown phone filling the frame: its edges never come inside the top or bottom margin.
  const bottomAfter = top + originY + (PHONE_H - originY) * fullScale + targetY
  if (bottomAfter < 1080 - 30) targetY += 1080 - 30 - bottomAfter
  const topAfter = top + originY - originY * fullScale + targetY
  if (topAfter > 30) targetY -= topAfter - 30
  const shiftX = (FOCUS.x - (left + originX)) * z
  const shiftY = targetY * z

  return (
    <AbsoluteFill style={{ perspective: 2600 }}>
      <div
        style={{
          position: 'absolute',
          left,
          top,
          opacity: interpolate(enter, [0, 0.3], [0, 1], clamp) * (1 - leave),
          transformOrigin: `${originX}px ${originY}px`,
          transform: `translate(${shiftX}px, ${(1 - enter) * 620 + leave * 380 + float * (1 - z) + shiftY}px) rotateY(${(-9 + turn) * (1 - z) - (1 - enter) * 30}deg) rotateX(${3 * (1 - z) + (1 - enter) * 10}deg) rotateZ(${(1 - enter) * 6}deg) scale(${zoomScale})`,
          transformStyle: 'preserve-3d',
        }}
      >
        <Phone height={PHONE_H}>
          {CHAPTERS.map((c, i) => {
            const start = starts[i]
            return (
              <Sequence
                key={c.id}
                from={start - SCREEN_FADE / 2 + (i === 0 ? -20 : 0)}
                durationInFrames={c.frames + SCREEN_FADE + (i === 0 ? 20 : 0)}
                name={`Screen ${c.index}`}
                layout="absolute-fill"
              >
                <ScreenFade frames={c.frames + SCREEN_FADE + (i === 0 ? 20 : 0)}>
                  <ScreenContent id={c.id} />
                </ScreenFade>
              </Sequence>
            )
          })}
          <Spotlight state={zoom} />
        </Phone>
        {chapter.id === 'widget' ? <WidgetCard frame={frame - starts[current]} hidden={z} /> : null}
      </div>
      <div
        style={{
          position: 'absolute',
          left: PHONE_CX - 450,
          width: 900,
          bottom: 24,
          whiteSpace: 'nowrap',
          textAlign: 'center',
          fontFamily: font.text,
          fontSize: 22,
          color: color.muted,
          opacity: interpolate(enter, [0.6, 1], [0, 0.85], clamp) * (1 - leave) * (1 - z),
        }}
      >
        {recorded
          ? 'Screen recording, cut for length · Galaxy S23+ · Solana mainnet'
          : 'Still frames from a Galaxy S23+ · screen recording to come'}
      </div>
    </AbsoluteFill>
  )
}

const ScreenFade: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const frame = useCurrentFrame()
  const opacity = interpolate(frame, [0, SCREEN_FADE, frames - SCREEN_FADE, frames], [0, 1, 1, 0], clamp)
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>
}

// The real home-screen widget (docs/screenshots/06-widget.png) lifts off the phone. It steps aside while the camera
// zooms onto the screen, so it never covers what the zoom points at.
const WidgetCard: React.FC<{ frame: number; hidden: number }> = ({ frame, hidden }) => {
  const pop = interpolate(frame, [20, 50], [0, 1], { ...clamp, easing: Easing.spring({ damping: 15 }) })
  return (
    <div
      style={{
        position: 'absolute',
        left: -70,
        top: 590,
        width: 500,
        opacity: interpolate(pop, [0, 0.25], [0, 1], clamp) * (1 - hidden),
        transform: `translateZ(${120 * pop}px) translateY(${(1 - pop) * 60}px) rotateZ(${-3 * pop}deg)`,
        borderRadius: 34,
        overflow: 'hidden',
        boxShadow: '0 40px 80px rgba(0,0,0,0.6), 0 0 0 2px rgba(255,255,255,0.06)',
      }}
    >
      <Img src={staticFile('stills/06-widget.png')} style={{ width: 500, display: 'block' }} />
    </div>
  )
}
