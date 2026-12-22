// Turns a webhook body into NDR shipments and status updates.
// Accepts one event or an array, in RTO Guard's own format or with Shiprocket-style
// field names (awb, current_status, order_id, courier_name, ...).
import { objectToShipment } from './csv.js';

const MAX_EVENTS = 200;

function statusOf(obj) {
  const raw = String(obj.event || obj.type || obj.status || obj.current_status || obj.shipment_status || '').toUpperCase();
  if (!raw) return 'NDR';
  if (raw.includes('RTO')) return 'RTO';
  if (raw.includes('UNDELIVERED') || raw.includes('NDR') || raw.includes('FAILED') || raw.includes('NOT DELIVERED')) return 'NDR';
  if (raw.includes('DELIVERED')) return 'DELIVERED';
  return 'NDR';
}

export function parseWebhookBody(body, now = new Date()) {
  let data;
  try {
    data = typeof body === 'string' ? JSON.parse(body || '{}') : body || {};
  } catch {
    return { ndr: [], statusUpdates: [], errors: ['Body is not valid JSON.'] };
  }
  const events = (Array.isArray(data) ? data : Array.isArray(data.events) ? data.events : [data]).slice(0, MAX_EVENTS);
  const ndr = [];
  const statusUpdates = [];
  const errors = [];

  events.forEach((ev, i) => {
    if (!ev || typeof ev !== 'object') return errors.push(`Event ${i + 1}: not an object.`);
    const status = statusOf(ev);
    const awb = String(ev.awb || ev.awb_code || ev.AWB || '').trim().toUpperCase();
    if (status === 'DELIVERED' || status === 'RTO') {
      if (!awb) return errors.push(`Event ${i + 1}: status update without AWB.`);
      return statusUpdates.push({ awb, status });
    }
    const withRemark = { ...ev };
    if (!withRemark.ndrRemark && !withRemark.ndr_remark && !withRemark.remark && !withRemark.reason && !withRemark.ndr_reason) {
      withRemark.ndrRemark = ev.current_status || ev.status || 'Delivery failed';
    }
    const result = objectToShipment(withRemark, now);
    if (result.error) return errors.push(`Event ${i + 1}: ${result.error}`);
    ndr.push({ ...result.shipment, source: 'Webhook' });
  });

  return { ndr, statusUpdates, errors };
}

// Header names arrive lower-cased, values as arrays.
export function tokenFrom(event) {
  const h = event?.headers || {};
  const q = event?.queryParameters || {};
  const pick = (v) => (Array.isArray(v) ? v[0] : v);
  return pick(h['x-rto-guard-token']) || pick(q.token) || '';
}
