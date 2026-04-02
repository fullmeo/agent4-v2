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
import type { TransactionRequest, ExecutionResult, PolicyEngineConfig } from './types';
/**
 * Agent4 Orchestrator — Three-tier transaction execution
 */
export declare class Agent4Orchestrator {
    private config;
    private db;
    private validator;
    private executor;
    private escalationQueue;
    private walletManager;
    private baseAdapter;
    private tempoAdapter;
    private isInitialized;
    constructor(config: PolicyEngineConfig);
    /**
     * Initialize all components
     */
    initialize(): Promise<void>;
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
    processTransaction(txRequest: TransactionRequest): Promise<ExecutionResult>;
    /**
     * Get orchestrator for dependency injection
     */
    getComponents(): {
        db: Database;
        validator: PolicyValidator;
        executor: TransactionExecutor;
        escalationQueue: EscalationQueue;
    };
    /**
     * Shutdown gracefully
     */
    shutdown(): Promise<void>;
}
export default Agent4Orchestrator;
//# sourceMappingURL=agent4-orchestrator.d.ts.map