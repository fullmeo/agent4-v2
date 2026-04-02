/**
 * AGENT 4 v2.0 — COINBASE X402 ADAPTER
 *
 * Base blockchain integration (Coinbase x402)
 * Implements WalletAdapter interface for pluggable blockchain support
 *
 * Features:
 * - Base testnet (Sepolia) integration
 * - RPC polling for 6 confirmations (~12 seconds)
 * - Gas fee estimation
 * - Full error handling and retry logic
 */
import type { WalletAdapter, SignedTransaction, SubmittedTransaction, TransactionStatus } from '../types';
/**
 * Coinbase X402 Adapter — implements WalletAdapter interface
 *
 * Integrates with Base blockchain via Coinbase's x402 API
 */
export declare class CoinbaseX402Adapter implements WalletAdapter {
    name: string;
    blockchain: string;
    private apiKey;
    private rpcUrl;
    private connected;
    private address;
    constructor(apiKey: string, rpcUrl: string);
    /**
     * Initialize connection to Base blockchain
     */
    initialize(): Promise<void>;
    /**
     * Disconnect from blockchain
     */
    disconnect(): Promise<void>;
    /**
     * Check if connected
     */
    isConnected(): boolean;
    /**
     * Get balance of an address (in ETH, converted to EUR)
     */
    getBalance(address: string): Promise<number>;
    /**
     * Get Agent4's address on Base
     */
    getAddress(): string;
    /**
     * Sign transaction (delegated to external signer)
     * This is a placeholder — actual signing happens in WalletManager
     */
    signTransaction(tx: any, recipient: string): Promise<SignedTransaction>;
    /**
     * Submit signed transaction to Base blockchain
     */
    submitTransaction(signed: SignedTransaction): Promise<SubmittedTransaction>;
    /**
     * Get transaction status from blockchain
     */
    getTransactionStatus(txHash: string): Promise<TransactionStatus>;
    /**
     * Poll for transaction confirmation (6 blocks = ~12 seconds on Base)
     */
    pollForConfirmation(txHash: string, maxAttempts?: number, delayMs?: number): Promise<boolean>;
    /**
     * Estimate gas fee for transaction (in EUR)
     */
    estimateGasFee(amount: number): Promise<number>;
    /**
     * Make JSON-RPC call to Base node
     */
    private rpcCall;
}
export default CoinbaseX402Adapter;
//# sourceMappingURL=coinbase-x402.d.ts.map