/**
 * AGENT 4 v2.0 — POLICY ENGINE TYPES
 *
 * Core TypeScript interfaces for Policy Engine architecture.
 * No external dependencies — pure type definitions.
 *
 * Magnus 13.2 Framework: Intent Preservation + Scope Validation + Audit Trail
 */

// ============================================================================
// POLICY DEFINITIONS & CONDITIONS
// ============================================================================

/**
 * Simple policy condition (single field check)
 */
export interface SimplePolicyCondition {
  type: 'simple';
  field: string; // e.g., "agent_b.status", "time.hour", "day.name"
  operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'in' | 'regex' | 'startsWith' | 'endsWith';
  value: string | number | string[]; // single value or array for 'in'
}

/**
 * Composite policy condition (AND/OR of multiple conditions)
 */
export interface CompositePolicyCondition {
  type: 'composite';
  operator: 'AND' | 'OR';
  conditions: PolicyCondition[];
}

/**
 * Union of simple and composite conditions
 */
export type PolicyCondition = SimplePolicyCondition | CompositePolicyCondition;

/**
 * Main Policy definition — Tier 1 (Serigne-approved rules)
 *
 * A policy is a template that governs autonomous transaction execution.
 * Once approved, it enables Tier 2 autonomy for matching transactions.
 */
export interface TransactionPolicy {
  // Identity
  id: string; // e.g., "POL_PAY_AGENT_B_CODE_REVIEW"
  name: string; // Human-readable name

  // Scope: who pays whom?
  payer: string; // e.g., "agent4@meta-dev.local" (always Agent 4 in Phase 1)
  payee: string; // e.g., "agent_b@meta-dev.local" OR "stripe_api_service"

  // Authorization: when was this approved?
  authorizedBy: string; // e.g., "serigne@meta-dev.local"
  approvalDate: string; // ISO8601

  // Validity period
  validFrom: string; // ISO8601
  validUntil: string | null; // ISO8601 or null (indefinite)

  // Execution constraints (Tier 2 boundary)
  maxPerTransaction: number; // Max €/tx (e.g., 0.50)
  maxPerDay: number; // Max €/day (e.g., 5.00)
  maxPerMonth: number; // Max €/month (e.g., 50.00)

  // Conditions (optional execution gates)
  triggerCondition?: PolicyCondition; // Must be true to execute
  blockedConditions?: PolicyCondition[]; // Any of these true = block execution

  // Metadata
  reason: string; // Why does this policy exist?
  riskLevel: 'low' | 'medium' | 'high';
  autoRenew: boolean; // Auto-renew validUntil?

  // Audit
  createdAt: string; // ISO8601
  lastModified: string; // ISO8601
  isActive: boolean;
}

/**
 * One-time override policy — created when escalation is approved
 */
export interface OneTimeOverridePolicy extends TransactionPolicy {
  createdFrom: string; // Original escalation ID
  approvedBy: string; // Serigne's signature
  expiresAfter: string; // ISO8601 — one-time use only
}

// ============================================================================
// TRANSACTION RECORDS & EXECUTION
// ============================================================================

/**
 * Transaction request — Agent 4 wants to send value
 */
export interface TransactionRequest {
  // Identity (auto-generated)
  id?: string; // TxID, e.g., "TX_20260331_001"

  // Parties
  from: string; // Sender (usually "agent4")
  to: string; // Recipient (payee)

  // Amount & currency
  amount: number; // In EUR (e.g., 0.15)
  currency: 'EUR' | 'USD' | 'USDC'; // EUR preferred for Phase 1

  // Intent
  reason: string; // Why this payment? (e.g., "code_review", "testing_fee")

  // Routing (optional, executor may choose)
  preferredBlockchain?: 'base' | 'tempo';

  // Metadata
  timestamp?: string; // ISO8601, filled by executor
  referenceId?: string; // Optional external reference
}

/**
 * Recorded transaction (what actually happened)
 *
 * Once a transaction is executed, it's recorded immutably in the database.
 * This record is the source of truth for what Agent 4 did.
 */
export interface TransactionRecord {
  // Identity
  id: string; // Unique tx ID
  policyId: string | null; // Which policy authorized this? (null if escalation override)

  // Parties & amount
  from: string;
  to: string;
  amount: number;
  currency: 'EUR' | 'USD' | 'USDC';

  // Blockchain details
  blockchain: 'base' | 'tempo';
  txHash: string | null; // Blockchain hash (null until confirmed)
  gasSpent?: number; // If applicable

  // Status lifecycle
  status: 'pending' | 'confirmed' | 'failed' | 'cancelled';

  // Audit trail
  reason: string; // Why this transaction occurred
  executedBy: 'agent4-autonomous' | 'serigne-manual'; // Who authorized?
  approvalChain: string[]; // ["POL_PAY_AGENT_B", ...] or ["ESC_001_APPROVED"]

  // Convergence marker (optional, links to code generation)
  convergenceId?: string; // Links to code validation session

  // Timestamps
  createdAt: string; // ISO8601
  confirmedAt?: string; // ISO8601, filled when blockchain confirms
  lastUpdated: string; // ISO8601
}

// ============================================================================
// ESCALATIONS (Tier 3 — Manual Override)
// ============================================================================

/**
 * Escalation request — transaction needs Serigne approval
 *
 * Created when a transaction doesn't match any policy or violates limits.
 * Serigne can approve, deny, or modify the policy (no auto-deny in Phase 1).
 */
export interface EscalationRequest {
  // Identity
  id: string; // e.g., "ESC_20260331_001"

  // What triggered escalation?
  txRequest: TransactionRequest;
  reason:
    | 'NO_MATCHING_POLICY'
    | 'POLICY_EXPIRED'
    | 'CONDITIONS_NOT_MET'
    | 'EXCEEDS_LIMIT'
    | 'BLOCKED_CONDITION';

  // Lifecycle
  createdAt: string; // ISO8601
  expiresAt: string | null; // null = indefinite wait (Serigne decision)
  resolvedAt?: string; // ISO8601, when Serigne responded

  // Resolution (once Serigne responds)
  resolution: 'pending' | 'approved' | 'denied' | 'expired';
  resolutionDetails?: {
    approvedBy?: string; // Serigne's ID
    policyModifications?: Partial<TransactionPolicy>; // If he wants to change policy
    reason?: string; // Explanation
  };
}

/**
 * Escalation response — Serigne's decision
 */
export interface EscalationResponse {
  escalationId: string;
  action: 'approve' | 'deny' | 'modify-policy' | 'timeout';
  approvedBy: string; // Serigne ID
  policyModifications?: Partial<TransactionPolicy>; // If modifying policy
  reason?: string;
  timestamp: string; // ISO8601
}

// ============================================================================
// WALLET & BLOCKCHAIN ADAPTERS
// ============================================================================

/**
 * Generic wallet adapter interface
 *
 * Each blockchain protocol (x402, Tempo, Arc) implements this.
 * Allows pluggable backends without changing core logic.
 */
export interface WalletAdapter {
  // Identification
  name: string; // e.g., "coinbase-x402", "stripe-tempo"
  blockchain: string; // e.g., "base", "tempo"

  // Connection
  initialize(): Promise<void>; // Connect to blockchain
  disconnect(): Promise<void>;
  isConnected(): boolean;

  // Account management
  getBalance(address: string): Promise<number>; // Return in EUR
  getAddress(): string; // Return Agent4's address on this blockchain

  // Transaction signing & submission
  signTransaction(tx: TransactionRequest, recipient: string): Promise<SignedTransaction>;
  submitTransaction(signed: SignedTransaction): Promise<SubmittedTransaction>;

  // Status tracking
  getTransactionStatus(txHash: string): Promise<TransactionStatus>;
  pollForConfirmation(txHash: string, maxAttempts?: number, delayMs?: number): Promise<boolean>;

  // Gas/fee estimation
  estimateGasFee(amount: number): Promise<number>; // Return fee in EUR
}

/**
 * Signed transaction (ready to submit)
 */
export interface SignedTransaction {
  request: TransactionRequest;
  signature: string; // Hex-encoded signature
  nonce: number; // To prevent replay attacks
  gasLimit?: number;
  gasPrice?: number; // In native currency
  encodedTx: string; // Raw transaction bytes (hex)
}

/**
 * Submitted transaction (awaiting confirmation)
 */
export interface SubmittedTransaction {
  txHash: string; // Blockchain transaction hash
  timestamp: string; // ISO8601, when submitted
  blockNumber?: number; // Current block (updates as confirmations come in)
  status: 'pending' | 'confirmed' | 'failed';
  gasUsed?: number;
}

/**
 * Transaction status (polling response)
 */
export interface TransactionStatus {
  txHash: string;
  status: 'pending' | 'confirmed' | 'failed' | 'not_found';
  blockNumber?: number;
  confirmations?: number;
  gasUsed?: number;
}

/**
 * Secure wallet key storage interface
 * (In production: HSM or environment-based secrets)
 */
export interface KeyStore {
  initialize(): Promise<void>;
  storePrivateKey(keyId: string, privateKey: string): Promise<void>;
  retrievePrivateKey(keyId: string): Promise<string>;
  deletePrivateKey(keyId: string): Promise<void>;
  listKeys(): Promise<string[]>;
}

// ============================================================================
// AUDIT LOG & IMMUTABILITY
// ============================================================================

/**
 * Audit event — single immutable record
 *
 * All significant actions (tx execute, policy create, escalation resolve) are logged.
 * Events form a chain of trust via SHA256 hashing.
 */
export interface AuditEvent {
  // Identity
  id: number; // Auto-increment, primary order

  // What happened?
  eventType:
    | 'TX_EXECUTED'
    | 'TX_CONFIRMED'
    | 'TX_FAILED'
    | 'TX_CANCELLED'
    | 'POLICY_CREATED'
    | 'POLICY_MODIFIED'
    | 'POLICY_DEACTIVATED'
    | 'ESCALATION_CREATED'
    | 'ESCALATION_RESOLVED'
    | 'WALLET_INITIALIZED'
    | 'KEY_ROTATED'
    | 'AUDIT_VERIFIED';

  // Event data (depends on eventType)
  eventData: Record<string, any>; // Flexible JSON

  // Context
  timestamp: string; // ISO8601
  userContext: string; // "agent4" or "serigne@..." (who triggered?)
  ipAddress?: string; // Optional IP for logging

  // Chain of trust
  actionHash: string; // SHA256(previous_hash + JSON.stringify(this_event))
  previousHash: string; // SHA256 of previous event (for chain verification)
}

/**
 * Verification result (audit log integrity check)
 */
export interface AuditVerificationResult {
  isValid: boolean;
  lastVerifiedId: number;
  chainIntegrityError?: string; // If broken
  tamperedRecords?: number[]; // If any found
}

// ============================================================================
// POLICY VALIDATOR & EXECUTOR RESPONSES
// ============================================================================

/**
 * Validation result — can this transaction execute?
 */
export interface ValidationResult {
  valid: boolean;
  policy?: TransactionPolicy; // If found
  reason?: string; // If invalid, why?
  errors: ValidationError[];
  warnings: string[];
}

/**
 * Single validation error
 */
export interface ValidationError {
  type:
    | 'NO_MATCHING_POLICY'
    | 'POLICY_INACTIVE'
    | 'CONDITION_FAILED'
    | 'LIMIT_EXCEEDED'
    | 'BLOCKED_CONDITION'
    | 'TIME_RESTRICTION';
  message: string;
  details?: Record<string, any>;
}

/**
 * Execution result — what happened when we tried?
 */
export interface ExecutionResult {
  success: boolean;
  txRecord?: TransactionRecord; // If executed
  escalation?: EscalationRequest; // If escalated
  error?: string; // If failed
  errorDetails?: Record<string, any>;
  latencyMs: number; // How long did it take?
}

// ============================================================================
// DASHBOARD API REQUEST/RESPONSE TYPES
// ============================================================================

/**
 * Policy creation request (from dashboard)
 */
export interface CreatePolicyRequest {
  name: string;
  payee: string;
  maxPerTransaction: number;
  maxPerDay: number;
  maxPerMonth: number;
  reason: string;
  triggerCondition?: PolicyCondition;
  blockedConditions?: PolicyCondition[];
  autoRenew?: boolean;
  validUntil?: string; // ISO8601
}

/**
 * Daily metrics report
 */
export interface DailyReport {
  date: string; // ISO8601 (YYYY-MM-DD)

  // Totals
  txCount: number;
  txTotalAmount: number;
  autonomousCount: number; // Tier 2 (auto-executed)
  escalatedCount: number; // Tier 3 (awaiting approval)
  approvalRate: number; // % of escalations approved

  // Top transactions
  largestTx?: TransactionRecord;
  smallestTx?: TransactionRecord;
  mostCommonPayee?: string;

  // Anomalies
  unusualPatterns: Anomaly[];

  // Policy status
  activePolicies: number;
  expiringPolicies30d: number;

  // Alerts
  alerts: Alert[];
}

/**
 * Detected anomaly
 */
export interface Anomaly {
  type: 'HIGH_VOLUME' | 'FREQUENT_ESCALATIONS' | 'UNUSUAL_TIME' | 'REPEATED_FAILURES';
  severity: 'low' | 'medium' | 'high';
  message: string;
  data?: Record<string, any>;
}

/**
 * Alert to Serigne
 */
export interface Alert {
  id: string;
  type: 'ESCALATION' | 'THRESHOLD_WARNING' | 'POLICY_EXPIRING' | 'TX_FAILED' | 'AUDIT_ANOMALY';
  severity: 'info' | 'warning' | 'error';
  message: string;
  timestamp: string; // ISO8601
  actionRequired: boolean;
}

// ============================================================================
// CONFIGURATION & INITIALIZATION
// ============================================================================

/**
 * Policy Engine configuration
 */
export interface PolicyEngineConfig {
  // Database
  dbPath: string; // Path to SQLite file

  // Blockchain adapters
  coinbaseApiKey: string;
  stripeApiKey: string;

  // Security
  keyStoreType: 'env' | 'hsm' | 'filesystem'; // Where to store private keys
  keyStorePath?: string; // For filesystem

  // Blockchain RPC endpoints
  baseRpcUrl: string; // Coinbase Base
  tempoRpcUrl: string; // Stripe Tempo

  // Agent identity
  agentId: string; // "agent4@meta-dev.local"
  agentKeyId: string; // Private key ID in key store

  // Serigne identity verification
  seriGnePublicKey: string; // For validating his signatures

  // Defaults
  defaultCurrency: 'EUR' | 'USD' | 'USDC';
  gasMultiplier: number; // Safety margin on gas estimates (default 1.2)
}

// ============================================================================
// COMMON UTILITIES
// ============================================================================

/**
 * Pretty-printable monetary amount with currency
 */
export interface MoneyAmount {
  value: number;
  currency: 'EUR' | 'USD' | 'USDC';

  toString(): string; // "€0.15" or "$0.15"
  toFixed(decimals: number): string;
}

/**
 * Error wrapper (all errors inherit from this)
 */
export class PolicyEngineError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'PolicyEngineError';
  }
}

/**
 * Specific error types
 */
export class ValidationError extends PolicyEngineError {
  constructor(message: string, details?: Record<string, any>) {
    super('VALIDATION_ERROR', message, details);
    this.name = 'ValidationError';
  }
}

export class ExecutionError extends PolicyEngineError {
  constructor(message: string, details?: Record<string, any>) {
    super('EXECUTION_ERROR', message, details);
    this.name = 'ExecutionError';
  }
}

export class BlockchainError extends PolicyEngineError {
  constructor(message: string, details?: Record<string, any>) {
    super('BLOCKCHAIN_ERROR', message, details);
    this.name = 'BlockchainError';
  }
}

// ============================================================================
// EXPORTS
// ============================================================================
// All interfaces and types are already exported above via 'export interface/class'
