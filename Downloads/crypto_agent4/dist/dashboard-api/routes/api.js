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
import { logger } from '../../logging';
/**
 * Create dashboard API router
 */
export function createDashboardRouter(db, validator, escalationQueue) {
    const router = Router();
    /**
     * Health check endpoint
     */
    router.get('/health', (req, res) => {
        logger.debug('[DashboardAPI] Health check');
        res.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
        });
    });
    // ========================================================================
    // POLICY ENDPOINTS
    // ========================================================================
    /**
     * GET /policies — List all active policies
     */
    router.get('/policies', async (req, res) => {
        try {
            logger.info('[DashboardAPI] GET /policies');
            const policies = await db.listActivePolicies();
            res.json({
                success: true,
                policies,
                count: policies.length,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error fetching policies', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to fetch policies',
            });
        }
    });
    /**
     * POST /policies — Create new policy
     */
    router.post('/policies', async (req, res) => {
        try {
            const createReq = req.body;
            logger.info(`[DashboardAPI] POST /policies - Creating policy for ${createReq.payee}`);
            // Validate request
            if (!createReq.name || !createReq.payee) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: name, payee',
                });
            }
            // Create policy
            const now = new Date().toISOString();
            const policy = {
                id: `POL_${Date.now()}`,
                name: createReq.name,
                payer: 'agent4@meta-dev.local',
                payee: createReq.payee,
                authorizedBy: 'serigne@meta-dev.local', // From JWT in production
                approvalDate: now,
                validFrom: now,
                validUntil: createReq.validUntil || null,
                maxPerTransaction: createReq.maxPerTransaction,
                maxPerDay: createReq.maxPerDay,
                maxPerMonth: createReq.maxPerMonth,
                triggerCondition: createReq.triggerCondition,
                blockedConditions: createReq.blockedConditions,
                reason: createReq.reason,
                riskLevel: 'low', // Default
                autoRenew: createReq.autoRenew ?? false,
                createdAt: now,
                lastModified: now,
                isActive: true,
            };
            // Validate structure
            if (!validator.validatePolicy(policy)) {
                return res.status(400).json({
                    success: false,
                    error: 'Policy validation failed',
                });
            }
            // Store
            await db.createPolicy(policy);
            res.json({
                success: true,
                policy,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error creating policy', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to create policy',
            });
        }
    });
    /**
     * GET /policies/:id — Get policy by ID
     */
    router.get('/policies/:id', async (req, res) => {
        try {
            const { id } = req.params;
            logger.debug(`[DashboardAPI] GET /policies/${id}`);
            const policy = await db.getPolicyById(id);
            if (!policy) {
                return res.status(404).json({
                    success: false,
                    error: 'Policy not found',
                });
            }
            res.json({
                success: true,
                policy,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error fetching policy', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to fetch policy',
            });
        }
    });
    /**
     * DELETE /policies/:id — Deactivate policy
     */
    router.delete('/policies/:id', async (req, res) => {
        try {
            const { id } = req.params;
            logger.info(`[DashboardAPI] DELETE /policies/${id}`);
            await db.deactivatePolicy(id);
            res.json({
                success: true,
                message: `Policy ${id} deactivated`,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error deactivating policy', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to deactivate policy',
            });
        }
    });
    // ========================================================================
    // TRANSACTION ENDPOINTS
    // ========================================================================
    /**
     * GET /transactions — List recent transactions (paginated)
     */
    router.get('/transactions', async (req, res) => {
        try {
            logger.info('[DashboardAPI] GET /transactions');
            const limit = parseInt(req.query.limit) || 100;
            const transactions = await db.listRecentTransactions(limit);
            res.json({
                success: true,
                transactions,
                count: transactions.length,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error fetching transactions', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to fetch transactions',
            });
        }
    });
    /**
     * GET /transactions/:id — Get transaction by ID
     */
    router.get('/transactions/:id', async (req, res) => {
        try {
            const { id } = req.params;
            logger.debug(`[DashboardAPI] GET /transactions/${id}`);
            const transaction = await db.getTransactionById(id);
            if (!transaction) {
                return res.status(404).json({
                    success: false,
                    error: 'Transaction not found',
                });
            }
            res.json({
                success: true,
                transaction,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error fetching transaction', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to fetch transaction',
            });
        }
    });
    /**
     * POST /transactions/cancel/:id — Manual cancel transaction
     */
    router.post('/transactions/cancel/:id', async (req, res) => {
        try {
            const { id } = req.params;
            logger.info(`[DashboardAPI] POST /transactions/cancel/${id}`);
            await db.updateTransactionStatus(id, 'cancelled');
            res.json({
                success: true,
                message: `Transaction ${id} cancelled`,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error cancelling transaction', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to cancel transaction',
            });
        }
    });
    // ========================================================================
    // ESCALATION ENDPOINTS
    // ========================================================================
    /**
     * GET /escalations — List pending escalations
     */
    router.get('/escalations', async (req, res) => {
        try {
            logger.info('[DashboardAPI] GET /escalations');
            const escalations = await escalationQueue.getPendingEscalations();
            res.json({
                success: true,
                escalations,
                count: escalations.length,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error fetching escalations', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to fetch escalations',
            });
        }
    });
    /**
     * POST /escalations/:id/approve — Serigne approval
     */
    router.post('/escalations/:id/approve', async (req, res) => {
        try {
            const { id } = req.params;
            const { reason } = req.body;
            logger.info(`[DashboardAPI] POST /escalations/${id}/approve`);
            await escalationQueue.resolveEscalation(id, 'approve', {
                approvedBy: 'serigne@meta-dev.local', // From JWT in production
                reason: reason || 'Approved by Serigne',
            });
            res.json({
                success: true,
                message: `Escalation ${id} approved`,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error approving escalation', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to approve escalation',
            });
        }
    });
    /**
     * POST /escalations/:id/deny — Serigne denial
     */
    router.post('/escalations/:id/deny', async (req, res) => {
        try {
            const { id } = req.params;
            const { reason } = req.body;
            logger.info(`[DashboardAPI] POST /escalations/${id}/deny`);
            await escalationQueue.resolveEscalation(id, 'deny', {
                approvedBy: 'serigne@meta-dev.local', // From JWT in production
                reason: reason || 'Denied by Serigne',
            });
            res.json({
                success: true,
                message: `Escalation ${id} denied`,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error denying escalation', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to deny escalation',
            });
        }
    });
    /**
     * POST /escalations/:id/modify-policy — Serigne modify + retry
     */
    router.post('/escalations/:id/modify-policy', async (req, res) => {
        try {
            const { id } = req.params;
            const { modifications } = req.body;
            logger.info(`[DashboardAPI] POST /escalations/${id}/modify-policy`);
            // Modify escalation with new policy
            await escalationQueue.resolveEscalation(id, 'modify-policy', {
                approvedBy: 'serigne@meta-dev.local',
                policyModifications: modifications,
                reason: 'Policy modified by Serigne',
            });
            res.json({
                success: true,
                message: `Escalation ${id} resolved with policy modifications`,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error modifying escalation policy', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to modify escalation policy',
            });
        }
    });
    // ========================================================================
    // REPORTING ENDPOINTS
    // ========================================================================
    /**
     * GET /daily-report — Daily metrics
     */
    router.get('/daily-report', async (req, res) => {
        try {
            logger.info('[DashboardAPI] GET /daily-report');
            // Placeholder: In production, query daily_metrics table
            const report = {
                date: new Date().toISOString().split('T')[0],
                txCount: 0,
                txTotalAmount: 0,
                autonomousCount: 0,
                escalatedCount: 0,
                approvalRate: 0,
                activePolicies: 0,
                expiringPolicies30d: 0,
                alerts: [],
                unusualPatterns: [],
            };
            res.json({
                success: true,
                report,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error generating daily report', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to generate daily report',
            });
        }
    });
    /**
     * GET /audit-log — Query audit events
     */
    router.get('/audit-log', async (req, res) => {
        try {
            logger.info('[DashboardAPI] GET /audit-log');
            const limit = parseInt(req.query.limit) || 100;
            // Placeholder: In production, query audit_log table
            const events = [];
            res.json({
                success: true,
                events,
                count: events.length,
            });
        }
        catch (error) {
            logger.error('[DashboardAPI] Error querying audit log', { error });
            res.status(500).json({
                success: false,
                error: 'Failed to query audit log',
            });
        }
    });
    // ========================================================================
    // ERROR HANDLING MIDDLEWARE
    // ========================================================================
    /**
     * 404 handler
     */
    router.use((req, res) => {
        logger.warn(`[DashboardAPI] 404: ${req.method} ${req.path}`);
        res.status(404).json({
            success: false,
            error: 'Endpoint not found',
        });
    });
    return router;
}
export default createDashboardRouter;
//# sourceMappingURL=api.js.map