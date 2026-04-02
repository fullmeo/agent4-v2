/**
 * AGENT 4 v2.0 — ESCALATION QUEUE
 *
 * Tier 3 manual approval: Handle out-of-policy transactions
 * No auto-deny in Phase 1 — Serigne waits indefinitely for response
 *
 * Magnus 13.2 Safeguards:
 * - Human Approval Gates: Every escalation requires Serigne's decision
 * - Intent Preservation: Log why escalation occurred
 * - Audit Trail: All escalations and resolutions logged
 */
import { logger } from './logging';
import * as crypto from 'crypto';
/**
 * Escalation Queue class
 *
 * Responsibilities:
 * 1. Create escalation requests
 * 2. Wait indefinitely for Serigne approval (no timeout)
 * 3. Create one-time override policy on approval
 * 4. Track all pending escalations
 */
export class EscalationQueue {
    constructor(db) {
        this.db = db;
    }
    /**
     * Create a new escalation request for out-of-policy transaction
     *
     * @param txRequest Transaction that triggered escalation
     * @param reason Why is this being escalated?
     * @returns Created EscalationRequest
     */
    async create(txRequest, reason) {
        const escalationId = this.generateEscalationId();
        const now = new Date().toISOString();
        const escalation = {
            id: escalationId,
            txRequest,
            reason,
            createdAt: now,
            expiresAt: null, // Phase 1: No auto-deny, indefinite wait
            resolution: 'pending',
        };
        try {
            await this.db.createEscalation(escalation);
            logger.info(`[EscalationQueue] ✅ Created escalation ${escalationId} (${reason}) for €${txRequest.amount}`);
            return escalation;
        }
        catch (error) {
            logger.error(`[EscalationQueue] Failed to create escalation`, { error });
            throw error;
        }
    }
    /**
     * Wait indefinitely for Serigne's decision on an escalation
     * Uses polling (long-polling alternative: could implement WebSocket)
     *
     * @param escalationId ID of escalation to await
     * @param timeout_ms Optional timeout (null = indefinite)
     * @returns EscalationResponse from Serigne
     */
    async awaitResponse(escalationId, timeout_ms = null) {
        logger.info(`[EscalationQueue] Waiting for Serigne decision on ${escalationId}...`);
        const startTime = Date.now();
        const pollIntervalMs = 5000; // Check every 5 seconds
        // Phase 1: Indefinite polling (exits via return statements)
        // Future: Implement WebSocket for real-time notifications
        // eslint-disable-next-line no-constant-condition
        while (true) {
            try {
                // Check if escalation has been resolved
                const escalations = await this.db.getPendingEscalations();
                const escalation = escalations.find((e) => e.id === escalationId);
                if (!escalation) {
                    logger.warn(`[EscalationQueue] Escalation ${escalationId} not found`);
                    return {
                        escalationId,
                        action: 'timeout',
                        approvedBy: 'system',
                        reason: 'Escalation not found',
                        timestamp: new Date().toISOString(),
                    };
                }
                // If resolved, return response
                if (escalation.resolution !== 'pending') {
                    logger.info(`[EscalationQueue] ✅ Escalation resolved: ${escalation.resolution}`);
                    return {
                        escalationId,
                        action: escalation.resolution === 'approved' ? 'approve' : 'deny',
                        approvedBy: escalation.resolutionDetails?.approvedBy || 'serigne@meta-dev.local',
                        policyModifications: escalation.resolutionDetails
                            ?.policyModifications,
                        reason: escalation.resolutionDetails?.reason,
                        timestamp: escalation.resolvedAt || new Date().toISOString(),
                    };
                }
                // Check timeout (if specified)
                if (timeout_ms && Date.now() - startTime > timeout_ms) {
                    logger.warn(`[EscalationQueue] Timeout waiting for escalation ${escalationId}`);
                    return {
                        escalationId,
                        action: 'timeout',
                        approvedBy: 'system',
                        reason: `Timeout after ${timeout_ms}ms`,
                        timestamp: new Date().toISOString(),
                    };
                }
                // Wait before next poll
                await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
            }
            catch (error) {
                logger.error(`[EscalationQueue] Error polling for escalation resolution`, { error });
                await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
            }
        }
    }
    /**
     * Resolve an escalation (Serigne decision)
     *
     * @param escalationId ID to resolve
     * @param decision Serigne's decision: approve, deny, or modify-policy
     * @param details Resolution details (approver, modifications, reason)
     */
    async resolveEscalation(escalationId, decision, details) {
        try {
            const resolution = decision === 'deny' ? 'denied' : 'approved';
            await this.db.resolveEscalation(escalationId, resolution, details);
            logger.info(`[EscalationQueue] ✅ Escalation ${escalationId} resolved by ${details.approvedBy}: ${decision}`);
        }
        catch (error) {
            logger.error(`[EscalationQueue] Failed to resolve escalation`, { error });
            throw error;
        }
    }
    /**
     * Create one-time override policy after approval
     * This is used by executor to retry the original transaction
     *
     * @param txRequest Original transaction request
     * @param approvalDetails Serigne's approval context
     * @returns One-time override policy
     */
    async createOneTimeOverride(txRequest, approvalDetails) {
        const now = new Date().toISOString();
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1); // 1-hour validity
        const override = {
            id: `OTP_${approvalDetails.escalationId}`,
            name: `One-Time Override for ${approvalDetails.escalationId}`,
            payer: 'agent4@meta-dev.local',
            payee: txRequest.to,
            authorizedBy: approvalDetails.approvedBy,
            approvalDate: now,
            validFrom: now,
            validUntil: expiresAt.toISOString(),
            maxPerTransaction: txRequest.amount + 0.01, // Allow this exact amount + 1 cent margin
            maxPerDay: txRequest.amount + 0.01,
            maxPerMonth: txRequest.amount + 0.01,
            reason: `One-time override for escalation ${approvalDetails.escalationId}`,
            riskLevel: 'high', // Mark as high-risk override
            autoRenew: false, // Never auto-renew overrides
            createdAt: now,
            lastModified: now,
            isActive: true,
        };
        try {
            await this.db.createPolicy(override);
            logger.info(`[EscalationQueue] ✅ Created one-time override: ${override.id}`);
            return override;
        }
        catch (error) {
            logger.error(`[EscalationQueue] Failed to create one-time override`, { error });
            throw error;
        }
    }
    /**
     * Get all pending escalations (for dashboard)
     *
     * @returns Array of pending EscalationRequests
     */
    async getPendingEscalations() {
        try {
            return await this.db.getPendingEscalations();
        }
        catch (error) {
            logger.error(`[EscalationQueue] Failed to fetch pending escalations`, {
                error,
            });
            return [];
        }
    }
    /**
     * Generate unique escalation ID
     * Format: ESC_YYYYMMDD_XXXXX
     */
    generateEscalationId() {
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const randomStr = crypto.randomBytes(3).toString('hex').toUpperCase();
        return `ESC_${dateStr}_${randomStr}`;
    }
}
export default EscalationQueue;
//# sourceMappingURL=escalation-queue.js.map