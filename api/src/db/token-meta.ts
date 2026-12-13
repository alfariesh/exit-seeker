// Token names and icons (token_meta). One bound parameter holds the whole mint list as JSON, because D1 caps
// bound parameters per statement.

export type TokenMetaRow = {
  mint: string
  symbol: string | null
  name: string | null
  decimals: number | null
  iconUrl: string | null
  updatedAt: number
}

type DbRow = {
  mint: string
  symbol: string | null
  name: string | null
  decimals: number | null
  icon_url: string | null
  updated_at: number
}

export async function readTokenMeta(db: D1Database, mints: string[]): Promise<Map<string, TokenMetaRow>> {
  const result = new Map<string, TokenMetaRow>()
  if (mints.length === 0) return result
  const { results } = await db
    .prepare(
      'SELECT mint, symbol, name, decimals, icon_url, updated_at FROM token_meta ' +
        'WHERE mint IN (SELECT value FROM json_each(?1))',
    )
    .bind(JSON.stringify(mints))
    .all<DbRow>()
  for (const row of results) {
    result.set(row.mint, {
      mint: row.mint,
      symbol: row.symbol,
      name: row.name,
      decimals: row.decimals,
      iconUrl: row.icon_url,
      updatedAt: row.updated_at,
    })
  }
  return result
}

export async function writeTokenMeta(db: D1Database, rows: TokenMetaRow[]): Promise<void> {
  if (rows.length === 0) return
  const statement = db.prepare(
    'INSERT INTO token_meta (mint, symbol, name, decimals, icon_url, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ' +
      'ON CONFLICT (mint) DO UPDATE SET symbol = excluded.symbol, name = excluded.name, ' +
      'decimals = excluded.decimals, icon_url = excluded.icon_url, updated_at = excluded.updated_at',
  )
  await db.batch(rows.map((r) => statement.bind(r.mint, r.symbol, r.name, r.decimals, r.iconUrl, r.updatedAt)))
}
