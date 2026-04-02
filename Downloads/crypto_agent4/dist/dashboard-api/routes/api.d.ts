/**
 * AGENT 4 v2.0 — DASHBOARD API
 *
 * REST endpoints for Serigne dashboard
 * Manages policies, transactions, escalations
 *
 * Framework: Express.js + TypeScript
 * Auth: JWT (Serigne identity verification)
 */
import { Router } from 'express';
import { Database } from '../../policy-engine/db/database';
import { PolicyValidator } from '../../policy-engine/validator';
import { EscalationQueue } from '../../policy-engine/escalation-queue';
/**
 * Create dashboard API router
 */
export declare function createDashboardRouter(db: Database, validator: PolicyValidator, escalationQueue: EscalationQueue): Router;
export default createDashboardRouter;
//# sourceMappingURL=api.d.ts.map