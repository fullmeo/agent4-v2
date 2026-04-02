/**
 * AGENT 4 v2.0 — STRIPE TEMPO ADAPTER
 *
 * Tempo blockchain integration (Stripe Tempo)
 * Implements WalletAdapter interface with fiat gateway support
 *
 * Features:
 * - Tempo testnet integration
 * - Fiat gateway support (Mastercard, Visa)
 * - RPC polling for confirmations
 * - Currency conversion (EUR, USD, USDC)
 */
import type { WalletAdapter, SignedTransaction, SubmittedTransaction, TransactionStatus } from '../types';
/**
 * Stripe Tempo Adapter — implements WalletAdapter interface
 *
 * Integrates with Stripe's Tempo blockchain for fiat transactions
 */
export declare class StripeTempoAdapter implements WalletAdapter {
    name: string;
    blockchain: string;
    private stripeApiKey;
    private rpcUrl;
    private connected;
    private address;
    constructor(stripeApiKey: string, rpcUrl: string);
    /**
     * Initialize connection to Tempo blockchain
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
     * Get balance of an address
     */
    getBalance(address: string): Promise<number>;
    /**
     * Get Agent4's address on Tempo
     */
    getAddress(): string;
    /**
     * Sign transaction (delegated to external signer)
     */
    signTransaction(tx: any, recipient: string): Promise<SignedTransaction>;
    /**
     * Submit signed transaction to Tempo blockchain
     */
    submitTransaction(signed: SignedTransaction): Promise<SubmittedTransaction>;
    /**
     * Get transaction status from blockchain
     */
    getTransactionStatus(txHash: string): Promise<TransactionStatus>;
    /**
     * Poll for transaction confirmation
     */
    pollForConfirmation(txHash: string, maxAttempts?: number, delayMs?: number): Promise<boolean>;
    /**
     * Estimate gas fee for transaction (in EUR)
     */
    estimateGasFee(amount: number): Promise<number>;
    /**
     * Convert fiat currency to USDC (Stripe Tempo gateway feature)
     *
     * @param amount Amount in source currency
     * @param currency Source currency (EUR, USD, etc.)
     * @returns Amount in USDC
     */
    convertCurrencyToUSDC(amount: number, currency?: 'EUR' | 'USD' | 'USDC'): Promise<number>;
    /**
     * Make JSON-RPC call to Tempo node
     */
    private rpcCall;
}
export default StripeTempoAdapter;
//# sourceMappingURL=stripe-tempo.d.ts.map