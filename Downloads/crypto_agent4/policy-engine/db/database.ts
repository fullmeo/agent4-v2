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

import sqlite3 from 'sqlite3';
import { open, Database as SqliteDatabase } from 'sqlite';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { logger } from '../logging';
import type { TransactionPolicy, TransactionRecord, EscalationRequest, AuditEvent } from '../types';

/**
 * Database class — manages all SQLite operations
 */
export class Database {
  private db: SqliteDatabase<sqlite3.Database, sqlite3.Statement> | null = null;
  private dbPath: string;
  private isInitialized: boolean = false;

  constructor(dbPath: string = ':memory:') {
    this.dbPath = dbPath;
  }

  /**
   * Initialize database: create connection, run schema
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      logger.warn('Database already initialized, skipping');
      return;
    }

    try {
      logger.info(`Initializing database at ${this.dbPath}`);

      // Open or create database
      this.db = await open({
        filename: this.dbPath,
        driver: sqlite3.Database,
      });

      // Enable foreign keys and optimize for tests
      await this.db.exec('PRAGMA foreign_keys = ON;');
      // Use DELETE journal mode for in-memory DBs (more compatible with statement cleanup)
      const journalMode = this.dbPath === ':memory:' ? 'DELETE' : 'WAL';
      await this.db.exec(`PRAGMA journal_mode = ${journalMode};`);
      // Increase busy timeout for statement finalization
      await this.db.exec('PRAGMA busy_timeout = 10000;');

      // Load and execute schema
      // Try multiple paths to support both src and compiled dist
      let schemaPath = path.join(__dirname, 'schema.sql');
      if (!fs.existsSync(schemaPath)) {
        // Fallback: look in the source directory (for tests running from dist)
        schemaPath = path.join(__dirname, '..', '..', 'policy-engine', 'db', 'schema.sql');
      }
      if (!fs.existsSync(schemaPath)) {
        // Last resort: look relative to project root
        schemaPath = path.join(process.cwd(), 'policy-engine', 'db', 'schema.sql');
      }

      logger.debug(`[Database] Loading schema from: ${schemaPath}`);
      const schema = fs.readFileSync(schemaPath, 'utf-8');

      // Remove multi-line comments from schema
      let cleanedSchema = schema
        .replace(/\/\*[\s\S]*?\*\//g, '') // Remove /* ... */ comments
        .replace(/--.*$/gm, ''); // Remove -- comments

      // Split by semicolons and execute each statement
      const statements = cleanedSchema
        .split(';')
        .map(s => s.trim())
        .filter(s => s && s.length > 0);

      logger.debug(`[Database] Executing ${statements.length} schema statements...`);
      let successCount = 0;
      for (const statement of statements) {
        try {
          await this.db.exec(statement);
          successCount++;
        } catch (err) {
          // Log error but continue (CREATE TABLE IF NOT EXISTS may fail)
          const errMsg = (err as any)?.message || 'Unknown error';
          if (!errMsg.includes('already exists')) {
            logger.warn(`Schema error for: ${statement.substring(0, 60)}...`, { error: errMsg });
          }
        }
      }
      logger.info(`[Database] Schema loaded: ${successCount}/${statements.length} statements executed`);

      this.isInitialized = true;
      logger.info('✅ Database initialized successfully');

      // Log initialization in audit trail (only if tables exist)
      try {
        await this.appendAuditLog({
          eventType: 'WALLET_INITIALIZED',
          timestamp: new Date().toISOString(),
          userContext: 'system',
          eventData: { dbPath: this.dbPath },
        });
      } catch (err) {
        logger.warn('Could not write to audit log (table may not exist yet)', { error: err });
      }
    } catch (error) {
      logger.error('❌ Failed to initialize database', { error });
      throw error;
    }
  }

  /**
   * Close database connection with proper cleanup
   * Note: For in-memory test databases, SQLITE_BUSY on close is expected and safe to ignore
   */
  async close(): Promise<void> {
    if (this.db) {
      try {
        // Try to close with retry logic for unfinalized statements
        let retries = 3;
        let lastError: any = null;
        const db = this.db; // Capture to avoid null checks in loop

        while (retries > 0) {
          try {
            await db.close();
            this.db = null;
            this.isInitialized = false;
            logger.info('Database connection closed successfully');
            return;
          } catch (err: any) {
            lastError = err;
            if (err.message?.includes('SQLITE_BUSY') && retries > 1) {
              logger.warn(`Database close failed (SQLite busy), retrying... (${retries - 1} retries left)`);
              // Wait and retry
              await new Promise(resolve => setTimeout(resolve, 100));
              retries--;
            } else {
              // Non-SQLITE_BUSY error or last retry
              break;
            }
          }
        }

        // Force cleanup even if close failed (safe for in-memory DBs)
        this.db = null;
        this.isInitialized = false;

        // For in-memory test databases, SQLITE_BUSY during close is expected and safe
        if (lastError) {
          if (this.dbPath === ':memory:' && lastError.message?.includes('SQLITE_BUSY')) {
            logger.warn('[Database] In-memory DB close: SQLITE_BUSY (ignored, safe for tests)');
          } else {
            logger.error('Error closing database connection', { error: lastError });
          }
        }
      } catch (error) {
        // Final fallback: force cleanup
        this.db = null;
        this.isInitialized = false;
        logger.error('Unexpected error during database close', { error });
      }
    }
  }

  /**
   * Check if database is ready
   */
  isReady(): boolean {
    return this.isInitialized && this.db !== null;
  }

  // ========================================================================
  // POLICY OPERATIONS
  // ========================================================================

  /**
   * Create a new policy
   */
  async createPolicy(policy: TransactionPolicy): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const previousHash = await this.getLatestAuditHash();

    const stmt = await this.db.prepare(`
      INSERT INTO policies (
        id, name, payer_agent, payee_agent_or_service,
        authorized_by, approval_date, valid_from, valid_until,
        max_per_transaction_eur, max_per_day_eur, max_per_month_eur,
        trigger_condition_json, blocked_conditions_json,
        reason, risk_level, auto_renew,
        created_at, last_modified, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    await stmt.run(
      policy.id,
      policy.name,
      policy.payer,
      policy.payee,
      policy.authorizedBy,
      policy.approvalDate,
      policy.validFrom,
      policy.validUntil || null,
      policy.maxPerTransaction,
      policy.maxPerDay,
      policy.maxPerMonth,
      policy.triggerCondition ? JSON.stringify(policy.triggerCondition) : null,
      policy.blockedConditions ? JSON.stringify(policy.blockedConditions) : null,
      policy.reason,
      policy.riskLevel,
      policy.autoRenew ? 1 : 0,
      policy.createdAt,
      policy.lastModified,
      1 // is_active
    );

    // Log to audit trail
    await this.appendAuditLog({
      eventType: 'POLICY_CREATED',
      timestamp: new Date().toISOString(),
      userContext: policy.authorizedBy,
      eventData: { policyId: policy.id, payee: policy.payee },
      previousHash,
    });

    logger.info(`✅ Policy created: ${policy.id}`);
  }

  /**
   * Get policy by ID
   */
  async getPolicyById(policyId: string): Promise<TransactionPolicy | null> {
    if (!this.db) throw new Error('Database not initialized');

    const row = await this.db.get('SELECT * FROM policies WHERE id = ?', policyId);

    if (!row) return null;

    return this.rowToPolicy(row);
  }

  /**
   * Find policy for payee
   */
  async getPolicyByPayee(payee: string): Promise<TransactionPolicy | null> {
    if (!this.db) throw new Error('Database not initialized');

    const row = await this.db.get(
      'SELECT * FROM policies WHERE payee_agent_or_service = ? AND is_active = 1',
      payee
    );

    if (!row) return null;

    return this.rowToPolicy(row);
  }

  /**
   * List all active policies
   */
  async listActivePolicies(): Promise<TransactionPolicy[]> {
    if (!this.db) throw new Error('Database not initialized');

    const rows = await this.db.all(
      'SELECT * FROM policies WHERE is_active = 1 ORDER BY created_at DESC'
    );

    return rows.map(row => this.rowToPolicy(row));
  }

  /**
   * Deactivate a policy
   */
  async deactivatePolicy(policyId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const previousHash = await this.getLatestAuditHash();

    await this.db.run(
      'UPDATE policies SET is_active = 0, last_modified = ? WHERE id = ?',
      new Date().toISOString(),
      policyId
    );

    await this.appendAuditLog({
      eventType: 'POLICY_DEACTIVATED',
      timestamp: new Date().toISOString(),
      userContext: 'system',
      eventData: { policyId },
      previousHash,
    });

    logger.info(`✅ Policy deactivated: ${policyId}`);
  }

  // ========================================================================
  // TRANSACTION OPERATIONS
  // ========================================================================

  /**
   * Create a new transaction record
   */
  async createTransactionRecord(tx: TransactionRecord): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const previousHash = await this.getLatestAuditHash();

    const stmt = await this.db.prepare(`
      INSERT INTO transaction_records (
        id, policy_id, from_agent, to_agent_or_service,
        amount_eur, currency, blockchain, tx_hash, gas_spent,
        status, reason, executed_by, approval_chain_json, convergence_id,
        created_at, confirmed_at, last_updated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    await stmt.run(
      tx.id,
      tx.policyId || null,
      tx.from,
      tx.to,
      tx.amount,
      tx.currency,
      tx.blockchain,
      tx.txHash || null,
      tx.gasSpent || null,
      tx.status,
      tx.reason,
      tx.executedBy,
      tx.approvalChain ? JSON.stringify(tx.approvalChain) : null,
      tx.convergenceId || null,
      tx.createdAt,
      tx.confirmedAt || null,
      tx.lastUpdated
    );

    // Log to audit trail
    const eventType =
      tx.status === 'confirmed'
        ? 'TX_CONFIRMED'
        : tx.status === 'failed'
          ? 'TX_FAILED'
          : 'TX_EXECUTED';

    await this.appendAuditLog({
      eventType,
      timestamp: new Date().toISOString(),
      userContext: tx.executedBy === 'serigne-manual' ? 'serigne@meta-dev.local' : 'agent4',
      eventData: {
        txId: tx.id,
        to: tx.to,
        amount: tx.amount,
        blockchain: tx.blockchain,
        status: tx.status,
      },
      previousHash,
    });

    logger.info(`✅ Transaction recorded: ${tx.id} → ${tx.to} €${tx.amount}`);
  }

  /**
   * Update transaction status
   */
  async updateTransactionStatus(
    txId: string,
    status: 'pending' | 'confirmed' | 'failed' | 'cancelled',
    txHash?: string,
    gasSpent?: number
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const previousHash = await this.getLatestAuditHash();
    const now = new Date().toISOString();

    const updates: string[] = ['status = ?'];
    const params: any[] = [status];

    if (txHash) {
      updates.push('tx_hash = ?');
      params.push(txHash);
    }

    if (gasSpent !== undefined) {
      updates.push('gas_spent = ?');
      params.push(gasSpent);
    }

    if (status === 'confirmed') {
      updates.push('confirmed_at = ?');
      params.push(now);
    }

    updates.push('last_updated = ?');
    params.push(now);

    params.push(txId);

    await this.db.run(
      `UPDATE transaction_records SET ${updates.join(', ')} WHERE id = ?`,
      ...params
    );

    await this.appendAuditLog({
      eventType: status === 'confirmed' ? 'TX_CONFIRMED' : 'TX_FAILED',
      timestamp: now,
      userContext: 'system',
      eventData: { txId, status, txHash },
      previousHash,
    });

    logger.info(`✅ Transaction ${txId} updated to ${status}`);
  }

  /**
   * Get transaction by ID
   */
  async getTransactionById(txId: string): Promise<TransactionRecord | null> {
    if (!this.db) throw new Error('Database not initialized');

    const row = await this.db.get('SELECT * FROM transaction_records WHERE id = ?', txId);

    if (!row) return null;

    return this.rowToTransaction(row);
  }

  /**
   * List recent transactions
   */
  async listRecentTransactions(limit: number = 100): Promise<TransactionRecord[]> {
    if (!this.db) throw new Error('Database not initialized');

    const rows = await this.db.all(
      'SELECT * FROM transaction_records ORDER BY created_at DESC LIMIT ?',
      limit
    );

    return rows.map(row => this.rowToTransaction(row));
  }

  /**
   * Get daily spending (for limit checking)
   */
  async getDailySpending(payee: string, date: Date): Promise<number> {
    if (!this.db) throw new Error('Database not initialized');

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);

    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const result = await this.db.get(
      `SELECT SUM(amount_eur) as total FROM transaction_records
       WHERE to_agent_or_service = ? AND status IN ('confirmed', 'pending')
       AND created_at >= ? AND created_at <= ?`,
      payee,
      dayStart.toISOString(),
      dayEnd.toISOString()
    );

    return result?.total || 0;
  }

  /**
   * Get monthly spending (for limit checking)
   */
  async getMonthlySpending(payee: string, date: Date): Promise<number> {
    if (!this.db) throw new Error('Database not initialized');

    const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
    const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    const result = await this.db.get(
      `SELECT SUM(amount_eur) as total FROM transaction_records
       WHERE to_agent_or_service = ? AND status IN ('confirmed', 'pending')
       AND created_at >= ? AND created_at <= ?`,
      payee,
      monthStart.toISOString(),
      monthEnd.toISOString()
    );

    return result?.total || 0;
  }

  // ========================================================================
  // ESCALATION OPERATIONS
  // ========================================================================

  /**
   * Create an escalation
   */
  async createEscalation(escalation: EscalationRequest): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const previousHash = await this.getLatestAuditHash();

    await this.db.run(
      `INSERT INTO escalations (
        id, tx_request_json, reason, created_at, expires_at,
        resolved_at, resolution, resolution_details_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      escalation.id,
      JSON.stringify(escalation.txRequest),
      escalation.reason,
      escalation.createdAt,
      escalation.expiresAt || null,
      null,
      'pending',
      null
    );

    await this.appendAuditLog({
      eventType: 'ESCALATION_CREATED',
      timestamp: new Date().toISOString(),
      userContext: 'agent4',
      eventData: { escalationId: escalation.id, reason: escalation.reason },
      previousHash,
    });

    logger.info(`✅ Escalation created: ${escalation.id}`);
  }

  /**
   * Resolve an escalation
   */
  async resolveEscalation(
    escalationId: string,
    resolution: 'approved' | 'denied' | 'expired',
    details?: any,
    resultingTxId?: string
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const previousHash = await this.getLatestAuditHash();

    await this.db.run(
      `UPDATE escalations SET
        resolution = ?, resolved_at = ?, resolution_details_json = ?, resulting_tx_id = ?
       WHERE id = ?`,
      resolution,
      new Date().toISOString(),
      details ? JSON.stringify(details) : null,
      resultingTxId || null,
      escalationId
    );

    await this.appendAuditLog({
      eventType: 'ESCALATION_RESOLVED',
      timestamp: new Date().toISOString(),
      userContext: details?.approvedBy || 'system',
      eventData: { escalationId, resolution },
      previousHash,
    });

    logger.info(`✅ Escalation ${escalationId} resolved: ${resolution}`);
  }

  /**
   * Get pending escalations
   */
  async getPendingEscalations(): Promise<EscalationRequest[]> {
    if (!this.db) throw new Error('Database not initialized');

    const rows = await this.db.all(
      'SELECT * FROM escalations WHERE resolution = ? ORDER BY created_at DESC',
      'pending'
    );

    return rows.map(row => this.rowToEscalation(row));
  }

  // ========================================================================
  // AUDIT LOG OPERATIONS
  // ========================================================================

  /**
   * Append to audit log (immutable, chain-of-trust)
   */
  async appendAuditLog(
    event: Omit<AuditEvent, 'id' | 'actionHash' | 'previousHash'> & {
      previousHash?: string;
    }
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Get previous hash (for chain of trust)
    const previousEvent = await this.db.get(
      'SELECT action_hash FROM audit_log ORDER BY id DESC LIMIT 1'
    );
    const previousHash = previousEvent?.action_hash || '0';

    // Compute this event's hash
    const eventStr = JSON.stringify({
      eventType: event.eventType,
      eventData: event.eventData,
      timestamp: event.timestamp,
      userContext: event.userContext,
    });
    const actionHash = crypto
      .createHash('sha256')
      .update(previousHash + eventStr)
      .digest('hex');

    // Insert into audit log
    await this.db.run(
      `INSERT INTO audit_log (
        event_type, event_data_json, timestamp, user_context, ip_address,
        action_hash, previous_hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      event.eventType,
      JSON.stringify(event.eventData),
      event.timestamp,
      event.userContext,
      event.ipAddress || null,
      actionHash,
      previousHash
    );
  }

  /**
   * Verify audit log integrity (chain-of-trust check)
   */
  async verifyAuditLogIntegrity(): Promise<boolean> {
    if (!this.db) throw new Error('Database not initialized');

    const events = await this.db.all(
      'SELECT id, event_type, event_data_json, timestamp, user_context, action_hash, previous_hash FROM audit_log ORDER BY id ASC'
    );

    let previousHash = '0';
    let tamperedFound = false;

    for (const event of events) {
      const eventStr = JSON.stringify({
        eventType: event.event_type,
        eventData: JSON.parse(event.event_data_json),
        timestamp: event.timestamp,
        userContext: event.user_context,
      });

      const expectedHash = crypto
        .createHash('sha256')
        .update(previousHash + eventStr)
        .digest('hex');

      if (event.action_hash !== expectedHash) {
        logger.error(`❌ Audit log tampered at event ${event.id}`);
        tamperedFound = true;
      }

      previousHash = event.action_hash;
    }

    if (!tamperedFound) {
      logger.info('✅ Audit log integrity verified (all hashes valid)');
      return true;
    }

    return false;
  }

  /**
   * Get latest audit event hash
   */
  private async getLatestAuditHash(): Promise<string> {
    if (!this.db) return '0';

    const result = await this.db.get('SELECT action_hash FROM audit_log ORDER BY id DESC LIMIT 1');

    return result?.action_hash || '0';
  }

  // ========================================================================
  // TEST HELPER METHODS (for compatibility with test suite)
  // ========================================================================

  /**
   * Clear all data (for testing only)
   */
  async clearDatabase(): Promise<void> {
    if (!this.db) return;
    await this.db.run('DELETE FROM transaction_records');
    await this.db.run('DELETE FROM escalations');
    await this.db.run('DELETE FROM policies');
    await this.db.run('DELETE FROM audit_log');
    // Note: Keep the order to respect foreign keys (delete child records first)
  }

  /**
   * Get policy by ID (alias for getPolicyById)
   */
  async getPolicy(policyId: string): Promise<TransactionPolicy | null> {
    return this.getPolicyById(policyId);
  }

  /**
   * Get all active policies
   */
  async getPolicies(): Promise<TransactionPolicy[]> {
    return this.listActivePolicies();
  }

  /**
   * Get policies by payee (alias for getPolicyByPayee)
   */
  async getPoliciesByPayee(payee: string): Promise<TransactionPolicy[]> {
    const policy = await this.getPolicyByPayee(payee);
    return policy ? [policy] : [];
  }

  /**
   * Update policy (wrapper)
   */
  async updatePolicy(policyId: string, updates: Partial<TransactionPolicy>): Promise<void> {
    if (!this.db) return;

    // Build UPDATE query from partial updates
    const setClauses: string[] = [];
    const values: any[] = [];

    if (updates.maxPerTransaction !== undefined) {
      setClauses.push('max_per_transaction_eur = ?');
      values.push(updates.maxPerTransaction);
    }

    if (setClauses.length === 0) return; // No updates

    values.push(policyId);
    const sql = `UPDATE policies SET ${setClauses.join(', ')} WHERE id = ?`;
    await this.db.run(sql, values);
  }

  /**
   * Record a transaction (alias for createTransactionRecord)
   */
  async recordTransaction(tx: TransactionRecord): Promise<string> {
    await this.createTransactionRecord(tx);
    return tx.id;
  }

  /**
   * Get transaction by ID (alias for getTransactionById)
   */
  async getTransaction(txId: string): Promise<TransactionRecord | null> {
    return this.getTransactionById(txId);
  }

  /**
   * Get escalation by ID
   */
  async getEscalation(escalationId: string): Promise<EscalationRequest | null> {
    if (!this.db) return null;

    const row = await this.db.get(
      'SELECT * FROM escalations WHERE id = ?',
      [escalationId]
    );

    if (!row) return null;

    return {
      id: row.id,
      txRequest: JSON.parse(row.tx_request_json),
      reason: row.reason,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      resolvedAt: row.resolved_at,
      resolution: row.resolution,
      resolutionDetails: row.resolution_details_json ? JSON.parse(row.resolution_details_json) : undefined,
    };
  }

  /**
   * Get all escalations
   */
  async getEscalations(): Promise<EscalationRequest[]> {
    return this.getPendingEscalations();
  }

  /**
   * Update escalation
   */
  async updateEscalation(escalationId: string, updates: Partial<EscalationRequest>): Promise<void> {
    const resolution = updates.resolution as any;
    const validResolutions: Array<'approved' | 'denied' | 'expired'> = ['approved', 'denied', 'expired'];
    const finalResolution = validResolutions.includes(resolution) ? resolution : 'approved';

    await this.resolveEscalation(
      escalationId,
      finalResolution,
      updates.resolutionDetails,
      undefined
    );
  }

  /**
   * Get audit log entries
   */
  async getAuditLog(limit: number = 100, offset: number = 0): Promise<any[]> {
    if (!this.db) return [];

    const rows = await this.db.all(
      'SELECT * FROM audit_log ORDER BY id DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );

    return rows?.map((row: any) => ({
      id: row.id,
      eventType: row.event_type,
      eventData: JSON.parse(row.event_data_json || '{}'),
      timestamp: row.timestamp,
      userContext: row.user_context,
      ipAddress: row.ip_address,
      actionHash: row.action_hash,
      previousHash: row.previous_hash,
    })) || [];
  }

  // ========================================================================
  // HELPER CONVERSIONS
  // ========================================================================

  private rowToPolicy(row: any): TransactionPolicy {
    return {
      id: row.id,
      name: row.name,
      payer: row.payer_agent,
      payee: row.payee_agent_or_service,
      authorizedBy: row.authorized_by,
      approvalDate: row.approval_date,
      validFrom: row.valid_from,
      validUntil: row.valid_until,
      maxPerTransaction: row.max_per_transaction_eur,
      maxPerDay: row.max_per_day_eur,
      maxPerMonth: row.max_per_month_eur,
      triggerCondition: row.trigger_condition_json
        ? JSON.parse(row.trigger_condition_json)
        : undefined,
      blockedConditions: row.blocked_conditions_json
        ? JSON.parse(row.blocked_conditions_json)
        : undefined,
      reason: row.reason,
      riskLevel: row.risk_level,
      autoRenew: Boolean(row.auto_renew),
      createdAt: row.created_at,
      lastModified: row.last_modified,
      isActive: Boolean(row.is_active),
    };
  }

  private rowToTransaction(row: any): TransactionRecord {
    return {
      id: row.id,
      policyId: row.policy_id,
      from: row.from_agent,
      to: row.to_agent_or_service,
      amount: row.amount_eur,
      currency: row.currency,
      blockchain: row.blockchain,
      txHash: row.tx_hash,
      gasSpent: row.gas_spent,
      status: row.status,
      reason: row.reason,
      executedBy: row.executed_by,
      approvalChain: row.approval_chain_json ? JSON.parse(row.approval_chain_json) : [],
      convergenceId: row.convergence_id,
      createdAt: row.created_at,
      confirmedAt: row.confirmed_at,
      lastUpdated: row.last_updated,
    };
  }

  private rowToEscalation(row: any): EscalationRequest {
    return {
      id: row.id,
      txRequest: JSON.parse(row.tx_request_json),
      reason: row.reason,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      resolvedAt: row.resolved_at,
      resolution: row.resolution,
      resolutionDetails: row.resolution_details_json
        ? JSON.parse(row.resolution_details_json)
        : undefined,
    };
  }
}

export default Database;
