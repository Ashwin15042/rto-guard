# Devpost submission – RTO Guard

**Tagline:** Catch failed deliveries early, act with your team, and cut RTO losses.
**Category:** Apps for Specialized Industries (D2C e-commerce / logistics)
**Bonus:** Best Agents (rovo:agent + action modules)

---

## Inspiration

I work as a full stack developer on e-commerce tools for Indian D2C brands, including shipping integrations with Shopify, Shiprocket and Delhivery. One problem comes up every week: failed deliveries.

When a courier can't deliver (customer not reachable, wrong address, COD cash not ready), the order becomes an NDR. If nobody acts within a day or two, it goes back to the warehouse as an RTO. The brand pays forward shipping, return shipping and packaging, and sometimes gets back a damaged product. With so many orders on cash on delivery in India, this is a real cost for small brands.

The ops team usually handles this from a courier panel and a spreadsheet, with no shared view, no priority, and no record of who did what. I wanted to bring that work into Jira, where many support and ops teams already track their work, and give them the context to act fast.

**Why Jira?** RTO Guard is for D2C brands, agencies and 3PL partners whose support or ops teams already work in Jira or Jira Service Management. Each failed delivery becomes tracked work with an owner, a next action and an audit trail, in the tool the team already opens every day.

## What it does

RTO Guard adds an **RTO Guard** page to a Jira project and an **RTO Guard Agent** to Rovo.

- **Live NDR feed.** A token-protected Forge web trigger receives failed-delivery and status events from a Shiprocket-style webhook or any script. New NDRs appear on the page within seconds, and DELIVERED or RTO events update shipments automatically. Teams without webhooks can import a CSV instead.
- **AI for messy remarks.** Courier remarks like "cx said bhai kal aana" don't match any rule. For those, Atlassian-hosted Forge LLMs pick a reason from a fixed list. Everything after that (risk, policy, action) stays in deterministic code.
- **Explainable risk score (0–100).** The courier remark is classified into a reason, then risk is added for COD, repeat attempts and days open. Every score shows its factors, for example: *Customer refused +55 · Cash on delivery +15 · 3 attempts +24 · open 3 days +10*.
- **Brand policy aware.** Max delivery attempts and the return policy are set per brand. When the limit is reached, the recommended action changes and a policy warning is shown.
- **Customer replies in English, Tamil and Hindi,** picked from the customer's language and editable before approval.
- **Human in the loop, in the page and in chat.** Nothing happens until a person approves: either with the Approve button, or by asking the Rovo agent, which shows Rovo's confirmation card and runs only after the user confirms. Approval creates a Jira task with the full analysis and reply, and writes an audit log entry.
- **Savings dashboard.** Estimated savings = orders delivered after an approved action × the brand's own RTO cost per order. It also shows value at risk, recovery rate, NDR reasons and RTO % by courier.
- **RTO Guard Agent in Rovo** answers questions like "Which shipments are at high risk right now?" or "Analyse AWB DLV1001 and draft a Tamil reply" with five read actions, and can approve a shipment through a sixth action once the user confirms.

## How I built it

- **Forge** app with a `jira:projectPage` module built in **UI Kit**, Forge resolvers, and **Forge KVS** for storage. No external servers.
- **Web trigger** (`webtrigger` module) for live events, protected by a secret token stored with Forge secret storage.
- **Forge LLMs** (`llm` module, Claude family) for remarks the rules can't classify. The model must answer with one label from a fixed list; anything else is ignored.
- **Rovo:** a `rovo:agent` with six `action` modules: `get-rto-summary`, `list-risky-shipments`, `analyze-shipment`, `draft-customer-reply`, `get-return-policy` and `approve-shipment` (`actionVerb: CREATE`, so Rovo asks the user to confirm).
- **Jira REST API v3** to create the approved task in the current project. The app picks a valid issue type from the project, so it works on Kanban, Scrum and team-managed projects.
- **Deterministic engine:** reason classification, risk scoring, policy rules and savings are plain code, so every number can be explained and tested. The agent works on top of these results, which keeps its answers grounded in real data.
- UI Kit **DonutChart** and **BarChart** for the dashboard.

## Challenges I ran into

- Deciding what the AI should and shouldn't do. In shipping, a wrong action costs money, so I split the work: code decides the reason, risk and policy; Rovo explains and drafts; a human approves.
- Making savings honest. I count only orders that were delivered after an approved RTO Guard action, and the brand enters its own costs.
- Writing natural customer messages in Tamil and Hindi, not word-for-word translations.
- First time with Forge, Rovo agents and developer spaces.

## Accomplishments that I'm proud of

- The full loop works inside Jira: live webhook → prioritise → review → approve (page or Rovo) → Jira task → courier update → savings.
- Every risk score explains itself.
- The Rovo agent answers from real app data and keeps the human in control.

## What I learned

- How to build Forge apps with UI Kit, resolvers, KVS and Rovo agent actions.
- How to design an AI feature where the model proposes and people decide.

## What's next

- Send approved replies through the WhatsApp Business API
- A Jira Service Management request type for delivery issues raised by customers
- Read the return policy from a Confluence page
- Pincode-level risk history to flag risky areas before dispatch

---

## How RTO Guard meets the judging criteria

| Criterion | How |
|---|---|
| Technological implementation | Forge UI Kit page, resolvers, KVS storage, token-protected web trigger, Forge LLM fallback, Jira REST issue creation, Rovo agent with 6 actions (one write action with confirmation), deterministic risk and policy engine |
| Design | One page with Shipments, Dashboard, Import, Audit log and Settings tabs; one-click demo data; review modal with explained risk |
| Potential impact | Targets a daily cost for Indian D2C brands; live webhook means it works on real courier events, not only uploads; savings use each brand's own numbers |
| Innovation | Multilingual (Tamil/Hindi/English) replies, rules-first + AI-fallback classification, and human confirmation for every action, in the page and in Rovo chat |
| Presentation | Demo video shows the full loop end to end, plus the Rovo agent |

## Links to add before submitting
- Installation link: `<paste from Developer Console>`
- Demo video (YouTube, public, under 5 min): `<paste>`
- Code repository: `<paste GitHub link>`
