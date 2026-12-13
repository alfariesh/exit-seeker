// A quick shape check for a pasted wallet address: base58 alphabet and the length of a 32-byte key. It does not
// prove the address exists — the backend validates it again before any upstream call (DATA.md §6).
const BASE58_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

export function looksLikeSolanaAddress(value: string): boolean {
  return BASE58_ADDRESS.test(value.trim())
}

/** `FzMb…XWPwo`: enough of both ends to recognise an address at a glance. */
export function shortAddress(address: string, edge = 4): string {
  return address.length > edge * 2 + 1 ? `${address.slice(0, edge)}…${address.slice(-edge)}` : address
}
