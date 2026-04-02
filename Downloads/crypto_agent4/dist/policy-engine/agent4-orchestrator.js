/**
 * AGENT 4 v2.0 — ORCHESTRATOR
 *
 * Main entry point that ties all modules together
 * Manages the three-tier architecture:
 * - Tier 1: Policy validation (Serigne-approved rules)
 * - Tier 2: Autonomous execution (validated by PolicyValidator)
 * - Tier 3: Escalation queue (manual approval for out-of-policy)
 */
import { Database } from './db/database';
import { PolicyValidator } from './validator';
import { TransactionExecutor } from './executor';
import { EscalationQueue } from './escalation-queue';
import { WalletManager } from './wallet-manager';
import { CoinbaseX402Adapter } from './integrations/coinbase-x402';
import { StripeTempoAdapter } from './integrations/stripe-tempo';
import { logger } from '../logging';
/**
 * Agent4 Orchestrator — Three-tier transaction execution
 */
export class Agent4Orchestrator {
    constructor(config) {
        this.config = config;
        this.isInitialized = false;
        // Initialize components
        this.db = new Database(config.dbPath);
        this.validator = new PolicyValidator(this.db);
        this.walletManager = new WalletManager(undefined, 'base'); // Will be initialized
        this.baseAdapter = new CoinbaseX402Adapter(config.coinbaseApiKey, config.baseRpcUrl);
        this.tempoAdapter = new StripeTempoAdapter(config.stripeApiKey, config.tempoRpcUrl);
        this.executor = new TransactionExecutor(this.db, this.walletManager, this.baseAdapter, this.tempoAdapter);
        this.escalationQueue = new EscalationQueue(this.db);
        logger.info('[Agent4] Orchestrator created');
    }
    /**
     * Initialize all components
     */
    async initialize() {
        if (this.isInitialized) {
            logger.warn('[Agent4] Already initialized, skipping');
            return;
        }
        try {
            logger.info('[Agent4] 🚀 Initializing Agent 4 v2.0...');
            // Step 1: Initialize database
            await this.db.initialize();
            logger.info('[Agent4] ✅ Database initialized');
            // Step 2: Initialize wallet
            await this.walletManager.initialize();
            logger.info('[Agent4] ✅ Wallet initialized');
            // Step 3: Initialize blockchain adapters
            await this.baseAdapter.initialize();
            logger.info('[Agent4] ✅ Base adapter initialized');
            await this.tempoAdapter.initialize();
            logger.info('[Agent4] ✅ Tempo adapter initialized');
            this.isInitialized = true;
            logger.info('[Agent4] ✅ Agent 4 fully initialized and ready');
        }
        catch (error) {
            logger.error('[Agent4] Initialization failed', { error });
            throw error;
        }
    }
    /**
     * Main entry point: Process a transaction request
     *
     * Three-tier decision flow:
     * 1. Validate against policies (Tier 1 approval)
     * 2. Execute if valid (Tier 2 autonomous)
     * 3. Escalate if needed (Tier 3 manual)
     *
     * @param txRequest Transaction to process
     * @returns ExecutionResult
     */
    async processTransaction(txRequest) {
        const startTime = Date.now();
        if (!this.isInitialized) {
            return {
                success: false,
                error: 'Agent4 not initialized',
                latencyMs: Date.now() - startTime,
            };
        }
        try {
            logger.info(`[Agent4] 🎯 Processing transaction: ${txRequest.to} €${txRequest.amount} (${txRequest.reason})`);
            // ====================================================================
            // TIER 1: POLICY VALIDATION
            // ====================================================================
            const validationResult = await this.validator.validateAndExecute(txRequest);
            if (!validationResult.valid) {
                logger.warn(`[Agent4] ⚠️ Validation FAILED: ${validationResult.reason}`);
                // Create escalation for out-of-policy transaction
                const escalation = await this.escalationQueue.create(txRequest, validationResult.reason);
                logger.info(`[Agent4] 📢 Escalated to Tier 3 (Serigne approval): ${escalation.id}`);
                return {
                    success: false,
                    escalation,
                    latencyMs: Date.now() - startTime,
                };
            }
            logger.info(`[Agent4] ✅ Validation PASSED (Tier 1 policy: ${validationResult.policy?.id})`);
            // ====================================================================
            // TIER 2: AUTONOMOUS EXECUTION
            // ====================================================================
            const executionResult = await this.executor.executeTransaction(txRequest, validationResult.policy);
            if (executionResult.success) {
                logger.info(`[Agent4] 🎉 TIER 2 EXECUTED: ${executionResult.txRecord?.id} (€${txRequest.amount})`);
            }
            else {
                logger.error(`[Agent4] ❌ Execution failed`, {
                    error: executionResult.error,
                });
            }
            return {
                ...executionResult,
                latencyMs: Date.now() - startTime,
            };
        }
        catch (error) {
            logger.error('[Agent4] Unexpected error during transaction processing', {
                error,
            });
            return {
                success: false,
                error: `Transaction processing failed: ${error.message}`,
                latencyMs: Date.now() - startTime,
            };
        }
    }
    /**
     * Get orchestrator for dependency injection
     */
    getComponents() {
        return {
            db: this.db,
            validator: this.validator,
            executor: this.executor,
            escalationQueue: this.escalationQueue,
        };
    }
    /**
     * Shutdown gracefully
     */
    async shutdown() {
        logger.info('[Agent4] Shutting down...');
        await this.baseAdapter.disconnect();
        await this.tempoAdapter.disconnect();
        await this.db.close();
        logger.info('[Agent4] ✅ Shutdown complete');
    }
}
export default Agent4Orchestrator;
//# sourceMappingURL=agent4-orchestrator.js.map