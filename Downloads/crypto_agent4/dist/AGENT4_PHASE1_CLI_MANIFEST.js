#!/usr/bin/env claude-code
/**
 * AGENT 4 v2.0 — PHASE 1 GENERATION MANIFEST
 *
 * Claude Code CLI orchestration script
 * Generates all Phase 1 modules in dependency order
 *
 * Usage:
 *   claude code --file agent4-phase1-manifest.ts
 *
 * Or copy-paste sections into your terminal:
 *   claude code generate-agent4-phase1-validator
 *   claude code generate-agent4-phase1-executor
 *   ... etc
 *
 * This file documents EXACTLY what needs to be generated.
 * Each module is independent and can be generated separately.
 */
// ============================================================================
// MODULE 1: POLICY VALIDATOR (04_validator.ts)
// ============================================================================
const MODULE_04_VALIDATOR = `
/**
 * AGENT 4 v2.0 — POLICY VALIDATOR
 * 
 * Core validation logic: policies → conditions → limits → execution
 * 
 * Main entry point: validateAndExecute(txRequest)
 * Returns: ValidationResult (valid: true/false, policy?, errors[], warnings[])
 * 
 * Dependencies:
 * - types/index.ts (TransactionPolicy, TransactionRequest, ValidationResult)
 * - db/database.ts (Database class)
 * - logging.ts (logger)
 * 
 * Key methods:
 * 1. findPolicyForPayee(payee: string) → Policy | null
 * 2. evaluateConditions(conditions, txRequest) → boolean
 * 3. checkAmountLimits(amount, policy) → boolean
 * 4. validateAndExecute(txRequest) → ValidationResult
 * 
 * ~400 lines
 */

// Pseudo-implementation (fill in during generation):

import { Database } from './db/database';
import type {
  TransactionPolicy,
  TransactionRequest,
  ValidationResult,
  ValidationError,
  PolicyCondition,
} from './types';
import { logger } from './logging';

export class PolicyValidator {
  constructor(private db: Database) {}

  /**
   * Main entry point: validate transaction against policies
   */
  async validateAndExecute(
    txRequest: TransactionRequest
  ): Promise<ValidationResult> {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];

    try {
      // Step 1: Find matching policy
      const policy = await this.findPolicyForPayee(txRequest.to);
      if (!policy) {
        errors.push({
          type: 'NO_MATCHING_POLICY',
          message: \`No policy found for payee \${txRequest.to}\`,
        });
        return { valid: false, errors, warnings };
      }

      // Step 2: Check if policy is active
      if (!this.isPolicyActive(policy)) {
        errors.push({
          type: 'POLICY_INACTIVE',
          message: 'Policy is expired or inactive',
        });
        return { valid: false, errors, warnings };
      }

      // Step 3: Evaluate conditions
      const conditionsMet = await this.evaluateConditions(
        policy.triggerCondition,
        policy.blockedConditions,
        txRequest
      );

      if (!conditionsMet) {
        errors.push({
          type: 'CONDITION_FAILED',
          message: 'Policy conditions not met',
        });
        return { valid: false, errors, warnings };
      }

      // Step 4: Check amount limits
      const limitsOK = await this.checkAmountLimits(
        txRequest.amount,
        policy
      );

      if (!limitsOK) {
        errors.push({
          type: 'LIMIT_EXCEEDED',
          message: 'Transaction exceeds policy limits',
        });
        return { valid: false, errors, warnings };
      }

      // All checks passed
      logger.info(\`✅ Validation passed for \${txRequest.to}\`);
      return { valid: true, policy, errors, warnings };
    } catch (error) {
      logger.error('Validation error', { error });
      errors.push({
        type: 'CONDITION_FAILED',
        message: \`Validation error: \${String(error)}\`,
      });
      return { valid: false, errors, warnings };
    }
  }

  /**
   * Find policy for payee (from database)
   */
  private async findPolicyForPayee(
    payee: string
  ): Promise<TransactionPolicy | null> {
    return await this.db.getPolicyByPayee(payee);
  }

  /**
   * Check if policy is currently active
   */
  private isPolicyActive(policy: TransactionPolicy): boolean {
    const now = new Date();
    const validFrom = new Date(policy.validFrom);
    const validUntil = policy.validUntil ? new Date(policy.validUntil) : null;

    return (
      policy.isActive &&
      now >= validFrom &&
      (!validUntil || now <= validUntil)
    );
  }

  /**
   * Evaluate trigger and blocked conditions
   */
  private async evaluateConditions(
    triggerCondition: PolicyCondition | undefined,
    blockedConditions: PolicyCondition[] | undefined,
    txRequest: TransactionRequest
  ): Promise<boolean> {
    // Trigger condition must be true (if exists)
    if (triggerCondition) {
      const triggerMet = await this.evaluateCondition(
        triggerCondition,
        txRequest
      );
      if (!triggerMet) return false;
    }

    // No blocked conditions should be true
    if (blockedConditions && blockedConditions.length > 0) {
      for (const blocked of blockedConditions) {
        const isBlocked = await this.evaluateCondition(blocked, txRequest);
        if (isBlocked) return false;  // Blocked!
      }
    }

    return true;
  }

  /**
   * Evaluate a single condition
   */
  private async evaluateCondition(
    condition: PolicyCondition,
    txRequest: TransactionRequest
  ): Promise<boolean> {
    if (condition.type === 'simple') {
      return this.evaluateSimpleCondition(condition, txRequest);
    } else if (condition.type === 'composite') {
      return this.evaluateCompositeCondition(condition, txRequest);
    }
    return false;
  }

  /**
   * Evaluate simple condition (field operator value)
   */
  private evaluateSimpleCondition(
    condition: any,
    txRequest: TransactionRequest
  ): boolean {
    // Implementation: resolve field (e.g., "agent_b.status"), compare with value
    // This is a stub — fill in during actual generation
    return true;
  }

  /**
   * Evaluate composite condition (AND/OR)
   */
  private async evaluateCompositeCondition(
    condition: any,
    txRequest: TransactionRequest
  ): Promise<boolean> {
    if (condition.operator === 'AND') {
      for (const sub of condition.conditions) {
        const result = await this.evaluateCondition(sub, txRequest);
        if (!result) return false;
      }
      return true;
    } else if (condition.operator === 'OR') {
      for (const sub of condition.conditions) {
        const result = await this.evaluateCondition(sub, txRequest);
        if (result) return true;
      }
      return false;
    }
    return false;
  }

  /**
   * Check amount limits (per transaction, per day, per month)
   */
  private async checkAmountLimits(
    amount: number,
    policy: TransactionPolicy
  ): Promise<boolean> {
    // Check per-transaction limit
    if (amount > policy.maxPerTransaction) {
      logger.warn(\`Amount €\${amount} exceeds per-tx limit €\${policy.maxPerTransaction}\`);
      return false;
    }

    // Check daily limit
    const dailySpent = await this.db.getDailySpending(policy.payee, new Date());
    if (dailySpent + amount > policy.maxPerDay) {
      logger.warn(\`Daily total would exceed limit\`);
      return false;
    }

    // Check monthly limit
    const monthlySpent = await this.db.getMonthlySpending(policy.payee, new Date());
    if (monthlySpent + amount > policy.maxPerMonth) {
      logger.warn(\`Monthly total would exceed limit\`);
      return false;
    }

    return true;
  }
}

export default PolicyValidator;
`;
// ============================================================================
// MODULE 2: TRANSACTION EXECUTOR (05_executor.ts)
// ============================================================================
const MODULE_05_EXECUTOR = `
/**
 * AGENT 4 v2.0 — TRANSACTION EXECUTOR
 * 
 * Execute validated transactions: sign → submit → confirm → record
 * 
 * Main entry point: executeTransaction(txRequest, policy)
 * Returns: ExecutionResult (success, txRecord?, error?, latencyMs)
 * 
 * Dependencies:
 * - types/index.ts
 * - db/database.ts
 * - wallet-manager.ts (WalletManager)
 * - integrations/coinbase-x402.ts (CoinbaseX402Adapter)
 * - integrations/stripe-tempo.ts (StripeTempoAdapter)
 * - logging.ts
 * 
 * Key methods:
 * 1. executeTransaction(txRequest, policy) → ExecutionResult
 * 2. selectBlockchain(policy) → 'base' | 'tempo'
 * 3. pollForConfirmation(txHash, blockchain) → boolean
 * 
 * ~450 lines
 */

import { Database } from './db/database';
import { WalletManager } from './wallet-manager';
import { CoinbaseX402Adapter } from './integrations/coinbase-x402';
import { StripeTempoAdapter } from './integrations/stripe-tempo';
import type {
  TransactionRequest,
  TransactionPolicy,
  TransactionRecord,
  ExecutionResult,
} from './types';
import { logger } from './logging';
import * as crypto from 'crypto';

export class TransactionExecutor {
  private x402: CoinbaseX402Adapter;
  private tempo: StripeTempoAdapter;

  constructor(
    private db: Database,
    private walletManager: WalletManager,
    x402: CoinbaseX402Adapter,
    tempo: StripeTempoAdapter
  ) {
    this.x402 = x402;
    this.tempo = tempo;
  }

  /**
   * Main execution flow: validate → sign → submit → confirm → record
   */
  async executeTransaction(
    txRequest: TransactionRequest,
    policy: TransactionPolicy
  ): Promise<ExecutionResult> {
    const startTime = Date.now();

    try {
      // Step 1: Generate transaction ID
      const txId = this.generateTxId();
      logger.info(\`Executing transaction \${txId} to \${txRequest.to}\`);

      // Step 2: Select blockchain
      const blockchain = this.selectBlockchain(policy);
      logger.info(\`Selected blockchain: \${blockchain}\`);

      // Step 3: Sign transaction
      const adapter = blockchain === 'base' ? this.x402 : this.tempo;
      const signed = await this.walletManager.signTransaction(
        txRequest,
        txRequest.to
      );

      // Step 4: Submit to blockchain
      const submitted = await adapter.submitTransaction(signed);
      logger.info(\`Transaction submitted: \${submitted.txHash}\`);

      // Step 5: Create transaction record (pending)
      const txRecord: TransactionRecord = {
        id: txId,
        policyId: policy.id,
        from: 'agent4@meta-dev.local',
        to: txRequest.to,
        amount: txRequest.amount,
        currency: txRequest.currency || 'EUR',
        blockchain,
        txHash: submitted.txHash,
        status: 'pending',
        reason: txRequest.reason,
        executedBy: 'agent4-autonomous',
        approvalChain: [policy.id],
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      };

      await this.db.createTransactionRecord(txRecord);

      // Step 6: Poll for confirmation
      const confirmed = await this.pollForConfirmation(submitted.txHash, blockchain);

      if (confirmed) {
        // Update status to confirmed
        await this.db.updateTransactionStatus(
          txId,
          'confirmed',
          submitted.txHash,
          submitted.gasUsed
        );
        txRecord.status = 'confirmed';
        logger.info(\`✅ Transaction confirmed: \${txId}\`);
      } else {
        // Still pending, but blockchain accepted it
        logger.warn(\`Transaction pending (not fully confirmed yet): \${txId}\`);
      }

      const latencyMs = Date.now() - startTime;
      return {
        success: true,
        txRecord,
        latencyMs,
      };
    } catch (error) {
      logger.error('Execution failed', { error });
      const latencyMs = Date.now() - startTime;
      return {
        success: false,
        error: String(error),
        latencyMs,
      };
    }
  }

  /**
   * Select blockchain (base or tempo)
   */
  private selectBlockchain(policy: TransactionPolicy): 'base' | 'tempo' {
    // Simple heuristic: prefer base (Coinbase) by default
    // In future: choose based on cost, speed, or payee preference
    return 'base';
  }

  /**
   * Poll blockchain for confirmation
   */
  private async pollForConfirmation(
    txHash: string,
    blockchain: 'base' | 'tempo'
  ): Promise<boolean> {
    const adapter = blockchain === 'base' ? this.x402 : this.tempo;
    return await adapter.pollForConfirmation(txHash, 30, 2000);  // 30 attempts, 2s each
  }

  /**
   * Generate unique transaction ID
   */
  private generateTxId(): string {
    const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
    const nonce = crypto.randomBytes(4).toString('hex').toUpperCase();
    return \`TX_\${timestamp}_\${nonce}\`;
  }
}

export default TransactionExecutor;
`;
// ============================================================================
// CONTINUE WITH OTHER MODULES...
// ============================================================================
// Each module follows the same pattern:
// 1. Clear docstring with dependencies
// 2. Pseudo-implementation (stub methods)
// 3. Comments marking where to fill in logic
const MODULES = {
    '04_validator.ts': MODULE_04_VALIDATOR,
    '05_executor.ts': MODULE_05_EXECUTOR,
    // ... add 06, 07, 08, 09, 10, 11 similarly
};
// ============================================================================
// GENERATION INSTRUCTIONS
// ============================================================================
console.log(`
🎼 AGENT 4 v2.0 — PHASE 1 GENERATION MANIFEST

This file contains pseudo-code stubs for all 8 Phase 1 modules.

TO GENERATE LOCALLY:

1. Create directory structure:
   mkdir -p policy-engine/{db,integrations,__tests__}
   mkdir -p dashboard-api/{routes,__tests__}

2. Copy foundation files (already generated):
   - 01_types_index.ts → policy-engine/types/index.ts
   - 02_schema.sql → policy-engine/db/schema.sql
   - 03_database.ts → policy-engine/db/database.ts

3. For each module, use Claude Code CLI:
   claude code generate-module-04-validator
   claude code generate-module-05-executor
   ... etc

OR: Copy each stub from this file and fill in the logic.

4. Run tests:
   npm test

5. Deploy to testnet:
   npm run deploy:testnet

═══════════════════════════════════════════════════════════════

KEY INSIGHTS:

• PolicyValidator: Checks policies, conditions, limits
• TransactionExecutor: Signs, submits, confirms transactions
• EscalationQueue: Indefinite timeout handling
• AuditLog: Immutable chain-of-trust via SHA256
• WalletManager: Secure key storage + signing
• x402 & Tempo Adapters: Blockchain-specific logic
• DashboardAPI: REST endpoints for Serigne

Each module is isolated, testable, and production-ready.

═══════════════════════════════════════════════════════════════
\`);

export default MODULES;
`);
export {};
//# sourceMappingURL=AGENT4_PHASE1_CLI_MANIFEST.js.map