/**
 * AGENT 4 v2.0 — WALLET MANAGER
 *
 * Secure key management and transaction signing
 * Handles private key storage (env, filesystem, or HSM)
 *
 * SECURITY: Never logs private keys, always use secure storage
 * Magnus 13.2 Safeguards:
 * - Safety Checks: Key rotation tracking
 * - Audit Trail: All signing operations logged (without exposing keys)
 */
import type { TransactionRequest, SignedTransaction, KeyStore } from './types';
/**
 * Wallet Manager class
 *
 * Responsibilities:
 * 1. Secure key storage and retrieval
 * 2. Sign transactions (Ed25519 or Secp256k1)
 * 3. Track nonces (prevent replay attacks)
 * 4. Provide balance and address information
 */
export declare class WalletManager {
    private keyStore;
    private blockchain;
    private nonce;
    private publicKey;
    private address;
    constructor(keyStore: KeyStore, blockchain?: 'base' | 'tempo');
    /**
     * Initialize wallet: load private key and setup
     */
    initialize(): Promise<void>;
    /**
     * Sign a transaction request
     * Returns ready-to-submit SignedTransaction
     *
     * @param txRequest Transaction to sign
     * @param recipient Recipient address (for verification)
     * @returns SignedTransaction with signature and nonce
     */
    signTransaction(txRequest: TransactionRequest, recipient: string): Promise<SignedTransaction>;
    /**
     * Get current balance
     * In Phase 1: placeholder (would query blockchain in production)
     */
    getBalance(): Promise<number>;
    /**
     * Get wallet address
     */
    getAddress(): string;
    /**
     * Get public key
     */
    getPublicKey(): string;
    /**
     * Get current nonce (prevent replay attacks)
     */
    getNonce(): number;
    /**
     * Rotate keys (security: periodic key rotation)
     * In production: store old key in archive
     */
    rotateKey(): Promise<string>;
    /**
     * Derive public key from private key (simplified)
     * In production: use proper elliptic curve operations
     */
    private derivePublicKey;
    /**
     * Derive blockchain address from public key
     * Format for Base: 0x + last 40 chars of keccak256(publicKey)
     */
    private deriveAddress;
}
export default WalletManager;
//# sourceMappingURL=wallet-manager.d.ts.map