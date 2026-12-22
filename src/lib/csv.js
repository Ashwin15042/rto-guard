// CSV import for NDR shipments exported from Shiprocket, a courier panel or a spreadsheet.
// Accepts common header names, quoted fields and commas inside quotes.

const COLUMNS = {
  awb: ['awb', 'awb code', 'awbcode', 'awb number', 'awb no', 'tracking', 'tracking number', 'waybill'],
  orderId: ['orderid', 'order id', 'order', 'order number', 'order no'],
  customerName: ['customername', 'customer name', 'customer', 'name'],
  phone: ['phone', 'mobile', 'customer phone'],
  city: ['city'],
  state: ['state'],
  pincode: ['pincode', 'pin', 'pin code', 'zip'],
  courier: ['courier', 'courier name', 'carrier'],
  paymentMode: ['paymentmode', 'payment mode', 'payment', 'payment method'],
  orderValue: ['ordervalue', 'order value', 'value', 'amount', 'order amount'],
  attempts: ['attempts', 'attempt count', 'delivery attempts', 'ndr attempts'],
  ndrRemark: ['ndrremark', 'ndr remark', 'remark', 'ndr reason', 'reason', 'courier remark'],
  ndrDate: ['ndrdate', 'ndr date', 'date', 'ndr raised date'],
  language: ['language', 'lang'],
};

const MAX_ROWS = 500;

export const SAMPLE_CSV = [
  'awb,orderId,customerName,city,state,pincode,courier,paymentMode,orderValue,attempts,ndrRemark,ndrDate,language',
  'SR90001,#TN-501,Kavya M,Chennai,Tamil Nadu,600017,Delhivery,COD,899,1,"Customer not reachable, phone switched off",2026-12-03,ta',
  'SR90002,#TN-502,Amit Yadav,Agra,Uttar Pradesh,282001,Xpressbees,COD,1249,2,Customer refused to accept,2026-12-02,hi',
  'SR90003,#TN-503,Joseph K,Kochi,Kerala,682020,Ecom Express,Prepaid,599,1,"Incomplete address, landmark missing",2026-12-04,en',
].join('\n');

export function parseCsvText(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const src = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

function mapHeaders(headerRow) {
  const map = {};
  headerRow.forEach((h, idx) => {
    const key = h.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
    for (const [field, aliases] of Object.entries(COLUMNS)) {
      if (map[field] === undefined && (aliases.includes(key) || aliases.includes(key.replace(/ /g, '')))) {
        map[field] = idx;
      }
    }
  });
  return map;
}

function normalisePayment(v) {
  const t = String(v || '').toLowerCase();
  if (t.includes('cod') || t.includes('cash')) return 'COD';
  return 'Prepaid';
}

function normaliseDate(v, now) {
  if (!v) return now.toISOString();
  const s = String(v).trim();
  // dd-mm-yyyy or dd/mm/yyyy (common in Indian exports)
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  const d = dmy ? new Date(`${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}T00:00:00Z`) : new Date(s);
  return isNaN(d.getTime()) ? now.toISOString() : d.toISOString();
}

const STATE_LANGUAGE = { 'tamil nadu': 'ta', puducherry: 'ta', 'uttar pradesh': 'hi', bihar: 'hi', rajasthan: 'hi', 'madhya pradesh': 'hi', delhi: 'hi', haryana: 'hi', jharkhand: 'hi', chhattisgarh: 'hi', uttarakhand: 'hi', 'himachal pradesh': 'hi' };

export function csvToShipments(text, now = new Date()) {
  const table = parseCsvText(text);
  if (table.length < 2) return { shipments: [], errors: ['Add a header row and at least one shipment row.'] };
  const map = mapHeaders(table[0]);
  const missing = ['awb', 'ndrRemark'].filter((f) => map[f] === undefined);
  if (missing.length) {
    return { shipments: [], errors: [`Missing required column(s): ${missing.join(', ')}. Use the sample CSV headers.`] };
  }

  const shipments = [];
  const errors = [];
  const seen = new Set();
  const body = table.slice(1, MAX_ROWS + 1);
  if (table.length - 1 > MAX_ROWS) errors.push(`Only the first ${MAX_ROWS} rows were imported.`);

  body.forEach((cells, i) => {
    const get = (f) => (map[f] === undefined ? '' : String(cells[map[f]] ?? '').trim());
    const line = i + 2;
    const result = buildShipment(get, now);
    if (result.error) return errors.push(`Row ${line}: ${result.error}`);
    if (seen.has(result.shipment.awb)) return errors.push(`Row ${line}: duplicate AWB ${result.shipment.awb}, skipped.`);
    seen.add(result.shipment.awb);
    shipments.push({ ...result.shipment, source: 'CSV' });
  });

  return { shipments, errors };
}

function buildShipment(get, now) {
  const awb = get('awb').toUpperCase();
  if (!awb) return { error: 'AWB is empty, skipped.' };
  const ndrRemark = get('ndrRemark');
  if (!ndrRemark) return { error: `NDR remark is empty for ${awb}, skipped.` };
  const state = get('state');
  const lang = get('language').toLowerCase().slice(0, 2);
  return {
    shipment: {
      awb,
      orderId: get('orderId') || awb,
      customerName: get('customerName') || 'Customer',
      phone: get('phone') ? get('phone').replace(/\d(?=\d{2})/g, 'X') : '',
      city: get('city'),
      state,
      pincode: get('pincode'),
      courier: get('courier') || 'Unknown courier',
      paymentMode: normalisePayment(get('paymentMode')),
      orderValue: Math.max(0, Number(get('orderValue').replace(/[^\d.]/g, '')) || 0),
      attempts: Math.max(1, parseInt(get('attempts'), 10) || 1),
      ndrRemark,
      ndrDate: normaliseDate(get('ndrDate'), now),
      language: ['en', 'ta', 'hi'].includes(lang) ? lang : STATE_LANGUAGE[state.toLowerCase()] || 'en',
      status: 'NDR',
      actionTaken: null,
    },
  };
}

// Same column aliases as CSV, for JSON objects (webhooks). Also accepts snake_case keys.
export function objectToShipment(obj, now = new Date()) {
  const keys = Object.keys(obj || {});
  const lookup = {};
  for (const k of keys) {
    const norm = k.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
    for (const [field, aliases] of Object.entries(COLUMNS)) {
      if (lookup[field] === undefined && (aliases.includes(norm) || aliases.includes(norm.replace(/ /g, '')))) lookup[field] = k;
    }
  }
  const get = (f) => (lookup[f] === undefined || obj[lookup[f]] == null ? '' : String(obj[lookup[f]]).trim());
  return buildShipment(get, now);
}
