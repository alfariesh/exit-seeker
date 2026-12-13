// Ed25519 signature check through the Workers WebCrypto API (no extra library).

export async function verifyEd25519(publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array) {
  if (publicKey.length !== 32 || signature.length !== 64) return false
  try {
    const key = await crypto.subtle.importKey('raw', publicKey, { name: 'Ed25519' }, false, ['verify'])
    return await crypto.subtle.verify({ name: 'Ed25519' }, key, signature, message)
  } catch {
    // A key that is not a valid curve point is a failed check, not a server error.
    return false
  }
}
