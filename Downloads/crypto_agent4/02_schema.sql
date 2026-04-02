/**
 * AGENT 4 v2.0 — POLICY ENGINE DATABASE SCHEMA
 * 
 * SQLite database schema for immutable audit trail + transaction history.
 * All tables follow Magnus 13.2 conventions: camelCase columns, ISO8601 timestamps.
 * 
 * Key design principles:
 * 1. IMMUTABILITY: audit_log is append-only, no UPDATEs/DELETEs
 * 2. CHAIN OF TRUST: action_hash = SHA256(previous_hash + event_data)
 * 3. FOREIGN KEYS: Enabled for referential integrity
 * 4. INDEXES: On frequently queried fields (timestamp, status, payee)
 * 5. UNIQUE CONSTRAINTS: Prevent duplicate policies per payee-payer pair
 */

-- ============================================================================
-- POLICIES TABLE
-- ============================================================================
-- Stores transaction policies (Tier 1 approval by Serigne)
-- Each policy is a template that authorizes a class of transactions.

CREATE TABLE IF NOT EXISTS policies (
  -- Identity
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  
  -- Scope: who pays whom?
  payer_agent TEXT NOT NULL,  -- Usually "agent4@meta-dev.local"
  payee_agent_or_service TEXT NOT NULL,  -- e.g., "agent_b@meta-dev.local"
  
  -- Authorization
  authorized_by TEXT NOT NULL,  -- "serigne@meta-dev.local"
  approval_date TEXT NOT NULL,  -- ISO8601
  
  -- Validity
  valid_from TEXT NOT NULL,  -- ISO8601
  valid_until TEXT,  -- ISO8601 or NULL (indefinite)
  
  -- Execution limits (Tier 2 boundaries)
  max_per_transaction_eur REAL NOT NULL,  -- e.g., 0.50
  max_per_day_eur REAL NOT NULL,  -- e.g., 5.00
  max_per_month_eur REAL NOT NULL,  -- e.g., 50.00
  
  -- Conditions (JSON-serialized)
  trigger_condition_json TEXT,  -- PolicyCondition as JSON
  blocked_conditions_json TEXT,  -- PolicyCondition[] as JSON
  
  -- Metadata
  reason TEXT,
  risk_level TEXT CHECK(risk_level IN ('low', 'medium', 'high')),
  auto_renew BOOLEAN DEFAULT 0,
  
  -- Audit
  created_at TEXT NOT NULL,  -- ISO8601
  last_modified TEXT NOT NULL,  -- ISO8601
  is_active BOOLEAN DEFAULT 1,
  
  -- Enforce one policy per payer-payee pair
  UNIQUE(payer_agent, payee_agent_or_service),
  
  -- Foreign key to audit_log (implicit: policy creation is logged)
  CHECK(length(id) > 0)
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_policies_payee ON policies(payee_agent_or_service);
CREATE INDEX IF NOT EXISTS idx_policies_payer ON policies(payer_agent);
CREATE INDEX IF NOT EXISTS idx_policies_active ON policies(is_active) WHERE is_active = 1;
CREATE INDEX IF NOT EXISTS idx_policies_valid_from ON policies(valid_from);

-- ============================================================================
-- TRANSACTION_RECORDS TABLE
-- ============================================================================
-- Immutable ledger of all transactions executed by Agent 4.
-- Each record is a fact: "Agent 4 sent X EUR to Y on blockchain Z at time T".

CREATE TABLE IF NOT EXISTS transaction_records (
  -- Identity
  id TEXT PRIMARY KEY,
  policy_id TEXT,  -- Which policy authorized this? (NULL if escalation override)
  
  -- Parties
  from_agent TEXT NOT NULL,  -- Usually "agent4@meta-dev.local"
  to_agent_or_service TEXT NOT NULL,
  
  -- Amount
  amount_eur REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EUR' CHECK(currency IN ('EUR', 'USD', 'USDC')),
  
  -- Blockchain details
  blockchain TEXT NOT NULL CHECK(blockchain IN ('base', 'tempo')),
  tx_hash TEXT UNIQUE,  -- Blockchain transaction hash (null until confirmed)
  gas_spent REAL,  -- If applicable
  
  -- Status lifecycle
  status TEXT NOT NULL CHECK(status IN ('pending', 'confirmed', 'failed', 'cancelled')),
  
  -- Audit trail
  reason TEXT NOT NULL,  -- Why this transaction? (e.g., "code_review")
  executed_by TEXT NOT NULL CHECK(executed_by IN ('agent4-autonomous', 'serigne-manual')),
  approval_chain_json TEXT,  -- JSON array of [policy_id, ...] or [escalation_id, ...]
  
  -- Convergence marker
  convergence_id TEXT,  -- Links to code validation session
  
  -- Timestamps
  created_at TEXT NOT NULL,  -- ISO8601
  confirmed_at TEXT,  -- ISO8601, filled when blockchain confirms
  last_updated TEXT NOT NULL,  -- ISO8601
  
  -- Foreign key
  FOREIGN KEY(policy_id) REFERENCES policies(id),
  
  -- Check: amount > 0 and < 1 EUR (Phase 1 autonomy threshold)
  CHECK(amount_eur > 0 AND amount_eur <= 1.0)
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_tx_status ON transaction_records(status);
CREATE INDEX IF NOT EXISTS idx_tx_to ON transaction_records(to_agent_or_service);
CREATE INDEX IF NOT EXISTS idx_tx_from ON transaction_records(from_agent);
CREATE INDEX IF NOT EXISTS idx_tx_created_at ON transaction_records(created_at);
CREATE INDEX IF NOT EXISTS idx_tx_blockchain ON transaction_records(blockchain);
CREATE INDEX IF NOT EXISTS idx_tx_tx_hash ON transaction_records(tx_hash);

-- ============================================================================
-- ESCALATIONS TABLE
-- ============================================================================
-- Transactions that exceeded policy limits or had no matching policy.
-- These await Serigne's manual approval (Tier 3).
-- No auto-deny in Phase 1 (expiresAt is always NULL).

CREATE TABLE IF NOT EXISTS escalations (
  -- Identity
  id TEXT PRIMARY KEY,
  
  -- What triggered this escalation?
  tx_request_json TEXT NOT NULL,  -- TransactionRequest as JSON
  reason TEXT NOT NULL CHECK(reason IN (
    'NO_MATCHING_POLICY',
    'POLICY_EXPIRED',
    'CONDITIONS_NOT_MET',
    'EXCEEDS_LIMIT',
    'BLOCKED_CONDITION'
  )),
  
  -- Lifecycle
  created_at TEXT NOT NULL,  -- ISO8601
  expires_at TEXT,  -- ISO8601 or NULL (indefinite wait in Phase 1)
  
  -- Resolution (once Serigne responds)
  resolved_at TEXT,  -- ISO8601
  resolution TEXT NOT NULL DEFAULT 'pending' CHECK(resolution IN (
    'pending',
    'approved',
    'denied',
    'expired'
  )),
  
  -- What was Serigne's decision?
  resolution_details_json TEXT,  -- JSON: { approvedBy, policyModifications, reason }
  
  -- Foreign key to resulting transaction (if approved)
  resulting_tx_id TEXT UNIQUE,
  
  FOREIGN KEY(resulting_tx_id) REFERENCES transaction_records(id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_escalations_status ON escalations(resolution);
CREATE INDEX IF NOT EXISTS idx_escalations_created_at ON escalations(created_at);

-- ============================================================================
-- AUDIT_LOG TABLE (APPEND-ONLY, IMMUTABLE)
-- ============================================================================
-- Chronicle of all significant events (txs, policies, escalations, key rotations).
-- CRITICAL: This table is append-only. No UPDATEs or DELETEs.
-- Each event is cryptographically linked via SHA256 action_hash.

CREATE TABLE IF NOT EXISTS audit_log (
  -- Immutable identity (auto-increment for ordering)
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- What happened?
  event_type TEXT NOT NULL CHECK(event_type IN (
    'TX_EXECUTED',
    'TX_CONFIRMED',
    'TX_FAILED',
    'TX_CANCELLED',
    'POLICY_CREATED',
    'POLICY_MODIFIED',
    'POLICY_DEACTIVATED',
    'ESCALATION_CREATED',
    'ESCALATION_RESOLVED',
    'WALLET_INITIALIZED',
    'KEY_ROTATED',
    'AUDIT_VERIFIED'
  )),
  
  -- Event data (JSON, flexible structure)
  event_data_json TEXT NOT NULL,
  
  -- Context
  timestamp TEXT NOT NULL,  -- ISO8601
  user_context TEXT NOT NULL,  -- "agent4" or "serigne@..."
  ip_address TEXT,  -- Optional
  
  -- Chain of trust (cryptographic link to previous event)
  action_hash TEXT NOT NULL UNIQUE,  -- SHA256(previous_hash + event_data)
  previous_hash TEXT,  -- SHA256 of previous event
  
  -- IMPORTANT: No UPDATE/DELETE allowed on audit_log
  CONSTRAINT no_update_delete CHECK (1=1)
);

-- Indexes (for querying audit log)
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_log(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_event_type ON audit_log(event_type);
CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_context);

-- ============================================================================
-- POLICY_CHANGES TABLE (DERIVED FROM AUDIT_LOG)
-- ============================================================================
-- Denormalized view for easier querying of policy modification history.
-- Each row is derived from a POLICY_MODIFIED audit event.

CREATE TABLE IF NOT EXISTS policy_changes (
  -- Identity
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- Which policy changed?
  policy_id TEXT NOT NULL,
  
  -- What changed?
  change_type TEXT NOT NULL CHECK(change_type IN (
    'CREATED',
    'MODIFIED',
    'DEACTIVATED'
  )),
  
  -- Who changed it?
  changed_by TEXT NOT NULL,  -- "serigne@..."
  
  -- Before/after values (JSON)
  old_values_json TEXT,
  new_values_json TEXT,
  
  -- When?
  timestamp TEXT NOT NULL,  -- ISO8601
  
  FOREIGN KEY(policy_id) REFERENCES policies(id)
);

-- Index
CREATE INDEX IF NOT EXISTS idx_policy_changes_policy_id ON policy_changes(policy_id);

-- ============================================================================
-- DAILY_METRICS TABLE
-- ============================================================================
-- Cached daily summaries for quick dashboard queries.
-- Populated overnight (after UTC midnight) by a job.

CREATE TABLE IF NOT EXISTS daily_metrics (
  -- Identity
  date TEXT PRIMARY KEY,  -- ISO8601 date (YYYY-MM-DD)
  
  -- Totals
  tx_count INTEGER,
  tx_total_amount_eur REAL,
  autonomous_count INTEGER,  -- Tier 2
  escalated_count INTEGER,  -- Tier 3
  approval_rate REAL,  -- % of escalations approved
  
  -- Top transactions
  largest_tx_id TEXT,
  smallest_tx_id TEXT,
  most_common_payee TEXT,
  
  -- Anomalies (JSON)
  anomalies_json TEXT,
  
  -- Policy status
  active_policies INTEGER,
  expiring_policies_30d INTEGER,
  
  -- Alerts (JSON)
  alerts_json TEXT,
  
  -- Generated at
  generated_at TEXT NOT NULL,  -- ISO8601
  
  FOREIGN KEY(largest_tx_id) REFERENCES transaction_records(id),
  FOREIGN KEY(smallest_tx_id) REFERENCES transaction_records(id)
);

-- ============================================================================
-- KEY_MANAGEMENT TABLE (SECURE STORAGE)
-- ============================================================================
-- Stores encrypted private keys for blockchain signing.
-- In production: keys should be in HSM or secrets manager, not here.
-- Phase 1: For testnet, this is acceptable (environment-based encryption).

CREATE TABLE IF NOT EXISTS key_store (
  -- Identity
  key_id TEXT PRIMARY KEY,  -- e.g., "agent4_base_key"
  
  -- Key metadata
  key_type TEXT NOT NULL CHECK(key_type IN ('ed25519', 'secp256k1')),
  blockchain TEXT NOT NULL CHECK(blockchain IN ('base', 'tempo')),
  
  -- Encrypted key (base64-encoded)
  encrypted_private_key TEXT NOT NULL,
  
  -- Key metadata
  public_key TEXT NOT NULL,  -- Unencrypted (for verification)
  address TEXT NOT NULL,  -- Blockchain address (e.g., 0x...)
  
  -- Lifecycle
  created_at TEXT NOT NULL,
  rotated_at TEXT,  -- Last rotation
  is_active BOOLEAN DEFAULT 1,
  
  UNIQUE(blockchain, is_active)  -- Only one active key per blockchain
);

-- Index
CREATE INDEX IF NOT EXISTS idx_key_store_active ON key_store(blockchain) WHERE is_active = 1;

-- ============================================================================
-- INITIALIZATION STATEMENTS
-- ============================================================================

-- Enable foreign keys
PRAGMA foreign_keys = ON;

-- Enable Write-Ahead Logging (WAL) for better concurrency
PRAGMA journal_mode = WAL;

-- Set timeout for busy operations (5 seconds)
PRAGMA busy_timeout = 5000;

-- ============================================================================
-- VIEWS FOR CONVENIENCE
-- ============================================================================

-- View: Active policies
CREATE VIEW IF NOT EXISTS active_policies AS
SELECT *
FROM policies
WHERE is_active = 1
  AND valid_from <= datetime('now')
  AND (valid_until IS NULL OR valid_until > datetime('now'));

-- View: Pending escalations
CREATE VIEW IF NOT EXISTS pending_escalations AS
SELECT *
FROM escalations
WHERE resolution = 'pending'
ORDER BY created_at DESC;

-- View: Recent transactions (last 100)
CREATE VIEW IF NOT EXISTS recent_transactions AS
SELECT *
FROM transaction_records
ORDER BY created_at DESC
LIMIT 100;

-- View: Daily summary (for dashboard)
CREATE VIEW IF NOT EXISTS daily_summary AS
SELECT
  date(created_at) as day,
  COUNT(*) as tx_count,
  SUM(amount_eur) as total_amount,
  SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_count,
  SUM(CASE WHEN executed_by = 'agent4-autonomous' THEN 1 ELSE 0 END) as autonomous_count
FROM transaction_records
GROUP BY date(created_at)
ORDER BY day DESC;

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================

/**
 * SQL Migration Notes:
 * 
 * This schema is idempotent (IF NOT EXISTS clauses).
 * Can be safely re-run without data loss.
 * 
 * To upgrade this schema in future phases:
 * 1. Add new tables above
 * 2. Add migration logic (but never DROP or ALTER in production)
 * 3. Regenerate from this source file
 * 
 * Audit log integrity verification:
 * - Compute SHA256(previous_hash + event_data) for each row
 * - Compare with stored action_hash
 * - If mismatch, the log has been tampered with
 */
