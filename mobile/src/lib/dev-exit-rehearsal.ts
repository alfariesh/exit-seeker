import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'

// Development switch (Settings → Developer): the Exit screen asks for a rehearsal quote instead of a live one, so the
// wallet, expiry and failure paths can be checked with an empty wallet. A rehearsal quote is labelled on screen, its
// transaction only writes a memo, and a signed rehearsal is never sent. Not persisted; release builds never read it.
export const $devExitRehearsal = atom(false)

export function useDevExitRehearsal(): boolean {
  const isOn = useStore($devExitRehearsal)
  return __DEV__ && isOn
}
