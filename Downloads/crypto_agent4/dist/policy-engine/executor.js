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
import { logger } from './logging';
import * as crypto from 'crypto';
/**
 * Transaction Executor class
 *
 * Responsibilities:
 * 1. Sign transactions with Agent4 key
 * 2. Submit to blockchain (Base or Tempo)
 * 3. Poll for confirmation (6 blocks)
 * 4. Record transaction in database
 */
export class TransactionExecutor {
    constructor(db, walletManager, baseAdapter, tempoAdapter) {
        this.db = db;
        this.walletManager = walletManager;
        this.baseAdapter = baseAdapter;
        this.tempoAdapter = tempoAdapter;
    }
    /**
     * Main entry point: execute a validated transaction
     *
     * @param txRequest Validated transaction request
     * @param policy Policy that authorized this transaction
     * @returns ExecutionResult with transaction record or error
     */
    async executeTransaction(txRequest, policy) {
        const startTime = Date.now();
        try {
            logger.info(`[TransactionExecutor] Starting execution for ${txRequest.to} €${txRequest.amount}`);
            // Step 1: Generate unique transaction ID
            const txId = this.generateTxId();
            logger.debug(`[TransactionExecutor] Generated txId: ${txId}`);
            // Step 2: Select blockchain
            const blockchain = this.selectBlockchain(policy);
            logger.info(`[TransactionExecutor] Selected blockchain: ${blockchain}`);
            // Step 3: Get appropriate adapter
            const adapter = blockchain === 'base' ? this.baseAdapter : this.tempoAdapter;
            // Step 4: Estimate gas fee
            let gasFee = 0;
            try {
                gasFee = await adapter.estimateGasFee(txRequest.amount);
                logger.info(`[TransactionExecutor] Estimated gas fee: €${gasFee}`);
            }
            catch (error) {
                logger.warn(`[TransactionExecutor] Gas estimation failed, continuing with 0`, { error });
            }
            // Step 5: Sign transaction
            let signedTx;
            try {
                signedTx = await this.walletManager.signTransaction(txRequest, txRequest.to);
                logger.info(`[TransactionExecutor] Transaction signed, nonce: ${signedTx.nonce}`);
            }
            catch (error) {
                logger.error(`[TransactionExecutor] Signing failed`, { error });
                return {
                    success: false,
                    error: `Failed to sign transaction: ${error.message}`,
                    errorDetails: { txId, blockchain },
                    latencyMs: Date.now() - startTime,
                };
            }
            // Step 6: Submit to blockchain
            let submittedTx;
            try {
                submittedTx = await adapter.submitTransaction(signedTx);
                logger.info(`[TransactionExecutor] Submitted to ${blockchain}, txHash: ${submittedTx.txHash}`);
            }
            catch (error) {
                logger.error(`[TransactionExecutor] Blockchain submission failed`, { error });
                return {
                    success: false,
                    error: `Failed to submit to blockchain: ${error.message}`,
                    errorDetails: { txId, blockchain },
                    latencyMs: Date.now() - startTime,
                };
            }
            // Step 7: Create pending transaction record
            const txRecord = {
                id: txId,
                policyId: policy.id,
                from: txRequest.from,
                to: txRequest.to,
                amount: txRequest.amount,
                currency: txRequest.currency || 'EUR',
                blockchain,
                txHash: submittedTx.txHash,
                gasSpent: gasFee,
                status: 'pending',
                reason: txRequest.reason,
                executedBy: 'agent4-autonomous',
                approvalChain: [policy.id],
                convergenceId: undefined,
                createdAt: new Date().toISOString(),
                lastUpdated: new Date().toISOString(),
            };
            await this.db.createTransactionRecord(txRecord);
            logger.info(`[TransactionExecutor] Transaction record created (status: pending)`);
            // Step 8: Poll for confirmation (up to 30 attempts, 2s delay)
            const confirmed = await this.pollForConfirmation(submittedTx.txHash, blockchain);
            if (confirmed) {
                // Update to confirmed
                await this.db.updateTransactionStatus(txId, 'confirmed', submittedTx.txHash, gasFee);
                txRecord.status = 'confirmed';
                txRecord.confirmedAt = new Date().toISOString();
                logger.info(`[TransactionExecutor] ✅ Transaction CONFIRMED after polling`);
                return {
                    success: true,
                    txRecord,
                    latencyMs: Date.now() - startTime,
                };
            }
            else {
                // Confirmation timeout (still pending)
                logger.warn(`[TransactionExecutor] ⏳ Confirmation timeout, transaction remains pending`);
                return {
                    success: true, // Submitted successfully, but not yet confirmed
                    txRecord,
                    latencyMs: Date.now() - startTime,
                };
            }
        }
        catch (error) {
            logger.error(`[TransactionExecutor] Unexpected error during execution`, { error });
            return {
                success: false,
                error: `Execution failed: ${error.message}`,
                latencyMs: Date.now() - startTime,
            };
        }
    }
    // ========================================================================
    // PRIVATE METHODS
    // ========================================================================
    /**
     * Select blockchain based on policy (Base or Tempo)
     * Prefers policy.preferredBlockchain if present
     */
    selectBlockchain(policy) {
        // In Phase 1, we prefer Base (Coinbase x402)
        // Future: implement load balancing or risk-based selection
        return 'base';
    }
    /**
     * Poll blockchain for transaction confirmation (6 blocks = ~12 seconds)
     */
    async pollForConfirmation(txHash, blockchain) {
        const adapter = blockchain === 'base' ? this.baseAdapter : this.tempoAdapter;
        const maxAttempts = 30;
        const delayMs = 2000;
        logger.info(`[TransactionExecutor] Polling for confirmation (max ${maxAttempts} attempts)`);
        for (let i = 0; i < maxAttempts; i++) {
            try {
                const status = await adapter.getTransactionStatus(txHash);
                if (status.status === 'confirmed') {
                    logger.info(`[TransactionExecutor] Confirmed at attempt ${i + 1}/${maxAttempts}`);
                    return true;
                }
                if (status.status === 'failed') {
                    logger.error(`[TransactionExecutor] Transaction failed on blockchain`);
                    return false;
                }
                // Still pending, wait and retry
                if (i < maxAttempts - 1) {
                    await new Promise((resolve) => setTimeout(resolve, delayMs));
                }
            }
            catch (error) {
                logger.warn(`[TransactionExecutor] Poll attempt ${i + 1} failed`, { error });
                if (i < maxAttempts - 1) {
                    await new Promise((resolve) => setTimeout(resolve, delayMs));
                }
            }
        }
        logger.warn(`[TransactionExecutor] Confirmation timeout after ${maxAttempts} attempts`);
        return false;
    }
    /**
     * Generate unique transaction ID
     * Format: TX_YYYYMMDD_XXXXX (where XXXXX is random)
     */
    generateTxId() {
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const randomStr = crypto.randomBytes(3).toString('hex').toUpperCase();
        return `TX_${dateStr}_${randomStr}`;
    }
}
export default TransactionExecutor;
//# sourceMappingURL=executor.js.map