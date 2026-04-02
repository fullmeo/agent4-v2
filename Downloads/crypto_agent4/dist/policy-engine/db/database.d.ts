/**
 * AGENT 4 v2.0 — DATABASE INITIALIZATION & MANAGEMENT
 *
 * Manages SQLite database lifecycle:
 * - Initialize schema on first run
 * - Connection pooling
 * - Query execution with error handling
 * - Structured logging of all DB operations
 *
 * Magnus 13.2 safeguard: Audit Trail (all changes logged)
 */
import type { TransactionPolicy, TransactionRecord, EscalationRequest, AuditEvent } from '../types';
/**
 * Database class — manages all SQLite operations
 */
export declare class Database {
    private db;
    private dbPath;
    private isInitialized;
    constructor(dbPath?: string);
    /**
     * Initialize database: create connection, run schema
     */
    initialize(): Promise<void>;
    /**
     * Close database connection
     */
    close(): Promise<void>;
    /**
     * Check if database is ready
     */
    isReady(): boolean;
    /**
     * Create a new policy
     */
    createPolicy(policy: TransactionPolicy): Promise<void>;
    /**
     * Get policy by ID
     */
    getPolicyById(policyId: string): Promise<TransactionPolicy | null>;
    /**
     * Find policy for payee
     */
    getPolicyByPayee(payee: string): Promise<TransactionPolicy | null>;
    /**
     * List all active policies
     */
    listActivePolicies(): Promise<TransactionPolicy[]>;
    /**
     * Deactivate a policy
     */
    deactivatePolicy(policyId: string): Promise<void>;
    /**
     * Create a new transaction record
     */
    createTransactionRecord(tx: TransactionRecord): Promise<void>;
    /**
     * Update transaction status
     */
    updateTransactionStatus(txId: string, status: 'pending' | 'confirmed' | 'failed' | 'cancelled', txHash?: string, gasSpent?: number): Promise<void>;
    /**
     * Get transaction by ID
     */
    getTransactionById(txId: string): Promise<TransactionRecord | null>;
    /**
     * List recent transactions
     */
    listRecentTransactions(limit?: number): Promise<TransactionRecord[]>;
    /**
     * Get daily spending (for limit checking)
     */
    getDailySpending(payee: string, date: Date): Promise<number>;
    /**
     * Get monthly spending (for limit checking)
     */
    getMonthlySpending(payee: string, date: Date): Promise<number>;
    /**
     * Create an escalation
     */
    createEscalation(escalation: EscalationRequest): Promise<void>;
    /**
     * Resolve an escalation
     */
    resolveEscalation(escalationId: string, resolution: 'approved' | 'denied' | 'expired', details?: any, resultingTxId?: string): Promise<void>;
    /**
     * Get pending escalations
     */
    getPendingEscalations(): Promise<EscalationRequest[]>;
    /**
     * Append to audit log (immutable, chain-of-trust)
     */
    appendAuditLog(event: Omit<AuditEvent, 'id' | 'actionHash' | 'previousHash'> & {
        previousHash?: string;
    }): Promise<void>;
    /**
     * Verify audit log integrity (chain-of-trust check)
     */
    verifyAuditLogIntegrity(): Promise<boolean>;
    /**
     * Get latest audit event hash
     */
    private getLatestAuditHash;
    private rowToPolicy;
    private rowToTransaction;
    private rowToEscalation;
}
export default Database;
//# sourceMappingURL=database.d.ts.map