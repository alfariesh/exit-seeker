import { useMutation } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { apiClient } from '@/lib/api/client'
import type { SessionResponse } from '@/lib/api/contract'
import { queryClient } from '@/lib/query-client'
import { queryKeys } from '@/lib/query-keys'
import { saveSession } from '@/lib/session'
import { setViewMode } from '@/lib/view-mode'
import { isExpiredNonce, toVerifyRequest } from '../util/sign-in-request'

/**
 * Sign in with Solana (ARCHITECTURE.md §5): the server issues the payload, the wallet signs it, the server checks
 * the signature and returns a session. The session goes to secure storage and the app enters owner mode on the
 * address the wallet signed with — that is the one the session proves.
 */
export function useSignIn() {
  const { signIn } = useMobileWallet()

  async function attempt(): Promise<SessionResponse> {
    const { payload } = await apiClient.createSiwsNonce()
    const output = await signIn(payload)
    const result = {
      address: String(output.account.address),
      signedMessage: output.signedMessage,
      signature: output.signature,
    }
    return apiClient.verifySiws(toVerifyRequest(result, payload.nonce))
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
