import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'

// Development switch for the data screens (Settings → Developer): forces Portfolio and Token into each of their
// states so all four can be checked on the phone. Not persisted; a restart returns to `ready`.
export const DEV_DATA_STATES = ['ready', 'loading', 'empty', 'error', 'offline'] as const
export type DevDataState = (typeof DEV_DATA_STATES)[number]

export const $devDataState = atom<DevDataState>('ready')

export function useDevDataState(): DevDataState {
  return useStore($devDataState)
}
