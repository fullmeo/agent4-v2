# CLAUDE.md - agent4-v2

## Vue d'ensemble

**agent4-v2** est un monorepo contenant trois projets interconnectés :

| Projet | Répertoire | Rôle |
|---|---|---|
| **Agent 4 v2.0** | `Downloads/crypto_agent4/` | Moteur de politique pour micro-transactions crypto autonomes |
| **DJ Cloudio** | racine | Interface neurale AI + Web3 (DJ autopilot, Tarot, NFT) |
| **Magnus 14** | `OneDrive/Bureau/Magnus_13_universe/magnus/magnus-14/` | Framework de pensée personnel |

---

## Projet principal : Agent 4 v2.0

Moteur de politique en TypeScript pour exécuter des transactions blockchain de manière autonome avec piste d'audit immuable.

### Architecture trois niveaux

1. **Validation de politique** — Vérification des règles, limites de montants, conditions de déclenchement
2. **Exécution autonome** — Signature cryptographique (HMAC-SHA256), soumission blockchain, confirmation (6+ blocs)
3. **Escalade** — Approbation manuelle pour les transactions hors politique

### Technologies

- **Langage** : TypeScript
- **Base de données** : SQLite (testnet) → PostgreSQL (production)
- **Blockchain** : Base Sepolia (CoinbaseX402Adapter), Stripe Tempo (StripeTempoAdapter)
- **Tests** : 59+ tests, jest
- **Sécurité** : Magnus 13.2 safeguards (intent preservation, scope validation, human approval gates)

### Structure clé (`Downloads/crypto_agent4/`)

```
src/
├── executor.ts          # Exécuteur de transactions
├── wallet-manager.ts    # Gestion des clés et signatures
├── database.ts          # 7 tables : policies, transactions, escalations, audit_log...
└── adapters/
    ├── coinbase-x402.ts
    └── stripe-tempo.ts
test/                    # Suite de tests jest
```

### Base de données (7 tables)

`policies` · `transactions` · `escalations` · `audit_log` · `policy_changes` · `daily_metrics` · `key_store`

L'audit log est append-only avec chaîne SHA256 pour l'immuabilité.

---

## DJ Cloudio (interface neurale)

Application DJ AI avec Web3, présente à la racine du repo. Sert d'interface de démonstration et d'intégration NFT/DAO.

### Modules principaux (racine)

| Fichier | Rôle |
|---|---|
| `neural-ai-autopilot.js` | Session DJ autonome, sélection de transitions |
| `neural-ai-transitions.js` | 10 transitions audio (Pulse Sync, Ghost Fade…) |
| `neural-prophetic-loader.js` | Sélection de pistes par archétypes Tarot |
| `neural-narrative-engine.js` | 5 arcs narratifs épiques, progression par chapitres |
| `neural-web3-connector.js` | Connexion multi-chain |
| `neural-dao-curator.js` | Vote DAO pour sélection de rituels |
| `neural-nft-session.js` | Mint NFT de sessions (ERC-721) |
| `neural-event-bus.js` | Bus d'événements inter-modules |

### Smart contracts (`contracts/`)

- `RitualDAO.sol` — Vote décentralisé
- `PropheticSessionNFT.sol` — NFT de sessions ERC-721
- Réseau : Base Sepolia (Chain ID 84532) / Base Mainnet (Chain ID 8453)

### Wallet testnet

```
Adresse : 0x074059A50bBB09e74CacfDc73376Da4931eB8f3B
RPC     : https://sepolia.base.org
```

---

## Outils de développement (racine)

| Script | Commande | Rôle |
|---|---|---|
| `claude-cli.js` | `npm run claude:*` | Assistant CLI simulant Claude Code localement |
| `claude-scheduler.js` | `npm run schedule:*` | Daemon cron pour exécution programmée des tâches Claude |
| `oracle-cli.js` | `npm run oracle:*` | Divination Tarot CLI pour guidance de développement |
| `glyph-cli.js` | `npm run glyph:*` | Générateur de glyphes / artwork NFT |

---

## Commandes rapides

```bash
# Serveur local
npm start                        # Port 3000

# Agent 4 (depuis Downloads/crypto_agent4/)
npm test                         # 59+ tests
npx ts-node src/executor.ts      # Exécution manuelle

# Smart contracts
npm run compile                  # Hardhat compile
npm test                         # Tests Hardhat (depuis contracts/)
npm run deploy:testnet           # Deploy Base Sepolia

# Qualité de code
npm run lint                     # ESLint
npm run format                   # Prettier

# Scheduler Claude
npm run schedule:status          # Jobs planifiés
npm run schedule:run             # Exécution immédiate
npm run schedule:start           # Démarre le daemon
```

---

## Standards de code

### TypeScript (Agent 4)
- Types stricts, `async/await`
- Gestion d'erreur explicite avec logs structurés
- Tests unitaires pour chaque composant critique

### JavaScript (DJ Cloudio / CLI)
- ES6+, event-driven via NeuralEventBus
- Pattern : `this.eventBus.emit('event:name', { data })`
- Blocs `try/catch` avec `console.error('[Module] message', error)`

### Smart Contracts
- Solidity 0.8.20, OpenZeppelin
- `ReentrancyGuard` sur toutes les fonctions d'état
- `Ownable` pour le contrôle d'accès
- Événements émis pour chaque action importante

---

## Sécurité

- Ne jamais committer de clés privées — utiliser les variables d'environnement
- Audit log immuable (SHA256 chain-of-trust) dans Agent 4
- Magnus 13.2 safeguards : validation d'intention, détection de biais, portes d'approbation humaine
- Contracts : reentrancy protection, access control, input validation

---

## CI/CD (`.github/workflows/`)

| Workflow | Déclencheur | Rôle |
|---|---|---|
| `ci-cd-pipeline.yml` | push main/develop, PR | Tests, lint, deploy |
| `code-quality.yml` | push, PR, dispatch | ESLint, CodeQL, Slither, Snyk |
| `scheduled-claude.yml` | cron 02:00 UTC, dispatch | Analyse, sécurité, revue programmée |

---

## Magnus 14

Framework de méthodologie personnelle (non déployé). Documente six moteurs cognitifs :
Spiral Clarification · Domain-First Analyzer · Side Project Resolver · Integration Multiplier · Framework Emergence · Convergence Detector

Emplacement : `OneDrive/Bureau/Magnus_13_universe/magnus/magnus-14/`
