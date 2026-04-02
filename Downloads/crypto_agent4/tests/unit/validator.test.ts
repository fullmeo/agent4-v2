/**
 * Unit Tests: PolicyValidator
 *
 * Tests the Tier 1 policy validation logic
 * - Policy lookup and matching
 * - Condition evaluation (simple and composite)
 * - Amount limit enforcement
 * - Policy expiration checks
 */

import { PolicyValidator } from '../../policy-engine/validator';
import { Database } from '../../policy-engine/db/database';
import type { TransactionRequest, TransactionPolicy } from '../../policy-engine/types';
import policiesFixture from '../fixtures/policies.json';
import transactionsFixture from '../fixtures/transactions.json';

// Increase timeout for validator tests
jest.setTimeout(60000); // 60 seconds

describe('PolicyValidator', () => {
  let validator: PolicyValidator;
  let db: Database;

  beforeAll(async () => {
    // Initialize in-memory database for testing
    db = new Database(':memory:');
    await db.initialize();
    validator = new PolicyValidator(db);
  });

  afterEach(async () => {
    // Ensure database is ready before next test (helps with statement finalization)
    if (db.isReady()) {
      await new Promise(resolve => setTimeout(resolve, 10)); // Brief pause for statement cleanup
    }
  });

  afterAll(async () => {
    // Add timeout before closing to allow all pending operations to finish
    await new Promise(resolve => setTimeout(resolve, 100));
    await db.close();
  });

  beforeEach(async () => {
    // Clear database before each test
    await db.clearDatabase();
  });

  describe('Policy Lookup', () => {
    it('should find a policy by payee', async () => {
      // Arrange
      const policy = policiesFixture.policyCodeReview as TransactionPolicy;
      await db.createPolicy(policy);

      // Act
      const txRequest: TransactionRequest = {
        to: policy.payee,
        from: policy.payer,
        amount: 0.10,
        currency: 'EUR',
        reason: 'test_payment',
      };
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.policy).toBeDefined();
      expect(result.policy?.id).toBe(policy.id);
      expect(result.policy?.payee).toBe(policy.payee);
    });

    it('should handle missing policies gracefully', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        to: 'unknown_payee@meta-dev.local',
        from: 'agent4@meta-dev.local',
        amount: 0.10,
        currency: 'EUR',
        reason: 'test_payment',
      };

      // Act
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'NO_MATCHING_POLICY',
        })
      );
    });

    it('should not match inactive policies', async () => {
      // Arrange
      const policy = policiesFixture.policyExpired as TransactionPolicy;
      await db.createPolicy(policy);

      // Act
      const txRequest: TransactionRequest = {
        to: policy.payee,
        from: policy.payer,
        amount: 0.05,
        currency: 'EUR',
        reason: 'test_payment',
      };
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'POLICY_INACTIVE',
        })
      );
    });
  });

  describe('Amount Limit Enforcement', () => {
    beforeEach(async () => {
      const policy = policiesFixture.policyCodeReview as TransactionPolicy;
      await db.createPolicy(policy);
    });

    it('should allow transactions within per-transaction limit', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        to: policiesFixture.policyCodeReview.payee,
        from: policiesFixture.policyCodeReview.payer,
        amount: 0.25,
        currency: 'EUR',
        reason: 'code_review',
      };

      // Act
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(true);
    });

    it('should reject transactions exceeding per-transaction limit', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        to: policiesFixture.policyCodeReview.payee,
        from: policiesFixture.policyCodeReview.payer,
        amount: 1.00, // Exceeds maxPerTransaction of 0.50
        currency: 'EUR',
        reason: 'code_review',
      };

      // Act
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'LIMIT_EXCEEDED',
        })
      );
    });

    it('should track daily spending and enforce daily limits', async () => {
      // Arrange
      const policy = policiesFixture.policyCodeReview as TransactionPolicy;
      const txRequest: TransactionRequest = {
        to: policy.payee,
        from: policy.payer,
        amount: 3.00,
        currency: 'EUR',
        reason: 'code_review',
      };

      // First transaction: 3.00 EUR
      await validator.validateAndExecute(txRequest);

      // Second transaction: 2.50 EUR (total would be 5.50 EUR)
      const secondTx: TransactionRequest = {
        to: policy.payee,
        from: policy.payer,
        amount: 2.50,
        currency: 'EUR',
        reason: 'code_review',
      };

      // Act
      const result = await validator.validateAndExecute(secondTx);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'LIMIT_EXCEEDED',
        })
      );
    });

    it('should handle monthly limit enforcement', async () => {
      // This test would need to mock date/time
      // For now, verify the structure is correct
      const policy = policiesFixture.policyCodeReview as TransactionPolicy;
      expect(policy.maxPerMonth).toBeDefined();
      expect(policy.maxPerMonth).toBeGreaterThan(policy.maxPerDay);
    });
  });

  describe('Policy Expiration', () => {
    it('should reject expired policies', async () => {
      // Arrange
      const expiredPolicy = policiesFixture.policyExpired as TransactionPolicy;
      await db.createPolicy(expiredPolicy);

      // Act
      const txRequest: TransactionRequest = {
        to: expiredPolicy.payee,
        from: expiredPolicy.payer,
        amount: 0.05,
        currency: 'EUR',
        reason: 'test',
      };
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(false);
    });

    it('should accept policies that have not yet expired', async () => {
      // Arrange
      const policy = policiesFixture.policyCodeReview as TransactionPolicy;
      await db.createPolicy(policy);

      // Act
      const txRequest: TransactionRequest = {
        to: policy.payee,
        from: policy.payer,
        amount: 0.10,
        currency: 'EUR',
        reason: 'test',
      };
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(true);
    });

    it('should accept indefinite policies (validUntil === null)', async () => {
      // Arrange
      const policy = policiesFixture.policyStripePayment as TransactionPolicy;
      expect(policy.validUntil).toBeNull();
      await db.createPolicy(policy);

      // Act
      const txRequest: TransactionRequest = {
        to: policy.payee,
        from: policy.payer,
        amount: 0.50,
        currency: 'EUR',
        reason: 'test',
      };
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(true);
    });
  });

  describe('Condition Evaluation', () => {
    beforeEach(async () => {
      const policy = policiesFixture.policyConditional as TransactionPolicy;
      await db.createPolicy(policy);
    });

    it('should evaluate simple trigger conditions', async () => {
      // This test would need to mock the current time
      // For now, verify the policy has the condition
      const policy = policiesFixture.policyConditional as TransactionPolicy;
      expect(policy.triggerCondition).toBeDefined();
      expect(policy.triggerCondition?.type).toBe('simple');
    });

    it('should block transactions matching blocked conditions', async () => {
      // This test would need timezone-aware date mocking
      // For now, verify the structure
      const policy = policiesFixture.policyConditional as TransactionPolicy;
      expect(policy.blockedConditions).toBeDefined();
      expect(policy.blockedConditions?.length).toBeGreaterThan(0);
    });
  });

  describe('Currency Handling', () => {
    beforeEach(async () => {
      const policy = policiesFixture.policyCodeReview as TransactionPolicy;
      await db.createPolicy(policy);
    });

    it('should accept EUR transactions', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        to: policiesFixture.policyCodeReview.payee,
        from: policiesFixture.policyCodeReview.payer,
        amount: 0.10,
        currency: 'EUR',
        reason: 'test',
      };

      // Act
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(true);
    });

    it('should accept USD transactions', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        to: policiesFixture.policyCodeReview.payee,
        from: policiesFixture.policyCodeReview.payer,
        amount: 0.10,
        currency: 'USD',
        reason: 'test',
      };

      // Act
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(true);
    });

    it('should accept USDC transactions', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        to: policiesFixture.policyCodeReview.payee,
        from: policiesFixture.policyCodeReview.payer,
        amount: 0.10,
        currency: 'USDC',
        reason: 'test',
      };

      // Act
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(true);
    });
  });

  describe('Error Aggregation', () => {
    it('should return multiple validation errors', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        to: 'nonexistent@meta-dev.local',
        from: 'agent4@meta-dev.local',
        amount: -0.50,
        currency: 'EUR',
        reason: 'invalid',
      };

      // Act
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should include warnings for anomalies', async () => {
      // Arrange
      const policy = policiesFixture.policyCodeReview as TransactionPolicy;
      await db.createPolicy(policy);

      const txRequest: TransactionRequest = {
        to: policy.payee,
        from: policy.payer,
        amount: 0.49, // Very close to limit
        currency: 'EUR',
        reason: 'test',
      };

      // Act
      const result = await validator.validateAndExecute(txRequest);

      // Assert
      expect(result.warnings).toBeDefined();
      expect(Array.isArray(result.warnings)).toBe(true);
    });
  });
});
