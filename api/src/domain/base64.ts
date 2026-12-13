// Strict standard base64 (RFC 4648 §4, with padding) for wallet bytes sent by the app. Anything else is rejected
// rather than guessed at, so a signature is always checked over exactly the bytes the wallet returned.

const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/

export function decodeBase64(input: string): Uint8Array | null {
  if (!BASE64.test(input)) return null
  const binary = atob(input)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function encodeBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}
