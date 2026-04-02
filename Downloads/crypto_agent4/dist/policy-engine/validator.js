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
import { logger } from './logging';
/**
 * Policy Validator class
 *
 * Responsibilities:
 * 1. Find policies by payee
 * 2. Evaluate conditions (trigger + blocked)
 * 3. Check amount limits (per-tx, daily, monthly)
 * 4. Return validation result (Tier 2 or Tier 3)
 */
export class PolicyValidator {
    constructor(db) {
        this.db = db;
    }
    /**
     * Main entry point: validate and determine execution path
     *
     * @param txRequest Transaction to validate
     * @returns ValidationResult — valid if Tier 2, escalate if Tier 3
     * @throws Never — always returns a result
     */
    async validateAndExecute(txRequest) {
        const startTime = Date.now();
        const errors = [];
        const warnings = [];
        try {
            logger.info(`[PolicyValidator] Starting validation for ${txRequest.to} €${txRequest.amount}`);
            // Step 1: Find policy for this payee
            const policy = await this.findPolicyForPayee(txRequest.to);
            if (!policy) {
                logger.warn(`[PolicyValidator] No policy found for payee: ${txRequest.to}`);
                const err = {
                    type: 'NO_MATCHING_POLICY',
                    message: `No active policy exists for payee: ${txRequest.to}`,
                };
                errors.push(err);
                return {
                    valid: false,
                    reason: 'NO_MATCHING_POLICY',
                    errors,
                    warnings,
                };
            }
            // Step 2: Verify policy is active
            if (!this.isPolicyActive(policy)) {
                logger.warn(`[PolicyValidator] Policy ${policy.id} is not active or has expired`);
                const err = {
                    type: 'POLICY_INACTIVE',
                    message: `Policy ${policy.id} has expired or been deactivated`,
                    details: { validUntil: policy.validUntil },
                };
                errors.push(err);
                return {
                    valid: false,
                    policy,
                    reason: 'POLICY_EXPIRED',
                    errors,
                    warnings,
                };
            }
            // Step 3: Verify scope (policy.payee must match transaction.to)
            if (policy.payee !== txRequest.to) {
                logger.error(`[PolicyValidator] Scope mismatch: policy.payee=${policy.payee} vs tx.to=${txRequest.to}`);
                const scopeErr = {
                    type: 'NO_MATCHING_POLICY',
                    message: `Policy payee (${policy.payee}) doesn't match transaction recipient (${txRequest.to})`,
                };
                errors.push(scopeErr);
                return {
                    valid: false,
                    policy,
                    reason: 'NO_MATCHING_POLICY',
                    errors,
                    warnings,
                };
            }
            // Step 4: Evaluate trigger condition (if present)
            if (policy.triggerCondition) {
                const triggerMet = await this.evaluateCondition(policy.triggerCondition, txRequest);
                if (!triggerMet) {
                    logger.warn(`[PolicyValidator] Trigger condition failed for policy ${policy.id}`);
                    errors.push({
                        type: 'CONDITION_FAILED',
                        message: `Trigger condition not met for policy ${policy.id}`,
                        details: { condition: policy.triggerCondition },
                    });
                    return {
                        valid: false,
                        policy,
                        reason: 'CONDITIONS_NOT_MET',
                        errors,
                        warnings,
                    };
                }
                logger.debug(`[PolicyValidator] Trigger condition passed`);
            }
            // Step 5: Evaluate blocked conditions (if any present)
            if (policy.blockedConditions && policy.blockedConditions.length > 0) {
                for (const blockedCondition of policy.blockedConditions) {
                    const isBlocked = await this.evaluateCondition(blockedCondition, txRequest);
                    if (isBlocked) {
                        logger.warn(`[PolicyValidator] Blocked condition triggered for policy ${policy.id}`);
                        errors.push({
                            type: 'BLOCKED_CONDITION',
                            message: `One or more blocked conditions are active`,
                            details: { condition: blockedCondition },
                        });
                        return {
                            valid: false,
                            policy,
                            reason: 'BLOCKED_CONDITION',
                            errors,
                            warnings,
                        };
                    }
                }
                logger.debug(`[PolicyValidator] All blocked conditions passed`);
            }
            // Step 6: Check amount limits
            const limitsOk = await this.checkAmountLimits(txRequest.amount, policy);
            if (!limitsOk) {
                logger.warn(`[PolicyValidator] Amount limit exceeded for policy ${policy.id}`);
                errors.push({
                    type: 'LIMIT_EXCEEDED',
                    message: `Transaction amount exceeds policy limits`,
                    details: {
                        amount: txRequest.amount,
                        maxPerTx: policy.maxPerTransaction,
                        maxPerDay: policy.maxPerDay,
                        maxPerMonth: policy.maxPerMonth,
                    },
                });
                return {
                    valid: false,
                    policy,
                    reason: 'EXCEEDS_LIMIT',
                    errors,
                    warnings,
                };
            }
            logger.debug(`[PolicyValidator] Amount limits verified`);
            // ✅ ALL CHECKS PASSED — TIER 2 AUTONOMOUS EXECUTION
            logger.info(`[PolicyValidator] ✅ APPROVED for autonomous execution (Tier 2) | Policy: ${policy.id} | Reason: ${policy.reason}`);
            return {
                valid: true,
                policy,
                reason: undefined,
                errors: [],
                warnings,
            };
        }
        catch (error) {
            logger.error('[PolicyValidator] Unexpected error during validation', { error });
            errors.push({
                type: 'CONDITION_FAILED',
                message: `Validation error: ${error.message}`,
            });
            return {
                valid: false,
                reason: 'CONDITION_FAILED',
                errors,
                warnings,
            };
        }
    }
    /**
     * Validate policy structure (structural check)
     *
     * @param policy Policy to validate
     * @returns true if policy structure is valid
     */
    validatePolicy(policy) {
        if (!policy.id || !policy.payee || !policy.payer) {
            logger.warn('[PolicyValidator] Policy missing required fields');
            return false;
        }
        if (policy.maxPerTransaction <= 0 ||
            policy.maxPerDay <= 0 ||
            policy.maxPerMonth <= 0) {
            logger.warn('[PolicyValidator] Policy limits must be positive');
            return false;
        }
        if (policy.maxPerTransaction > policy.maxPerDay) {
            logger.warn('[PolicyValidator] maxPerTransaction > maxPerDay is illogical');
            return false;
        }
        if (policy.maxPerDay > policy.maxPerMonth) {
            logger.warn('[PolicyValidator] maxPerDay > maxPerMonth is illogical');
            return false;
        }
        return true;
    }
    // ========================================================================
    // PRIVATE METHODS
    // ========================================================================
    /**
     * Find policy for given payee (Scope Validation)
     */
    async findPolicyForPayee(payee) {
        try {
            return await this.db.getPolicyByPayee(payee);
        }
        catch (error) {
            logger.error(`[PolicyValidator] Error finding policy for payee ${payee}`, { error });
            return null;
        }
    }
    /**
     * Check if policy is currently active (not expired, is_active=true)
     */
    isPolicyActive(policy) {
        const now = new Date();
        const validFrom = new Date(policy.validFrom);
        const validUntil = policy.validUntil ? new Date(policy.validUntil) : null;
        if (!policy.isActive) {
            logger.debug(`[PolicyValidator] Policy ${policy.id} is marked inactive`);
            return false;
        }
        if (now < validFrom) {
            logger.debug(`[PolicyValidator] Policy ${policy.id} not yet valid (validFrom: ${policy.validFrom})`);
            return false;
        }
        if (validUntil && now > validUntil) {
            logger.debug(`[PolicyValidator] Policy ${policy.id} has expired (validUntil: ${policy.validUntil})`);
            return false;
        }
        return true;
    }
    /**
     * Evaluate a single condition (may be simple or composite)
     */
    async evaluateCondition(condition, txRequest) {
        if (condition.type === 'simple') {
            return this.evaluateSimpleCondition(condition, txRequest);
        }
        else if (condition.type === 'composite') {
            return this.evaluateCompositeCondition(condition, txRequest);
        }
        return false;
    }
    /**
     * Evaluate a simple condition (single field check)
     */
    evaluateSimpleCondition(condition, txRequest) {
        try {
            const value = this.getFieldValue(condition.field, txRequest);
            switch (condition.operator) {
                case '==':
                    return value === condition.value;
                case '!=':
                    return value !== condition.value;
                case '>':
                    return Number(value) > Number(condition.value);
                case '<':
                    return Number(value) < Number(condition.value);
                case '>=':
                    return Number(value) >= Number(condition.value);
                case '<=':
                    return Number(value) <= Number(condition.value);
                case 'in':
                    return condition.value.includes(String(value));
                case 'startsWith':
                    return String(value).startsWith(String(condition.value));
                case 'endsWith':
                    return String(value).endsWith(String(condition.value));
                case 'regex':
                    return new RegExp(String(condition.value)).test(String(value));
                default:
                    logger.warn(`[PolicyValidator] Unknown operator: ${condition.operator}`);
                    return false;
            }
        }
        catch (error) {
            logger.warn(`[PolicyValidator] Error evaluating simple condition`, { error, condition });
            return false;
        }
    }
    /**
     * Evaluate a composite condition (AND/OR of multiple conditions)
     */
    async evaluateCompositeCondition(condition, txRequest) {
        try {
            const results = await Promise.all(condition.conditions.map((cond) => this.evaluateCondition(cond, txRequest)));
            if (condition.operator === 'AND') {
                return results.every((r) => r === true);
            }
            else if (condition.operator === 'OR') {
                return results.some((r) => r === true);
            }
            return false;
        }
        catch (error) {
            logger.warn(`[PolicyValidator] Error evaluating composite condition`, { error });
            return false;
        }
    }
    /**
     * Extract field value from transaction request
     * Supports nested paths like "agent_b.status" or "time.hour"
     */
    getFieldValue(field, txRequest) {
        const parts = field.split('.');
        let current = txRequest;
        for (const part of parts) {
            if (current && typeof current === 'object' && part in current) {
                current = current[part];
            }
            else {
                logger.warn(`[PolicyValidator] Field ${field} not found in transaction request`);
                return undefined;
            }
        }
        return current;
    }
    /**
     * Check amount limits (per-transaction, daily, monthly)
     */
    async checkAmountLimits(amount, policy) {
        try {
            // Check per-transaction limit
            if (amount > policy.maxPerTransaction) {
                logger.warn(`[PolicyValidator] Amount €${amount} exceeds per-transaction limit €${policy.maxPerTransaction}`);
                return false;
            }
            // Check daily limit
            const dailySpent = await this.db.getDailySpending(policy.payee, new Date());
            if (dailySpent + amount > policy.maxPerDay) {
                logger.warn(`[PolicyValidator] Daily limit would be exceeded: €${dailySpent} + €${amount} > €${policy.maxPerDay}`);
                return false;
            }
            // Check monthly limit
            const monthlySpent = await this.db.getMonthlySpending(policy.payee, new Date());
            if (monthlySpent + amount > policy.maxPerMonth) {
                logger.warn(`[PolicyValidator] Monthly limit would be exceeded: €${monthlySpent} + €${amount} > €${policy.maxPerMonth}`);
                return false;
            }
            return true;
        }
        catch (error) {
            logger.error('[PolicyValidator] Error checking amount limits', { error });
            return false;
        }
    }
}
export default PolicyValidator;
//# sourceMappingURL=validator.js.map