/**
 * Mock Blockchain Adapters for Testing
 *
 * Provides in-memory implementations of WalletAdapter
 * for unit testing without network calls
 */

import type {
  WalletAdapter,
  SignedTransaction,
  SubmittedTransaction,
  TransactionStatus,
} from '../../policy-engine/types';

/**
 * Mock Base Adapter (no network calls)
 */
export class MockCoinbaseX402Adapter implements WalletAdapter {
  name = 'mock-coinbase-x402';
  blockchain = 'base';
  private connected = true;
  private address = '0x1234567890123456789012345678901234567890';
  private pendingTransactions: Map<string, TransactionStatus> = new Map();

  async initialize(): Promise<void> {
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  async getBalance(_address: string): Promise<number> {
    return 100.0; // Mock: return 100 EUR
  }

  getAddress(): string {
    return this.address;
  }

  async signTransaction(tx: any, _recipient: string): Promise<SignedTransaction> {
    return {
      request: tx,
      signature: '0x' + 'a'.repeat(130),
      nonce: 0,
      gasLimit: 21000,
      gasPrice: 1000000000,
      encodedTx: '0x' + 'b'.repeat(64),
    };
  }

  async submitTransaction(signed: SignedTransaction): Promise<SubmittedTransaction> {
    const txHash = '0x' + Math.random().toString(16).slice(2, 66);

    // Store as pending
    this.pendingTransactions.set(txHash, {
      txHash,
      status: 'pending',
      blockNumber: 1000,
      confirmations: 0,
      gasUsed: 21000,
    });

    return {
      txHash,
      timestamp: new Date().toISOString(),
      blockNumber: 1000,
      status: 'pending',
      gasUsed: 21000,
    };
  }

  async getTransactionStatus(txHash: string): Promise<TransactionStatus> {
    const stored = this.pendingTransactions.get(txHash);
    if (stored) {
      return stored;
    }

    // Default: assume confirmed
    return {
      txHash,
      status: 'confirmed',
      blockNumber: 1001,
      confirmations: 6,
      gasUsed: 21000,
    };
  }

  async pollForConfirmation(txHash: string, maxAttempts = 3, delayMs = 100): Promise<boolean> {
    // Mock: immediately confirm
    for (let i = 0; i < maxAttempts; i++) {
      const status = await this.getTransactionStatus(txHash);
      if (status.status === 'confirmed') {
        return true;
      }
      if (i < maxAttempts - 1) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
    return true; // Mock always succeeds
  }

  async estimateGasFee(_amount: number): Promise<number> {
    return 0.001; // Mock: 0.001 EUR
  }
}

/**
 * Mock Tempo Adapter (no network calls)
 */
export class MockStripeTempoAdapter implements WalletAdapter {
  name = 'mock-stripe-tempo';
  blockchain = 'tempo';
  private connected = true;
  private address = '0x9876543210987654321098765432109876543210';

  async initialize(): Promise<void> {
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  async getBalance(_address: string): Promise<number> {
    return 50.0; // Mock: return 50 EUR
  }

  getAddress(): string {
    return this.address;
  }

  async signTransaction(tx: any, _recipient: string): Promise<SignedTransaction> {
    return {
      request: tx,
      signature: '0x' + 'c'.repeat(130),
      nonce: 0,
      gasLimit: 21000,
      gasPrice: 500000000,
      encodedTx: '0x' + 'd'.repeat(64),
    };
  }

  async submitTransaction(signed: SignedTransaction): Promise<SubmittedTransaction> {
    const txHash = '0x' + Math.random().toString(16).slice(2, 66);

    return {
      txHash,
      timestamp: new Date().toISOString(),
      blockNumber: 2000,
      status: 'pending',
      gasUsed: 21000,
    };
  }

  async getTransactionStatus(txHash: string): Promise<TransactionStatus> {
    // Mock: all transactions confirmed
    return {
      txHash,
      status: 'confirmed',
      blockNumber: 2001,
      confirmations: 6,
      gasUsed: 21000,
    };
  }

  async pollForConfirmation(_txHash: string, _maxAttempts = 3, _delayMs = 100): Promise<boolean> {
    // Mock: immediately confirmed
    return true;
  }

  async estimateGasFee(_amount: number): Promise<number> {
    return 0.0005; // Mock: 0.0005 EUR (cheaper than Base)
  }

  /**
   * Convert fiat currency to USDC (Stripe Tempo gateway feature)
   */
  async convertCurrencyToUSDC(amount: number, currency: 'EUR' | 'USD' | 'USDC' = 'EUR'): Promise<number> {
    let amountInUsd = amount;

    // Convert to USD
    if (currency === 'EUR') {
      amountInUsd = amount * 1.1; // 1 EUR ≈ 1.1 USD (placeholder)
    } else if (currency === 'USDC') {
      return amount; // Already USDC
    }

    return amountInUsd;
  }
}
