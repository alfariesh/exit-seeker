import * as SecureStore from 'expo-secure-store'
import { atom } from 'nanostores'
import { useStore } from '@nanostores/react'
import { z } from 'zod'

// The server session from Sign in with Solana (ARCHITECTURE.md §5). It lives in expo-secure-store (Android
// Keystore), never in MMKV, and is read once at start so the API client can attach it synchronously.
const SESSION_KEY = 'exit-session'

const sessionSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.string(),
  address: z.string(),
})
export type Session = z.infer<typeof sessionSchema>

function readStored(): Session | null {
  try {
    const raw = SecureStore.getItem(SESSION_KEY)
    if (raw === null) return null
    const parsed = sessionSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    // An unreadable entry (for example after the Keystore key was reset) is the same as no session.
    return null
  }
}

export const $session = atom<Session | null>(readStored())

export function useSession(): Session | null {
  return useStore($session)
}

export async function saveSession(session: Session) {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session))
  $session.set(session)
}

export async function clearSession() {
  $session.set(null)
  await SecureStore.deleteItemAsync(SESSION_KEY).catch(() => undefined)
}

/** The token to send, or nothing once it has expired by the phone's clock. */
export function currentSessionToken(now = Date.now()): string | undefined {
  const session = $session.get()
  if (!session) return undefined
  return isSessionExpired(session, now) ? undefined : session.token
}

export function isSessionExpired(session: Session, now = Date.now()): boolean {
  const expiresAt = Date.parse(session.expiresAt)
  return Number.isNaN(expiresAt) || expiresAt <= now
}
