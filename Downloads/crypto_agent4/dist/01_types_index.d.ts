/**
 * AGENT 4 v2.0 — POLICY ENGINE TYPES
 *
 * Core TypeScript interfaces for Policy Engine architecture.
 * No external dependencies — pure type definitions.
 *
 * Magnus 13.2 Framework: Intent Preservation + Scope Validation + Audit Trail
 */
/**
 * Simple policy condition (single field check)
 */
export interface SimplePolicyCondition {
  type: 'simple';
  field: string;
  operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'in' | 'regex' | 'startsWith' | 'endsWith';
  value: string | number | string[];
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
  id: string;
  name: string;
  payer: string;
  payee: string;
  authorizedBy: string;
  approvalDate: string;
  validFrom: string;
  validUntil: string | null;
  maxPerTransaction: number;
  maxPerDay: number;
  maxPerMonth: number;
  triggerCondition?: PolicyCondition;
  blockedConditions?: PolicyCondition[];
  reason: string;
  riskLevel: 'low' | 'medium' | 'high';
  autoRenew: boolean;
  createdAt: string;
  lastModified: string;
  isActive: boolean;
}
/**
 * One-time override policy — created when escalation is approved
 */
export interface OneTimeOverridePolicy extends TransactionPolicy {
  createdFrom: string;
  approvedBy: string;
  expiresAfter: string;
}
/**
 * Transaction request — Agent 4 wants to send value
 */
export interface TransactionRequest {
  id?: string;
  from: string;
  to: string;
  amount: number;
  currency: 'EUR' | 'USD' | 'USDC';
  reason: string;
  preferredBlockchain?: 'base' | 'tempo';
  timestamp?: string;
  referenceId?: string;
}
/**
 * Recorded transaction (what actually happened)
 *
 * Once a transaction is executed, it's recorded immutably in the database.
 * This record is the source of truth for what Agent 4 did.
 */
export interface TransactionRecord {
  id: string;
  policyId: string | null;
  from: string;
  to: string;
  amount: number;
  currency: 'EUR' | 'USD' | 'USDC';
  blockchain: 'base' | 'tempo';
  txHash: string | null;
  gasSpent?: number;
  status: 'pending' | 'confirmed' | 'failed' | 'cancelled';
  reason: string;
  executedBy: 'agent4-autonomous' | 'serigne-manual';
  approvalChain: string[];
  convergenceId?: string;
  createdAt: string;
  confirmedAt?: string;
  lastUpdated: string;
}
/**
 * Escalation request — transaction needs Serigne approval
 *
 * Created when a transaction doesn't match any policy or violates limits.
 * Serigne can approve, deny, or modify the policy (no auto-deny in Phase 1).
 */
export interface EscalationRequest {
  id: string;
  txRequest: TransactionRequest;
  reason:
    | 'NO_MATCHING_POLICY'
    | 'POLICY_EXPIRED'
    | 'CONDITIONS_NOT_MET'
    | 'EXCEEDS_LIMIT'
    | 'BLOCKED_CONDITION';
  createdAt: string;
  expiresAt: string | null;
  resolvedAt?: string;
  resolution: 'pending' | 'approved' | 'denied' | 'expired';
  resolutionDetails?: {
    approvedBy?: string;
    policyModifications?: Partial<TransactionPolicy>;
    reason?: string;
  };
}
/**
 * Escalation response — Serigne's decision
 */
export interface EscalationResponse {
  escalationId: string;
  action: 'approve' | 'deny' | 'modify-policy' | 'timeout';
  approvedBy: string;
  policyModifications?: Partial<TransactionPolicy>;
  reason?: string;
  timestamp: string;
}
/**
 * Generic wallet adapter interface
 *
 * Each blockchain protocol (x402, Tempo, Arc) implements this.
 * Allows pluggable backends without changing core logic.
 */
export interface WalletAdapter {
  name: string;
  blockchain: string;
  initialize(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  getBalance(address: string): Promise<number>;
  getAddress(): string;
  signTransaction(tx: TransactionRequest, recipient: string): Promise<SignedTransaction>;
  submitTransaction(signed: SignedTransaction): Promise<SubmittedTransaction>;
  getTransactionStatus(txHash: string): Promise<TransactionStatus>;
  pollForConfirmation(txHash: string, maxAttempts?: number, delayMs?: number): Promise<boolean>;
  estimateGasFee(amount: number): Promise<number>;
}
/**
 * Signed transaction (ready to submit)
 */
export interface SignedTransaction {
  request: TransactionRequest;
  signature: string;
  nonce: number;
  gasLimit?: number;
  gasPrice?: number;
  encodedTx: string;
}
/**
 * Submitted transaction (awaiting confirmation)
 */
export interface SubmittedTransaction {
  txHash: string;
  timestamp: string;
  blockNumber?: number;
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
/**
 * Audit event — single immutable record
 *
 * All significant actions (tx execute, policy create, escalation resolve) are logged.
 * Events form a chain of trust via SHA256 hashing.
 */
export interface AuditEvent {
  id: number;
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
  eventData: Record<string, any>;
  timestamp: string;
  userContext: string;
  ipAddress?: string;
  actionHash: string;
  previousHash: string;
}
/**
 * Verification result (audit log integrity check)
 */
export interface AuditVerificationResult {
  isValid: boolean;
  lastVerifiedId: number;
  chainIntegrityError?: string;
  tamperedRecords?: number[];
}
/**
 * Validation result — can this transaction execute?
 */
export interface ValidationResult {
  valid: boolean;
  policy?: TransactionPolicy;
  reason?: string;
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
  txRecord?: TransactionRecord;
  escalation?: EscalationRequest;
  error?: string;
  errorDetails?: Record<string, any>;
  latencyMs: number;
}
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
  validUntil?: string;
}
/**
 * Daily metrics report
 */
export interface DailyReport {
  date: string;
  txCount: number;
  txTotalAmount: number;
  autonomousCount: number;
  escalatedCount: number;
  approvalRate: number;
  largestTx?: TransactionRecord;
  smallestTx?: TransactionRecord;
  mostCommonPayee?: string;
  unusualPatterns: Anomaly[];
  activePolicies: number;
  expiringPolicies30d: number;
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
  timestamp: string;
  actionRequired: boolean;
}
/**
 * Policy Engine configuration
 */
export interface PolicyEngineConfig {
  dbPath: string;
  coinbaseApiKey: string;
  stripeApiKey: string;
  keyStoreType: 'env' | 'hsm' | 'filesystem';
  keyStorePath?: string;
  baseRpcUrl: string;
  tempoRpcUrl: string;
  agentId: string;
  agentKeyId: string;
  seriGnePublicKey: string;
  defaultCurrency: 'EUR' | 'USD' | 'USDC';
  gasMultiplier: number;
}
/**
 * Pretty-printable monetary amount with currency
 */
export interface MoneyAmount {
  value: number;
  currency: 'EUR' | 'USD' | 'USDC';
  toString(): string;
  toFixed(decimals: number): string;
}
/**
 * Error wrapper (all errors inherit from this)
 */
export declare class PolicyEngineError extends Error {
  code: string;
  details?: Record<string, any> | undefined;
  constructor(code: string, message: string, details?: Record<string, any> | undefined);
}
/**
 * Specific error types
 */
export declare class ValidationError extends PolicyEngineError {
  constructor(message: string, details?: Record<string, any>);
}
export declare class ExecutionError extends PolicyEngineError {
  constructor(message: string, details?: Record<string, any>);
}
export declare class BlockchainError extends PolicyEngineError {
  constructor(message: string, details?: Record<string, any>);
}
//# sourceMappingURL=01_types_index.d.ts.map
