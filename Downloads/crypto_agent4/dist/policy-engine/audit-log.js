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
import { logger } from './logging';
import * as crypto from 'crypto';
/**
 * Audit Log class
 *
 * Responsibilities:
 * 1. Append immutable events to audit log
 * 2. Maintain cryptographic chain of trust (SHA256)
 * 3. Verify audit log integrity
 * 4. Query audit events by type or time range
 */
export class AuditLog {
    constructor(db) {
        this.db = db;
    }
    /**
     * Append an event to the audit log (immutable, chain-of-trust)
     *
     * @param event AuditEventData to append
     * @returns Created AuditEvent with hash and ID
     */
    async append(eventData) {
        try {
            logger.debug(`[AuditLog] Appending event: ${eventData.eventType} (user: ${eventData.userContext})`);
            // Delegate to database (which handles hashing and chain-of-trust)
            await this.db.appendAuditLog(eventData);
            logger.info(`[AuditLog] ✅ Event appended: ${eventData.eventType}`);
            // Return the event (ID and hashes filled by database)
            return {
                id: 0, // Database will assign ID
                eventType: eventData.eventType,
                eventData: eventData.eventData,
                timestamp: eventData.timestamp,
                userContext: eventData.userContext,
                ipAddress: eventData.ipAddress,
                actionHash: '', // Database will compute
                previousHash: '', // Database will compute
            };
        }
        catch (error) {
            logger.error(`[AuditLog] Failed to append event`, { error });
            throw error;
        }
    }
    /**
     * Verify audit log integrity (chain-of-trust check)
     * Computes SHA256 for each event and compares with stored hash
     *
     * @returns AuditVerificationResult with integrity status
     */
    async verify() {
        try {
            logger.info(`[AuditLog] Starting integrity verification...`);
            // Delegate to database
            const isValid = await this.db.verifyAuditLogIntegrity();
            if (isValid) {
                logger.info(`[AuditLog] ✅ Audit log integrity verified (all hashes valid)`);
                return {
                    isValid: true,
                    lastVerifiedId: 0,
                    chainIntegrityError: undefined,
                    tamperedRecords: undefined,
                };
            }
            else {
                logger.error(`[AuditLog] ❌ Audit log integrity check failed (possible tampering)`);
                return {
                    isValid: false,
                    lastVerifiedId: 0,
                    chainIntegrityError: 'One or more audit events have mismatched hashes',
                    tamperedRecords: [],
                };
            }
        }
        catch (error) {
            logger.error(`[AuditLog] Error during verification`, { error });
            return {
                isValid: false,
                lastVerifiedId: 0,
                chainIntegrityError: `Verification error: ${error.message}`,
                tamperedRecords: [],
            };
        }
    }
    /**
     * Query events by type
     *
     * @param eventType Event type to filter
     * @returns Array of AuditEvents with this type
     */
    async getEventsByType(eventType) {
        try {
            logger.debug(`[AuditLog] Fetching events of type: ${eventType}`);
            // Note: Database doesn't expose this directly in current schema
            // This would require adding a query method to Database class
            // For now, log the request
            logger.info(`[AuditLog] Query for ${eventType} events would need Database method`);
            return [];
        }
        catch (error) {
            logger.error(`[AuditLog] Error fetching events by type`, { error });
            return [];
        }
    }
    /**
     * Query events within a range (by ID)
     *
     * @param startId Start event ID (inclusive)
     * @param endId End event ID (inclusive)
     * @returns Array of AuditEvents in range
     */
    async getEventRange(startId, endId) {
        try {
            logger.debug(`[AuditLog] Fetching events in range ${startId}-${endId}`);
            // Note: Similar to getEventsByType, this would need Database support
            logger.info(`[AuditLog] Query for event range would need Database method`);
            return [];
        }
        catch (error) {
            logger.error(`[AuditLog] Error fetching event range`, { error });
            return [];
        }
    }
    /**
     * Get the latest audit event
     *
     * @returns Latest AuditEvent or null if none exist
     */
    async getLatestEvent() {
        try {
            // Note: Database doesn't expose this, would need to add it
            logger.debug(`[AuditLog] Fetching latest audit event`);
            // Placeholder implementation
            logger.info(`[AuditLog] Latest event query would need Database method`);
            return null;
        }
        catch (error) {
            logger.error(`[AuditLog] Error fetching latest event`, { error });
            return null;
        }
    }
    /**
     * Compute SHA256 hash for audit chain (utility)
     *
     * @param previousHash Previous event's hash
     * @param eventData Event data to hash
     * @returns SHA256 hex digest
     */
    static computeHash(previousHash, eventData) {
        const eventStr = JSON.stringify(eventData);
        return crypto
            .createHash('sha256')
            .update(previousHash + eventStr)
            .digest('hex');
    }
    /**
     * Verify a single event's hash
     *
     * @param event Event to verify
     * @param previousHash Hash of previous event
     * @returns true if event's actionHash is correct
     */
    static verifyEventHash(event, previousHash) {
        const expectedHash = AuditLog.computeHash(previousHash, {
            eventType: event.eventType,
            eventData: event.eventData,
            timestamp: event.timestamp,
            userContext: event.userContext,
        });
        return event.actionHash === expectedHash;
    }
}
export default AuditLog;
//# sourceMappingURL=audit-log.js.map