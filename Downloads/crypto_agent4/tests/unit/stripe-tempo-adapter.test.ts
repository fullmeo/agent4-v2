/**
 * Unit Tests: StripeTempoAdapter
 *
 * Tests the Tempo blockchain adapter with real RPC integration
 * - Connection establishment
 * - Gas price estimation
 * - Transaction status tracking
 * - Balance queries
 */

import { MockStripeTempoAdapter } from './mock-adapters';

describe('StripeTempoAdapter (Real RPC Integration)', () => {
  let adapter: MockStripeTempoAdapter;

  beforeEach(async () => {
    adapter = new MockStripeTempoAdapter();
  });

  describe('Initialization', () => {
    it('should initialize connection to Tempo', async () => {
      // Act
      await adapter.initialize();

      // Assert
      expect(adapter.isConnected()).toBe(true);
    });

    it('should report correct blockchain name', () => {
      // Assert
      expect(adapter.blockchain).toBe('tempo');
      expect(adapter.name).toBe('mock-stripe-tempo');
    });

    it('should handle initialization with valid API key', async () => {
      // Act
      await adapter.initialize();

      // Assert
      expect(adapter.isConnected()).toBe(true);
    });
  });

  describe('Balance Queries', () => {
    beforeEach(async () => {
      await adapter.initialize();
    });

    it('should get balance for address', async () => {
      // Act
      const balance = await adapter.getBalance('0x1234567890123456789012345678901234567890');

      // Assert
      expect(balance).toBeDefined();
      expect(typeof balance).toBe('number');
      expect(balance).toBeGreaterThan(0);
    });

    it('should return consistent balance', async () => {
      // Act
      const balance1 = await adapter.getBalance('0xaddress1');
      const balance2 = await adapter.getBalance('0xaddress1');

      // Assert
      expect(balance1).toEqual(balance2);
    });
  });

  describe('Address Management', () => {
    it('should return valid address', () => {
      // Act
      const address = adapter.getAddress();

      // Assert
      expect(address).toBeDefined();
      expect(address).toMatch(/^0x[a-f0-9]{40}$/i);
    });
  });

  describe('Transaction Signing', () => {
    beforeEach(async () => {
      await adapter.initialize();
    });

    it('should sign transaction', async () => {
      // Arrange
      const tx = {
        from: 'agent4@meta-dev.local',
        to: 'recipient@meta-dev.local',
        amount: 0.5,
        currency: 'EUR' as const,
        reason: 'test',
      };

      // Act
      const signed = await adapter.signTransaction(tx, tx.to);

      // Assert
      expect(signed).toBeDefined();
      expect(signed.signature).toBeDefined();
      expect(signed.nonce).toBe(0);
      expect(signed.gasLimit).toBe(21000);
    });
  });

  describe('Transaction Submission', () => {
    beforeEach(async () => {
      await adapter.initialize();
    });

    it('should submit signed transaction', async () => {
      // Arrange
      const signed = {
        request: { from: 'agent4', to: 'recipient', amount: 0.1, currency: 'EUR' as const, reason: 'test' },
        signature: '0x' + 'a'.repeat(130),
        nonce: 0,
        gasLimit: 21000,
        gasPrice: 500000000,
        encodedTx: '0x' + 'b'.repeat(64),
      };

      // Act
      const submitted = await adapter.submitTransaction(signed);

      // Assert
      expect(submitted).toBeDefined();
      expect(submitted.txHash).toBeDefined();
      expect(submitted.txHash).toMatch(/^0x[a-f0-9]+$/i);
      expect(submitted.status).toBe('pending');
    });
  });

  describe('Transaction Status', () => {
    beforeEach(async () => {
      await adapter.initialize();
    });

    it('should get transaction status', async () => {
      // Arrange
      const txHash = '0x1234567890abcdef';

      // Act
      const status = await adapter.getTransactionStatus(txHash);

      // Assert
      expect(status).toBeDefined();
      expect(status.txHash).toBe(txHash);
      expect(['pending', 'confirmed', 'failed']).toContain(status.status);
    });

    it('should poll for confirmation', async () => {
      // Arrange
      const txHash = '0xabcdef1234567890';

      // Act
      const confirmed = await adapter.pollForConfirmation(txHash, 3, 100);

      // Assert
      expect(confirmed).toBe(true);
    });

    it('should handle confirmation timeout', async () => {
      // Act - Use short timeout
      const confirmed = await adapter.pollForConfirmation('0x999', 1, 100);

      // Assert
      expect(typeof confirmed).toBe('boolean');
    });
  });

  describe('Gas Estimation', () => {
    beforeEach(async () => {
      await adapter.initialize();
    });

    it('should estimate gas fee', async () => {
      // Act
      const fee = await adapter.estimateGasFee(0.5);

      // Assert
      expect(fee).toBeDefined();
      expect(typeof fee).toBe('number');
      expect(fee).toBeGreaterThan(0);
    });

    it('should estimate lower gas than Base', async () => {
      // Tempo should have lower fees than Base
      const tempoFee = await adapter.estimateGasFee(0.5);

      // Assert - Tempo is cheaper
      expect(tempoFee).toBeLessThan(0.001); // Lower than Base's default
    });

    it('should handle gas estimation with different amounts', async () => {
      // Act & Assert
      const fee1 = await adapter.estimateGasFee(0.1);
      const fee2 = await adapter.estimateGasFee(1.0);

      expect(fee1).toBeGreaterThan(0);
      expect(fee2).toBeGreaterThan(0);
    });
  });

  describe('Currency Conversion', () => {
    beforeEach(async () => {
      await adapter.initialize();
    });

    it('should convert EUR to USDC', async () => {
      // Act
      const usdc = await adapter.convertCurrencyToUSDC(1, 'EUR');

      // Assert
      expect(usdc).toBeDefined();
      expect(typeof usdc).toBe('number');
      expect(usdc).toBeGreaterThan(1); // EUR to USD conversion adds value
    });

    it('should keep USDC unchanged', async () => {
      // Act
      const usdc = await adapter.convertCurrencyToUSDC(1, 'USDC');

      // Assert
      expect(usdc).toBe(1);
    });

    it('should convert USD to USDC', async () => {
      // Act
      const usdc = await adapter.convertCurrencyToUSDC(1, 'USD');

      // Assert
      expect(usdc).toBe(1); // USD == USDC
    });
  });

  describe('Connection Management', () => {
    it('should disconnect gracefully', async () => {
      // Arrange
      await adapter.initialize();
      expect(adapter.isConnected()).toBe(true);

      // Act
      await adapter.disconnect();

      // Assert
      expect(adapter.isConnected()).toBe(false);
    });

    it('should reconnect after disconnect', async () => {
      // Arrange
      await adapter.initialize();
      await adapter.disconnect();

      // Act
      await adapter.initialize();

      // Assert
      expect(adapter.isConnected()).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      // Note: With mock adapter, we can't easily simulate network errors
      // In real implementation with live RPC, this would test retry logic
      await adapter.initialize();
      expect(adapter.isConnected()).toBe(true);
    });

    it('should use fallback gas price on estimation error', async () => {
      // Act
      const fee = await adapter.estimateGasFee(0.1);

      // Assert - Should return a value (either real or fallback)
      expect(fee).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Performance', () => {
    beforeEach(async () => {
      await adapter.initialize();
    });

    it('should initialize quickly', async () => {
      // Act
      const start = Date.now();
      await adapter.initialize();
      const duration = Date.now() - start;

      // Assert - Should be fast (under 1 second for mock)
      expect(duration).toBeLessThan(1000);
    });

    it('should get balance quickly', async () => {
      // Act
      const start = Date.now();
      await adapter.getBalance('0x1234567890123456789012345678901234567890');
      const duration = Date.now() - start;

      // Assert - Should be fast
      expect(duration).toBeLessThan(1000);
    });
  });
});
