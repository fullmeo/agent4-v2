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
 * Error classes (optional - interfaces above are primary)
 * Removed to avoid TypeScript conflicts with ValidationError interface
 */
// ============================================================================
// EXPORTS
// ============================================================================
// All interfaces and types are already exported above via 'export interface/class'
//# sourceMappingURL=types.js.map