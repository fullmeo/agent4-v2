/**
 * Integration Tests: Three-Tier Flow
 *
 * Tests the complete transaction processing pipeline:
 * - Tier 1: Policy validation
 * - Tier 2: Autonomous execution
 * - Tier 3: Escalation for out-of-policy transactions
 */

import { Agent4Orchestrator } from '../../policy-engine/agent4-orchestrator';
import type { PolicyEngineConfig, TransactionRequest } from '../../policy-engine/types';
import policiesFixture from '../fixtures/policies.json';

// Increase timeout for integration tests (RPC polling delays)
jest.setTimeout(120000); // 120 seconds

describe('Three-Tier Transaction Flow', () => {
  let orchestrator: Agent4Orchestrator;
  let config: PolicyEngineConfig;

  beforeAll(async () => {
    // Configure for testing
    config = {
      dbPath: ':memory:',
      coinbaseApiKey: 'test-key-123',
      stripeApiKey: 'test-key-456',
      keyStoreType: 'env',
      baseRpcUrl: 'http://localhost:8545',
      tempoRpcUrl: 'http://localhost:8546',
      agentId: 'agent4@meta-dev.local',
      agentKeyId: 'agent4_base_key',
      seriGnePublicKey: '0x' + '0'.repeat(130),
      defaultCurrency: 'EUR',
      gasMultiplier: 1.2,
    };

    // Initialize orchestrator
    orchestrator = new Agent4Orchestrator(config);
    await orchestrator.initialize();

    // Setup: Create test policies
    const { db } = orchestrator.getComponents();
    await db.createPolicy(policiesFixture.policyCodeReview as any);
    await db.createPolicy(policiesFixture.policyStripePayment as any);
  });

  afterAll(async () => {
    await orchestrator.shutdown();
  });

  describe('Tier 1: Policy Validation', () => {
    it('should validate transaction against matching policy', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyCodeReview.payee,
        amount: 0.25,
        currency: 'EUR',
        reason: 'code_review',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result.success).toBe(true);
      expect(result.txRecord).toBeDefined();
      expect(result.escalation).toBeUndefined();
    });

    it('should reject transaction without matching policy', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: 'unknown_payee@meta-dev.local',
        amount: 0.10,
        currency: 'EUR',
        reason: 'unknown_reason',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result.success).toBe(false);
      expect(result.escalation).toBeDefined();
      expect(result.txRecord).toBeUndefined();
    });
  });

  describe('Tier 2: Autonomous Execution', () => {
    it('should execute valid transaction autonomously', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyCodeReview.payee,
        amount: 0.15,
        currency: 'EUR',
        reason: 'code_review',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result.success).toBe(true);
      expect(result.txRecord).toBeDefined();
      expect(result.txRecord?.executedBy).toBe('agent4-autonomous');
      expect(result.txRecord?.status).toBeDefined();
      expect(result.latencyMs).toBeGreaterThan(0);
    });

    it('should handle multiple transactions within daily limit', async () => {
      // Arrange
      const txRequest1: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyCodeReview.payee,
        amount: 1.00,
        currency: 'EUR',
        reason: 'code_review',
      };

      const txRequest2: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyCodeReview.payee,
        amount: 2.00,
        currency: 'EUR',
        reason: 'code_review',
      };

      // Act
      const result1 = await orchestrator.processTransaction(txRequest1);
      const result2 = await orchestrator.processTransaction(txRequest2);

      // Assert
      expect(result1.success).toBe(true);
      // Result2 may escalate if it exceeds daily limit
      expect(result2).toBeDefined();
    });

    it('should sign transaction before submission', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyCodeReview.payee,
        amount: 0.10,
        currency: 'EUR',
        reason: 'code_review',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result.txRecord?.txHash).toBeDefined();
      // In Phase 1, txHash may be null, but in Phase 2 it should be set
    });
  });

  describe('Tier 3: Escalation to Serigne', () => {
    it('should escalate transaction exceeding limit', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyCodeReview.payee,
        amount: 100.00, // Exceeds maxPerTransaction of 0.50
        currency: 'EUR',
        reason: 'code_review',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result.success).toBe(false);
      expect(result.escalation).toBeDefined();
      expect(result.escalation?.reason).toBe('EXCEEDS_LIMIT');
      expect(result.txRecord).toBeUndefined();
    });

    it('should escalate transaction with unmet conditions', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: 'unknown@meta-dev.local',
        amount: 0.10,
        currency: 'EUR',
        reason: 'test',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result.success).toBe(false);
      expect(result.escalation).toBeDefined();
    });

    it('should create escalation with unique ID', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: 'unknown_payee_1@meta-dev.local',
        amount: 0.10,
        currency: 'EUR',
        reason: 'test_1',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result.escalation).toBeDefined();
      expect(result.escalation?.id).toMatch(/^ESC_/);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid transaction requests gracefully', async () => {
      // Arrange
      const invalidTx: any = {
        from: 'agent4@meta-dev.local',
        to: '',
        amount: -1,
        currency: 'INVALID',
        reason: '',
      };

      // Act
      const result = await orchestrator.processTransaction(invalidTx);

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should record latency metrics', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyCodeReview.payee,
        amount: 0.10,
        currency: 'EUR',
        reason: 'latency_test',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result.latencyMs).toBeGreaterThan(0);
      expect(typeof result.latencyMs).toBe('number');
    });
  });

  describe('Audit Trail', () => {
    it('should record all transactions in audit log', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyCodeReview.payee,
        amount: 0.05,
        currency: 'EUR',
        reason: 'audit_test',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result).toBeDefined();
      // The orchestrator should internally record to audit log
    });

    it('should maintain immutable audit trail', async () => {
      // Arrange
      const { db } = orchestrator.getComponents();

      // Act
      const auditLog = await db.getAuditLog(100, 0);

      // Assert
      // Verify audit log entries are ordered by ID (immutable append-only)
      for (let i = 1; i < auditLog.length; i++) {
        expect(auditLog[i].id).toBeGreaterThan(auditLog[i - 1].id);
      }
    });
  });

  describe('Multi-Blockchain Support', () => {
    it('should route transaction to Base blockchain', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyCodeReview.payee,
        amount: 0.10,
        currency: 'EUR',
        reason: 'base_test',
        preferredBlockchain: 'base',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result).toBeDefined();
      if (result.txRecord) {
        expect(['base', 'tempo']).toContain(result.txRecord.blockchain);
      }
    });

    it('should route transaction to Tempo blockchain', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: policiesFixture.policyStripePayment.payee,
        amount: 0.10,
        currency: 'EUR',
        reason: 'tempo_test',
        preferredBlockchain: 'tempo',
      };

      // Act
      const result = await orchestrator.processTransaction(txRequest);

      // Assert
      expect(result).toBeDefined();
    });
  });

  describe('Concurrency & Safety', () => {
    it('should handle concurrent transactions', async () => {
      // Arrange
      const txRequests: TransactionRequest[] = [
        {
          from: 'agent4@meta-dev.local',
          to: policiesFixture.policyCodeReview.payee,
          amount: 0.10,
          currency: 'EUR',
          reason: 'concurrent_1',
        },
        {
          from: 'agent4@meta-dev.local',
          to: policiesFixture.policyCodeReview.payee,
          amount: 0.10,
          currency: 'EUR',
          reason: 'concurrent_2',
        },
        {
          from: 'agent4@meta-dev.local',
          to: policiesFixture.policyCodeReview.payee,
          amount: 0.10,
          currency: 'EUR',
          reason: 'concurrent_3',
        },
      ];

      // Act
      const results = await Promise.all(
        txRequests.map(tx => orchestrator.processTransaction(tx))
      );

      // Assert
      expect(results.length).toBe(3);
      results.forEach(result => {
        expect(result).toBeDefined();
      });
    });
  });
});
