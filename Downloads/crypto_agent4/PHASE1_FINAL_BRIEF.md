# 🎼 PHASE 1 FINAL BRIEF — AGENT 4 v2.0 POLICY ENGINE + WALLET MANAGER

## Autonomous Micro-Transaction Execution (< 1€ no-approval)

**Author:** Serigne DIAGNE (Meta-Developer, Niveau 5)  
**Framework:** Magnus 13.2 Hermetic Edition  
**Date:** 31 Mars 2026  
**Status:** ✅ ALL DECISIONS FINALIZED — READY FOR GENERATION

---

## 📊 DECISION SUMMARY

| Decision Point               | Choice               | Rationale                                                                            |
| ---------------------------- | -------------------- | ------------------------------------------------------------------------------------ |
| **Autonomy Threshold**       | < 1€ per transaction | Micro-economic model; risk containment                                               |
| **Escalation Timeout**       | **Indefinite wait**  | Maximum flexibility for Serigne; no auto-denial pressure                             |
| **Notification Channel**     | **Dashboard web**    | No interrupt overhead; Serigne checks when needed                                    |
| **Daily Report Format**      | **Web dashboard**    | Single pane of glass; rich visualization                                             |
| **Multi-Protocol (Phase 1)** | **x402 + Tempo**     | BALANCED: Coinbase (crypto) + Stripe (fiat); fallback coverage                       |
| **Timeline**                 | **3 weeks**          | 1 week schema + validator, 1 week executor + x402, 1 week Tempo + escalation + audit |

---

## 🎯 PHASE 1 SCOPE

### Core Objectives

1. Build **Policy Engine** (definition, validation, autonomous execution)
2. Build **Wallet Manager** (Coinbase x402 + Stripe Tempo adapters)
3. Build **Escalation Queue** (Tier 3 manual override handling)
4. Build **Audit Log** (immutable, chain-of-trust)
5. Build **Dashboard API** (REST endpoints for web frontend in Phase 3)

### Out of Scope (Phase 2+)

- ❌ Dashboard React frontend (Phase 3)
- ❌ Integration with Agent 4 Orchestrator main loop (Phase 2)
- ❌ Advanced analytics (historical patterns, ML anomaly detection)
- ❌ Circle Arc integration (Phase 2)
- ❌ Policy DSL compiler (Phase 2)

---

## 📐 ARCHITECTURE

### High-Level Module Map

```
┌────────────────────────────────────────────────────┐
│           AGENT 4 v2.0 META-ORCHESTRATOR          │
└─────────────────────────┬──────────────────────────┘
                          │
         ┌────────────────┼────────────────┐
         │                │                │
    [Wallet Mgr]     [Policy Engine]   [Learning]
         │                │
    ┌────┴────┐       ┌───┴───┬──────────┐
    │          │       │       │          │
  x402      Tempo  Validator Executor  Escalation
  Base      Blockchain  (check)  (execute) (Tier 3)
            (fiat)
                         │
                    ┌────┴────┐
                    │          │
                 Audit Log   Dashboard
                (immutable)    API
```

### Module Dependencies

```
policy-engine/
│
├── types/
│   └── index.ts
│       ├── Policy interface
│       ├── TransactionRecord interface
│       ├── PolicyCondition interface
│       ├── EscalationRequest interface
│       └── WalletAdapter interface
│
├── db/
│   ├── schema.sql (SQLite)
│   └── database.ts (initialization)
│
├── validator.ts
│   └── PolicyValidator class
│       ├── findPolicyForPayee()
│       ├── evaluateConditions()
│       ├── checkAmountLimits()
│       └── validatePolicy()
│
├── executor.ts
│   └── TransactionExecutor class
│       ├── validateAndExecute()
│       ├── executeTransaction()
│       └── recordTransaction()
│
├── escalation-queue.ts
│   └── EscalationQueue class
│       ├── create()
│       ├── awaitResponse()
│       ├── timeout handling
│       └── one-time overrides
│
├── audit-log.ts
│   └── AuditLog class (immutable chain)
│       ├── append()
│       ├── verify()
│       └── hash chain (SHA256)
│
├── wallet-manager.ts
│   ├── WalletManager class
│   ├── KeyManagement (secure storage)
│   └── BalanceTracking
│
├── integrations/
│   ├── coinbase-x402.ts
│   │   ├── CoinbaseX402Adapter
│   │   ├── Base blockchain interaction
│   │   └── AgentKit SDK wrapper
│   │
│   └── stripe-tempo.ts
│       ├── StripeTempoAdapter
│       ├── Tempo blockchain interaction
│       └── Fiat gateway (Mastercard, Visa)
│
└── __tests__/
    ├── validator.test.ts
    ├── executor.test.ts
    ├── escalation-queue.test.ts
    ├── audit-log.test.ts
    ├── x402-adapter.test.ts
    └── tempo-adapter.test.ts

dashboard-api/
├── routes/
│   ├── policies.ts
│   │   ├── GET /policies
│   │   ├── POST /policies
│   │   ├── PUT /policies/:id
│   │   └── DELETE /policies/:id
│   │
│   ├── transactions.ts
│   │   ├── GET /transactions
│   │   ├── GET /transactions/:id
│   │   └── POST /transactions/cancel/:id (manual cancel)
│   │
│   └── escalations.ts
│       ├── GET /escalations
│       ├── POST /escalations/:id/approve
│       ├── POST /escalations/:id/deny
│       └── POST /escalations/:id/modify-policy
│
├── middleware/
│   ├── auth.ts (Serigne identity verification)
│   └── logging.ts (structured logging)
│
└── __tests__/
    ├── policies.test.ts
    ├── transactions.test.ts
    └── escalations.test.ts
```

---

## 💾 DATABASE SCHEMA

### policies table

```sql
CREATE TABLE policies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  payer_agent TEXT NOT NULL,
  payee_agent_or_service TEXT NOT NULL,
  authorized_by TEXT NOT NULL,
  approval_date ISO8601 NOT NULL,
  valid_from ISO8601 NOT NULL,
  valid_until ISO8601,
  max_per_transaction_eur REAL NOT NULL,
  max_per_day_eur REAL NOT NULL,
  max_per_month_eur REAL NOT NULL,
  trigger_condition_json TEXT NOT NULL,
  blocked_conditions_json TEXT,
  reason TEXT,
  risk_level TEXT CHECK(risk_level IN ('low', 'medium', 'high')),
  auto_renew BOOLEAN DEFAULT 0,
  created_at ISO8601 NOT NULL,
  last_modified ISO8601 NOT NULL,
  is_active BOOLEAN DEFAULT 1,
  UNIQUE(payer_agent, payee_agent_or_service)
);
```

### transaction_records table

```sql
CREATE TABLE transaction_records (
  id TEXT PRIMARY KEY,
  policy_id TEXT,
  timestamp ISO8601 NOT NULL,
  from_agent TEXT NOT NULL,
  to_agent_or_service TEXT NOT NULL,
  amount_eur REAL NOT NULL,
  currency TEXT CHECK(currency IN ('EUR', 'USD', 'USDC')),
  blockchain TEXT CHECK(blockchain IN ('base', 'tempo')),
  tx_hash TEXT UNIQUE,
  gas_spent REAL,
  status TEXT CHECK(status IN ('pending', 'confirmed', 'failed', 'cancelled')),
  reason TEXT,
  executed_by TEXT CHECK(executed_by IN ('agent4-autonomous', 'serigne-manual')),
  convergence_id TEXT,
  created_at ISO8601 NOT NULL,
  last_updated ISO8601 NOT NULL,
  FOREIGN KEY(policy_id) REFERENCES policies(id)
);
```

### escalations table

```sql
CREATE TABLE escalations (
  id TEXT PRIMARY KEY,
  tx_request_json TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at ISO8601 NOT NULL,
  expires_at ISO8601,
  resolved_at ISO8601,
  resolution TEXT CHECK(resolution IN ('approved', 'denied', 'expired', 'pending')),
  resolution_details_json TEXT
);
```

### audit_log table (append-only, immutable)

```sql
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL,
  event_data_json TEXT NOT NULL,
  timestamp ISO8601 NOT NULL,
  user_context TEXT,
  action_hash TEXT,  -- SHA256(previous_hash + this_event)
  UNIQUE(action_hash)
);
```

---

## 🔄 EXECUTION FLOWS

### Flow 1: Nominal Autonomous Execution (Tier 2)

```
Agent 4 decides: "Pay Agent B 0.15€ for code review"
        ↓
[Validator] lookupPolicy("Agent B")
        ├─ Found: POL_PAY_AGENT_B
        ├─ Limit: 0.50€/tx, 5.00€/day
        └─ Status: ACTIVE
        ↓
[Validator] evaluateConditions()
        ├─ triggerCondition: agent_b.status == 'ACTIVE' ✓
        ├─ blockedCondition: time.hour > 22 ✗ (it's 14:00)
        └─ All pass ✓
        ↓
[Validator] checkAmountLimits()
        ├─ 0.15 < 0.50/tx ✓
        ├─ daily_spent(0.30) + 0.15 = 0.45 < 5.00 ✓
        └─ monthly_spent(15.20) + 0.15 = 15.35 < 50.00 ✓
        ↓
[Executor] createTxRecord()
        ├─ id: TX_20260331_001
        ├─ policyId: POL_PAY_AGENT_B
        ├─ status: PENDING
        └─ executedBy: agent4-autonomous
        ↓
[Executor] selectBlockchain()
        ├─ Policy supports: base, tempo
        ├─ Agent B prefers: base
        └─ Selected: base (Coinbase x402)
        ↓
[WalletManager] signTransaction()
        ├─ Retrieve Agent4 private key (secure storage)
        ├─ Sign tx with Ed25519
        └─ Signature: 0xabc...def
        ↓
[CoinbaseX402] submitTransaction()
        ├─ Submit to Base RPC
        ├─ TxHash: 0x123...456
        └─ Status: PENDING
        ↓
[Executor] pollForConfirmation()
        ├─ Poll every 2 seconds
        ├─ Wait for 6 blocks confirmation (≈12 sec)
        └─ Confirmed ✓
        ↓
[AuditLog] append()
        ├─ event_type: TX_EXECUTED_AUTONOMOUS
        ├─ event_data: { policy_id, tx_hash, amount, ... }
        ├─ action_hash: SHA256(previous_hash + this_event)
        └─ Immutable ✓
        ↓
[TxRecord] update()
        ├─ status: CONFIRMED
        ├─ tx_hash: 0x123...456
        └─ last_updated: now()
        ↓
[DashboardAPI] notify()
        ├─ POST /transactions (tx created)
        └─ Serigne can view on dashboard anytime
        ↓
✅ DONE (Agent 4 continues immediately, no blocking)

Total latency: ~15 seconds (sign + submit + confirm + log)
Serigne approval: NONE REQUIRED
```

### Flow 2: Escalation (Out-of-Policy, No Auto-Deny)

```
Agent 4 decides: "Pay Agent C 2.50€ for major work"
        ↓
[Validator] lookupPolicy("Agent C")
        ├─ Found: POL_PAY_AGENT_C
        ├─ Limit: 0.50€/tx (agent C is new)
        └─ Status: ACTIVE
        ↓
[Validator] checkAmountLimits()
        ├─ 2.50 > 0.50/tx ✗ EXCEEDS LIMIT
        └─ Return ESCALATION_NEEDED
        ↓
[EscalationQueue] create()
        ├─ escalation_id: ESC_20260331_001
        ├─ reason: EXCEEDS_LIMIT
        ├─ created_at: now()
        ├─ expires_at: null (no auto-deny, indefinite wait)
        └─ resolution: PENDING
        ↓
[AuditLog] append()
        ├─ event_type: ESCALATION_CREATED
        └─ action_hash: SHA256(...)
        ↓
[DashboardAPI] notify()
        ├─ POST /escalations (new escalation created)
        └─ Serigne can view on dashboard
        ↓
Agent 4 WAITS (indefinite, no timeout)
        ↓
[Later] Serigne reviews dashboard, sees ESC_20260331_001
        ├─ Reads: "Agent C wants 2.50€ (policy limit 0.50€)"
        ├─ Decision: [APPROVE] [DENY] [MODIFY_POLICY]
        └─ Clicks [APPROVE]
        ↓
[DashboardAPI] POST /escalations/ESC_20260331_001/approve
        ├─ Check Serigne identity ✓
        ├─ Create one-time override policy
        ├─ resolution: APPROVED
        └─ resolved_at: now()
        ↓
[Executor] executeTransaction() (now authorized)
        ├─ Follow same flow as Tier 2 (sign, submit, confirm)
        ├─ Use one-time override policy ID
        └─ executedBy: serigne-manual (audit trail)
        ↓
[AuditLog] append()
        ├─ event_type: ESCALATION_RESOLVED
        └─ action_hash: SHA256(...)
        ↓
✅ DONE (after Serigne approves)

Total latency: Agent 4 waits indefinitely until response
Serigne approval: REQUIRED (via dashboard)
```

### Flow 3: Policy Creation by Serigne

```
Serigne logs into dashboard
        ↓
[DashboardAPI] GET /policies (list existing)
        ↓
Serigne clicks "New Policy"
        ├─ Payee: Agent B
        ├─ Max per tx: 0.50€
        ├─ Max per day: 5.00€
        ├─ Max per month: 50.00€
        ├─ Reason: "Code reviews & validation"
        └─ Click [Create]
        ↓
[DashboardAPI] POST /policies
        ├─ Body: {payee, limits, reason}
        ├─ Verify Serigne signature (JWT)
        └─ Check request validity
        ↓
[Validator] validatePolicyDefinition()
        ├─ Check limits are sensible (month > day > tx) ✓
        ├─ Check payee exists ✓
        └─ Check no duplicate policy for this pair ✓
        ↓
[PolicyStore] create()
        ├─ policy_id: POL_PAY_AGENT_B
        ├─ approved_by: serigne@meta-dev.local
        ├─ approval_date: now()
        ├─ is_active: true
        └─ Insert to database
        ↓
[AuditLog] append()
        ├─ event_type: POLICY_CREATED
        ├─ policy_id: POL_PAY_AGENT_B
        └─ action_hash: SHA256(...)
        ↓
[DashboardAPI] return 201 Created
        ├─ policy_id: POL_PAY_AGENT_B
        └─ Visible immediately on dashboard
        ↓
✅ DONE (policy active, Agent 4 can use it)

Policy is effective immediately (no further approval)
```

---

## 🛡️ SAFETY SAFEGUARDS

All seven Magnus safeguards are embedded in every transaction:

| Safeguard                   | Implementation                                      |
| --------------------------- | --------------------------------------------------- |
| **1. Intent Preservation**  | Policy.reason + Tx.reason logged in audit_log       |
| **2. Scope Validation**     | Policy.payee == Tx.to (enforced in validator)       |
| **3. Safety Checks**        | Amount limits, conditions, time windows (validator) |
| **4. Bias Detection**       | Monitor for unfair patterns (future: analytics)     |
| **5. Human Approval Gates** | Escalation queue + Serigne dashboard                |
| **6. Rollback**             | TxRecord.status can be set to CANCELLED (manual)    |
| **7. Audit Trail**          | Immutable append-only audit_log with hash chain     |

---

## 📊 TECHNOLOGY STACK

| Component          | Technology                                     |
| ------------------ | ---------------------------------------------- |
| **Language**       | TypeScript 5.x (Node.js 20+)                   |
| **Runtime**        | Node.js 20 LTS                                 |
| **Database**       | SQLite 3 (local, immutable)                    |
| **Web Framework**  | Express.js (for Dashboard API)                 |
| **Blockchain SDK** | Coinbase SDK + Stripe SDK                      |
| **Testing**        | Jest + TypeScript + Kilo (multi-agent routing) |
| **Logging**        | Winston (structured, JSON format)              |
| **Deployment**     | Docker (testnet Base Sepolia + Tempo testnet)  |
| **Code Quality**   | ESLint + Prettier                              |

---

## 📅 TIMELINE & MILESTONES

### Week 1: Schema + Validator

```
Monday–Tuesday:
  ✅ Database schema (SQLite)
  ✅ TypeScript interfaces (types/index.ts)
  ✅ PolicyValidator class skeleton

Wednesday–Thursday:
  ✅ Condition evaluation engine
  ✅ Amount limit checking
  ✅ Unit tests (Jest, local)

Friday:
  ✅ Code review + fixes
  ✅ Convergence validation (Intent Fidelity)

Deliverable: policy-engine/validator.ts (production-ready)
```

### Week 2: Executor + x402 Integration

```
Monday–Tuesday:
  ✅ TransactionExecutor class
  ✅ Wallet key management (secure)
  ✅ CoinbaseX402Adapter (sign, submit, confirm)

Wednesday–Thursday:
  ✅ Blockchain polling logic
  ✅ Transaction recording
  ✅ Integration tests (x402 testnet)

Friday:
  ✅ Error handling + edge cases
  ✅ Convergence validation (Optimal Design)

Deliverable: policy-engine/executor.ts + integrations/coinbase-x402.ts
```

### Week 3: Escalation + Tempo + Audit + API

```
Monday:
  ✅ EscalationQueue class
  ✅ Indefinite timeout handling
  ✅ One-time override policy creation

Tuesday:
  ✅ StripeTempoAdapter (fiat payments)
  ✅ Multi-protocol routing
  ✅ Tempo testnet integration

Wednesday:
  ✅ AuditLog immutable chain (SHA256 hashing)
  ✅ Audit verification function

Thursday:
  ✅ Dashboard API (REST endpoints)
  ✅ Policy CRUD, transaction listing, escalation approval

Friday:
  ✅ Full system testing
  ✅ Convergence validation (Code Consistency)
  ✅ Testnet deployment (Base Sepolia + Tempo testnet)

Deliverable: Full Phase 1 system ready for Phase 2 integration
```

---

## ✅ CONVERGENCE VALIDATION CRITERIA

Once Phase 1 code is generated, it will be validated against Magnus Three Pillars:

### Pillar 1: Intent Fidelity (threshold ≥ 80)

**Question: Does the code exactly match what was intended?**

Validation checklist:

- [ ] Every feature from this brief implemented (no omissions)
- [ ] No scope creep (only Phase 1 items)
- [ ] Naming reflects domain vocabulary (policyId, executedBy, action_hash, etc.)
- [ ] Edge cases handled (insufficient balance, nonce collision, blockchain reorg)

### Pillar 2: Optimal Design (threshold ≥ 80)

**Question: Is this the most natural, elegant solution?**

Validation checklist:

- [ ] Clean separation: Validator → Executor → Audit
- [ ] Idiomatic TypeScript (async/await, error handling, types)
- [ ] Proportional complexity (Golden Ratio φ distribution)
- [ ] No over-engineering (no unnecessary abstractions)
- [ ] No under-engineering (all safeguards present)

### Pillar 3: Code Consistency (threshold ≥ 75)

**Question: Is the code internally consistent with Magnus conventions?**

Validation checklist:

- [ ] Naming consistency (camelCase for vars, PascalCase for classes)
- [ ] Error handling uniform across all modules
- [ ] Structured logging (Winston) in all critical paths
- [ ] All 7 Magnus safeguards embedded
- [ ] Module boundaries respected (no cross-cutting concerns)

**Convergence Score** = (Intent Fidelity × 0.40) + (Optimal Design × 0.35) + (Code Consistency × 0.25)

**Target Outcome:** **CONVERGED** (all three pillars ≥ thresholds)

---

## 🚀 NEXT STEPS AFTER PHASE 1

### Phase 2 (Weeks 4–5): Agent 4 Integration + Policy DSL

- Refactor Agent 4 Orchestrator to invoke Policy Engine
- Implement Policy DSL compiler (human-friendly policy syntax)
- Circle Arc adapter (nanopayments)
- Advanced policy conditions (e.g., "pay based on convergence score")

### Phase 3 (Weeks 6–7): Dashboard Frontend

- React component library (policies, transactions, escalations)
- Real-time WebSocket updates (new txs appear instantly)
- Daily report generation
- Export capabilities (CSV, JSON)

---

## 📞 DECISION GATES CLOSED ✅

All five decision gates have been resolved:

| Gate                    | Decision                              |
| ----------------------- | ------------------------------------- |
| 1. Autonomy threshold   | ✅ < 1€ per transaction               |
| 2. Escalation timeout   | ✅ Indefinite wait (no auto-deny)     |
| 3. Multi-protocol       | ✅ x402 + Tempo (BALANCED)            |
| 4. Notification channel | ✅ Dashboard web (pull-based)         |
| 5. Daily report format  | ✅ Web dashboard (rich visualization) |

---

## 🎼 PHILOSOPHICAL ALIGNMENT

**From the Coinbase Bytes insight:**

> _"Agents can be programmed with spend limits, and use the blockchain automatically"_

**How Phase 1 embodies this:**

- **Spend limits**: Policies encode Serigne's intent as executable constraints
- **Automatic execution**: Tier 2 (autonomous) executes within limits, no human per-tx approval
- **Human governance**: Serigne controls policies, not transactions
- **Economic model**: Nanopayments (x402, Tempo) enable true agent-to-agent payments

**Golden Ratio φ in authority distribution:**

- Tier 1 (Serigne policies): 1 unit
- Tier 2 (Agent 4 autonomy): 1.618 units
- Tier 3 (Escalation): 0.618 units
- Total: 3.236 units (naturally balanced)

**432 Hz harmonic timing:**

- Autonomous execution: ~15 seconds (feels instant)
- Escalation notification: push to dashboard (no timeout pressure)
- Policy review: monthly cycle (lunar harmony)
- Report generation: daily at midnight UTC

---

## 🎯 SUCCESS CRITERIA

Phase 1 is complete when:

- [ ] All code generated and reviewed
- [ ] Convergence validation: CONVERGED (all three pillars)
- [ ] Unit tests: 95%+ coverage (Jest)
- [ ] Integration tests: Base Sepolia + Tempo testnet passing
- [ ] Audit log: immutability verified (hash chain intact)
- [ ] Dashboard API: all endpoints working (manual testing)
- [ ] Docker: deployable to testnet
- [ ] Documentation: complete (API docs, architecture diagrams)
- [ ] Ready for Phase 2: Agent 4 Orchestrator integration

---

**Status:** ✅ **READY FOR PHASE 1 CODE GENERATION**

**Approval by:** Serigne DIAGNE  
**Framework:** Magnus 13.2 Hermetic Edition  
**Date:** 31 Mars 2026, 15:45 UTC

---

_Next: Generate Phase 1 code (orchestrator: Claude Opus 4-6, testing: Kilo, deployment: Claude Sonnet 4-6)_
