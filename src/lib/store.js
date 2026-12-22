// All app data stays in Forge hosted storage (runs on Atlassian, no external servers).
import { kvs } from '@forge/kvs';
import { DEFAULT_SETTINGS } from './engine.js';

const KEYS = {
  shipments: 'rto-guard:shipments',
  settings: 'rto-guard:settings',
  audit: 'rto-guard:audit',
};

const MAX_AUDIT = 200;

export async function getShipments() {
  return (await kvs.get(KEYS.shipments)) || [];
}

export async function saveShipments(list) {
  await kvs.set(KEYS.shipments, list);
}

export async function getSettings() {
  const saved = (await kvs.get(KEYS.settings)) || {};
  return { ...DEFAULT_SETTINGS, ...saved };
}

const TEXT_LIMITS = { brandName: 60, returnPolicy: 2000 };

export async function saveSettings(settings) {
  const clean = { ...(await getSettings()) };
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (settings[key] === undefined) continue;
    clean[key] = TEXT_LIMITS[key]
      ? String(settings[key]).slice(0, TEXT_LIMITS[key])
      : Math.max(0, Number(settings[key]) || 0);
  }
  if (!clean.maxAttempts) clean.maxAttempts = DEFAULT_SETTINGS.maxAttempts;
  await kvs.set(KEYS.settings, clean);
  return clean;
}

export async function getAudit() {
  return (await kvs.get(KEYS.audit)) || [];
}

export async function addAudit(entry) {
  const list = await getAudit();
  list.unshift({ at: new Date().toISOString(), ...entry });
  await kvs.set(KEYS.audit, list.slice(0, MAX_AUDIT));
}

// Secret token that callers must send to the webhook. Created on first use.
export async function getWebhookSecret() {
  let secret = await kvs.getSecret('rto-guard:webhook-secret');
  if (!secret) {
    const random = globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID().replace(/-/g, '')
      : Array.from({ length: 32 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
    secret = `rg_${random}`;
    await kvs.setSecret('rto-guard:webhook-secret', secret);
  }
  return secret;
}

// The Jira project where the RTO Guard page was last opened. Rovo approvals create tasks there.
export async function getLastProjectId() {
  return (await kvs.get('rto-guard:last-project')) || null;
}

export async function setLastProjectId(id) {
  if (id && (await getLastProjectId()) !== id) await kvs.set('rto-guard:last-project', id);
}

export async function clearAll() {
  await kvs.delete(KEYS.shipments);
  await kvs.delete(KEYS.audit);
}
