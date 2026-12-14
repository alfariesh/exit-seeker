// Tunables in one place. Values come from DATA.md §2 and §5; changing a budget or limit needs a DECISIONS.md entry.

export const COINGECKO_BASE_URL = 'https://pro-api.coingecko.com/api/v3'

/** Shared token bucket for every CoinGecko caller in an isolate (the plan allows 500/min). */
export const COINGECKO_REQUESTS_PER_MINUTE = 300
/** A caller that would wait longer than this for a token gets a "busy" error instead. */
export const COINGECKO_MAX_QUEUE_WAIT_MS = 2_000
export const COINGECKO_TIMEOUT_MS = 10_000
/** Retries after the first attempt, only for 429, 5xx, timeouts and network failures. */
export const COINGECKO_MAX_RETRIES = 2
export const COINGECKO_BACKOFF_BASE_MS = 400

/** Daily share of the 500,000 monthly credits (DATA.md §5). */
export const DAILY_CREDIT_BUDGET = 16_000
/** Above this share of the daily budget the poller halves its pace. */
export const CREDIT_REDUCED_SHARE = 0.8
/** Above this share the proxy serves cache only. */
export const CREDIT_CACHE_ONLY_SHARE = 0.95

/** E1: holdings sorted by value, one page of the largest 100 (CoinGecko's page maximum). */
export const PORTFOLIO_MAX_HOLDINGS = 100
export const PORTFOLIO_FRESH_SECONDS = 60
/** How long a portfolio is kept to answer when CoinGecko is unavailable or the budget is spent. */
export const PORTFOLIO_STALE_KEEP_SECONDS = 24 * 60 * 60
/** Holdings read before a firing prove "this token was sold" only when they are this recent (ARCHITECTURE.md §4.2). */
export const HOLDINGS_PROOF_MAX_AGE_MS = 2 * 60 * 1000

/** E3 accepts up to 50 token addresses per call. */
export const TOKEN_META_BATCH = 50
/** Icons and names rarely change; a week keeps credits for live data. */
export const TOKEN_META_FRESH_SECONDS = 7 * 24 * 60 * 60

/** Token detail (DATA.md §2 TTLs). Level 1 works over the largest pools by reserve (DATA.md §3). */
export const LEVEL1_MAX_POOLS = 5
export const TOKEN_FRESH_SECONDS = 60
export const POOL_LIST_FRESH_SECONDS = 60
/** E6 for the app; the poller (4.3) reads pools uncached. */
export const POOL_STATE_FRESH_SECONDS = 30
export const SECURITY_FRESH_SECONDS = 10 * 60
export const HOLDERS_FRESH_SECONDS = 10 * 60
export const WALLET_PNL_FRESH_SECONDS = 5 * 60
/** How long token-detail answers are kept to stand in when CoinGecko fails (their true age is reported). */
export const TOKEN_DETAIL_KEEP_SECONDS = 6 * 60 * 60
/** E7 must be asked for exactly 40 rows (DATA.md §2). */
export const TOP_HOLDERS_COUNT = 40
/** E2 page size (its maximum). */
export const WALLET_PNL_PAGE_SIZE = 300
export const CHART_FRESH_SECONDS = 60
export const CHART_KEEP_SECONDS = 60 * 60

/** E12 usage check. */
export const USAGE_FRESH_SECONDS = 5 * 60

/** Best-effort per-IP limit for public read endpoints (ARCHITECTURE.md §4.3). */
export const PUBLIC_READS_PER_MINUTE = 60

/** Sign-In-With-Solana (ARCHITECTURE.md §5, DATA.md §6): a nonce is single-use and lives 10 minutes. */
export const SIWS_NONCE_TTL_SECONDS = 10 * 60
export const SIWS_STATEMENT = 'Sign in to Exit. This proves you own this wallet. It does not send a transaction.'
/** Wallet Standard chain id for mainnet, as wallet-ui names it. */
export const SIWS_CHAIN_ID = 'solana:mainnet'
export const SIWS_VERSION = '1'

/** Session JWT (HS256): 30 days. The secret must be at least this long (ARCHITECTURE.md §4.5: 32+ bytes). */
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60
export const SESSION_SECRET_MIN_LENGTH = 32
export const SESSION_AUDIENCE = 'exit-app'

/** Best-effort per-IP limit for the two sign-in routes; each nonce is a D1 write. */
export const AUTH_REQUESTS_PER_MINUTE = 20
/** Best-effort per-wallet limit for authenticated reads. */
export const AUTHED_READS_PER_MINUTE = 60

/** Alarm slots (PRODUCT.md §6.5): 3 for every wallet, 10 while it holds a Seeker Genesis Token (ARCHITECTURE.md §9). */
export const DEFAULT_SLOT_LIMIT = 3
export const SEEKER_SLOT_LIMIT = 10
/** The Seeker checks at sign-in are best effort: past this budget the sign-in goes on with the stored profile. */
export const SEEKER_CHECK_BUDGET_MS = 4_000
/** Best-effort per-IP limit for `.skr` name lookups; each one is an RPC read. */
export const NAME_LOOKUPS_PER_MINUTE = 30

/** RPC proxy (ARCHITECTURE.md §5): read methods the app needs, nothing else. */
export const RPC_ALLOWED_METHODS: ReadonlySet<string> = new Set([
  'getLatestBlockhash',
  'getSignatureStatuses',
  'getTokenAccountsByOwner',
  'getAccountInfo',
  'getMultipleAccounts',
  'getBalance',
])
export const RPC_REQUESTS_PER_MINUTE = 120
export const RPC_MAX_BATCH = 20
export const RPC_MAX_BODY_BYTES = 64 * 1024
/** Cap for every request body under /v1 (the RPC proxy's batch is the largest any route accepts). */
export const MAX_BODY_BYTES = RPC_MAX_BODY_BYTES
export const RPC_TIMEOUT_MS = 10_000

/** Exit swaps (ARCHITECTURE.md §6): Jupiter Swap API v2, called only from here (D-006). */
export const JUPITER_BASE_URL = 'https://api.jup.ag/swap/v2'
/** Keyless allows 0.5 requests a second (30 a minute) for /order; a free key allows 60 (D-036). */
export const JUPITER_ORDERS_PER_MINUTE_KEYLESS = 30
export const JUPITER_ORDERS_PER_MINUTE_KEYED = 60
/** A quote that would wait longer than this for the shared bucket gets a "busy" error instead. */
export const JUPITER_MAX_QUEUE_WAIT_MS = 2_000
export const JUPITER_ORDER_TIMEOUT_MS = 10_000
/** /execute waits for the transaction to land; past this the app is told "pending" and polls the status route. */
export const JUPITER_EXECUTE_TIMEOUT_MS = 45_000
/** DESIGN.md §6.5: a quote older than 20 seconds is refreshed before signing. */
export const EXIT_QUOTE_TTL_SECONDS = 20
/** Per-wallet limits for the exit routes (best effort, in-isolate). */
export const EXIT_QUOTES_PER_MINUTE = 20
export const EXIT_SUBMITS_PER_MINUTE = 10
export const EXIT_STATUS_PER_MINUTE = 60
/** A v0 transaction is at most 1232 bytes; its base64 is about 1644 characters. */
export const EXIT_MAX_TRANSACTION_BASE64 = 4096

/** The Android app wallets see as the caller (app.json `android.package`). */
export const ANDROID_PACKAGE = 'com.exitapp.mobile'
/**
 * SHA-256 of the certificate that signs the release APK (`CN=Exit, O=Exit`, Phase 6.1), as Digital Asset Links writes
 * it. A public value: wallets use it to check that the app calling them belongs to our identity origin (D-040). The
 * debug keystore's fingerprint was removed (D-055): that keystore ships with every Expo project, so anyone could
 * sign an APK with it.
 */
export const ANDROID_CERT_FINGERPRINTS = [
  '99:9D:D9:DA:72:DF:D6:17:72:35:D1:3A:CE:41:03:37:C6:FD:DC:5E:9F:25:7E:3E:8D:60:89:30:64:9D:12:8B',
]

/** Alarm rules (DATA.md §5, D-018): each armed token is watched through at most this many pools. */
export const POOLS_PER_ARMED_TOKEN = 2
export const MAX_WATCHED_POOLS = 150
/** Threshold range a rule accepts, in percent (PRODUCT.md §6.5). */
export const ALARM_THRESHOLD_MIN_PCT = 1
export const ALARM_THRESHOLD_MAX_PCT = 99
/** Best-effort per-wallet limit for rule and device changes. */
export const ALARM_WRITES_PER_MINUTE = 30
/** DATA.md §6: one test push a minute per wallet. */
export const ALARM_TESTS_PER_MINUTE = 1

/** Push devices per wallet; registering one more drops the one seen least recently. */
export const MAX_DEVICES_PER_WALLET = 5

/** FCM HTTP v1 (ARCHITECTURE.md §7). The project id is not secret and lives in wrangler.jsonc `vars`. */
export const FCM_SEND_URL = (projectId: string) =>
  `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
export const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging'
/** Google accepts assertions valid for at most an hour; the access token it returns also lives an hour. */
export const FCM_ASSERTION_TTL_SECONDS = 3600
/** An access token is renewed this long before Google says it expires. */
export const FCM_TOKEN_RENEW_MARGIN_SECONDS = 300
/** DATA.md §7: an alarm older than two minutes is no longer worth waking someone for. */
export const FCM_MESSAGE_TTL = '120s'
export const FCM_TIMEOUT_MS = 10_000
/** One retry for 429/5xx, after FCM's Retry-After when it is short, else this. */
export const FCM_RETRY_DELAY_MS = 1_000
export const FCM_MAX_RETRY_AFTER_MS = 5_000

/** Notification channels and category the app creates (ARCHITECTURE.md §7). */
export const PUSH_CHANNEL_ALARM = 'exit_alarm_v1'
export const PUSH_CHANNEL_PUSH = 'exit_push_v1'
export const PUSH_CATEGORY_ALARM = 'exit_alarm'

/** The poller (ARCHITECTURE.md §4.4, D-043). A token's pool list (E5) is refreshed at most this often. */
export const POLLER_POOL_LIST_SECONDS = 60 * 60
/** Pool lists refreshed per run at most, so a burst of new rules spreads its E5 credits over a few minutes. */
export const POLLER_MAX_LIST_REFRESHES = 10
/** POST /alarms/:id/snooze (DATA.md §6). */
export const ALARM_SNOOZE_SECONDS = 15 * 60
/** GET /alarms/history: the newest events (DATA.md §6). */
export const ALARM_HISTORY_LIMIT = 50
/** POST /admin/simulate: a few demonstrations a minute are plenty. */
export const ADMIN_SIMULATIONS_PER_MINUTE = 6
/** The simulation's default: a drain of 60 %, large enough to fire without a confirming sample. */
export const SIMULATION_DEFAULT_DROP_PCT = 60
