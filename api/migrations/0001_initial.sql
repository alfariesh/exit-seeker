-- Initial schema, ARCHITECTURE.md §4.2. Timestamps are Unix seconds.
CREATE TABLE wallets (
  address TEXT PRIMARY KEY, skr_name TEXT, sgt_mint TEXT UNIQUE, slot_limit INTEGER NOT NULL DEFAULT 3,
  created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL
);
CREATE TABLE nonces ( nonce TEXT PRIMARY KEY, expires_at INTEGER NOT NULL, used_at INTEGER );
CREATE TABLE devices (
  id TEXT PRIMARY KEY, wallet_address TEXT NOT NULL REFERENCES wallets(address) ON DELETE CASCADE,
  fcm_token TEXT NOT NULL UNIQUE, model TEXT, app_version TEXT, created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL
);
CREATE TABLE alarm_rules (
  id TEXT PRIMARY KEY, wallet_address TEXT NOT NULL REFERENCES wallets(address) ON DELETE CASCADE,
  mint TEXT NOT NULL, symbol TEXT NOT NULL, type TEXT NOT NULL, threshold_pct REAL NOT NULL, window_min INTEGER NOT NULL,
  level TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1, snoozed_until INTEGER, last_fired_at INTEGER,
  balance TEXT,
  created_at INTEGER NOT NULL, UNIQUE (wallet_address, mint, type)
);
CREATE TABLE pool_state (
  pool_address TEXT PRIMARY KEY, mint TEXT NOT NULL, dex TEXT NOT NULL,
  minute_json TEXT NOT NULL DEFAULT '[]',
  hourly_json TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);
CREATE TABLE alarm_events (
  id TEXT PRIMARY KEY, rule_id TEXT NOT NULL, wallet_address TEXT NOT NULL, mint TEXT NOT NULL, symbol TEXT NOT NULL,
  headline TEXT NOT NULL, speech TEXT NOT NULL, detail_json TEXT NOT NULL, fired_at INTEGER NOT NULL, delivered INTEGER NOT NULL DEFAULT 0,
  level TEXT NOT NULL, simulated INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE token_meta ( mint TEXT PRIMARY KEY, symbol TEXT, name TEXT, decimals INTEGER, icon_url TEXT, updated_at INTEGER NOT NULL );
CREATE TABLE cache ( key TEXT PRIMARY KEY, value TEXT NOT NULL, expires_at INTEGER NOT NULL );
CREATE TABLE usage_daily ( day TEXT PRIMARY KEY, coingecko_calls INTEGER NOT NULL DEFAULT 0 );
CREATE INDEX idx_rules_enabled ON alarm_rules (enabled, mint);
CREATE INDEX idx_events_wallet ON alarm_events (wallet_address, fired_at DESC);
