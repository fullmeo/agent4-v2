/**
 * Jest Setup File
 *
 * Runs before all tests
 * Configures test environment, mocks, and utilities
 */

import { logger } from '../policy-engine/logging';

// Suppress logs during tests (optional)
if (process.env.SUPPRESS_LOGS === 'true') {
  logger.debug = jest.fn();
  logger.info = jest.fn();
  logger.warn = jest.fn();
}

// Set default test timeout
jest.setTimeout(30000);

// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.DB_PATH = ':memory:';
process.env.COINBASE_API_KEY = 'test-coinbase-key-12345';
process.env.STRIPE_API_KEY = 'test-stripe-key-67890';
process.env.BASE_RPC_URL = 'http://localhost:8545';
process.env.TEMPO_RPC_URL = 'http://localhost:8546';
process.env.AGENT_ID = 'agent4@meta-dev.local';
process.env.AGENT_KEY_ID = 'agent4_base_key';
process.env.SERIGNE_PUBLIC_KEY = '0x' + '0'.repeat(130);
process.env.DEFAULT_CURRENCY = 'EUR';
process.env.GAS_MULTIPLIER = '1.2';

// Extend expect matchers if needed
expect.extend({
  toBeValidUUID(received: string) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const pass = uuidRegex.test(received);
    return {
      pass,
      message: () =>
        pass
          ? `expected ${received} not to be a valid UUID`
          : `expected ${received} to be a valid UUID`,
    };
  },

  toBeValidTimestamp(received: string) {
    const pass = !isNaN(Date.parse(received));
    return {
      pass,
      message: () =>
        pass
          ? `expected ${received} not to be a valid ISO8601 timestamp`
          : `expected ${received} to be a valid ISO8601 timestamp`,
    };
  },
});

// Global cleanup
afterAll(async () => {
  jest.clearAllMocks();
});
