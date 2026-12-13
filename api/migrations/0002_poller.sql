-- Phase 4.3, the poller (ARCHITECTURE.md §4.2, §4.4; D-043).
-- An unconfirmed liquidity_drop candidate: the run time it was first seen. A smaller drop fires only when the next
-- run confirms it (DATA.md §5 "Confirm").
ALTER TABLE alarm_rules ADD COLUMN pending_since INTEGER;
-- The poller reads every watched pool of the armed tokens in one query.
CREATE INDEX idx_pool_state_mint ON pool_state (mint);
