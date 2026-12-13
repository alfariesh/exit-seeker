import { atom } from 'nanostores'
import type { WritableAtom } from 'nanostores'
import { createMMKV } from 'react-native-mmkv'
import type { z } from 'zod'

// Small preferences that must survive a restart (which wallet is shown, display switches). Server data lives in
// the React Query cache, and the session token in expo-secure-store — never here.
const storage = createMMKV({ id: 'exit-preferences' })

function read<T>(key: string, schema: z.ZodType<T>, fallback: T): T {
  const raw = storage.getString(key)
  if (raw === undefined) return fallback
  try {
    const parsed = schema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : fallback
  } catch {
    return fallback
  }
}

/** An atom that is restored from MMKV at start and written back on every change. Unreadable values fall back. */
export function persistentAtom<T>(key: string, schema: z.ZodType<T>, fallback: T): WritableAtom<T> {
  const store = atom<T>(read(key, schema, fallback))
  store.listen((value) => {
    storage.set(key, JSON.stringify(value))
  })
  return store
}
