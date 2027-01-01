<div align="center">

# Resonance Proxy

### Your AI agents make thousands of decisions.<br/>How many did you actually approve?

[![CI](https://github.com/cukeric/resonance-proxy-open/actions/workflows/ci.yml/badge.svg)](https://github.com/cukeric/resonance-proxy-open/actions/workflows/ci.yml)
[![License: BSL 1.1](https://img.shields.io/badge/License-BSL%201.1-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)](https://www.typescriptlang.org/)
[![MCP](https://img.shields.io/badge/Protocol-MCP-8B5CF6.svg)](https://modelcontextprotocol.io/)

<br/>

**Agent Output Governance for Enterprise AI**

Resonance Proxy sits between your AI agents and the actions they take. It intercepts every decision, classifies it by risk, batches low-priority items into human-digestible digests, and escalates the ones that matter — before they execute.

[Get Started](#quickstart) &#8226; [How It Works](#how-it-works) &#8226; [Compliance](#compliance-frameworks)

<br/>

</div>

---

## The Problem

Enterprise AI agents are making procurement decisions, approving invoices, reallocating budgets, and modifying employee records — at machine speed, 24/7.

Your team can't review thousands of agent outputs per day. But they also can't afford to let agents run unchecked.

The result? Companies either:
- **Slow everything down** with manual approval gates on every action (defeating the purpose of agents)
- **Let everything through** and discover problems after the damage is done
- **Build custom governance logic** into every agent, duplicating effort across teams

None of these scale.

---

## The Solution

Resonance Proxy is a transparent governance layer that sits on the [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) — the open standard for AI agent communication. It intercepts agent actions at the protocol level, so you don't need to modify your agents.

---

## Architecture

```mermaid
flowchart LR
    Agent["AI Agent\n(Any MCP Client)"]

    subgraph RP["Resonance Proxy"]
        direction TB
        INT["Intercept\nMCP tool calls"]
        CLS["Classify\nPolicy engine"]
        CLU["Cluster\nTime-windowed batching"]
        INT --> CLS --> CLU
    end

    subgraph Review["Human Reviewer"]
        DASH["Governance\nDashboard"]
        ACT["Approve\nReject\nDefer"]
        DASH --> ACT
    end

    AUDIT[("Audit Log\nCorrelation IDs\nFull context\nCompliance-ready")]

    Agent -->|"MCP over SSE"| RP
    RP -->|"Batched digests\n+ escalations"| Review
    RP -->|"Every action logged"| AUDIT
    Review -->|"Review decisions"| AUDIT
```

---

## How It Works

### 1. Intercept

The proxy sits between your MCP-compatible agents and their target services. Agents connect to the proxy instead of directly to the service. No agent code changes required — just point the agent at a different endpoint.

### 2. Classify

Every agent action is evaluated against your governance policy:

```yaml
# policies/default.yaml
domains:
  procurement:
    rules:
      - name: "high-value-purchase"
        conditions:
          - field: financialExposure
            operator: gt
            value: 5000
        action: escalate
        priority: critical
        explanation: "Purchase exceeds $5,000 — requires human approval"

      - name: "low-value-purchase"
        conditions:
          - field: financialExposure
            operator: lte
            value: 1000
        action: auto_approve
        explanation: "Under $1,000 — approved per policy"
```

Policies are plain YAML. No code. No expression languages. No injection risk.

### 3. Route

```mermaid
flowchart TD
    CALL["Agent makes\nMCP tool call"]

    CALL --> POLICY["Policy Classifier\nevaluate conditions\nmatch rules"]

    POLICY --> AUTO["AUTO_APPROVE\nPass through to target\nLog + continue"]
    POLICY --> BATCH["BATCH\nQueue for next\nreview cycle"]
    POLICY --> ESC["ESCALATE\nFlag for immediate\nhuman attention"]
    POLICY --> BLOCK["BLOCK\nReject with policy\nexplanation"]

    AUTO --> LOG["Audit Log\n(all paths logged)"]
    BATCH --> DASH["Governance\nDashboard"]
    ESC --> DASH
    BLOCK --> LOG

    DASH --> APPROVE["Reviewer approves\nor rejects"]
    APPROVE --> LOG

    style AUTO fill:#22c55e,color:#fff,stroke:#16a34a
    style BATCH fill:#f59e0b,color:#fff,stroke:#d97706
    style ESC fill:#ef4444,color:#fff,stroke:#dc2626
    style BLOCK fill:#6b7280,color:#fff,stroke:#4b5563
```

Each classified action gets one of four treatments:

| Action | What Happens | Agent Response |
|--------|-------------|----------------|
| **Auto-Approve** | Passes through to target service, logged | Normal MCP response (~100ms) |
| **Batch** | Queued for next human review cycle | `{ status: "pending_review" }` |
| **Escalate** | Flagged for immediate human attention | `{ status: "escalated" }` |
| **Block** | Rejected with policy explanation | MCP error with reason |

The agent is **never left hanging**. Every request gets an immediate response.

### 4. Review

Non-critical decisions are grouped into time-windowed batches. Instead of reviewing 500 individual line items, your team sees:

> **"12 Procurement Decisions Pending"** — click to expand, review, approve or reject in bulk.

Critical decisions surface immediately with full context.

### 5. Audit

Every agent action, every policy evaluation, every human decision — logged with correlation IDs, timestamps, and full context. Compliance-ready from day one.

---

## Decision Lifecycle

```mermaid
sequenceDiagram
    participant Agent as AI Agent
    participant Proxy as Resonance Proxy
    participant Policy as Policy Engine
    participant DB as PostgreSQL
    participant Dash as Dashboard
    participant User as Human Reviewer

    Agent->>Proxy: MCP tool call (create_purchase_order)
    Proxy->>Policy: Evaluate against governance rules
    Policy-->>Proxy: { action: ESCALATE, priority: CRITICAL }

    Proxy->>DB: Store decision + policy context
    Proxy-->>Agent: { status: "escalated" }

    Proxy->>Dash: Push to review queue
    Dash->>User: "1 Critical Procurement Decision"
    User->>Dash: Approve with comment
    Dash->>DB: Log review decision + reviewer ID
    DB-->>Dash: Audit trail updated
```

---

## Compliance Frameworks

Resonance Proxy maps every governance rule to the international AI regulatory frameworks it satisfies. Compliance is declarative — defined in your policy YAML, not bolted on after the fact.

### Supported Frameworks

| Framework | ID | Jurisdiction | What It Covers |
|---|---|:---:|---|
| **EU AI Act — Article 14** | `EU_AI_ACT_ART14` | EU | Human oversight of high-risk AI systems |
| **EU AI Act — Article 13** | `EU_AI_ACT_ART13` | EU | Transparency and information provision |
| **NIST AI RMF — MANAGE 4.1** | `NIST_MANAGE_4_1` | US | Incident response and escalation procedures |
| **Canada AIDA — Section 12** | `CANADA_AIDA_S12` | CA | High-impact AI system oversight requirements |
| **UK AI Safety — Principle 4** | `UK_AI_SAFETY_P4` | UK | Appropriate human oversight of AI decisions |
| **Australia AI Ethics — Principle 3** | `AU_AI_ETHICS_P3` | AU | Human control and oversight of AI systems |

### Regulatory Coverage Matrix

Each policy rule automatically maps to the frameworks it satisfies:

| Policy Rule | Action | EU Art.14 | EU Art.13 | NIST 4.1 | CA AIDA | UK Safety | AU Ethics |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `high-value-purchase` | ESCALATE | &#9679; | | &#9679; | &#9679; | &#9679; | &#9679; |
| `budget-reallocation` | ESCALATE | &#9679; | | &#9679; | &#9679; | &#9679; | &#9679; |
| `employee-record-update` | BATCH | &#9679; | | | &#9679; | &#9679; | &#9679; |
| `medium-value-purchase` | BATCH | &#9679; | | | &#9679; | &#9679; | |
| `catch-all` | BATCH | | &#9679; | | | | |

> Compliance mappings are defined in `policies/default.yaml` under the `compliance` key. Add your own framework IDs as your regulatory requirements evolve.

---

## Key Features

<table>
<tr>
<td width="50%">

### Protocol-Native Governance
Built on MCP — the open standard backed by Anthropic and adopted by OpenAI, Google, and Microsoft. Works with any MCP-compatible agent without code changes.

</td>
<td width="50%">

### Structured Policy Engine
Define governance rules in plain YAML. No scripting, no expression evaluation, no injection surface. Conditions use typed operators (`gt`, `lte`, `eq`, `contains`) against named fields.

</td>
</tr>
<tr>
<td width="50%">

### Human-Scale Batching
Agent outputs are grouped into configurable time windows (hourly, daily, or custom). Reviewers see grouped decisions by domain, not a firehose of individual actions.

</td>
<td width="50%">

### Complete Audit Trail
Every intercepted action, policy evaluation, and human review decision is logged with correlation IDs. Export-ready for SOC 2, ISO 27001, and internal compliance.

</td>
</tr>
<tr>
<td width="50%">

### Optimistic Locking
Concurrent reviewers can't accidentally approve the same decision twice. Built-in version checking prevents race conditions in multi-reviewer environments.

</td>
<td width="50%">

### Zero Agent Modification
Agents don't know they're being governed. The proxy speaks native MCP — agents connect to it exactly like any other MCP server. Swap one endpoint URL.

</td>
</tr>
</table>

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Runtime** | Node.js 20+ | MCP SDK native runtime |
| **Protocol** | MCP over SSE | Agent communication standard |
| **Policy Engine** | Custom (TypeScript + Zod) | Structured rule evaluation |
| **Dashboard** | Next.js 15 (App Router) | Governance review interface |
| **UI** | Tailwind CSS + shadcn/ui | Production component library |
| **Database** | PostgreSQL (Neon) | Decision history, audit trails |
| **ORM** | Prisma | Type-safe database access |
| **Logging** | Pino | Structured JSON with correlation IDs |
| **Testing** | Vitest + Playwright | Unit, integration, and E2E |
| **CI/CD** | GitHub Actions | Automated quality gates |

---

## Quickstart

### Prerequisites

- Node.js 20+
- pnpm 10+
- PostgreSQL (or [Neon](https://neon.tech) free tier)

### Running the Demo

Five steps from clone to a live dashboard with decisions flowing in:

```bash
# 1. Install dependencies
git clone https://github.com/cukeric/resonance-proxy-open.git
cd resonance-proxy-open
pnpm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local — set DATABASE_URL at minimum
# For the proxy: also set API_KEY_SECRET (any random string for local dev)

# 3. Push schema + seed Meridian Healthcare demo data
pnpm --filter @resonance-proxy/shared run db:push
pnpm seed
# Seeded users (DEV ONLY — never use in production):
#   admin@meridian.health        / REMOVED  (ADMIN)
#   sarah.chen@meridian.health   / REMOVED  (REVIEWER)
#   james.okafor@meridian.health / REMOVED  (REVIEWER)

# 4. Start proxy + dashboard (two terminals)
pnpm --filter @resonance-proxy/proxy run dev      # terminal 1 — proxy on :3001
pnpm --filter @resonance-proxy/dashboard run dev  # terminal 2 — dashboard on :3000

# 5. Run the agent simulator (third terminal)
pnpm simulate                  # all 3 agents, 15s interval
pnpm simulate --fast           # all 3 agents, 3s interval (faster demo)
pnpm simulate --agent procurement  # ProcurementBot only
```

Open `http://localhost:3000` and log in with any of the seeded credentials.
Decisions will start appearing in the dashboard within seconds.

The dashboard is available at `http://localhost:3000`.
The proxy accepts MCP connections on port `3001`.

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@democorp.com | admin123 |
| Reviewer | reviewer@democorp.com | review123 |

---

## Project Structure

```
resonance-proxy/
├── packages/
│   ├── shared/              # Types, DB client, policy engine
│   │   ├── src/
│   │   │   ├── policy/      # Parser, evaluator, matcher
│   │   │   ├── types/       # MCP, decision, API types
│   │   │   ├── config/      # Env validation, constants
│   │   │   └── logger.ts    # Pino structured logging
│   │   └── prisma/          # Schema, migrations, seed data
│   ├── proxy/               # MCP intercepting proxy server
│   └── dashboard/           # Next.js governance UI
├── policies/                # YAML governance policy files
├── tests/
│   ├── unit/                # Vitest unit tests
│   ├── integration/         # API + proxy flow tests
│   └── e2e/                 # Playwright browser tests
```

---

## Development

```bash
# Run unit tests
pnpm test:unit

# Run all tests
pnpm test

# Type-check all packages
pnpm type-check

# Build all packages
pnpm build
```

### Test Coverage Targets

| Layer | Target | Minimum |
|-------|:------:|:-------:|
| Policy engine | 95% | 90% |
| Proxy server | 85% | 75% |
| API routes | 80% | 70% |
| Services | 85% | 75% |
| UI components | 60% | 40% |
| **Overall** | **80%** | **70%** |

---

## Roadmap

- [x] **M1: Foundation** — Monorepo, types, database schema, test infrastructure
- [x] **M2: Policy Engine** — YAML parser, structured rule evaluator, policy matcher
- [ ] **M3: MCP Proxy** — SSE transport, agent auth, interceptor, classifier, router
- [ ] **M4: Dashboard** — API routes, auth, batch review UI, decision detail views
- [ ] **M5: Polish** — Accessibility, performance, keyboard navigation, dark mode
- [ ] **M6: Demo** — Simulator agent, demo script, walkthrough
- [ ] **M7: Production** — CI/CD, deployment, security headers, monitoring

---

## FAQ

<details>
<summary><strong>Does this work with non-MCP agents?</strong></summary>
<br/>
Not directly. Resonance Proxy intercepts at the MCP protocol level. However, MCP is the emerging standard adopted by Anthropic, OpenAI, Google, and Microsoft — most enterprise agent frameworks already support it or are adding support.
<br/><br/>
</details>

<details>
<summary><strong>Do I need to modify my agents?</strong></summary>
<br/>
No. Your agents connect to the proxy using standard MCP over SSE — the same way they'd connect to any MCP server. You change one endpoint URL. The proxy handles interception, classification, and routing transparently.
<br/><br/>
</details>

<details>
<summary><strong>What happens if the proxy goes down?</strong></summary>
<br/>
Agents receive a standard MCP connection error, the same as if any MCP server were unavailable. Your agents should have retry logic for this (most MCP clients do). No decisions are lost — the proxy is stateless for auto-approved actions and persists all batched/escalated decisions to PostgreSQL.
<br/><br/>
</details>

<details>
<summary><strong>Can I self-host?</strong></summary>
<br/>
Yes. The proxy is a standard Node.js process and the dashboard is a Next.js app. Deploy anywhere you run containers. See the <a href="#quickstart">Quickstart</a> for setup instructions.
<br/><br/>
</details>

<details>
<summary><strong>How is this different from building governance into each agent?</strong></summary>
<br/>
Building governance into agents means duplicating policy logic across every agent, in every framework, maintained by every team. Resonance Proxy centralizes governance at the protocol layer — one policy file governs all agents, with a single audit trail and review workflow.
<br/><br/>
</details>

---

## Status and licence

A personal research project by [Davor Cukeric](https://davor.cukeric.com). It is a working prototype, shared so others can read it and learn from it.

Copyright © 2026 Davor Cukeric. Licensed under the [Business Source License 1.1](LICENSE), which turns into Apache 2.0 after four years.

Questions or bugs: open a [GitHub issue](https://github.com/cukeric/resonance-proxy-open/issues).
