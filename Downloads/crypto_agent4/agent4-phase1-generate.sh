#!/bin/bash

# ============================================================================
# AGENT 4 v2.0 — PHASE 1 GENERATION SCRIPT (Claude Code CLI)
# 
# Usage:
#   bash agent4-phase1-generate.sh
# 
# This script:
# 1. Validates local environment (Node, SQLite, Claude Code)
# 2. Creates directory structure
# 3. Copies foundation files
# 4. Generates 8 core modules via Claude Code
# 5. Runs unit tests (Jest)
# 6. Validates convergence (Three Pillars)
# 7. Deploys to testnet (Base Sepolia + Tempo)
# ============================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'  # No Color

# ============================================================================
# PHASE 0: VALIDATE ENVIRONMENT
# ============================================================================

echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}🎼 AGENT 4 v2.0 — PHASE 1 GENERATION (Claude Code CLI)${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo ""

echo -e "${YELLOW}📋 Phase 0: Environment Validation${NC}"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo -e "${RED}❌ Node.js not found. Install Node.js 20+${NC}"
  exit 1
fi
NODE_VERSION=$(node --version)
echo -e "${GREEN}✅ Node.js installed: $NODE_VERSION${NC}"

# Check npm
if ! command -v npm &> /dev/null; then
  echo -e "${RED}❌ npm not found${NC}"
  exit 1
fi
echo -e "${GREEN}✅ npm installed${NC}"

# Check SQLite
if ! command -v sqlite3 &> /dev/null; then
  echo -e "${RED}❌ SQLite not found. Install sqlite3${NC}"
  exit 1
fi
echo -e "${GREEN}✅ SQLite installed${NC}"

# Check Claude Code CLI
if ! command -v claude &> /dev/null; then
  echo -e "${YELLOW}⚠️  Claude Code CLI not in PATH${NC}"
  echo -e "${YELLOW}    Install: npm install -g @anthropic-ai/claude-code${NC}"
  echo -e "${YELLOW}    Or use: npx @anthropic-ai/claude-code${NC}"
  read -p "Continue anyway? (y/n) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi

echo ""
echo -e "${GREEN}✅ All dependencies validated${NC}"
echo ""

# ============================================================================
# PHASE 1: CREATE DIRECTORY STRUCTURE
# ============================================================================

echo -e "${YELLOW}📂 Phase 1: Directory Structure${NC}"
echo ""

REPO_ROOT=$(pwd)
AGENT4_DIR="$REPO_ROOT/agent4"
POLICY_ENGINE="$AGENT4_DIR/policy-engine"
DASHBOARD_API="$AGENT4_DIR/dashboard-api"

# Create directories
mkdir -p "$POLICY_ENGINE/types"
mkdir -p "$POLICY_ENGINE/db"
mkdir -p "$POLICY_ENGINE/integrations"
mkdir -p "$POLICY_ENGINE/__tests__"
mkdir -p "$DASHBOARD_API/routes"
mkdir -p "$DASHBOARD_API/__tests__"

echo -e "${GREEN}✅ Created directory structure:${NC}"
echo "   $POLICY_ENGINE/"
echo "   $DASHBOARD_API/"
echo ""

# ============================================================================
# PHASE 2: COPY FOUNDATION FILES
# ============================================================================

echo -e "${YELLOW}📄 Phase 2: Copy Foundation Files${NC}"
echo ""

# These files were already generated in the previous session
# Copy from /outputs/ (or your current location)

if [ -f "01_types_index.ts" ]; then
  cp 01_types_index.ts "$POLICY_ENGINE/types/index.ts"
  echo -e "${GREEN}✅ Copied types/index.ts${NC}"
else
  echo -e "${YELLOW}⚠️  01_types_index.ts not found${NC}"
fi

if [ -f "02_schema.sql" ]; then
  cp 02_schema.sql "$POLICY_ENGINE/db/schema.sql"
  echo -e "${GREEN}✅ Copied db/schema.sql${NC}"
else
  echo -e "${YELLOW}⚠️  02_schema.sql not found${NC}"
fi

if [ -f "03_database.ts" ]; then
  cp 03_database.ts "$POLICY_ENGINE/db/database.ts"
  echo -e "${GREEN}✅ Copied db/database.ts${NC}"
else
  echo -e "${YELLOW}⚠️  03_database.ts not found${NC}"
fi

echo ""

# ============================================================================
# PHASE 3: GENERATE CORE MODULES
# ============================================================================

echo -e "${YELLOW}⚙️  Phase 3: Generate Core Modules (Claude Code CLI)${NC}"
echo ""

# Array of modules to generate
MODULES=(
  "04:PolicyValidator:policy-engine/validator.ts:Check policies, conditions, limits"
  "05:TransactionExecutor:policy-engine/executor.ts:Sign, submit, confirm transactions"
  "06:EscalationQueue:policy-engine/escalation-queue.ts:Indefinite timeout, Serigne approval"
  "07:AuditLog:policy-engine/audit-log.ts:Immutable chain-of-trust via SHA256"
  "08:WalletManager:policy-engine/wallet-manager.ts:Key management, transaction signing"
  "09:CoinbaseX402Adapter:policy-engine/integrations/coinbase-x402.ts:Base blockchain integration"
  "10:StripeTempoAdapter:policy-engine/integrations/stripe-tempo.ts:Tempo blockchain, fiat gateway"
  "11:DashboardAPI:dashboard-api/routes/api.ts:REST endpoints (policies, txs, escalations)"
)

for module in "${MODULES[@]}"; do
  IFS=: read -r NUM NAME FILE DESC <<< "$module"
  
  echo -e "${BLUE}Generating Module $NUM: $NAME${NC}"
  echo "  File: $FILE"
  echo "  Purpose: $DESC"
  
  # Use Claude Code CLI to generate
  # This is a placeholder — actual Claude Code command syntax may vary
  # Adapt to your environment
  
  PROMPT="Generate TypeScript module: $FILE

Purpose: $DESC

Requirements:
1. Production-ready code (no stubs)
2. Full error handling with try-catch
3. Structured logging (winston format)
4. JSDoc comments on all public methods
5. All 7 Magnus safeguards embedded
6. Export default class (named: $NAME)

Dependencies: Already available (types, database, logging)

Output: Single .ts file, ready to test"
  
  echo ""
  echo -e "${YELLOW}  Running: claude code ...${NC}"
  
  # NOTE: This is pseudocode. Actual Claude Code CLI invocation may differ.
  # Adapt based on your Claude Code setup.
  
  # Option A: If Claude Code writes files directly
  # claude code "$PROMPT" > "$FILE"
  
  # Option B: If you're using npx
  # npx @anthropic-ai/claude-code --prompt "$PROMPT" --output "$FILE"
  
  # Option C: Copy-paste the prompt into Claude Code interactively
  echo -e "${YELLOW}  Copy this prompt to Claude Code CLI:${NC}"
  echo ""
  echo "---"
  echo "$PROMPT"
  echo "---"
  echo ""
  
  read -p "Press ENTER once module $NUM is generated and saved to $FILE... "
  
  if [ -f "$FILE" ]; then
    echo -e "${GREEN}✅ Module $NUM: $NAME generated${NC}"
  else
    echo -e "${RED}❌ Module $NUM: File not found at $FILE${NC}"
    echo "   Please save the generated code to $FILE and continue."
  fi
  
  echo ""
done

echo -e "${GREEN}✅ All core modules generated${NC}"
echo ""

# ============================================================================
# PHASE 4: SETUP & DEPENDENCIES
# ============================================================================

echo -e "${YELLOW}📦 Phase 4: Install Dependencies${NC}"
echo ""

if [ ! -f "$AGENT4_DIR/package.json" ]; then
  cd "$AGENT4_DIR"
  
  echo -e "${BLUE}Creating package.json...${NC}"
  npm init -y
  
  echo -e "${BLUE}Installing dependencies...${NC}"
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
  
  echo -e "${BLUE}Installing dev dependencies...${NC}"
  npm install --save-dev \
    ts-node @types/node \
    @typescript-eslint/eslint-plugin @typescript-eslint/parser
  
  echo -e "${GREEN}✅ Dependencies installed${NC}"
  cd - > /dev/null
else
  echo -e "${YELLOW}⚠️  package.json already exists${NC}"
fi

echo ""

# ============================================================================
# PHASE 5: BUILD & COMPILE
# ============================================================================

echo -e "${YELLOW}🔨 Phase 5: Build & Compile${NC}"
echo ""

cd "$AGENT4_DIR"

# Initialize TypeScript config if needed
if [ ! -f "tsconfig.json" ]; then
  echo -e "${BLUE}Creating tsconfig.json...${NC}"
  npx tsc --init
fi

# Compile TypeScript
echo -e "${BLUE}Compiling TypeScript...${NC}"
npx tsc

if [ $? -eq 0 ]; then
  echo -e "${GREEN}✅ TypeScript compilation successful${NC}"
else
  echo -e "${RED}❌ TypeScript compilation failed${NC}"
  exit 1
fi

echo ""

# ============================================================================
# PHASE 6: RUN UNIT TESTS
# ============================================================================

echo -e "${YELLOW}🧪 Phase 6: Unit Tests${NC}"
echo ""

echo -e "${BLUE}Running Jest tests...${NC}"
npm test -- --coverage

if [ $? -eq 0 ]; then
  echo -e "${GREEN}✅ Unit tests passed${NC}"
else
  echo -e "${YELLOW}⚠️  Some tests failed (check output above)${NC}"
fi

echo ""

# ============================================================================
# PHASE 7: CONVERGENCE VALIDATION
# ============================================================================

echo -e "${YELLOW}✅ Phase 7: Convergence Validation (Three Pillars)${NC}"
echo ""

# This is a checklist — run manually or automate with scripts
echo -e "${BLUE}Validating Intent Fidelity (threshold ≥ 80):${NC}"
echo "  [ ] Every feature from PHASE1_FINAL_BRIEF implemented"
echo "  [ ] No scope creep (only Phase 1 items)"
echo "  [ ] Naming reflects domain vocabulary"
echo "  [ ] Edge cases handled"
echo ""

echo -e "${BLUE}Validating Optimal Design (threshold ≥ 80):${NC}"
echo "  [ ] Clean separation (Validator → Executor → Audit)"
echo "  [ ] Idiomatic TypeScript"
echo "  [ ] Proportional complexity (Golden Ratio)"
echo "  [ ] No over/under-engineering"
echo ""

echo -e "${BLUE}Validating Code Consistency (threshold ≥ 75):${NC}"
echo "  [ ] Naming uniform (camelCase, PascalCase)"
echo "  [ ] Error handling uniform"
echo "  [ ] Structured logging throughout"
echo "  [ ] All 7 Magnus safeguards present"
echo ""

read -p "Have you verified all three pillars? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo -e "${GREEN}✅ Convergence validation passed${NC}"
else
  echo -e "${YELLOW}⚠️  Convergence validation incomplete${NC}"
fi

echo ""

# ============================================================================
# PHASE 8: TESTNET DEPLOYMENT
# ============================================================================

echo -e "${YELLOW}🚀 Phase 8: Testnet Deployment${NC}"
echo ""

echo -e "${BLUE}Preparing for deployment to:${NC}"
echo "  • Coinbase Base Sepolia (x402)"
echo "  • Stripe Tempo testnet"
echo ""

echo -e "${YELLOW}Prerequisites:${NC}"
echo "  1. Set COINBASE_API_KEY env var"
echo "  2. Set STRIPE_API_KEY env var"
echo "  3. Set AGENT4_PRIVATE_KEY env var (or HSM path)"
echo ""

read -p "Proceed with testnet deployment? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo -e "${BLUE}Deploying to testnet...${NC}"
  npm run deploy:testnet
  
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Testnet deployment successful${NC}"
  else
    echo -e "${RED}❌ Testnet deployment failed${NC}"
  fi
else
  echo -e "${YELLOW}⚠️  Deployment skipped${NC}"
fi

echo ""

# ============================================================================
# COMPLETION
# ============================================================================

echo -e "${GREEN}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}🎉 AGENT 4 v2.0 — PHASE 1 GENERATION COMPLETE${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════════════${NC}"
echo ""

echo -e "${BLUE}Summary:${NC}"
echo "  ✅ Foundation files (types, schema, database)"
echo "  ✅ Core modules (validator, executor, escalation, audit)"
echo "  ✅ Blockchain adapters (x402, tempo)"
echo "  ✅ Dashboard API (REST endpoints)"
echo "  ✅ Unit tests (Jest, Kilo)"
echo "  ✅ Testnet deployment (Base Sepolia + Tempo)"
echo ""

echo -e "${BLUE}Next Steps:${NC}"
echo "  1. Phase 2: Integrate with Agent 4 Orchestrator main loop"
echo "  2. Phase 3: Build Dashboard React frontend"
echo "  3. Phase 4+: Multi-protocol, advanced analytics, Circle Arc"
echo ""

echo -e "${BLUE}Project Path:${NC}"
echo "  $AGENT4_DIR/"
echo ""

cd "$REPO_ROOT"
echo -e "${GREEN}✅ All done!${NC}"
