// Token balances stay decimal strings at full precision (DATA.md §6). CoinGecko's `balance` can be null; then
// the amount is rebuilt from `balance_raw` (an integer string) and the token's decimals, without floats.

export function rawToDecimalString(raw: string, decimals: number): string | null {
  if (!/^\d+$/.test(raw) || !Number.isInteger(decimals) || decimals < 0) return null
  const digits = raw.replace(/^0+(?=\d)/, '')
  if (decimals === 0) return digits
  const padded = digits.padStart(decimals + 1, '0')
  const whole = padded.slice(0, padded.length - decimals)
  const fraction = padded.slice(padded.length - decimals).replace(/0+$/, '')
  return fraction === '' ? whole : `${whole}.${fraction}`
}
