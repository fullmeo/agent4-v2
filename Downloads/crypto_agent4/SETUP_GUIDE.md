# AGENT 4 v2.0 — QUICK SETUP GUIDE

## Current Status

✅ **Phase 1 generation complete**: All 8 modules generated
⏳ **Dependencies installing**: `npm install` running
📝 **Code structure**: Ready for compilation

## Installation Steps

### 1. Wait for Dependencies

```bash
# npm install is currently running...
# Expected time: 2-3 minutes
```

### 2. Verify TypeScript Compiles

Once npm install completes:

```bash
npm run build
```

Expected output:

```
✅ dist/ directory created with compiled JavaScript
```

### 3. View Generated Code

```bash
# View the 8 core modules
ls -l policy-engine/*.ts
ls -l dashboard-api/routes/*.ts

# View supporting files
ls -l logging.ts
ls -l policy-engine/agent4-orchestrator.ts
```

### 4. Review Documentation

```bash
# Read the convergence report (validation)
cat PHASE1_CONVERGENCE_REPORT.md

# Read the generation manifest
cat PHASE1_GENERATION_MANIFEST.md
```

## File Structure

```
crypto_agent4/
├── policy-engine/
│   ├── validator.ts                    ← PolicyValidator (Tier 1)
│   ├── executor.ts                     ← TransactionExecutor (Tier 2)
│   ├── escalation-queue.ts             ← EscalationQueue (Tier 3)
│   ├── audit-log.ts                    ← Immutable audit trail
│   ├── wallet-manager.ts               ← Key management
│   ├── agent4-orchestrator.ts          ← Main orchestrator
│   ├── db/
│   │   ├── database.ts                 ← Database operations
│   │   └── schema.sql                  ← SQLite schema
│   └── integrations/
│       ├── coinbase-x402.ts            ← Base blockchain
│       └── stripe-tempo.ts             ← Tempo blockchain
├── dashboard-api/
│   └── routes/
│       └── api.ts                      ← REST API (11 endpoints)
├── logging.ts                          ← Structured logging
├── 01_types_index.ts                   ← TypeScript types
├── package.json                        ← Dependencies
└── tsconfig.json                       ← TypeScript config
```

## Key Commands

### Development

```bash
npm run build          # Compile TypeScript to JavaScript
npm run lint           # Check code quality (eslint)
npm run format         # Format code (prettier)
npm test               # Run tests (jest, once written)
```

### Deployment

```bash
npm run deploy:base-sepolia   # Deploy to Base Sepolia testnet
npm run verify                 # Verify contracts on BaseScan
```

## Next Steps After npm install Completes

### Step 1: Verify Compilation

```bash
npm run build
# Should complete with no errors
```

### Step 2: Review Code Quality

```bash
npm run lint
# Should show passing or easily fixable issues
```

### Step 3: Test the Modules

```bash
# Create a simple test script (example):
cat > test-agent4.js << 'EOF'
const { Agent4Orchestrator } = require('./dist/policy-engine/agent4-orchestrator');

const config = {
  dbPath: ':memory:',
  coinbaseApiKey: 'test',
  stripeApiKey: 'test',
  baseRpcUrl: 'http://localhost:8545',
  tempoRpcUrl: 'http://localhost:8546',
  agentId: 'agent4@meta-dev.local',
  agentKeyId: 'agent4_base_key',
  seriGnePublicKey: '0x...',
  defaultCurrency: 'EUR',
  gasMultiplier: 1.2
};

const orchestrator = new Agent4Orchestrator(config);
console.log('✅ Agent4 orchestrator created successfully');
EOF

node test-agent4.js
```

## Troubleshooting

### npm install fails

**Error**: `No matching version found`
**Solution**: Check package.json versions are correct

```bash
npm install --prefer-offline --no-audit
```

### TypeScript compilation fails

**Error**: `Cannot find module 'express'`
**Solution**: Ensure `npm install` completed successfully

```bash
rm -rf node_modules package-lock.json
npm install
```

### Type errors

**Error**: `TS2307: Cannot find module`
**Solution**: Run `npm install` first to get @types packages

```bash
npm install --save-dev @types/node @types/express
```

## Verification Checklist

After npm install completes, verify:

- [ ] `npm run build` succeeds
- [ ] `dist/` directory created
- [ ] `npm run lint` shows acceptable issues only
- [ ] Can import from compiled modules
- [ ] Database schema loads correctly
- [ ] Orchestrator can be instantiated

## Documentation

| File                            | Purpose                        |
| ------------------------------- | ------------------------------ |
| `PHASE1_FINAL_BRIEF.md`         | Original requirements          |
| `PHASE1_CONVERGENCE_REPORT.md`  | Validation results (90.35/100) |
| `PHASE1_GENERATION_MANIFEST.md` | Complete file inventory        |
| `SETUP_GUIDE.md`                | This file                      |

## Support

For questions, refer to:

1. Code comments (JSDoc in each module)
2. Type definitions (`01_types_index.ts`)
3. Convergence report (validation details)
4. Manifest (architecture overview)

---

**Status**: ✅ Generation Complete | ⏳ Dependencies Installing | 📋 Ready for Review

**Next**: Await `npm install` completion, then run `npm run build`
