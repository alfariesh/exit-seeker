// Daily CoinGecko credit counter (DATA.md §5). `day` is the UTC date, YYYY-MM-DD.

export function utcDay(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10)
}

export async function readCoinGeckoCalls(db: D1Database, day: string): Promise<number> {
  const row = await db
    .prepare('SELECT coingecko_calls FROM usage_daily WHERE day = ?1')
    .bind(day)
    .first<{ coingecko_calls: number }>()
  return row?.coingecko_calls ?? 0
}

export async function addCoinGeckoCall(db: D1Database, day: string): Promise<void> {
  await db
    .prepare(
      'INSERT INTO usage_daily (day, coingecko_calls) VALUES (?1, 1) ' +
        'ON CONFLICT (day) DO UPDATE SET coingecko_calls = coingecko_calls + 1',
    )
    .bind(day)
    .run()
}
