import Resolver from '@forge/resolver';
import api, { route, webTrigger } from '@forge/api';
import { analyze, summary } from './lib/engine.js';
import { draftReply, LANGUAGES } from './lib/replies.js';
import { makeDemoShipments } from './lib/demo-data.js';
import { csvToShipments, SAMPLE_CSV } from './lib/csv.js';
import { parseWebhookBody, tokenFrom } from './lib/webhook.js';
import { enrichWithAi } from './lib/ai.js';
import {
  getShipments,
  saveShipments,
  getSettings,
  saveSettings,
  getAudit,
  addAudit,
  clearAll,
  getWebhookSecret,
  getLastProjectId,
  setLastProjectId,
} from './lib/store.js';

const WEBHOOK_KEY = 'ndr-webhook';
const resolver = new Resolver();

function withAnalysis(shipments, settings) {
  const now = new Date();
  return shipments.map((s) => ({ ...s, analysis: analyze(s, now, settings) }));
}

async function buildState() {
  const [shipments, settings, audit] = await Promise.all([getShipments(), getSettings(), getAudit()]);
  return {
    shipments: withAnalysis(shipments, settings),
    summary: summary(shipments, settings),
    settings,
    audit,
    languages: LANGUAGES,
    sampleCsv: SAMPLE_CSV,
  };
}

function replyFor(shipment, language, settings) {
  const { reason } = analyze(shipment, new Date(), settings);
  return draftReply(reason, language || shipment.language || 'en', {
    name: shipment.customerName,
    orderId: shipment.orderId,
    awb: shipment.awb,
    brand: settings.brandName,
  });
}

// ---------- Shared: add or update NDR shipments (CSV, webhook) ----------

async function upsertShipments(incoming, { replace = false } = {}) {
  const ai = await enrichWithAi(incoming);
  const existing = replace ? [] : await getShipments();
  const byAwb = new Map(existing.map((s) => [s.awb, s]));
  let added = 0;
  let updated = 0;
  for (const s of incoming) {
    const prev = byAwb.get(s.awb);
    if (prev) {
      // Keep approval history when the courier sends a fresh NDR for the same AWB.
      byAwb.set(s.awb, { ...s, actionTaken: prev.actionTaken, status: prev.status === 'DELIVERED' || prev.status === 'RTO' ? prev.status : 'NDR' });
      updated++;
    } else {
      byAwb.set(s.awb, s);
      added++;
    }
  }
  await saveShipments([...byAwb.values()]);
  return { added, updated, ai };
}

async function applyStatus(updates, accountId, via) {
  if (!updates.length) return 0;
  const shipments = await getShipments();
  let changed = 0;
  for (const u of updates) {
    const idx = shipments.findIndex((s) => s.awb === u.awb);
    if (idx === -1) continue;
    shipments[idx] = { ...shipments[idx], status: u.status };
    changed++;
    await addAudit({ type: 'COURIER_UPDATE', awb: u.awb, accountId, message: `Courier update (${via}): ${u.status}` });
  }
  if (changed) await saveShipments(shipments);
  return changed;
}

// ---------- Jira helpers ----------

async function requestJira(asUser, path, options) {
  const client = asUser ? api.asUser() : api.asApp();
  return client.requestJira(path, options);
}

async function pickIssueTypeId(projectId, asUser) {
  const res = await requestJira(asUser, route`/rest/api/3/issue/createmeta/${projectId}/issuetypes`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Could not read issue types (${res.status})`);
  const data = await res.json();
  const types = (data.issueTypes || data.values || []).filter((t) => !t.subtask);
  const task = types.find((t) => t.name === 'Task') || types[0];
  if (!task) throw new Error('No issue type available in this project');
  return task.id;
}

const para = (text) => ({ type: 'paragraph', content: [{ type: 'text', text: String(text) }] });
const heading = (text) => ({ type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text }] });

async function createJiraTask(projectId, shipment, analysis, reply, language, via) {
  const attempt = async (asUser) => {
    const issuetypeId = await pickIssueTypeId(projectId, asUser);
    const body = {
      fields: {
        project: { id: projectId },
        issuetype: { id: issuetypeId },
        summary: `[RTO Guard] ${analysis.reasonLabel} - AWB ${shipment.awb} (${shipment.orderId})`,
        labels: ['rto-guard', `risk-${analysis.risk.level.toLowerCase()}`],
        description: {
          type: 'doc',
          version: 1,
          content: [
            heading('Shipment'),
            para(`Customer: ${shipment.customerName}, ${shipment.city} ${shipment.pincode}`),
            para(`Courier: ${shipment.courier} | Payment: ${shipment.paymentMode} | Order value: Rs ${shipment.orderValue} | Attempts: ${shipment.attempts}`),
            para(`Courier remark: ${shipment.ndrRemark}`),
            heading('RTO Guard analysis'),
            para(`Reason: ${analysis.reasonLabel}${analysis.reasonSource === 'ai' ? ' (classified by AI)' : ''}`),
            para(`Risk: ${analysis.risk.score}/100 (${analysis.risk.level}) - ${analysis.risk.factors.join(', ')}`),
            para(`Approved action: ${analysis.recommendedAction}`),
            para(`Approved by a team member ${via}. The AI only drafts; a person confirms every action.`),
            heading(`Customer reply (${LANGUAGES[language] || language})`),
            para(reply),
          ],
        },
      },
    };
    const res = await requestJira(asUser, route`/rest/api/3/issue`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Jira issue create failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
    return (await res.json()).key;
  };
  try {
    return await attempt(true);
  } catch (userError) {
    // Rovo actions may not carry a user token on every site; fall back to the app user.
    try {
      return await attempt(false);
    } catch {
      throw userError;
    }
  }
}

// Human-in-the-loop approval, used by the page and by the Rovo action (after Rovo's confirmation card).
async function approveShipment({ awb, language, reply, createJiraTask: wantTask = true, projectId, accountId, via }) {
  const shipments = await getShipments();
  const idx = shipments.findIndex((s) => s.awb === String(awb || '').trim().toUpperCase());
  if (idx === -1) throw new Error(`Shipment ${awb} not found`);
  const shipment = shipments[idx];
  if (shipment.status !== 'NDR') throw new Error(`Shipment ${shipment.awb} is already ${shipment.status}`);

  const settings = await getSettings();
  const analysis = analyze(shipment, new Date(), settings);
  const lang = (language || shipment.language || 'en').toLowerCase().slice(0, 2);
  const finalReply = (reply || '').trim() || replyFor(shipment, lang, settings);

  let jiraIssueKey = null;
  let jiraError = null;
  if (wantTask && projectId) {
    try {
      jiraIssueKey = await createJiraTask(projectId, shipment, analysis, finalReply, lang, via);
    } catch (e) {
      jiraError = e.message;
    }
  } else if (wantTask) {
    jiraError = 'No Jira project known yet. Open the RTO Guard tab in a project once.';
  }

  shipments[idx] = {
    ...shipment,
    status: 'ACTION_TAKEN',
    actionTaken: {
      action: analysis.recommendedAction,
      reply: finalReply,
      language: lang,
      approvedBy: accountId || null,
      approvedAt: new Date().toISOString(),
      approvedVia: via,
      jiraIssueKey,
    },
  };
  await saveShipments(shipments);
  await addAudit({
    type: 'APPROVED',
    awb: shipment.awb,
    accountId,
    message: `Approved ${via}: "${analysis.reasonLabel}" action (risk ${analysis.risk.score})${jiraIssueKey ? `, created ${jiraIssueKey}` : ''}${jiraError ? `, Jira error: ${jiraError}` : ''}`,
  });
  return { shipment: shipments[idx], analysis, jiraIssueKey, jiraError };
}

// ---------- UI resolvers ----------

resolver.define('getState', async ({ context }) => {
  await setLastProjectId(context.extension?.project?.id);
  return buildState();
});

resolver.define('loadDemoData', async ({ context }) => {
  await saveShipments(makeDemoShipments());
  await addAudit({ type: 'DEMO_DATA', message: 'Loaded demo shipments', accountId: context.accountId });
  return buildState();
});

resolver.define('resetData', async ({ context }) => {
  await clearAll();
  await addAudit({ type: 'RESET', message: 'Cleared all shipments', accountId: context.accountId });
  return buildState();
});

resolver.define('draftReply', async ({ payload }) => {
  const shipment = (await getShipments()).find((s) => s.awb === payload.awb);
  if (!shipment) throw new Error(`Shipment ${payload.awb} not found`);
  return { reply: replyFor(shipment, payload.language, await getSettings()) };
});

resolver.define('approveAction', async ({ payload, context }) => {
  const result = await approveShipment({
    ...payload,
    projectId: context.extension?.project?.id,
    accountId: context.accountId,
    via: 'in the RTO Guard page',
  });
  return { ...(await buildState()), jiraIssueKey: result.jiraIssueKey, jiraError: result.jiraError };
});

// Manual override when a team member already knows the outcome.
resolver.define('updateStatus', async ({ payload, context }) => {
  if (!['DELIVERED', 'RTO'].includes(payload.status)) throw new Error('Status must be DELIVERED or RTO');
  const changed = await applyStatus([{ awb: payload.awb, status: payload.status }], context.accountId, 'manual');
  if (!changed) throw new Error(`Shipment ${payload.awb} not found`);
  return buildState();
});

resolver.define('importCsv', async ({ payload, context }) => {
  const { shipments: incoming, errors } = csvToShipments(payload.csv || '');
  if (!incoming.length) return { ...(await buildState()), importResult: { added: 0, updated: 0, aiClassified: 0, errors } };
  const { added, updated, ai } = await upsertShipments(incoming, { replace: payload.mode === 'replace' });
  if (ai.error) errors.push(`AI classification unavailable: ${ai.error}`);
  await addAudit({
    type: 'IMPORT',
    accountId: context.accountId,
    message: `CSV import (${payload.mode === 'replace' ? 'replace' : 'merge'}): ${added} added, ${updated} updated, ${ai.classified} classified by AI`,
  });
  return { ...(await buildState()), importResult: { added, updated, aiClassified: ai.classified, errors } };
});

resolver.define('getWebhookInfo', async () => {
  let url = null;
  let urlError = null;
  try {
    url = await webTrigger.getUrl(WEBHOOK_KEY);
  } catch (e) {
    urlError = e.message || String(e);
  }
  return { url, urlError, secret: await getWebhookSecret() };
});

resolver.define('saveSettings', async ({ payload, context }) => {
  const saved = await saveSettings(payload.settings || {});
  await addAudit({ type: 'SETTINGS', accountId: context.accountId, message: 'Updated settings' });
  return { ...(await buildState()), settings: saved };
});

export const handler = resolver.getDefinitions();

// ---------- Web trigger: live NDR and status events from Shiprocket / courier / scripts ----------

const json = (statusCode, obj) => ({
  statusCode,
  headers: { 'Content-Type': ['application/json'] },
  body: JSON.stringify(obj),
});

export async function ndrWebhook(event) {
  try {
    if (String(event?.method || 'POST').toUpperCase() !== 'POST') return json(405, { ok: false, error: 'Use POST' });
    if (tokenFrom(event) !== (await getWebhookSecret())) return json(401, { ok: false, error: 'Invalid token' });

    const { ndr, statusUpdates, errors } = parseWebhookBody(event.body);
    if (!ndr.length && !statusUpdates.length) return json(400, { ok: false, errors });
    let added = 0;
    let updated = 0;
    let aiClassified = 0;
    if (ndr.length) {
      const r = await upsertShipments(ndr);
      added = r.added;
      updated = r.updated;
      aiClassified = r.ai.classified;
    }
    const statusChanged = await applyStatus(statusUpdates, null, 'webhook');
    if (ndr.length) {
      await addAudit({ type: 'WEBHOOK', message: `Webhook: ${added} new NDR, ${updated} updated, ${aiClassified} classified by AI` });
    }
    return json(200, { ok: true, added, updated, statusChanged, aiClassified, errors });
  } catch (e) {
    return json(500, { ok: false, error: e.message || String(e) });
  }
}

// ---------- Rovo agent actions ----------

export async function getRtoSummary() {
  const [shipments, settings] = await Promise.all([getShipments(), getSettings()]);
  if (!shipments.length) return 'No shipments found. Ask the user to open the RTO Guard project page and load data first.';
  return {
    ...summary(shipments, settings),
    note: 'estimatedSavings = recovered orders x costPerRto, using the brand cost settings. It is an estimate.',
  };
}

const LEVEL_ORDER = { LOW: 0, MEDIUM: 1, HIGH: 2 };

export async function listRiskyShipments(payload = {}) {
  const minLevel = String(payload.minLevel || 'MEDIUM').toUpperCase();
  const min = LEVEL_ORDER[minLevel] ?? 1;
  const shipments = withAnalysis(await getShipments(), await getSettings()).filter((s) => s.status === 'NDR');
  const risky = shipments
    .filter((s) => LEVEL_ORDER[s.analysis.risk.level] >= min)
    .sort((a, b) => b.analysis.risk.score - a.analysis.risk.score)
    .map((s) => ({
      awb: s.awb,
      orderId: s.orderId,
      customer: s.customerName,
      city: s.city,
      courier: s.courier,
      paymentMode: s.paymentMode,
      orderValue: s.orderValue,
      reason: s.analysis.reasonLabel,
      reasonSource: s.analysis.reasonSource,
      riskScore: s.analysis.risk.score,
      riskLevel: s.analysis.risk.level,
      recommendedAction: s.analysis.recommendedAction,
    }));
  return risky.length ? risky : `No open shipments at ${minLevel} risk or above.`;
}

export async function analyzeShipment(payload = {}) {
  const awb = String(payload.awb || '').trim().toUpperCase();
  const shipment = (await getShipments()).find((s) => s.awb.toUpperCase() === awb);
  if (!shipment) return `Shipment ${awb} not found.`;
  return { shipment: { ...shipment, phone: undefined }, analysis: analyze(shipment, new Date(), await getSettings()) };
}

export async function draftCustomerReply(payload = {}) {
  const awb = String(payload.awb || '').trim().toUpperCase();
  const shipment = (await getShipments()).find((s) => s.awb.toUpperCase() === awb);
  if (!shipment) return `Shipment ${awb} not found.`;
  const lang = String(payload.language || shipment.language || 'en').toLowerCase().slice(0, 2);
  return {
    awb: shipment.awb,
    language: LANGUAGES[lang] || LANGUAGES.en,
    draft: replyFor(shipment, lang, await getSettings()),
    note: 'Draft only. To approve, the user can ask you to approve this shipment (Rovo will show a confirmation card) or approve it in the RTO Guard page.',
  };
}

export async function getReturnPolicy() {
  const settings = await getSettings();
  return {
    brand: settings.brandName,
    maxDeliveryAttempts: settings.maxAttempts,
    returnPolicy: settings.returnPolicy,
    note: 'Use this policy when recommending actions or drafting customer messages.',
  };
}

// CREATE action: Rovo shows a confirmation card with these inputs; it runs only after the user confirms.
export async function approveShipmentAction(payload = {}, context = {}) {
  try {
    const result = await approveShipment({
      awb: payload.awb,
      language: payload.language,
      createJiraTask: true,
      projectId: await getLastProjectId(),
      accountId: context?.principal?.accountId || payload?.context?.accountId || null,
      via: 'in Rovo chat after confirming',
    });
    return {
      approved: true,
      awb: result.shipment.awb,
      action: result.analysis.recommendedAction,
      reply: result.shipment.actionTaken.reply,
      jiraIssueKey: result.jiraIssueKey,
      jiraError: result.jiraError,
    };
  } catch (e) {
    return { approved: false, error: e.message || String(e) };
  }
}
