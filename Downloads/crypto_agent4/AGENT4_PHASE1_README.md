# 🎼 AGENT 4 v2.0 — PHASE 1 LOCAL GENERATION

**Status:** Ready for Claude Code CLI execution  
**Date:** 31 Mars 2026  
**Target:** Generate all 8 Phase 1 modules locally on your machine

---

## 📋 PREREQUISITES

Before running Phase 1 generation, verify you have:

```bash
# Check Node.js (20+ required)
node --version

# Check npm
npm --version

# Check SQLite
sqlite3 --version

# Claude Code CLI (optional but recommended)
claude --version
# Or: npx @anthropic-ai/claude-code --help
```

If any are missing, install them:

```bash
# Node.js: https://nodejs.org/
# SQLite: apt-get install sqlite3 (Linux) or brew install sqlite (macOS)
# Claude Code: npm install -g @anthropic-ai/claude-code
```

---

## 🚀 QUICK START

### Option A: Use the Generation Script

```bash
# Make script executable
chmod +x agent4-phase1-generate.sh

# Run the full generation pipeline
bash agent4-phase1-generate.sh
```

This script will:

1. ✅ Validate your environment
2. ✅ Create directory structure
3. ✅ Copy foundation files (types, schema, database)
4. ✅ Generate 8 core modules via Claude Code
5. ✅ Install dependencies (npm packages)
6. ✅ Compile TypeScript
7. ✅ Run unit tests (Jest)
8. ✅ Deploy to testnet (Base Sepolia + Tempo)

---

### Option B: Manual Step-by-Step

#### Step 1: Create Directory Structure

```bash
mkdir -p agent4/policy-engine/{types,db,integrations,__tests__}
mkdir -p agent4/dashboard-api/{routes,__tests__}
cd agent4
```

#### Step 2: Copy Foundation Files

Copy these files from the previous session:

```bash
# From /outputs/ (adjust path as needed)
cp ../01_types_index.ts policy-engine/types/index.ts
cp ../02_schema.sql policy-engine/db/schema.sql
cp ../03_database.ts policy-engine/db/database.ts
```

#### Step 3: Generate Core Modules

For each module, use Claude Code CLI:

```bash
# Module 4: PolicyValidator
claude code generate policy-engine/validator.ts \
  --description "PolicyValidator class: find policies, evaluate conditions, check limits"

# Module 5: TransactionExecutor
claude code generate policy-engine/executor.ts \
  --description "TransactionExecutor: sign, submit, confirm transactions"

# Module 6: EscalationQueue
claude code generate policy-engine/escalation-queue.ts \
  --description "EscalationQueue: indefinite timeout, Serigne approval, one-time overrides"

# Module 7: AuditLog
claude code generate policy-engine/audit-log.ts \
  --description "AuditLog: immutable append-only, SHA256 chain-of-trust verification"

# Module 8: WalletManager
claude code generate policy-engine/wallet-manager.ts \
  --description "WalletManager: secure key storage, transaction signing"

# Module 9: CoinbaseX402Adapter
claude code generate policy-engine/integrations/coinbase-x402.ts \
  --description "CoinbaseX402Adapter: Base blockchain integration, gas estimation"

# Module 10: StripeTempoAdapter
claude code generate policy-engine/integrations/stripe-tempo.ts \
  --description "StripeTempoAdapter: Tempo blockchain, fiat gateway (Mastercard, Visa)"

# Module 11: DashboardAPI
claude code generate dashboard-api/routes/api.ts \
  --description "DashboardAPI: REST endpoints for policies, transactions, escalations"
```

Or copy the **CLI Manifest** stubs and fill in manually:

```bash
# Open the manifest and copy each module section
cat ../AGENT4_PHASE1_CLI_MANIFEST.ts
```

#### Step 4: Setup & Install Dependencies

```bash
npm init -y

npm install --save \
  typescript \
  sqlite sqlite3 \
  @anthropic-ai/sdk \
  @coinbase/coinbase-sdk \
  stripe \
  express cors \
  winston \
  jest @types/jest ts-jest \
  prettier eslint

npm install --save-dev \
  ts-node @types/node \
  @typescript-eslint/eslint-plugin @typescript-eslint/parser
```

#### Step 5: Create TypeScript Config

```bash
npx tsc --init
```

Edit `tsconfig.json` for your environment (ES2020, moduleResolution: node, etc.)

#### Step 6: Compile & Test

```bash
# Compile TypeScript
npx tsc

# Run unit tests
npm test -- --coverage
```

#### Step 7: Testnet Deployment

```bash
# Set environment variables
export COINBASE_API_KEY="your_coinbase_api_key"
export STRIPE_API_KEY="your_stripe_api_key"
export AGENT4_PRIVATE_KEY="your_private_key_or_hsm_path"

# Deploy to testnet
npm run deploy:testnet
```

---

## 📁 FILE STRUCTURE (After Generation)

```
agent4/
├── package.json
├── tsconfig.json
├── jest.config.js
│
├── policy-engine/
│   ├── types/
│   │   └── index.ts (foundation ✅)
│   ├── db/
│   │   ├── schema.sql (foundation ✅)
│   │   └── database.ts (foundation ✅)
│   ├── validator.ts (module 04)
│   ├── executor.ts (module 05)
│   ├── escalation-queue.ts (module 06)
│   ├── audit-log.ts (module 07)
│   ├── wallet-manager.ts (module 08)
│   ├── logging.ts (utilities)
│   ├── integrations/
│   │   ├── coinbase-x402.ts (module 09)
│   │   └── stripe-tempo.ts (module 10)
│   └── __tests__/
│       ├── validator.test.ts
│       ├── executor.test.ts
│       ├── escalation-queue.test.ts
│       └── ... (all modules tested)
│
├── dashboard-api/
│   ├── routes/
│   │   └── api.ts (module 11)
│   ├── middleware/
│   │   ├── auth.ts
│   │   └── logging.ts
│   └── __tests__/
│       └── api.test.ts
│
└── dist/ (compiled JavaScript)
```

---

## 🧪 TESTING

### Unit Tests (Jest)

```bash
# Run all tests
npm test

# Run specific test file
npm test -- validator.test.ts

# Run with coverage
npm test -- --coverage
```

### Integration Tests (with Kilo)

```bash
# Multi-agent routing tests
npm test -- --testNamePattern="multi-agent"

# Edge case testing
npm test -- --testNamePattern="edge-case"
```

### Manual Testing (Local Database)

```bash
# Start SQLite shell
sqlite3 agent4.db < policy-engine/db/schema.sql

# Query test data
sqlite3 agent4.db ".tables"
sqlite3 agent4.db "SELECT * FROM policies LIMIT 5;"
```

---

## 🔧 CONFIGURATION

### Environment Variables

Create a `.env` file in the `agent4/` directory:

```bash
# Blockchain APIs
COINBASE_API_KEY=sk_live_...
STRIPE_API_KEY=sk_test_...

# Agent4 Identity
AGENT4_ID=agent4@meta-dev.local
AGENT4_KEY_ID=agent4_base_key

# Database
DB_PATH=./agent4.db

# Blockchain RPC Endpoints
BASE_RPC_URL=https://sepolia.base.org  # testnet
TEMPO_RPC_URL=https://testnet.tempo.io

# Serigne Identity
SERIGNE_PUBLIC_KEY=0x...

# Logging
LOG_LEVEL=debug
LOG_FORMAT=json
```

### TypeScript Configuration

Edit `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["**/*.ts"],
  "exclude": ["node_modules", "dist", "__tests__"]
}
```

---

## 📊 CONVERGENCE VALIDATION

Once all modules are generated, validate against **Three Pillars**:

### Pillar 1: Intent Fidelity (≥ 80)

Checklist:

- [ ] Every feature from `PHASE1_FINAL_BRIEF.md` is implemented
- [ ] No scope creep (only Phase 1 items, no Phase 2 features)
- [ ] Naming reflects domain vocabulary (policyId, executedBy, actionHash, etc.)
- [ ] Edge cases handled (insufficient balance, nonce collision, timeout, etc.)

### Pillar 2: Optimal Design (≥ 80)

Checklist:

- [ ] Clean separation of concerns (Validator → Executor → Audit)
- [ ] Idiomatic TypeScript (async/await, proper types, error handling)
- [ ] Proportional complexity (no over-engineering, no under-engineering)
- [ ] Golden Ratio φ distribution (1:1.618:0.618 for Tier 1/2/3)

### Pillar 3: Code Consistency (≥ 75)

Checklist:

- [ ] Naming conventions consistent (camelCase variables, PascalCase classes)
- [ ] Error handling strategy uniform across modules
- [ ] Structured logging (Winston format) in all critical paths
- [ ] All 7 Magnus safeguards embedded (Intent Preservation, Scope Validation, etc.)

### Scoring

**Convergence Score** = (Intent Fidelity × 0.40) + (Optimal Design × 0.35) + (Code Consistency × 0.25)

**Target:** Score ≥ 80 with all three pillars ≥ thresholds = **CONVERGED**

---

## 🚀 TESTNET DEPLOYMENT

### Prerequisites

1. Get testnet Base Sepolia funds: https://www.buidlguidl.com/
2. Get testnet Tempo funds: [Tempo faucet URL]
3. Set env vars (see Configuration section)

### Deploy

```bash
npm run deploy:testnet
```

This will:

1. Deploy Policy Engine smart contracts (if applicable)
2. Initialize SQLite database on testnet server
3. Create initial policies for testing
4. Send test transactions to Base Sepolia
5. Verify audit log chain integrity
6. Print dashboard URL for monitoring

### Verification

```bash
# Check deployment status
npm run status:testnet

# View recent transactions
npm run logs:testnet

# Monitor dashboard
open http://localhost:3000  # or your dashboard URL
```

---

## 🐛 TROUBLESHOOTING

### TypeScript Compilation Errors

```bash
# Clear build cache and recompile
rm -rf dist/
npx tsc --noEmit

# Check for type errors
npx tsc --strict
```

### Database Errors

```bash
# Verify schema
sqlite3 agent4.db ".schema"

# Check for corruption
sqlite3 agent4.db "PRAGMA integrity_check;"

# Reset (WARNING: loses data)
rm agent4.db
sqlite3 agent4.db < policy-engine/db/schema.sql
```

### Blockchain Connection Issues

```bash
# Test RPC endpoints
curl https://sepolia.base.org/
curl https://testnet.tempo.io/

# Check API keys
echo $COINBASE_API_KEY
echo $STRIPE_API_KEY
```

### Test Failures

```bash
# Increase test timeout
npm test -- --testTimeout=10000

# Run tests in verbose mode
npm test -- --verbose

# Debug specific test
npm test -- --testNamePattern="validator"
```

---

## 📞 SUPPORT

If you encounter issues:

1. Check the error message carefully
2. Review logs: `cat agent4.log`
3. Check environment variables: `env | grep AGENT4`
4. Review PHASE1_FINAL_BRIEF.md for requirements
5. Check GitHub issues (if applicable)

---

## 📈 NEXT STEPS

After Phase 1 is complete and **CONVERGED**:

### Phase 2: Agent 4 Integration (Weeks 4-5)

- Integrate Policy Engine with Agent 4 Orchestrator main loop
- Implement Policy DSL compiler
- Add Circle Arc adapter
- Advanced policy conditions (e.g., based on convergence score)

### Phase 3: Dashboard Frontend (Weeks 6-7)

- React component library
- Real-time WebSocket updates
- Daily report generation
- CSV/JSON export

### Phase 4+: Advanced Features

- Multi-protocol routing (optimize cost/speed)
- ML-based anomaly detection
- Historical performance analytics
- Integration with other agents (Kilo, Grok)

---

## 🎯 SUCCESS CRITERIA

Phase 1 is complete when:

- [ ] All 8 modules generated and compiled
- [ ] Unit tests: 95%+ coverage, all passing
- [ ] Integration tests: testnet Base Sepolia + Tempo passing
- [ ] Audit log: immutability verified (hash chain intact)
- [ ] Convergence: CONVERGED (all three pillars ≥ thresholds)
- [ ] Documentation: complete (API docs, architecture diagrams)
- [ ] Ready for Phase 2: Agent 4 integration

---

## 📝 NOTES

- All code is production-ready (no prototypes, no TODOs)
- All transactions < 1€ (Phase 1 autonomy threshold)
- Escalation timeout: indefinite (Serigne's flexibility)
- Notification: dashboard web (pull-based, no interrupts)
- Multi-protocol: x402 (Coinbase) + Tempo (Stripe)

---

**Project:** Agent 4 v2.0 (Policy Engine Phase 1)  
**Framework:** Magnus 13.2 Hermetic Edition  
**Orchestrator:** Serigne DIAGNE (Niveau 5 Meta-Developer)  
**Date:** 31 Mars 2026

**Start Phase 1 generation now:** `bash agent4-phase1-generate.sh` 🚀
