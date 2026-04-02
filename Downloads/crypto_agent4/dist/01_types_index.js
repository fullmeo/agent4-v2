/**
 * AGENT 4 v2.0 — POLICY ENGINE TYPES
 *
 * Core TypeScript interfaces for Policy Engine architecture.
 * No external dependencies — pure type definitions.
 *
 * Magnus 13.2 Framework: Intent Preservation + Scope Validation + Audit Trail
 */
/**
 * Error wrapper (all errors inherit from this)
 */
export class PolicyEngineError extends Error {
    constructor(code, message, details) {
        super(message);
        this.code = code;
        this.details = details;
        this.name = 'PolicyEngineError';
    }
}
/**
 * Specific error types
 */
export class ValidationError extends PolicyEngineError {
    constructor(message, details) {
        super('VALIDATION_ERROR', message, details);
        this.name = 'ValidationError';
    }
}
export class ExecutionError extends PolicyEngineError {
    constructor(message, details) {
        super('EXECUTION_ERROR', message, details);
        this.name = 'ExecutionError';
    }
}
export class BlockchainError extends PolicyEngineError {
    constructor(message, details) {
        super('BLOCKCHAIN_ERROR', message, details);
        this.name = 'BlockchainError';
    }
}
// ============================================================================
// EXPORTS
// ============================================================================
// All interfaces and types are already exported above via 'export interface/class'
//# sourceMappingURL=01_types_index.js.map