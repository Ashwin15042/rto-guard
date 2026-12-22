// RTO Guard core engine.
// Deterministic rules decide reason, risk and next action.
// The Rovo agent explains and drafts on top of this, but never decides on its own.

export const REASONS = {
  CUSTOMER_UNREACHABLE: { label: 'Customer unreachable', baseRisk: 35 },
  ADDRESS_ISSUE: { label: 'Address issue', baseRisk: 30 },
  CUSTOMER_REFUSED: { label: 'Customer refused', baseRisk: 55 },
  CASH_NOT_READY: { label: 'COD cash not ready', baseRisk: 25 },
  CUSTOMER_UNAVAILABLE: { label: 'Customer unavailable / reschedule', baseRisk: 20 },
  COURIER_ISSUE: { label: 'Courier issue', baseRisk: 15 },
  OTHER: { label: 'Other', baseRisk: 25 },
};

// Order matters: first match wins.
const RULES = [
  { reason: 'COURIER_ISSUE', words: ['fake attempt', 'not attempted', 'no attempt', 'out of delivery area', 'oda', 'misroute', 'damaged in transit', 'shipment lost'] },
  { reason: 'CASH_NOT_READY', words: ['cash not', 'no cash', 'amount not ready', 'money not ready', 'cod amount'] },
  { reason: 'CUSTOMER_REFUSED', words: ['refused', 'reject', 'not interested', 'does not want', "don't want", 'cancel', 'did not order', 'not ordered'] },
  { reason: 'ADDRESS_ISSUE', words: ['address', 'incomplete', 'not found', 'landmark', 'wrong pincode', 'location not'] },
  { reason: 'CUSTOMER_UNREACHABLE', words: ['not reachable', 'unreachable', 'switched off', 'not answering', 'no response', 'not picking', 'call not connected'] },
  { reason: 'CUSTOMER_UNAVAILABLE', words: ['reschedule', 'future delivery', 'out of station', 'door locked', 'premises closed', 'not available', 'come tomorrow', 'next day'] },
];

// Rules first. If no rule matches, use the reason the AI picked at import time (if any).
export function classifyReason(remark = '', aiReason = null) {
  const text = String(remark).toLowerCase();
  for (const rule of RULES) {
    const hit = rule.words.find((w) => text.includes(w));
    if (hit) return { reason: rule.reason, matched: hit, source: 'rules' };
  }
  if (aiReason && REASONS[aiReason] && aiReason !== 'OTHER') return { reason: aiReason, matched: null, source: 'ai' };
  return { reason: 'OTHER', matched: null, source: 'rules' };
}

export function needsAi(shipment) {
  return classifyReason(shipment.ndrRemark).reason === 'OTHER' && !shipment.aiReason;
}

const NEXT_ACTIONS = {
  CUSTOMER_UNREACHABLE: 'Call and WhatsApp the customer, confirm a delivery slot, then request re-attempt from the courier.',
  ADDRESS_ISSUE: 'Ask the customer for the full address with a landmark, update it with the courier, then request re-attempt.',
  CUSTOMER_REFUSED: 'Confirm with the customer once. If they still refuse, mark for early RTO to stop extra attempts and shipping cost.',
  CASH_NOT_READY: 'Send a UPI payment link to convert to prepaid, or reschedule delivery for a day the customer has cash.',
  CUSTOMER_UNAVAILABLE: "Reschedule delivery to the customer's preferred date and share it with the courier.",
  COURIER_ISSUE: 'Escalate to the courier with the customer confirmation and request a genuine re-attempt.',
  OTHER: 'Review manually and contact the customer.',
};

export function nextAction(reason) {
  return NEXT_ACTIONS[reason] || NEXT_ACTIONS.OTHER;
}

export function daysBetween(fromIso, to = new Date()) {
  if (!fromIso) return 0;
  const ms = to.getTime() - new Date(fromIso).getTime();
  return Math.max(0, Math.floor(ms / 86400000));
}

// Returns { score 0-100, level, factors[] } so the UI and agent can explain the score.
export function riskScore(shipment, now = new Date()) {
  const { reason, source } = classifyReason(shipment.ndrRemark, shipment.aiReason);
  const factors = [];
  let score = REASONS[reason].baseRisk;
  factors.push(`${REASONS[reason].label}${source === 'ai' ? ' (AI)' : ''}: +${REASONS[reason].baseRisk}`);

  if (shipment.paymentMode === 'COD') {
    score += 15;
    factors.push('Cash on delivery: +15');
  }

  const extraAttempts = Math.max(0, (shipment.attempts || 1) - 1);
  if (extraAttempts > 0) {
    const add = extraAttempts * 12;
    score += add;
    factors.push(`${shipment.attempts} delivery attempts: +${add}`);
  }

  const age = daysBetween(shipment.ndrDate, now);
  if (age >= 2) {
    const add = Math.min(15, (age - 1) * 5);
    score += add;
    factors.push(`NDR open for ${age} days: +${add}`);
  }

  score = Math.max(0, Math.min(100, score));
  const level = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
  return { score, level, factors };
}

export const DEFAULT_SETTINGS = {
  brandName: 'Glow Naturals',
  forwardShipping: 60,
  rtoShipping: 60,
  packaging: 20,
  avgProductCost: 250,
  damageRatePercent: 10,
  maxAttempts: 3,
  returnPolicy:
    'We make up to 3 delivery attempts. COD orders refused twice are returned early to save shipping cost. ' +
    'Customers can switch COD to prepaid with a UPI link. Address changes are allowed within the same city. ' +
    'Damaged products are replaced free within 7 days of delivery.',
};

// Brand policy is applied by deterministic code, so the recommendation is explainable.
export function analyze(shipment, now = new Date(), settings = DEFAULT_SETTINGS) {
  const { reason, matched, source } = classifyReason(shipment.ndrRemark, shipment.aiReason);
  const risk = riskScore(shipment, now);
  const maxAttempts = Number(settings.maxAttempts) || DEFAULT_SETTINGS.maxAttempts;
  let recommendedAction = nextAction(reason);
  let policyNote = null;
  if (reason !== 'COURIER_ISSUE' && (shipment.attempts || 1) >= maxAttempts) {
    policyNote = `Brand policy: max ${maxAttempts} delivery attempts reached.`;
    recommendedAction = `${policyNote} Contact the customer today. If they do not confirm, mark for early RTO to avoid more shipping cost.`;
  }
  return {
    awb: shipment.awb,
    reason,
    reasonLabel: REASONS[reason].label,
    matchedKeyword: matched,
    reasonSource: source,
    risk,
    policyNote,
    recommendedAction,
  };
}

// Cost a brand loses on one RTO order. Uses the brand's own numbers from Settings.
export function rtoCostPerOrder(settings = DEFAULT_SETTINGS) {
  const s = { ...DEFAULT_SETTINGS, ...settings };
  const damage = (Number(s.avgProductCost) * Number(s.damageRatePercent)) / 100;
  return Math.round(Number(s.forwardShipping) + Number(s.rtoShipping) + Number(s.packaging) + damage);
}

// Recovered = RTO Guard action was approved AND the order was then delivered.
// Normal deliveries without an RTO Guard action are not counted.
export function summary(shipments = [], settings = DEFAULT_SETTINGS, now = new Date()) {
  const costPerRto = rtoCostPerOrder(settings);
  const open = shipments.filter((s) => s.status === 'NDR' || s.status === 'ACTION_TAKEN');
  const recovered = shipments.filter((s) => s.status === 'DELIVERED' && s.actionTaken);
  const rto = shipments.filter((s) => s.status === 'RTO');

  const byReason = {};
  const byCourier = {};
  let highRisk = 0;
  let atRiskValue = 0;

  for (const s of shipments) {
    const a = analyze(s, now, settings);
    byReason[a.reasonLabel] = (byReason[a.reasonLabel] || 0) + 1;
    byCourier[s.courier] = byCourier[s.courier] || { total: 0, rto: 0 };
    byCourier[s.courier].total += 1;
    if (s.status === 'RTO') byCourier[s.courier].rto += 1;
    if (open.includes(s)) {
      atRiskValue += Number(s.orderValue) || 0;
      if (a.risk.level === 'HIGH') highRisk += 1;
    }
  }

  const actioned = recovered.length + rto.filter((s) => s.actionTaken).length;
  return {
    totalShipments: shipments.length,
    openNdr: open.length,
    highRisk,
    recoveredOrders: recovered.length,
    rtoOrders: rto.length,
    costPerRto,
    estimatedSavings: recovered.length * costPerRto,
    atRiskValue,
    recoveryRatePercent: actioned ? Math.round((recovered.length / actioned) * 100) : 0,
    byReason,
    byCourier,
  };
}
