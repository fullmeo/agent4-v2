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
import { Database } from './db/database';
import type { TransactionRequest, EscalationRequest, EscalationResponse, TransactionPolicy } from './types';
/**
 * Escalation Queue class
 *
 * Responsibilities:
 * 1. Create escalation requests
 * 2. Wait indefinitely for Serigne approval (no timeout)
 * 3. Create one-time override policy on approval
 * 4. Track all pending escalations
 */
export declare class EscalationQueue {
    private db;
    constructor(db: Database);
    /**
     * Create a new escalation request for out-of-policy transaction
     *
     * @param txRequest Transaction that triggered escalation
     * @param reason Why is this being escalated?
     * @returns Created EscalationRequest
     */
    create(txRequest: TransactionRequest, reason: EscalationRequest['reason']): Promise<EscalationRequest>;
    /**
     * Wait indefinitely for Serigne's decision on an escalation
     * Uses polling (long-polling alternative: could implement WebSocket)
     *
     * @param escalationId ID of escalation to await
     * @param timeout_ms Optional timeout (null = indefinite)
     * @returns EscalationResponse from Serigne
     */
    awaitResponse(escalationId: string, timeout_ms?: number | null): Promise<EscalationResponse>;
    /**
     * Resolve an escalation (Serigne decision)
     *
     * @param escalationId ID to resolve
     * @param decision Serigne's decision: approve, deny, or modify-policy
     * @param details Resolution details (approver, modifications, reason)
     */
    resolveEscalation(escalationId: string, decision: 'approve' | 'deny' | 'modify-policy', details: {
        approvedBy: string;
        policyModifications?: Partial<TransactionPolicy>;
        reason?: string;
    }): Promise<void>;
    /**
     * Create one-time override policy after approval
     * This is used by executor to retry the original transaction
     *
     * @param txRequest Original transaction request
     * @param approvalDetails Serigne's approval context
     * @returns One-time override policy
     */
    createOneTimeOverride(txRequest: TransactionRequest, approvalDetails: {
        escalationId: string;
        approvedBy: string;
    }): Promise<TransactionPolicy>;
    /**
     * Get all pending escalations (for dashboard)
     *
     * @returns Array of pending EscalationRequests
     */
    getPendingEscalations(): Promise<EscalationRequest[]>;
    /**
     * Generate unique escalation ID
     * Format: ESC_YYYYMMDD_XXXXX
     */
    private generateEscalationId;
}
export default EscalationQueue;
//# sourceMappingURL=escalation-queue.d.ts.map