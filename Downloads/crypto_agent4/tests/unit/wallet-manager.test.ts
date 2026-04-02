/**
 * Unit Tests: WalletManager
 *
 * Tests secure key management and transaction signing
 * - Key initialization and storage
 * - Transaction signing
 * - Nonce tracking
 * - Key rotation
 */

import { WalletManager } from '../../policy-engine/wallet-manager';
import type { KeyStore, TransactionRequest } from '../../policy-engine/types';

// Mock KeyStore implementation for testing
class MockKeyStore implements KeyStore {
  private keys: Map<string, string> = new Map();

  async initialize(): Promise<void> {
    // Initialize with a test key
    this.keys.set('agent4_base_key', 'test_private_key_base');
    this.keys.set('agent4_tempo_key', 'test_private_key_tempo');
  }

  async storePrivateKey(keyId: string, privateKey: string): Promise<void> {
    if (!privateKey || privateKey.length < 10) {
      throw new Error('Invalid private key');
    }
    this.keys.set(keyId, privateKey);
  }

  async retrievePrivateKey(keyId: string): Promise<string> {
    const key = this.keys.get(keyId);
    if (!key) {
      throw new Error(`Key not found: ${keyId}`);
    }
    return key;
  }

  async deletePrivateKey(keyId: string): Promise<void> {
    this.keys.delete(keyId);
  }

  async listKeys(): Promise<string[]> {
    return Array.from(this.keys.keys());
  }
}

describe('WalletManager', () => {
  let walletManager: WalletManager;
  let keyStore: MockKeyStore;

  beforeEach(async () => {
    keyStore = new MockKeyStore();
    walletManager = new WalletManager(keyStore, 'base');
    await walletManager.initialize();
  });

  describe('Initialization', () => {
    it('should initialize wallet with valid key store', async () => {
      // Assert
      expect(walletManager.getAddress()).toBeDefined();
      expect(walletManager.getAddress()).toMatch(/^0x[a-f0-9]{40}$/i);
    });

    it('should derive public key from private key', async () => {
      // Assert
      const publicKey = walletManager.getPublicKey();
      expect(publicKey).toBeDefined();
      expect(publicKey.length).toBeGreaterThan(0);
      expect(publicKey).toMatch(/^[a-f0-9]+$/i);
    });

    it('should derive address from public key', async () => {
      // Assert
      const address = walletManager.getAddress();
      expect(address).toMatch(/^0x[a-f0-9]{40}$/i);
    });

    it('should start nonce at 0', async () => {
      // Assert
      expect(walletManager.getNonce()).toBe(0);
    });

    it('should throw error for missing private key', async () => {
      // Arrange
      const invalidKeyStore: KeyStore = {
        initialize: async () => {}, // Don't populate keys
        storePrivateKey: jest.fn(),
        retrievePrivateKey: async () => { throw new Error('Private key not found'); },
        deletePrivateKey: jest.fn(),
        listKeys: jest.fn(async () => []),
      };
      const invalidManager = new WalletManager(invalidKeyStore, 'base');

      // Act & Assert
      await expect(invalidManager.initialize()).rejects.toThrow('Private key not found');
    });
  });

  describe('Transaction Signing', () => {
    it('should sign a valid transaction', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: 'agent_b@meta-dev.local',
        amount: 0.25,
        currency: 'EUR',
        reason: 'code_review',
      };

      // Act
      const signedTx = await walletManager.signTransaction(txRequest, txRequest.to);

      // Assert
      expect(signedTx).toBeDefined();
      expect(signedTx.signature).toBeDefined();
      expect(signedTx.signature.length).toBeGreaterThan(0);
      expect(signedTx.nonce).toBe(0);
      expect(signedTx.request).toEqual(txRequest);
    });

    it('should include transaction data in signature', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: 'agent_b@meta-dev.local',
        amount: 0.50,
        currency: 'EUR',
        reason: 'testing',
      };

      // Act
      const signedTx = await walletManager.signTransaction(txRequest, txRequest.to);

      // Assert
      expect(signedTx.encodedTx).toBeDefined();
      expect(signedTx.encodedTx.length).toBeGreaterThan(0);
      expect(signedTx.encodedTx).toMatch(/^[a-f0-9]+$/i);
    });

    it('should set appropriate gas limits', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: 'agent_b@meta-dev.local',
        amount: 0.10,
        currency: 'EUR',
        reason: 'test',
      };

      // Act
      const signedTx = await walletManager.signTransaction(txRequest, txRequest.to);

      // Assert
      expect(signedTx.gasLimit).toBe(21000); // Standard for simple transfers
      expect(signedTx.gasPrice).toBeGreaterThan(0);
    });

    it('should handle different currencies', async () => {
      // Arrange
      const currencies: Array<'EUR' | 'USD' | 'USDC'> = ['EUR', 'USD', 'USDC'];

      // Act & Assert
      for (const currency of currencies) {
        const txRequest: TransactionRequest = {
          from: 'agent4@meta-dev.local',
          to: 'agent_b@meta-dev.local',
          amount: 0.10,
          currency,
          reason: 'test',
        };

        const signedTx = await walletManager.signTransaction(txRequest, txRequest.to);
        expect(signedTx).toBeDefined();
        expect(signedTx.request.currency).toBe(currency);
      }
    });
  });

  describe('Nonce Tracking', () => {
    it('should increment nonce after each signature', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: 'agent_b@meta-dev.local',
        amount: 0.10,
        currency: 'EUR',
        reason: 'test',
      };

      // Act
      const sig1 = await walletManager.signTransaction(txRequest, txRequest.to);
      const sig2 = await walletManager.signTransaction(txRequest, txRequest.to);
      const sig3 = await walletManager.signTransaction(txRequest, txRequest.to);

      // Assert
      expect(sig1.nonce).toBe(0);
      expect(sig2.nonce).toBe(1);
      expect(sig3.nonce).toBe(2);
      expect(walletManager.getNonce()).toBe(3);
    });

    it('should prevent replay attacks via nonce tracking', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: 'agent_b@meta-dev.local',
        amount: 0.10,
        currency: 'EUR',
        reason: 'test',
      };

      // Act
      const sig1 = await walletManager.signTransaction(txRequest, txRequest.to);
      const sig2 = await walletManager.signTransaction(txRequest, txRequest.to);

      // Assert
      // Same transaction but different nonces = protected from replay
      expect(sig1.nonce).not.toBe(sig2.nonce);
      expect(sig1.signature).not.toBe(sig2.signature); // Different signatures due to different nonces
    });
  });

  describe('Key Rotation', () => {
    it('should rotate keys successfully', async () => {
      // Arrange
      const oldAddress = walletManager.getAddress();
      const oldPublicKey = walletManager.getPublicKey();

      // Act
      const newAddress = await walletManager.rotateKey();

      // Assert
      expect(newAddress).toBeDefined();
      expect(newAddress).toMatch(/^0x[a-f0-9]{40}$/i);
      // New address should be different from old
      expect(newAddress).not.toBe(oldAddress);
    });

    it('should reset nonce after key rotation', async () => {
      // Arrange
      const txRequest: TransactionRequest = {
        from: 'agent4@meta-dev.local',
        to: 'agent_b@meta-dev.local',
        amount: 0.10,
        currency: 'EUR',
        reason: 'test',
      };

      // Sign multiple transactions
      await walletManager.signTransaction(txRequest, txRequest.to);
      await walletManager.signTransaction(txRequest, txRequest.to);
      expect(walletManager.getNonce()).toBe(2);

      // Act
      await walletManager.rotateKey();

      // Assert
      expect(walletManager.getNonce()).toBe(0);
    });

    it('should update stored key after rotation', async () => {
      // Arrange
      const oldKeys = await keyStore.listKeys();

      // Act
      await walletManager.rotateKey();

      // Assert
      const newKeys = await keyStore.listKeys();
      expect(newKeys.length).toBe(oldKeys.length);
      // The key should still exist but with updated value
      expect(newKeys).toContain('agent4_base_key');
    });
  });

  describe('Balance Queries', () => {
    it('should return wallet balance', async () => {
      // Act
      const balance = await walletManager.getBalance();

      // Assert
      expect(balance).toBeDefined();
      expect(typeof balance).toBe('number');
      expect(balance).toBeGreaterThanOrEqual(0);
      expect(balance).toBe(10.0); // Mock returns 10.0 EUR
    });
  });

  describe('Public Key Access', () => {
    it('should expose public key without private key', async () => {
      // Assert
      const publicKey = walletManager.getPublicKey();
      expect(publicKey).toBeDefined();
      expect(publicKey).not.toContain('test_private_key');
    });

    it('should expose address', async () => {
      // Assert
      const address = walletManager.getAddress();
      expect(address).toBeDefined();
      expect(address).toMatch(/^0x[a-f0-9]{40}$/i);
    });
  });

  describe('Security', () => {
    it('should never log private keys', async () => {
      // Arrange
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      // Act
      await walletManager.initialize();

      // Assert
      const logs = consoleSpy.mock.calls
        .map(call => call.join(' '))
        .join('\n');
      expect(logs).not.toContain('test_private_key');

      // Cleanup
      consoleSpy.mockRestore();
    });

    it('should handle key store errors gracefully', async () => {
      // Arrange
      const failingKeyStore: KeyStore = {
        initialize: async () => {
          throw new Error('Key store unavailable');
        },
        storePrivateKey: jest.fn(),
        retrievePrivateKey: jest.fn(),
        deletePrivateKey: jest.fn(),
        listKeys: jest.fn(),
      };

      const failingManager = new WalletManager(failingKeyStore, 'base');

      // Act & Assert
      await expect(failingManager.initialize()).rejects.toThrow('Key store unavailable');
    });
  });
});
