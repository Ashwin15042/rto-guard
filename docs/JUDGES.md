# RTO Guard – testing instructions for judges

Testing takes about 5 minutes. No accounts, API keys or external services are needed. All sample data is fake.

## 1. Install
1. Open the installation link from the Devpost submission and install RTO Guard on your Jira site.
2. Open any Jira project (a new Kanban project works).
3. Open the **RTO Guard** tab in the project navigation (it may be under **More**).

## 2. Try the app
1. Click **Load demo data**. 18 sample Indian D2C shipments are loaded.
2. **Shipments tab:** shipments are sorted by RTO risk. Click **Review** on `XPB2002`.
   - See the reason, the risk factors behind the score, the brand-policy warning and the recommended action.
   - Switch the reply language to **Tamil** or **Hindi**. Edit the message if you like.
   - Click **Approve & create Jira task**. A Jira task with the analysis and reply is created in the project.
3. Review `XPB2002` again and click **Mark delivered** (manual override; in production the webhook does this).
4. **Dashboard tab:** estimated savings goes up by one RTO cost. Charts show NDR reasons and RTO % by courier.
5. **Import CSV tab:** click **Use sample CSV**, then **Import (add / update)**. Three new shipments appear.
6. **Settings tab:** change a cost or the max delivery attempts and save. The dashboard and recommendations update.
7. **Audit log tab:** every approval, import, courier update and settings change is listed with the user.

## 3. Try the live webhook (optional, 2 min)
1. Open **Settings**. Scroll to **Live NDR webhook**. It shows the webhook URL, a token and a PowerShell command.
2. Run the PowerShell command (or send the same JSON with curl and the `x-rto-guard-token` header).
3. Within 15 seconds a new shipment `LIVE1001` appears on the Shipments tab. Its remark "cx said bhai kal aana" matches no rule, so the reason is picked by AI (marked "· AI").
4. To send a status update, POST `{"awb":"LIVE1001","current_status":"DELIVERED"}` to the same URL.

## 4. Try the Rovo agent (site must have Rovo)
Open **Ask Rovo**, choose **RTO Guard Agent** and try:
- `Which shipments are at high risk of RTO right now?`
- `Analyse AWB DLV1001 and draft a Tamil reply`
- `Give me the RTO summary and estimated savings`
- `What does our return policy say about COD refusals?`
- `Approve AWB DLV1001 with a Tamil reply` → Rovo shows a confirmation card; after you confirm, a Jira task is created and the shipment shows "Action taken".

The agent reads and drafts freely. It changes data only through `approve-shipment`, which always waits for your confirmation.

## Notes
- Savings are an estimate: only orders delivered after an approved RTO Guard action are counted, multiplied by the RTO cost from Settings.
- **Reset** clears shipments and the audit log.
