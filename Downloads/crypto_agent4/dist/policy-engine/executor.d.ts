/**
 * AGENT 4 v2.0 — TRANSACTION EXECUTOR
 *
 * Tier 2 autonomous execution: sign → submit → confirm → record
 * Entry point: executeTransaction() — processes validated transactions on blockchain
 *
 * Magnus 13.2 Safeguards:
 * - Rollback: Failed transactions are marked as 'failed', not confirmed
 * - Audit Trail: Every step is logged in the database
 * - Safety Checks: Gas estimation before submission, nonce tracking
 * - Intent Preservation: Record why each transaction was executed
 */
import { Database } from './db/database';
import { WalletManager } from './wallet-manager';
import type { TransactionRequest, TransactionPolicy, ExecutionResult, WalletAdapter } from './types';
/**
 * Transaction Executor class
 *
 * Responsibilities:
 * 1. Sign transactions with Agent4 key
 * 2. Submit to blockchain (Base or Tempo)
 * 3. Poll for confirmation (6 blocks)
 * 4. Record transaction in database
 */
export declare class TransactionExecutor {
    private db;
    private walletManager;
    private baseAdapter;
    private tempoAdapter;
    constructor(db: Database, walletManager: WalletManager, baseAdapter: WalletAdapter, tempoAdapter: WalletAdapter);
    /**
     * Main entry point: execute a validated transaction
     *
     * @param txRequest Validated transaction request
     * @param policy Policy that authorized this transaction
     * @returns ExecutionResult with transaction record or error
     */
    executeTransaction(txRequest: TransactionRequest, policy: TransactionPolicy): Promise<ExecutionResult>;
    /**
     * Select blockchain based on policy (Base or Tempo)
     * Prefers policy.preferredBlockchain if present
     */
    private selectBlockchain;
    /**
     * Poll blockchain for transaction confirmation (6 blocks = ~12 seconds)
     */
    private pollForConfirmation;
    /**
     * Generate unique transaction ID
     * Format: TX_YYYYMMDD_XXXXX (where XXXXX is random)
     */
    private generateTxId;
}
export default TransactionExecutor;
//# sourceMappingURL=executor.d.ts.map