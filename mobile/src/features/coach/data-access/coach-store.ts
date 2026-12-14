import { atom } from 'nanostores'
import type { HostInstance } from 'react-native'
import { z } from 'zod'

import { persistentAtom } from '@/lib/storage'
import { coachCopy } from '../coach-copy'
import type { Hole, Rect, Viewport } from '../util/coach-layout'
import { holeFor, visiblePart } from '../util/coach-layout'

// Coach marks (DESIGN.md §6.0.1, D-053). A screen names the views a tip points at with `CoachTarget`; when the
// screen first shows real data it starts its tour, which measures those views once and hands the root overlay a
// list of holes. While a tour shows, the overlay takes every touch, so nothing under it moves.

const tourIds = ['portfolio', 'token'] as const
export type TourId = (typeof tourIds)[number]

export type CoachTargetId =
  'portfolio.totals' | 'portfolio.row' | 'tab.alarms' | 'token.hero' | 'token.why' | 'token.exit'

type StepText = { title: string; body: string }

const tours: Record<TourId, { target: CoachTargetId; text: StepText }[]> = {
  portfolio: [
    { target: 'portfolio.totals', text: coachCopy.portfolioTotals },
    { target: 'portfolio.row', text: coachCopy.portfolioRow },
    { target: 'tab.alarms', text: coachCopy.tabAlarms },
  ],
  token: [
    { target: 'token.hero', text: coachCopy.tokenHero },
    { target: 'token.why', text: coachCopy.tokenWhy },
    { target: 'token.exit', text: coachCopy.tokenExit },
  ],
}

export type CoachStep = StepText & { hole: Hole }
export type ActiveTour = { tour: TourId; steps: CoachStep[]; index: number; viewport: Viewport }

/** Tours this phone has finished or skipped. Settings → "Show tips again" empties it. */
export const $seenTours = persistentAtom('coach-seen', z.array(z.enum(tourIds)), [])
export const $activeTour = atom<ActiveTour | null>(null)

type Target = { view: HostInstance; radius: number }
const targets = new Map<CoachTargetId, Target>()

export function registerTarget(id: CoachTargetId, target: Target): () => void {
  targets.set(id, target)
  return () => {
    // A newer screen may have taken the same name (a token screen opened from another); leave its view alone.
    if (targets.get(id)?.view === target.view) targets.delete(id)
  }
}

// A view that was removed before it answered never calls back; a tour must not wait on it.
const MEASURE_TIMEOUT_MS = 500

function measure(view: HostInstance): Promise<Rect | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), MEASURE_TIMEOUT_MS)
    view.measureInWindow((x, y, width, height) => {
      clearTimeout(timer)
      resolve({ x, y, width, height })
    })
  })
}

export function isTourSeen(tour: TourId): boolean {
  return $seenTours.get().includes(tour)
}

/** Measures the tour's targets and shows the ones that are on screen. Does nothing while another tour shows. */
export async function startTour(tour: TourId, viewport: Viewport) {
  if ($activeTour.get() || isTourSeen(tour)) return
  const measured = await Promise.all(
    tours[tour].map(async ({ target, text }): Promise<CoachStep | null> => {
      const entry = targets.get(target)
      if (!entry) return null
      const rect = await measure(entry.view)
      const visible = rect ? visiblePart(rect, viewport) : null
      return visible ? { ...text, hole: holeFor(visible, entry.radius, viewport) } : null
    }),
  )
  const steps = measured.filter((step): step is CoachStep => step !== null)
  if (steps.length === 0 || $activeTour.get() || isTourSeen(tour)) return
  $activeTour.set({ tour, steps, index: 0, viewport })
}

/** The screen left the front (another screen opened over it): the tour ends without counting as seen. */
export function stopTour(tour: TourId) {
  if ($activeTour.get()?.tour === tour) $activeTour.set(null)
}

export function nextStep() {
  const active = $activeTour.get()
  if (!active) return
  if (active.index < active.steps.length - 1) $activeTour.set({ ...active, index: active.index + 1 })
  else finishTour()
}

/** "Got it" on the last tip, "Skip tips" or the back key: this tour does not show again. */
export function finishTour() {
  const active = $activeTour.get()
  if (!active) return
  if (!isTourSeen(active.tour)) $seenTours.set([...$seenTours.get(), active.tour])
  $activeTour.set(null)
}

export function resetTips() {
  $seenTours.set([])
}
