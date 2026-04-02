#!/usr/bin/env bash
# ============================================================================
# AGENT 4 v2.0 — PHASE 1 CLAUDE CODE CLI LAUNCH PROMPT
# 
# Copie le contenu ci-dessous et colle-le directement dans Claude Code CLI
# ============================================================================

cat << 'CLAUDE_CODE_PROMPT'

🎼 AGENT 4 v2.0 — PHASE 1 GENERATION (ORCHESTRATED)

You are orchestrating the generation of Agent 4 v2.0 Policy Engine — Phase 1.
This is a production-grade system for autonomous micro-transactions (< 1€) with policy-driven execution.

FRAMEWORK: Magnus 13.2 Hermetic Edition
ARCHITECTURE: Three Tiers (Serigne policies → Agent4 autonomy → Escalation)
LANGUAGE: TypeScript 5.x (Node.js 20+)
DATABASE: SQLite (append-only audit log)
BLOCKCHAIN: Coinbase x402 (Base) + Stripe Tempo

═══════════════════════════════════════════════════════════════════════════

PHASE 1 DELIVERABLES (Foundation Already Complete):

✅ Foundation (complete):
  - 01_types_index.ts (TypeScript interfaces)
  - 02_schema.sql (SQLite schema)
  - 03_database.ts (Database class with CRUD + audit)

⏳ Core Logic (TO GENERATE IN ORDER):

  04. PolicyValidator (validator.ts)
      - Find policies by payee
      - Evaluate conditions (trigger + blocked)
      - Check amount limits (per-tx, daily, monthly)
      - Main entry point: validateAndExecute()

  05. TransactionExecutor (executor.ts)
      - Sign transactions with Agent4 key
      - Submit to blockchain (x402 or Tempo)
      - Poll for confirmation (6 blocks)
      - Record transaction in database

  06. EscalationQueue (escalation-queue.ts)
      - Create escalation (out-of-policy transactions)
      - Wait indefinitely for Serigne approval (no auto-deny)
      - Create one-time override policy
      - Timeout handling

  07. AuditLog (audit-log.ts)
      - Append immutable events
      - SHA256 chain-of-trust (previousHash + eventData)
      - Verify audit log integrity
      - Query by event type

  08. WalletManager (wallet-manager.ts)
      - Load private keys (env, filesystem, or HSM)
      - Sign transactions (Ed25519)
      - Get balance
      - Track nonces

  09. CoinbaseX402Adapter (integrations/coinbase-x402.ts)
      - Implement WalletAdapter interface
      - Submit to Base blockchain
      - Poll for 6 confirmations
      - Estimate gas fees

  10. StripeTempoAdapter (integrations/stripe-tempo.ts)
      - Implement WalletAdapter interface
      - Submit to Tempo blockchain
      - Fiat gateway (Mastercard, Visa)
      - Estimate transaction fees

  11. DashboardAPI (dashboard-api/routes/api.ts)
      - REST endpoints (Express.js)
      - GET /policies (list)
      - POST /policies (create)
      - GET /transactions (list recent)
      - GET /escalations (pending)
      - POST /escalations/:id/approve

═══════════════════════════════════════════════════════════════════════════

GENERATION INSTRUCTIONS:

For EACH module:

1. MODULE SPECIFICATION (Copy exact text below)
2. IMPLEMENTATION REQUIREMENTS (Non-negotiable)
3. OUTPUT: Single .ts file (production-ready)

════════════════════════════════════════════════════════════════════════════

MODULE 04: POLICY VALIDATOR

FILE: policy-engine/validator.ts

PURPOSE:
  Check policies, evaluate conditions, verify limits
  Tier 1 → Tier 2/3 routing

CLASS: PolicyValidator
  Constructor: (db: Database)
  
PUBLIC METHODS:
  • validateAndExecute(txRequest: TransactionRequest): Promise<ValidationResult>
  • validatePolicy(policy: TransactionPolicy): boolean
  
PRIVATE METHODS:
  • findPolicyForPayee(payee: string): Promise<TransactionPolicy | null>
  • isPolicyActive(policy: TransactionPolicy): boolean
  • evaluateConditions(trigger?, blocked[], txRequest): Promise<boolean>
  • evaluateCondition(condition, txRequest): Promise<boolean>
  • evaluateSimpleCondition(condition, txRequest): boolean
  • evaluateCompositeCondition(condition, txRequest): Promise<boolean>
  • checkAmountLimits(amount, policy): Promise<boolean>

DEPENDENCIES:
  import { Database } from './db/database';
  import type { TransactionPolicy, TransactionRequest, ValidationResult, ... } from './types';
  import { logger } from './logging';

REQUIREMENTS:
  ✓ Full error handling (try-catch, custom errors)
  ✓ Structured logging (logger.info, .warn, .error)
  ✓ JSDoc comments (all public methods)
  ✓ Type safety (strict TypeScript)
  ✓ All 7 Magnus safeguards embedded:
    - Intent Preservation: log policy.reason
    - Scope Validation: policy.payee == tx.to
    - Safety Checks: limits verified
    - Bias Detection: monitor payment patterns
    - Human Approval Gates: escalation queue
    - Rollback: transaction status can be cancelled
    - Audit Trail: all events logged
  ✓ Export default class (PolicyValidator)
  ✓ ~400 lines (no padding, concise)

EDGE CASES:
  - Policy not found → escalate
  - Policy expired → escalate
  - Condition evaluation fails → escalate
  - Insufficient daily/monthly budget → escalate
  - Nesting (composite conditions) → recursive evaluation

════════════════════════════════════════════════════════════════════════════

MODULE 05: TRANSACTION EXECUTOR

FILE: policy-engine/executor.ts

PURPOSE:
  Execute transactions: sign → submit → confirm → record
  Tier 2 autonomous execution

CLASS: TransactionExecutor
  Constructor: (db: Database, walletManager: WalletManager, x402: CoinbaseX402Adapter, tempo: StripeTempoAdapter)

PUBLIC METHODS:
  • executeTransaction(txRequest: TransactionRequest, policy: TransactionPolicy): Promise<ExecutionResult>

PRIVATE METHODS:
  • selectBlockchain(policy): 'base' | 'tempo'
  • pollForConfirmation(txHash, blockchain): Promise<boolean>
  • generateTxId(): string

DEPENDENCIES:
  import { Database } from './db/database';
  import { WalletManager } from './wallet-manager';
  import { CoinbaseX402Adapter } from './integrations/coinbase-x402';
  import { StripeTempoAdapter } from './integrations/stripe-tempo';
  import type { TransactionRequest, TransactionPolicy, ... } from './types';
  import { logger } from './logging';
  import * as crypto from 'crypto';

REQUIREMENTS:
  ✓ Full error handling (blockchain errors, signing errors)
  ✓ Structured logging (each step logged)
  ✓ Blockchain polling (up to 30 attempts, 2s delay)
  ✓ Transaction recording (pending → confirmed)
  ✓ Gas estimation (before submission)
  ✓ Nonce tracking (prevent replay attacks)
  ✓ Type safety (strict)
  ✓ ~450 lines

FLOW:
  1. Generate unique txId
  2. Select blockchain (base or tempo)
  3. Estimate gas fee
  4. Sign with Agent4 key
  5. Submit to blockchain
  6. Create transaction record (status: pending)
  7. Poll for confirmation (6 blocks)
  8. Update record (status: confirmed)
  9. Return ExecutionResult

EDGE CASES:
  - Blockchain submission fails → record failed status, escalate
  - Confirmation timeout → status remains pending
  - Insufficient gas → re-estimate and retry
  - Nonce collision → increment and retry

════════════════════════════════════════════════════════════════════════════

MODULE 06: ESCALATION QUEUE

FILE: policy-engine/escalation-queue.ts

PURPOSE:
  Handle out-of-policy transactions
  Indefinite timeout (Phase 1: no auto-deny)

CLASS: EscalationQueue
  Constructor: (db: Database)

PUBLIC METHODS:
  • create(txRequest: TransactionRequest, reason: string): Promise<EscalationRequest>
  • awaitResponse(escalationId: string, timeout?: null): Promise<EscalationResponse>
  • resolveEscalation(escalationId, decision, details): Promise<void>
  • createOneTimeOverride(txRequest, approvalDetails): Promise<TransactionPolicy>
  • getPendingEscalations(): Promise<EscalationRequest[]>

REQUIREMENTS:
  ✓ No auto-deny (timeout = null/indefinite)
  ✓ Long polling or event-based (your choice)
  ✓ One-time policy creation after approval
  ✓ Detailed logging
  ✓ Type safety
  ✓ ~300 lines

FLOW:
  1. Create escalation record
  2. Wait indefinitely for Serigne response
  3. Serigne approves/denies via dashboard
  4. If approved: create one-time override policy
  5. Executor retries transaction with new policy
  6. Mark escalation as resolved

════════════════════════════════════════════════════════════════════════════

MODULE 07: AUDIT LOG

FILE: policy-engine/audit-log.ts

PURPOSE:
  Immutable append-only event log
  Chain-of-trust via SHA256

CLASS: AuditLog
  Constructor: (db: Database)

PUBLIC METHODS:
  • append(event: AuditEventData): Promise<AuditEvent>
  • verify(): Promise<AuditVerificationResult>
  • getEventsByType(eventType): Promise<AuditEvent[]>
  • getEventRange(startId, endId): Promise<AuditEvent[]>
  • getLatestEvent(): Promise<AuditEvent | null>

REQUIREMENTS:
  ✓ SHA256 chain (previousHash + eventData)
  ✓ Immutability check (hash verification)
  ✓ Append-only enforcement
  ✓ Full logging
  ✓ Type safety
  ✓ ~250 lines

HASH CALCULATION:
  actionHash = SHA256(previousHash + JSON.stringify({
    eventType,
    eventData,
    timestamp,
    userContext
  }))

════════════════════════════════════════════════════════════════════════════

MODULE 08: WALLET MANAGER

FILE: policy-engine/wallet-manager.ts

PURPOSE:
  Secure key management, transaction signing

CLASS: WalletManager
  Constructor: (keyStore: KeyStore, blockchain: 'base' | 'tempo')

PUBLIC METHODS:
  • initialize(): Promise<void>
  • signTransaction(txRequest, recipient): Promise<SignedTransaction>
  • getBalance(): Promise<number>
  • getAddress(): string
  • getPublicKey(): string

REQUIREMENTS:
  ✓ Secure key storage (env, filesystem, or HSM)
  ✓ Ed25519 or Secp256k1 signing
  ✓ Nonce tracking (prevent replay)
  ✓ No logging of private keys (security!)
  ✓ ~350 lines

════════════════════════════════════════════════════════════════════════════

MODULE 09: COINBASE X402 ADAPTER

FILE: policy-engine/integrations/coinbase-x402.ts

PURPOSE:
  Base blockchain integration
  Implements WalletAdapter interface

CLASS: CoinbaseX402Adapter implements WalletAdapter
  Constructor: (apiKey: string, rpcUrl: string)

PUBLIC METHODS:
  • initialize(): Promise<void>
  • disconnect(): Promise<void>
  • isConnected(): boolean
  • getBalance(address): Promise<number>
  • getAddress(): string
  • signTransaction(tx, recipient): Promise<SignedTransaction>
  • submitTransaction(signed): Promise<SubmittedTransaction>
  • getTransactionStatus(txHash): Promise<TransactionStatus>
  • pollForConfirmation(txHash, maxAttempts, delayMs): Promise<boolean>
  • estimateGasFee(amount): Promise<number>

REQUIREMENTS:
  ✓ Coinbase SDK integration
  ✓ Base testnet (Sepolia)
  ✓ RPC polling (6 confirmations = ~12 seconds)
  ✓ Gas fee estimation
  ✓ Full error handling
  ✓ ~300 lines

════════════════════════════════════════════════════════════════════════════

MODULE 10: STRIPE TEMPO ADAPTER

FILE: policy-engine/integrations/stripe-tempo.ts

PURPOSE:
  Tempo blockchain integration
  Fiat gateway (Mastercard, Visa)
  Implements WalletAdapter interface

CLASS: StripeTempoAdapter implements WalletAdapter
  Constructor: (stripeApiKey: string, rpcUrl: string)

PUBLIC METHODS:
  • Same as CoinbaseX402Adapter
  • Plus: convertCurrencyToUSDC(amount, currency): Promise<number>

REQUIREMENTS:
  ✓ Stripe SDK integration
  ✓ Tempo testnet
  ✓ Fiat gateway (optional in Phase 1)
  ✓ RPC polling
  ✓ ~250 lines

════════════════════════════════════════════════════════════════════════════

MODULE 11: DASHBOARD API

FILE: dashboard-api/routes/api.ts

PURPOSE:
  REST endpoints for Serigne
  Policies, transactions, escalations

FRAMEWORK: Express.js

ENDPOINTS:
  GET /health → { status: 'ok', timestamp }
  
  GET /policies → List all active policies
  POST /policies → Create new policy
  GET /policies/:id → Get policy by ID
  PUT /policies/:id → Update policy
  DELETE /policies/:id → Deactivate policy
  
  GET /transactions → List recent (paginated)
  GET /transactions/:id → Get by ID
  POST /transactions/cancel/:id → Manual cancel
  
  GET /escalations → List pending
  POST /escalations/:id/approve → Serigne approval
  POST /escalations/:id/deny → Serigne denial
  POST /escalations/:id/modify-policy → Serigne modify + retry
  
  GET /daily-report → Daily metrics
  GET /audit-log → Query audit events

REQUIREMENTS:
  ✓ Express.js + TypeScript
  ✓ JWT authentication (Serigne identity)
  ✓ Request/response logging
  ✓ Error handling middleware
  ✓ CORS enabled
  ✓ Type safety (request/response types)
  ✓ ~400 lines

════════════════════════════════════════════════════════════════════════════

GENERATION ORDER:

Please generate the modules in this exact order:
  1. PolicyValidator (04)
  2. TransactionExecutor (05)
  3. EscalationQueue (06)
  4. AuditLog (07)
  5. WalletManager (08)
  6. CoinbaseX402Adapter (09)
  7. StripeTempoAdapter (10)
  8. DashboardAPI (11)

Each module should be generated as a separate file and saved to the correct path.

════════════════════════════════════════════════════════════════════════════

CONVERGENCE VALIDATION:

After ALL modules are generated, validate against Three Pillars:

PILLAR 1: Intent Fidelity (threshold ≥ 80)
  ✓ Every feature from PHASE1_FINAL_BRIEF implemented
  ✓ No scope creep (Phase 1 only)
  ✓ Naming reflects domain vocabulary
  ✓ Edge cases handled

PILLAR 2: Optimal Design (threshold ≥ 80)
  ✓ Clean separation (Validator → Executor → Audit)
  ✓ Idiomatic TypeScript
  ✓ Proportional complexity (Golden Ratio)
  ✓ No over/under-engineering

PILLAR 3: Code Consistency (threshold ≥ 75)
  ✓ Naming uniform (camelCase, PascalCase)
  ✓ Error handling consistent
  ✓ Structured logging throughout
  ✓ All 7 Magnus safeguards embedded

CONVERGENCE SCORE = (IF × 0.40) + (OD × 0.35) + (CC × 0.25)

TARGET: CONVERGED (score ≥ 80, all three pillars ≥ thresholds)

════════════════════════════════════════════════════════════════════════════

QUESTIONS FOR YOU:

Before starting generation, confirm:

1. Do you have the foundation files (01, 02, 03)?
2. Do you want to generate all 8 modules in one go, or one at a time?
3. Should I save each file to the local filesystem, or output as text for copy-paste?

Once confirmed, I'll begin Phase 1 generation.

═══════════════════════════════════════════════════════════════════════════

START GENERATION NOW: 🚀

CLAUDE_CODE_PROMPT

echo ""
echo "════════════════════════════════════════════════════════════════════════════"
echo "Copy the above prompt and paste into Claude Code CLI"
echo "════════════════════════════════════════════════════════════════════════════"
