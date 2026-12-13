import { TOKEN_META_FRESH_SECONDS } from '../config/constants'
import { readTokenMeta, writeTokenMeta, type TokenMetaRow } from '../db/token-meta'
import { metadataMint } from '../domain/known-mints'
import type { CoinGeckoClient } from './coingecko'

// Wallet balances (E1) carry no icon, so icons come from token_meta, filled from E3 for mints not seen in the
// last week (D-028). Icons are decoration: any failure here leaves the icon empty and never fails the response.

export async function resolveIcons(
  db: D1Database,
  coingecko: CoinGeckoClient,
  mints: string[],
  nowMs: number,
): Promise<Map<string, string | null>> {
  const icons = new Map<string, string | null>()
  if (mints.length === 0) return icons
  const nowSeconds = Math.floor(nowMs / 1000)
  const lookup = [...new Set(mints.map(metadataMint))]

  let known = new Map<string, TokenMetaRow>()
  try {
    known = await readTokenMeta(db, lookup)
    const missing = lookup.filter((mint) => {
      const row = known.get(mint)
      return !row || nowSeconds - row.updatedAt > TOKEN_META_FRESH_SECONDS
    })
    if (missing.length > 0) {
      const fetched = await coingecko.getTokenMetadata(missing)
      const byMint = new Map(fetched.map((t) => [t.mint, t]))
      // Mints CoinGecko does not know get an empty row too, so they are not asked for again for a week.
      const rows: TokenMetaRow[] = missing.map((mint) => {
        const t = byMint.get(mint)
        return {
          mint,
          symbol: t?.symbol ?? null,
          name: t?.name ?? null,
          decimals: t?.decimals ?? null,
          iconUrl: t?.iconUrl ?? null,
          updatedAt: nowSeconds,
        }
      })
      await writeTokenMeta(db, rows)
      for (const row of rows) known.set(row.mint, row)
    }
  } catch (err) {
    console.warn(
      JSON.stringify({ msg: 'token_icons_failed', message: err instanceof Error ? err.message : String(err) }),
    )
  }

  for (const mint of mints) icons.set(mint, known.get(metadataMint(mint))?.iconUrl ?? null)
  return icons
}
