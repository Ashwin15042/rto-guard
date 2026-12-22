# RTO Guard

**Catch failed deliveries early, act with your team, and cut RTO losses.**

RTO Guard is a Forge app for Jira and Rovo, built for Codegeist 2026 (Apps for Specialized Industries). It helps Indian D2C e-commerce and logistics ops teams handle failed deliveries (NDR) before they turn into RTO (return to origin), where the brand pays shipping both ways and often gets back a damaged product.

## What it does

- **Live NDR feed:** a Forge web trigger receives failed-delivery and status events from Shiprocket-style webhooks or any script (token-protected). CSV import is there for teams without webhooks.
- **Explainable risk score (0–100):** deterministic rules classify the courier remark and add risk for COD, repeat attempts and days open. Every score shows its factors.
- **AI fallback for messy remarks:** when no rule matches (e.g. "cx said bhai kal aana"), Atlassian-hosted Forge LLMs pick a reason from a fixed list. Risk, policy and actions stay in code.
- **Brand policy aware:** max delivery attempts and the return policy live in Settings and change the recommendation.
- **Customer replies in English, Tamil and Hindi,** editable before approval.
- **Human in the loop, everywhere:** approve in the page, or ask the Rovo agent — Rovo shows a confirmation card and the action runs only after the user confirms. Each approval creates a Jira task and an audit log entry.
- **Savings dashboard:** estimated savings = orders delivered after an approved action × the brand's own RTO cost. Also value at risk, recovery rate, NDR reasons and RTO % by courier.
- **RTO Guard Agent (Rovo):** six actions — `get-rto-summary`, `list-risky-shipments`, `analyze-shipment`, `draft-customer-reply`, `get-return-policy` (read) and `approve-shipment` (write, confirmed by the user).

## Why Jira

RTO Guard is for D2C brands, agencies and 3PL partners whose support or ops teams already work in Jira or Jira Service Management. It turns each failed delivery into tracked work in the same place, with an owner, a due action and an audit trail, instead of a spreadsheet next to the courier panel.

## Tech

Forge (Node.js), UI Kit (`@forge/react`), resolvers, Forge KVS (`@forge/kvs`), web trigger, Forge LLMs (`@forge/llm`), Jira REST API v3, `rovo:agent` + `action` modules.

```
src/
  index.js            resolvers, web trigger, Rovo actions, shared approve/ingest
  lib/engine.js       reason rules, risk score, policy, savings
  lib/ai.js           Forge LLM fallback for unknown remarks
  lib/webhook.js      webhook body parsing (own format + Shiprocket-style fields)
  lib/csv.js          CSV parser and column mapping
  lib/replies.js      English / Tamil / Hindi reply templates
  lib/demo-data.js    18 sample shipments (fake data)
  lib/store.js        Forge KVS storage, webhook secret
  frontend/index.jsx  Jira project page (UI Kit)
manifest.yml
```

## Run it yourself

```bash
npm install
npm install @forge/kvs @forge/api @forge/llm
forge lint
forge deploy
forge install            # choose Jira and your site
```

Open a Jira project → **RTO Guard** tab → **Load demo data**. Settings shows the webhook URL, token and a PowerShell test command.
For the Rovo agent you need a site with Rovo (for example `forge site provision`, then `forge install --demo-site`).

## Roadmap

- Send approved replies through the WhatsApp Business API
- Read the return policy from a Confluence page
- Pincode-level risk history to flag risky areas before dispatch
- Jira Service Management request type for customer-raised delivery issues
