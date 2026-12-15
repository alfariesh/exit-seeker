import { useMutation } from '@tanstack/react-query'
import { type SignInPayload, useMobileWallet } from '@wallet-ui/react-native-kit'
import { AppState } from 'react-native'

import { apiClient } from '@/lib/api/client'
import type { SessionResponse } from '@/lib/api/contract'
import { waitForForeground } from '@/lib/foreground'
import { queryClient } from '@/lib/query-client'
import { queryKeys } from '@/lib/query-keys'
import { saveSession } from '@/lib/session'
import { setViewMode } from '@/lib/view-mode'
import {
  isExpiredNonce,
  NO_SIGN_IN_RESULT,
  toVerifyRequest,
  toWalletAuthorization,
  type WalletSignInResult,
} from '../util/sign-in-request'

/**
 * Sign in with Solana (ARCHITECTURE.md §5): the server issues the payload, the wallet signs it, the server checks
 * the signature and returns a session. The session goes to secure storage and the app enters owner mode on the
 * address the wallet signed with — that is the one the session proves.
 */
export function useSignIn() {
  const { chain, connectAnd, identity, store } = useMobileWallet()

  // A fresh authorization on purpose, without the cached auth token: with one, Phantom treats the request as a
  // silent re-authorization and returns without asking the user to sign (D-035). wallet-ui's `signIn` always sends
  // the token, so this goes through `connectAnd` and keeps wallet-ui's store up to date by hand.
  async function walletSignIn(payload: SignInPayload): Promise<WalletSignInResult> {
    let signed: WalletSignInResult | undefined
    await connectAnd(async (wallet) => {
      const result = await wallet.authorize({ chain, identity, sign_in_payload: payload })
      if (!result.sign_in_result) throw new Error(NO_SIGN_IN_RESULT)
      await store.persist(toWalletAuthorization(result, result.sign_in_result.address))
      signed = result.sign_in_result
    })
    if (!signed) throw new Error(NO_SIGN_IN_RESULT)
    return signed
  }

  async function attempt(): Promise<SessionResponse> {
    const { payload } = await apiClient.createSiwsNonce()
    const signed = await walletSignIn(payload)
    await waitForForeground(AppState)
    return apiClient.verifySiws(toVerifyRequest(signed, payload.nonce))
  }

  return useMutation({
    mutationFn: async () => {
      let session: SessionResponse
      try {
        session = await attempt()
      } catch (error) {
        // The request sat in the wallet past the nonce's lifetime: ask once more without an error in between.
        if (!isExpiredNonce(error)) throw error
        session = await attempt()
      }
      const address = session.wallet.address
      await saveSession({ token: session.token, expiresAt: session.expiresAt, address })
      queryClient.setQueryData(queryKeys.me(address), session.wallet)
      setViewMode({ kind: 'owner', address })
    },
  })
}
