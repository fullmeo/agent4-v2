/**
 * AGENT 4 v2.0 — AUDIT LOG
 *
 * Immutable append-only event log with chain-of-trust via SHA256
 * Every significant action is logged cryptographically
 *
 * Magnus 13.2 Safeguard: Audit Trail
 * - All events are immutable (append-only, no updates)
 * - Chain-of-trust via SHA256(previousHash + eventData)
 * - Tamper detection via verification
 */
import { Database } from './db/database';
import type { AuditEvent, AuditVerificationResult } from './types';
/**
 * Audit Log class
 *
 * Responsibilities:
 * 1. Append immutable events to audit log
 * 2. Maintain cryptographic chain of trust (SHA256)
 * 3. Verify audit log integrity
 * 4. Query audit events by type or time range
 */
export declare class AuditLog {
    private db;
    constructor(db: Database);
    /**
     * Append an event to the audit log (immutable, chain-of-trust)
     *
     * @param event AuditEventData to append
     * @returns Created AuditEvent with hash and ID
     */
    append(eventData: Omit<AuditEvent, 'id' | 'actionHash' | 'previousHash'>): Promise<AuditEvent>;
    /**
     * Verify audit log integrity (chain-of-trust check)
     * Computes SHA256 for each event and compares with stored hash
     *
     * @returns AuditVerificationResult with integrity status
     */
    verify(): Promise<AuditVerificationResult>;
    /**
     * Query events by type
     *
     * @param eventType Event type to filter
     * @returns Array of AuditEvents with this type
     */
    getEventsByType(eventType: AuditEvent['eventType']): Promise<AuditEvent[]>;
    /**
     * Query events within a range (by ID)
     *
     * @param startId Start event ID (inclusive)
     * @param endId End event ID (inclusive)
     * @returns Array of AuditEvents in range
     */
    getEventRange(startId: number, endId: number): Promise<AuditEvent[]>;
    /**
     * Get the latest audit event
     *
     * @returns Latest AuditEvent or null if none exist
     */
    getLatestEvent(): Promise<AuditEvent | null>;
    /**
     * Compute SHA256 hash for audit chain (utility)
     *
     * @param previousHash Previous event's hash
     * @param eventData Event data to hash
     * @returns SHA256 hex digest
     */
    static computeHash(previousHash: string, eventData: any): string;
    /**
     * Verify a single event's hash
     *
     * @param event Event to verify
     * @param previousHash Hash of previous event
     * @returns true if event's actionHash is correct
     */
    static verifyEventHash(event: AuditEvent, previousHash: string): boolean;
}
export default AuditLog;
//# sourceMappingURL=audit-log.d.ts.map