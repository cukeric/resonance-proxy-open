<p align="center"><img src="assets/banner.png" alt="Resonance Proxy: sorts AI agent requests by risk. A cartoon Davor flicks requests into bins marked Yes, Later and Ask me." width="100%"></p>

<p align="center"><b><a href="https://davor.cukeric.com/projects/resonance-proxy">Full write-up with live demos</a></b> &nbsp;·&nbsp; <a href="#how-it-decides">How it decides</a> &nbsp;·&nbsp; <a href="#run-the-demo">Run the demo</a> &nbsp;·&nbsp; <a href="#licence">Licence</a></p>

AI agents can ask for approval all day. Check every request and you become the bottleneck. Check none and you find out later.

Resonance Proxy sits between the two. It sorts each request by risk, lets the small ones through, gathers the middling ones into a batch and stops to ask about the ones that matter.

## How it decides

```mermaid
flowchart LR
    A(["An agent asks<br/>to do something"]) --> P{"Your policy<br/>file"}
    P -->|"small"| Y["Approved"]
    P -->|"medium"| L["Saved for the<br/>next review"]
    P -->|"big"| Q["Ask a person now"]
    P -->|"never allowed"| N["Blocked"]
    L --> D["Dashboard"]
    Q --> D
    Y --> G[("Audit log")]
    N --> G
    D --> G
    classDef sky fill:#a9c9f0,stroke:#15171c,color:#15171c
    classDef ok fill:#39a673,stroke:#15171c,color:#fff
    classDef sun fill:#f5c65b,stroke:#15171c,color:#15171c
    classDef red fill:#e8553a,stroke:#15171c,color:#fff
    classDef ink fill:#18264f,stroke:#15171c,color:#fff
    class A,G sky
    class Y ok
    class L sun
    class Q red
    class P,D,N ink
```

The agent gets an answer straight away in every case. The proxy makes the decision and records it. It doesn’t carry out the action itself.

## The rules are a plain text file

You decide what counts as risky, in YAML. This is part of [`policies/default.yaml`](policies/default.yaml), shortened:

```yaml
- name: "high-value-purchase"
  conditions:
    - field: financialExposure
      operator: gt
      value: 5000
  action: escalate
  explanation: "Purchase exceeds $5,000 — requires immediate human approval"
```

With the default rules, a purchase is handled like this:

| Purchase | What happens |
|---|---|
| Up to $1,000 | ✅ Approved and logged |
| $1,000 to $5,000 | 🕐 Waits for the next review |
| Over $5,000 | 🙋 A person is asked right away |

## What’s inside

| Folder | What it is |
|---|---|
| [`packages/proxy`](packages/proxy) | The MCP server that agents talk to |
| [`packages/dashboard`](packages/dashboard) | Where people review batches and read the log |
| [`packages/shared`](packages/shared) | The policy engine and the database |
| [`packages/simulator`](packages/simulator) | Three pretend agents that keep the demo busy |

Built with TypeScript, Next.js, PostgreSQL and Prisma. It works with agents that speak [MCP](https://modelcontextprotocol.io), an open standard for connecting AI to tools.

## Run the demo

You need Node 20 or newer, pnpm and a PostgreSQL database.

```bash
git clone https://github.com/cukeric/resonance-proxy-open.git
cd resonance-proxy-open
pnpm install

cp .env.example .env            # then fill in the database address and two secrets
set -a; source .env; set +a     # load it into this terminal

pnpm --filter @resonance-proxy/shared db:push
pnpm seed                       # sample data; prints the demo logins and a new password
```

Then start each of these in its own terminal, with `.env` loaded the same way:

```bash
pnpm --filter @resonance-proxy/proxy dev        # the proxy, port 3001
pnpm --filter @resonance-proxy/dashboard dev    # the dashboard, port 3000
pnpm simulate --fast                            # the pretend agents
```

Open `http://localhost:3000` and watch the decisions arrive. Each time you run the seed it makes up a new password, or uses `SEED_PASSWORD` if you set one. The sample data is for your own machine only, and the seed refuses to run with `NODE_ENV=production`.

## Good to know

This is a working prototype and a personal research project. It has one set of rules per setup, and no alerts outside the dashboard.

## Licence

Copyright © 2026 [Davor Cukeric](https://davor.cukeric.com). [Business Source License 1.1](LICENSE), which turns into Apache 2.0 after four years. The banner drawing is mine and isn’t part of that licence.
