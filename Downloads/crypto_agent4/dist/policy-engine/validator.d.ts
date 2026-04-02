/**
 * AGENT 4 v2.0 — POLICY VALIDATOR
 *
 * Tier 1 → Tier 2/3 routing: Validates policies and transaction requests.
 * Entry point: validateAndExecute() — determines if transaction can proceed autonomously.
 *
 * Magnus 13.2 Safeguards:
 * - Intent Preservation: Log policy.reason for every decision
 * - Scope Validation: Verify policy.payee matches transaction.to
 * - Safety Checks: Verify amount limits (per-tx, daily, monthly)
 * - Bias Detection: Monitor payment patterns (logged in audit)
 * - Human Approval Gates: Escalation queue for policy mismatches
 * - Rollback: Transaction can be cancelled if validation fails
 * - Audit Trail: All validation events logged
 */
import { Database } from './db/database';
import type { TransactionPolicy, TransactionRequest, ValidationResult } from './types';
/**
 * Policy Validator class
 *
 * Responsibilities:
 * 1. Find policies by payee
 * 2. Evaluate conditions (trigger + blocked)
 * 3. Check amount limits (per-tx, daily, monthly)
 * 4. Return validation result (Tier 2 or Tier 3)
 */
export declare class PolicyValidator {
    private db;
    constructor(db: Database);
    /**
     * Main entry point: validate and determine execution path
     *
     * @param txRequest Transaction to validate
     * @returns ValidationResult — valid if Tier 2, escalate if Tier 3
     * @throws Never — always returns a result
     */
    validateAndExecute(txRequest: TransactionRequest): Promise<ValidationResult>;
    /**
     * Validate policy structure (structural check)
     *
     * @param policy Policy to validate
     * @returns true if policy structure is valid
     */
    validatePolicy(policy: TransactionPolicy): boolean;
    /**
     * Find policy for given payee (Scope Validation)
     */
    private findPolicyForPayee;
    /**
     * Check if policy is currently active (not expired, is_active=true)
     */
    private isPolicyActive;
    /**
     * Evaluate a single condition (may be simple or composite)
     */
    private evaluateCondition;
    /**
     * Evaluate a simple condition (single field check)
     */
    private evaluateSimpleCondition;
    /**
     * Evaluate a composite condition (AND/OR of multiple conditions)
     */
    private evaluateCompositeCondition;
    /**
     * Extract field value from transaction request
     * Supports nested paths like "agent_b.status" or "time.hour"
     */
    private getFieldValue;
    /**
     * Check amount limits (per-transaction, daily, monthly)
     */
    private checkAmountLimits;
}
export default PolicyValidator;
//# sourceMappingURL=validator.d.ts.map