# Demo video script v3 (target about 4:00, must be under 5:00)

The click-by-click version with setup checklist is in the "RTO Guard demo video recording guide" doc.

Before recording: RTO Guard tab open with **Load demo data** done, PowerShell window open beside the browser with the test command from Settings → Live NDR webhook copied in.

### 0:00 – 0:35 · Problem and why Jira
"Hi, I'm Ashwin, and this is RTO Guard. In India, a lot of online orders are cash on delivery. When a courier can't deliver, the order becomes an NDR. If nobody acts in a day or two, it goes back to the warehouse as an RTO, and the brand pays shipping both ways. I build shipping tools for D2C brands, and I see teams handle this in spreadsheets. RTO Guard brings it into Jira, where support and ops teams already track their work."

### 0:35 – 1:15 · Live webhook + AI
Run the PowerShell command. Wait for LIVE1001 to appear (up to 15 s). Open its review.
"RTO Guard listens to courier webhooks. Here's a new failed delivery coming in live. The courier wrote 'cx said bhai kal aana'. No rule understands that, so RTO Guard asks an Atlassian-hosted AI model to pick the reason: the customer wants delivery tomorrow. The AI only picks a label. The risk score and the action stay in plain code, so every number can be explained."

### 1:15 – 2:15 · Review, Tamil reply, approve
Review XPB2002 → Tamil → Approve → open the Jira task.
"The riskiest parcel is on top. The score explains itself: refused, cash on delivery, three attempts, three days open. The brand's policy says three attempts is the limit. RTO Guard drafts a WhatsApp message in Tamil, the team can edit it, and nothing happens until a person approves. Approving creates a Jira task with the full context."

### 2:15 – 2:55 · Outcome, savings, audit
Send `{"awb":"XPB2002","current_status":"DELIVERED"}` from PowerShell (or click Mark delivered). Dashboard → charts → Audit log.
"When the courier reports delivery, the order counts as recovered. Savings use the brand's own costs, so the number is honest. The dashboard shows top NDR reasons and RTO rate by courier, and every action is in the audit log."

### 2:55 – 3:45 · Rovo agent with confirmation
Ask Rovo → RTO Guard Agent → "Which shipments are at high risk of RTO right now?" → "Approve AWB DLV1001 with a Tamil reply" → confirm the card.
"A manager can also work from Rovo. The agent lists the risky shipments from the same data. When I ask it to approve one, Rovo shows a confirmation card first. Only after I confirm does it create the Jira task. The AI suggests, the team decides."

### 3:45 – 4:00 · Close
"RTO Guard keeps its data in Forge storage, and next I want to send replies through WhatsApp. Thanks for watching."
