# Agent 4 v2.0 — Test Suite

Comprehensive test coverage for the Agent 4 Policy Engine with >80% target coverage.

## Running Tests

### Run all tests
```bash
npm test
```

### Run specific test file
```bash
npm test -- validator.test.ts
npm test -- wallet-manager.test.ts
npm test -- database.test.ts
npm test -- three-tier-flow.test.ts
```

### Run with coverage report
```bash
npm run test:coverage
```

### Watch mode (re-run on changes)
```bash
npm test -- --watch
```

## Test Structure

### Unit Tests (`tests/unit/`)

#### 1. **validator.test.ts** (180+ lines)
Tests the PolicyValidator (Tier 1) component:
- Policy lookup and matching by payee
- Policy expiration enforcement
- Amount limit enforcement (per-transaction, daily, monthly)
- Condition evaluation (simple and composite)
- Currency handling (EUR, USD, USDC)
- Error aggregation and warnings

**Coverage:**
- Policy discovery and caching
- Validation result composition
- Limit calculation and enforcement

#### 2. **wallet-manager.test.ts** (280+ lines)
Tests secure key management:
- Wallet initialization from key store
- Public key and address derivation
- Transaction signing with cryptographic signatures
- Nonce tracking and replay attack prevention
- Key rotation with address updates
- Balance queries
- Security: private key non-exposure

**Coverage:**
- Ed25519/Secp256k1 placeholder signing
- Nonce increment on each signature
- Key store integration
- Error handling for missing keys

#### 3. **database.test.ts** (340+ lines)
Tests SQLite database operations:
- Policy CRUD (create, read, update, deactivate)
- Transaction recording and status tracking
- Escalation management
- Audit log chain verification (SHA256 hashing)
- Daily and monthly spending calculations
- Referential integrity
- Data persistence

**Coverage:**
- Immutable append-only audit log
- Chain-of-trust verification
- Query optimization
- Transaction rollback capability

#### 4. **executor.test.ts** (TBD - Phase 2)
Tests the TransactionExecutor (Tier 2):
- Transaction signing with WalletManager
- Blockchain adapter selection
- Gas estimation and fee calculation
- RPC polling for confirmation
- Blockchain-specific logic (Base vs Tempo)

### Integration Tests (`tests/integration/`)

#### 1. **three-tier-flow.test.ts** (300+ lines)
Tests the complete transaction pipeline:
- **Tier 1**: Policy validation against matching policies
- **Tier 2**: Autonomous execution of valid transactions
- **Tier 3**: Escalation of out-of-policy transactions
- Multi-blockchain routing (Base Sepolia, Tempo)
- Concurrent transaction handling
- Audit trail immutability
- End-to-end error handling

**Coverage:**
- Full three-tier flow
- Escalation creation and tracking
- Audit log recording
- Latency measurement

## Test Fixtures

### Policies (`tests/fixtures/policies.json`)
- `policyCodeReview`: Basic payment policy (low risk)
- `policyStripePayment`: Recurring payment (indefinite)
- `policyExpired`: Inactive test policy
- `policyConditional`: Policy with trigger/blocked conditions

### Transactions (`tests/fixtures/transactions.json`)
- `simplePayment`: Valid within-limit transaction
- `smallPayment`: Minimal amount
- `largePayment`: Large but valid amount
- `exceedsLimit`: Exceeds per-transaction maximum
- `usdPayment`: Non-EUR currency
- `usdcPayment`: Stablecoin transaction
- `missingPayee`: Invalid payee
- `zeroAmount`: Invalid zero amount
- `negativeAmount`: Invalid negative amount

## Coverage Targets

### By Module
| Module | Target | Status |
|--------|--------|--------|
| validator.ts | 85% | 🔨 In Progress |
| executor.ts | 80% | 🔨 In Progress |
| escalation-queue.ts | 75% | 📋 Planned |
| wallet-manager.ts | 90% | 🔨 In Progress |
| audit-log.ts | 95% | 📋 Planned |
| database.ts | 85% | 🔨 In Progress |
| agent4-orchestrator.ts | 80% | 📋 Planned |
| dashboard-api routes | 75% | 📋 Planned |

### Overall Target: >80% across all modules

## Test Environment

### Setup (`tests/setup.ts`)
- Mock environment variables
- In-memory database initialization
- Custom Jest matchers:
  - `toBeValidUUID()`
  - `toBeValidTimestamp()`

### Database
- In-memory SQLite (`:memory:`) for fast testing
- Automatic schema initialization
- Pre-populated fixtures
- Cleanup after each test

### Mocks
- KeyStore (in-memory key management)
- WalletAdapter (Base and Tempo)
- BlockchainRPC (mocked responses)

## Running Coverage Report

```bash
npm run test:coverage
```

Output: `coverage/` directory with HTML report
- Open `coverage/lcov-report/index.html` in browser
- Detailed line-by-line coverage
- Missing coverage indicators

## Performance Notes

- **Timeout**: 30 seconds per test (for async blockchain operations)
- **Cleanup**: Automatic between tests
- **Concurrency**: Tests run in parallel (configurable)
- **CI/CD**: Integrated with GitHub Actions

## Future Test Additions (Phase 2+)

- [ ] Executor tests (blockchain integration)
- [ ] Escalation queue tests (manual approval flow)
- [ ] API endpoint tests (dashboard routes)
- [ ] Real blockchain testnet tests
- [ ] Load testing (concurrent transactions)
- [ ] Security tests (input validation, replay attacks)
- [ ] Contract tests (Solidity interaction)
- [ ] E2E tests (full dApp flow)

## Troubleshooting

### Test Timeouts
```bash
# Increase timeout for specific tests
npm test -- --testTimeout=60000
```

### Debugging Failed Tests
```bash
# Run single test with verbose output
npm test -- validator.test.ts --verbose

# Run with debugging
node --inspect-brk node_modules/.bin/jest validator.test.ts
```

### Coverage Gap Analysis
```bash
# Show files below coverage thresholds
npm run test:coverage -- --verbose
```

## Contributing New Tests

1. Place unit tests in `tests/unit/`
2. Place integration tests in `tests/integration/`
3. Use fixtures from `tests/fixtures/`
4. Follow naming convention: `component.test.ts`
5. Maintain >80% coverage for new modules
6. Add test description in this README

---

**Status**: Phase 2 - Test suite foundation complete
**Next**: Real blockchain integration, executor tests, API tests
