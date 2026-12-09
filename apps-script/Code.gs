/**
 * RetroKeys backend — Google Apps Script web app (v1.0)
 * Paste into: Google Sheet > Extensions > Apps Script > Code.gs
 *
 * ONE-TIME SETUP
 * 1. Project Settings: set time zone to Asia/Dhaka. Script Properties: add SECRET (long random string,
 *    same value as APPS_SCRIPT_SECRET in Next.js). Optional: ARCHIVE_SHEET_ID (second spreadsheet id).
 * 2. Run setupSheets() once (authorize). Then run installTriggers() once.
 * 3. Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone. Copy the /exec URL.
 * 4. After EVERY code change: Deploy > Manage deployments > Edit > Version: New version > Deploy.
 *    If phone numbers were stored without their leading 0, run repairPhoneColumns() once
 *    (or setupSheets(), which calls it) and then redeploy.
 *
 * Protocol: POST JSON {secret, action, data} -> {ok:true,data} | {ok:false,error,message}
 * Every write action runs inside LockService. Sheets are read/written by header name, never by index.
 */

var TZ = Session.getScriptTimeZone();
var DAY_MS = 86400000;
var APP_VERSION = '1.1-phonefix';

var HEADERS = {
  Config: ['key', 'value'],
  Experiments: ['experiment_id', 'variant_id', 'weight', 'price', 'compare_at_price', 'headline', 'cta_text', 'status', 'start', 'end'],
  Orders: ['order_id', 'created_at', 'name', 'phone', 'district', 'area', 'address', 'note', 'qty', 'price_charged', 'variant_id', 'src', 'video_id', 'session_id', 'status'],
  Payments: ['order_id', 'payer_number', 'trx_id', 'amount_expected', 'amount_received', 'status', 'verified_at', 'refund_status', 'refund_trx_id', 'refund_date'],
  Deliveries: ['order_id', 'courier', 'consignment_id', 'tracking_code', 'pickup_date', 'delivered_date', 'status', 'courier_charge'],
  Supplier: ['sku', 'color', 'supplier', 'unit_cost', 'supplier_order_id', 'supplier_status', 'units_available'],
  Expenses: ['date', 'category', 'amount', 'note'],
  Videos: ['video_id', 'post_date', 'hook', 'tiktok_views', 'link_clicks', 'orders', 'revenue'],
  Reviews: ['order_id', 'name', 'district', 'rating', 'text', 'photo_url', 'date', 'approved'],
  Events: ['timestamp', 'session_id', 'anon_id', 'event', 'variant_id', 'src', 'video_id', 'device', 'in_app_browser', 'meta'],
  Daily_Summary: ['date', 'sessions', 'order_now_clicks', 'checkout_views', 'orders_created', 'payment_views', 'trx_submits', 'verified', 'revenue', 'product_cost', 'courier_cost', 'expenses', 'net_profit', 'conversion_by_variant'],
  Outbox: ['created_at', 'order_id', 'phone', 'channel', 'message', 'status', 'wa_link']
};

// Columns forced to plain text (keeps the leading 0 of phone numbers, keeps IDs as text).
var TEXT_COLS = {
  Orders: ['order_id', 'name', 'phone', 'district', 'area', 'address', 'note', 'variant_id', 'src', 'video_id', 'session_id'],
  Payments: ['order_id', 'payer_number', 'trx_id', 'refund_trx_id'],
  Deliveries: ['order_id', 'consignment_id', 'tracking_code'],
  Reviews: ['order_id'],
  Events: ['session_id', 'anon_id', 'variant_id', 'src', 'video_id'],
  Outbox: ['order_id', 'phone'],
  Videos: ['video_id'],
  Daily_Summary: ['date']
};

var ORDER_STATUSES = ['payment_pending', 'verified', 'mismatch', 'not_found', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'];
var PAYMENT_STATUSES = ['pending', 'verified', 'mismatch', 'not_found'];
var PAYMENT_STAGE = ['payment_pending', 'verified', 'mismatch', 'not_found']; // statuses the Payments sheet may drive
var PAID_STATUSES = ['verified', 'packed', 'shipped', 'delivered'];

var CONFIG_DEFAULTS = [
  ['base_price', '699'],
  ['compare_at_price', '999'],
  ['bkash_number', ''],
  ['delivery_window', '4–7 days'],
  ['marquee_text', 'Prepaid orders · 4–7 days delivery · Free delivery'],
  ['promo_marquee', ''],
  ['whatsapp_number', ''],
  ['active_experiment', ''],
  ['offer_deadline', ''],
  ['batch_label', ''],
  ['site_url', ''],
  ['courier_name', 'Steadfast'],
  ['courier_api_enabled', 'FALSE'],
  ['msg_verified', 'RetroKeys: We received your payment for order {order_id}. Delivery in {window}. Track: {link}'],
  ['msg_mismatch', 'RetroKeys: The payment for order {order_id} does not match the order total. Please check and resubmit: {link}'],
  ['msg_not_found', 'RetroKeys: We could not find your bKash payment for order {order_id}. Please check the TrxID and resubmit within 24 hours: {link}'],
  ['msg_packed', 'RetroKeys: Your order {order_id} is packed and will go to the courier soon. Track: {link}'],
  ['msg_shipped', 'RetroKeys: Your order {order_id} has shipped. Track: {link}'],
  ['msg_delivered', 'RetroKeys: Your order {order_id} was delivered. Tell us how it went (1 minute): {review_link}'],
  ['msg_cancelled', 'RetroKeys: Order {order_id} was cancelled because payment was not received in time. You can order again anytime: {site}'],
  ['msg_reminder', 'RetroKeys: Order {order_id} is waiting for payment. Please complete it within a few hours or it will be cancelled: {pay_link}'],
  ['msg_refunded', 'RetroKeys: Your refund for order {order_id} has been sent to your bKash.']
];

var ALLOWED_EVENTS = [
  'page_view', 'scroll_25', 'scroll_50', 'scroll_75', 'scroll_100', 'gallery_swipe', 'video_play', 'faq_open', 'review_scroll',
  'order_now_click', 'whatsapp_click', 'checkout_view', 'field_error', 'checkout_submit', 'order_created',
  'payment_view', 'copy_bkash_number', 'copy_order_id', 'app_switch_return', 'trx_submit', 'payment_abandon',
  'payment_verified', 'amount_mismatch', 'not_found', 'trx_resubmit', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'
];

/* ============================== ROUTER ============================== */

var ACTIONS = {
  getConfig: { fn: getConfig },
  getExperiments: { fn: getExperiments },
  getReviews: { fn: getReviews },
  getOrder: { fn: getOrder },
  createOrder: { fn: createOrder, write: true },
  submitPayment: { fn: submitPayment, write: true },
  resubmitTrx: { fn: resubmitTrx, write: true },
  submitReview: { fn: submitReview, write: true },
  logEvents: { fn: logEvents, write: true }
};

function doGet() {
  return json_({ ok: true, data: { service: 'retrokeys', version: APP_VERSION } });
}

function doPost(e) {
  try {
    var req = parseRequest_(e);
    checkSecret_(req.secret);
    var a = ACTIONS[String(req.action)];
    if (!a) fail_('BAD_REQUEST', 'Unknown action');
    var data = req.data && typeof req.data === 'object' ? req.data : {};
    var out = a.write ? locked_(function () { return a.fn(data); }) : a.fn(data);
    return json_({ ok: true, data: out });
  } catch (err) {
    return json_(errorEnvelope_(err));
  }
}

function AppError(code, message) { this.code = code; this.message = message; }
function fail_(code, message) { throw new AppError(code, message); }

function errorEnvelope_(err) {
  if (err instanceof AppError) return { ok: false, error: err.code, message: err.message };
  console.error('INTERNAL: ' + (err && err.stack ? err.stack : err));
  return { ok: false, error: 'INTERNAL', message: 'Something went wrong. Please try again.' };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function parseRequest_(e) {
  var raw = e && e.postData && e.postData.contents;
  if (!raw || raw.length > 200000) fail_('BAD_REQUEST', 'Bad request');
  try { return JSON.parse(raw) || {}; } catch (x) { fail_('BAD_REQUEST', 'Bad JSON'); }
}

function checkSecret_(given) {
  var expected = prop_('SECRET');
  if (!expected) fail_('INTERNAL', 'Server not configured');
  var a = String(given || ''), diff = a.length ^ expected.length;
  for (var i = 0; i < expected.length; i++) diff |= (a.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
  if (diff !== 0) fail_('UNAUTHORIZED', 'Unauthorized');
}

function locked_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) fail_('BUSY', 'Server is busy. Please try again in a moment.');
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ============================== HELPERS ============================== */

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }

function ss_() {
  var s = SpreadsheetApp.getActiveSpreadsheet();
  if (s) return s;
  var id = prop_('SHEET_ID');
  if (!id) fail_('INTERNAL', 'Spreadsheet not found');
  return SpreadsheetApp.openById(id);
}

function sh_(name) {
  var s = ss_().getSheetByName(name);
  if (!s) fail_('INTERNAL', 'Missing sheet ' + name + '. Run setupSheets().');
  return s;
}

// Reads a whole tab. Rows are objects keyed by header; _row is the 1-based sheet row. Dates stay Date objects.
function table_(name) {
  var sh = sh_(name);
  var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  if (lastCol < 1) return { sh: sh, head: [], rows: [] };
  var vals = sh.getRange(1, 1, Math.max(lastRow, 1), lastCol).getValues();
  var head = vals[0].map(function (h) { return String(h).trim(); });
  var rows = [];
  for (var i = 1; i < vals.length; i++) {
    var blank = true, o = { _row: i + 1 };
    for (var j = 0; j < head.length; j++) {
      var v = vals[i][j];
      if (v !== '' && v !== null) blank = false;
      if (head[j]) o[head[j]] = v;
    }
    if (!blank) rows.push(o);
  }
  return { sh: sh, head: head, rows: rows };
}

function addRow_(name, obj) {
  var sh = sh_(name);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var rowNum = sh.getLastRow() + 1;
  if (rowNum > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rowNum - sh.getMaxRows());
  var row = head.map(function (h) { return Object.prototype.hasOwnProperty.call(obj, h) ? obj[h] : ''; });
  // Force text format BEFORE writing, otherwise Sheets converts "017..." to a number
  // and silently drops the leading zero.
  (TEXT_COLS[name] || []).forEach(function (c) {
    var i = head.indexOf(c);
    if (i >= 0) sh.getRange(rowNum, i + 1).setNumberFormat('@');
  });
  sh.getRange(rowNum, 1, 1, head.length).setValues([row]);
  return rowNum;
}

function patchRow_(name, rowNum, patch) {
  var sh = sh_(name);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var textCols = TEXT_COLS[name] || [];
  Object.keys(patch).forEach(function (k) {
    var idx = head.indexOf(k);
    if (idx < 0) return;
    var cell = sh.getRange(rowNum, idx + 1);
    if (textCols.indexOf(k) >= 0 && patch[k] !== null && patch[k] !== undefined && patch[k] !== '') {
      cell.setNumberFormat('@').setValue(String(patch[k]));
    } else {
      cell.setValue(patch[k]);
    }
  });
}

function upsert_(name, keyCol, keyVal, obj) {
  var t = table_(name);
  for (var i = 0; i < t.rows.length; i++) {
    if (String(t.rows[i][keyCol]) === String(keyVal)) { patchRow_(name, t.rows[i]._row, obj); return t.rows[i]._row; }
  }
  var o = {}; o[keyCol] = keyVal;
  Object.keys(obj).forEach(function (k) { o[k] = obj[k]; });
  return addRow_(name, o);
}

function iso_(v) {
  if (v === '' || v === null || v === undefined) return '';
  var d = v instanceof Date ? v : new Date(v);
  if (isNaN(d.getTime())) return String(v);
  return Utilities.formatDate(d, 'UTC', "yyyy-MM-dd'T'HH:mm:ss'Z'");
}

function dayKey_(v) {
  if (v === '' || v === null || v === undefined) return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  var d = new Date(s);
  return isNaN(d.getTime()) ? '' : Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
}

function ms_(v) {
  if (v instanceof Date) return v.getTime();
  var d = new Date(v);
  return isNaN(d.getTime()) ? NaN : d.getTime();
}

function num_(v) { var n = Number(v); return isFinite(n) ? n : 0; }

// Text safe for the sheet: control chars removed, trimmed, length-capped, formulas neutralised.
function clean_(v, max) {
  var s = String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = ' ' + s;
  return s;
}

// Canonical 11-digit form used for every phone comparison. Never throws: returns ''
// when the value cannot be understood, so stored numbers that lost their leading 0
// (1712345678) still match what the site sends (01712345678).
function phoneKey_(p) {
  var d = String(p === null || p === undefined ? '' : p).replace(/\D/g, '');
  if (d.length === 13 && d.indexOf('880') === 0) d = '0' + d.slice(3);
  else if (d.length === 10 && d.charAt(0) === '1') d = '0' + d;
  return /^01[3-9]\d{8}$/.test(d) ? d : '';
}

function normPhone_(p) {
  var key = phoneKey_(p);
  if (!key) fail_('INVALID_PHONE', 'Enter a valid 11-digit Bangladeshi mobile number');
  return key;
}

function normTrx_(t) {
  var s = String(t === null || t === undefined ? '' : t).toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9]{8,12}$/.test(s)) fail_('INVALID_TRX', 'Enter a valid bKash TrxID (8–12 letters and numbers)');
  return s;
}

function normOrderId_(id) {
  var s = String(id === null || id === undefined ? '' : id).toUpperCase().trim();
  if (!/^RK-\d{3,9}$/.test(s)) fail_('NOT_FOUND', 'Order not found. Check your Order ID and phone number.');
  return s;
}

function config_() {
  var t = table_('Config'), c = {};
  CONFIG_DEFAULTS.forEach(function (kv) { c[kv[0]] = kv[1]; });
  t.rows.forEach(function (r) {
    var k = String(r.key).trim();
    if (k && !(r.value === '' && Object.prototype.hasOwnProperty.call(c, k) && k.indexOf('msg_') === 0)) c[k] = r.value instanceof Date ? iso_(r.value) : String(r.value);
  });
  return c;
}

/* ============================== READ ACTIONS ============================== */

function getConfig() {
  var c = config_(), out = {};
  Object.keys(c).forEach(function (k) { if (k.charAt(0) !== '_' && k.indexOf('msg_') !== 0) out[k] = c[k]; });
  return out;
}

function getExperiments() {
  var now = Date.now(), out = [];
  table_('Experiments').rows.forEach(function (r) {
    if (String(r.status).trim().toLowerCase() !== 'running') return;
    var s = r.start ? ms_(r.start) : NaN, e = r.end ? ms_(r.end) : NaN;
    if (!isNaN(s) && s > now) return;
    if (!isNaN(e) && e + DAY_MS < now) return;
    out.push({
      experiment_id: String(r.experiment_id), variant_id: String(r.variant_id), weight: num_(r.weight),
      price: r.price === '' ? null : num_(r.price), compare_at_price: r.compare_at_price === '' ? null : num_(r.compare_at_price),
      headline: String(r.headline || ''), cta_text: String(r.cta_text || '')
    });
  });
  return out;
}

function getReviews() {
  var reviews = [];
  table_('Reviews').rows.forEach(function (r) {
    if (r.approved !== true) return;
    var parts = String(r.name).trim().split(/\s+/);
    var shortName = parts[0] + (parts.length > 1 ? ' ' + parts[parts.length - 1].charAt(0).toUpperCase() + '.' : '');
    var photo = /^https:\/\//i.test(String(r.photo_url)) ? String(r.photo_url) : '';
    reviews.push({ name: shortName, district: String(r.district), rating: num_(r.rating), text: String(r.text), photo_url: photo, date: iso_(r.date), _t: ms_(r.date) || 0 });
  });
  reviews.sort(function (a, b) { return b._t - a._t; });
  reviews = reviews.slice(0, 50).map(function (r) { delete r._t; return r; });
  var sum = 0;
  reviews.forEach(function (r) { sum += r.rating; });
  var orders = table_('Orders').rows, delivered = 0, week = 0, weekAgo = Date.now() - 7 * DAY_MS;
  orders.forEach(function (o) {
    var st = String(o.status);
    if (st === 'delivered') delivered++;
    if (PAID_STATUSES.indexOf(st) >= 0 && ms_(o.created_at) >= weekAgo) week++;
  });
  var units = 0;
  table_('Supplier').rows.forEach(function (s) { units += Math.max(0, num_(s.units_available)); });
  return {
    reviews: reviews,
    stats: {
      avg_rating: reviews.length ? Math.round(sum / reviews.length * 10) / 10 : 0,
      approved_count: reviews.length, delivered_count: delivered, orders_this_week: week, units_available: units
    }
  };
}

function getOrder(d) {
  var o = findOrder_(d.order_id, d.phone);
  var pays = paymentsFor_(o.order_id), latest = pays.length ? pays[pays.length - 1] : null;
  var received = receivedTotal_(pays), expected = num_(o.price_charged);
  var status = String(o.status);
  var deadline = '';
  if (status === 'payment_pending' && !(latest && latest.status === 'pending')) deadline = iso_(ms_(o.created_at) + DAY_MS);
  if (status === 'not_found' && latest) deadline = iso_((ms_(latest.verified_at) || ms_(o.created_at)) + DAY_MS);
  var verifiedAt = '';
  pays.forEach(function (p) { if (p.status === 'verified' && p.verified_at) verifiedAt = iso_(p.verified_at); });
  var del = null;
  var dt = table_('Deliveries').rows;
  for (var i = 0; i < dt.length; i++) {
    if (String(dt[i].order_id) === o.order_id) {
      del = { courier: String(dt[i].courier), tracking_code: String(dt[i].tracking_code), consignment_id: String(dt[i].consignment_id),
        pickup_date: iso_(dt[i].pickup_date), delivered_date: iso_(dt[i].delivered_date), status: String(dt[i].status) };
    }
  }
  return {
    order: { order_id: String(o.order_id), created_at: iso_(o.created_at), name: String(o.name), district: String(o.district), area: String(o.area),
      qty: num_(o.qty), price_charged: expected, status: status },
    payment: {
      status: latest ? String(latest.status) : 'none', trx_id: latest ? String(latest.trx_id) : '',
      amount_expected: expected, amount_received: received, amount_due: Math.max(0, expected - received),
      verified_at: verifiedAt, pay_deadline: deadline
    },
    delivery: del,
    reviewed: hasReview_(o.order_id)
  };
}

function findOrder_(orderId, phone) {
  var id = normOrderId_(orderId), ph = normPhone_(phone);
  var rows = table_('Orders').rows;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].order_id).trim().toUpperCase() === id && phoneKey_(rows[i].phone) === ph) return rows[i];
  }
  fail_('NOT_FOUND', 'Order not found. Check your Order ID and phone number.');
}

function paymentsFor_(orderId) {
  return table_('Payments').rows.filter(function (p) { return String(p.order_id) === String(orderId); }).map(function (p) {
    p.status = String(p.status).trim() || 'pending';
    return p;
  });
}

function receivedTotal_(pays) {
  var t = 0;
  pays.forEach(function (p) { if (p.status === 'verified' || p.status === 'mismatch') t += num_(p.amount_received); });
  return t;
}

function hasReview_(orderId) {
  return table_('Reviews').rows.some(function (r) { return String(r.order_id) === String(orderId); });
}

/* ============================== WRITE ACTIONS (inside lock) ============================== */

function createOrder(d) {
  var token = clean_(d.client_token, 64), cache = CacheService.getScriptCache();
  if (token.length >= 8) {
    var hit = cache.get('ct:' + token);
    if (hit) return { order_id: hit, duplicate: true };
  }
  var name = clean_(d.name, 80), district = clean_(d.district, 40), area = clean_(d.area, 60), address = clean_(d.address, 300), note = clean_(d.note, 200);
  if (name.length < 2) fail_('BAD_REQUEST', 'Enter your full name');
  if (!district) fail_('BAD_REQUEST', 'Select your district');
  if (!area) fail_('BAD_REQUEST', 'Select or enter your area');
  if (address.length < 5) fail_('BAD_REQUEST', 'Enter your full address');
  var phone = normPhone_(d.phone);
  var qty = Math.floor(Number(d.qty));
  if (!(qty >= 1 && qty <= 5)) fail_('BAD_REQUEST', 'Invalid quantity');
  var price = Math.round(Number(d.price_charged));
  if (!(price >= 1 && price <= 100000)) fail_('BAD_REQUEST', 'Invalid price');

  var t = table_('Orders'), maxSeq = 1000, pending = 0, dayAgo = Date.now() - DAY_MS;
  t.rows.forEach(function (r) {
    var m = /^RK-(\d+)$/.exec(String(r.order_id));
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
    if (phoneKey_(r.phone) === phone && String(r.status) === 'payment_pending' && ms_(r.created_at) > dayAgo) pending++;
  });
  if (pending >= 3) fail_('TOO_MANY_PENDING', 'You already have unpaid orders. Please complete or wait for them to expire before placing another.');

  var seq = Math.max(maxSeq, num_(prop_('ORDER_SEQ'))) + 1;
  PropertiesService.getScriptProperties().setProperty('ORDER_SEQ', String(seq));
  var id = 'RK-' + seq, now = new Date();
  addRow_('Orders', {
    order_id: id, created_at: now, name: name, phone: phone, district: district, area: area, address: address, note: note,
    qty: qty, price_charged: price, variant_id: clean_(d.variant_id, 40), src: clean_(d.src, 40), video_id: clean_(d.video_id, 40),
    session_id: clean_(d.session_id, 64), status: 'payment_pending'
  });
  if (token.length >= 8) cache.put('ct:' + token, id, 21600);
  return { order_id: id, created_at: iso_(now) };
}

function submitPayment(d) {
  var o = findOrder_(d.order_id, d.phone);
  var payer = normPhone_(d.payer_number), trx = normTrx_(d.trx_id);
  var pays = paymentsFor_(o.order_id);
  if (pays.length && String(pays[0].trx_id) === trx) return { status: pays[pays.length - 1].status, duplicate: true };
  if (String(o.status) !== 'payment_pending') fail_('BAD_STATE', 'This order is not waiting for payment.');
  if (pays.length) fail_('ALREADY_SUBMITTED', 'We already have your TrxID and are verifying it.');
  if (trxConflict_(trx, o.order_id)) fail_('TRX_IN_USE', 'This TrxID was already used. Please check it.');
  addRow_('Payments', { order_id: o.order_id, payer_number: payer, trx_id: trx, amount_expected: num_(o.price_charged), amount_received: '', status: 'pending' });
  serverEvent_('trx_submit', o);
  return { status: 'pending' };
}

function resubmitTrx(d) {
  var o = findOrder_(d.order_id, d.phone), st = String(o.status);
  var trx = normTrx_(d.trx_id);
  if (st !== 'mismatch' && st !== 'not_found') {
    if (st === 'payment_pending') fail_('ALREADY_SUBMITTED', 'We are still verifying your last TrxID.');
    fail_('BAD_STATE', 'This order cannot accept a new TrxID.');
  }
  var pays = paymentsFor_(o.order_id), last = pays.length ? pays[pays.length - 1] : null;
  if (last && last.status === 'pending') fail_('ALREADY_SUBMITTED', 'We are still verifying your last TrxID.');
  var payer = d.payer_number ? normPhone_(d.payer_number) : (last ? String(last.payer_number) : '');
  if (!payer) fail_('BAD_REQUEST', 'Enter the bKash number you paid from');
  if (trxConflict_(trx, o.order_id)) fail_('TRX_IN_USE', 'This TrxID was already used. Please check it.');
  addRow_('Payments', { order_id: o.order_id, payer_number: payer, trx_id: trx, amount_expected: num_(o.price_charged), amount_received: '', status: 'pending' });
  patchRow_('Orders', o._row, { status: 'payment_pending' });
  serverEvent_('trx_resubmit', o);
  return { status: 'pending' };
}

// A TrxID may be reused only on the same order when its earlier row was marked not_found.
function trxConflict_(trx, orderId) {
  return table_('Payments').rows.some(function (p) {
    if (String(p.trx_id).toUpperCase() !== trx) return false;
    if (String(p.order_id) === String(orderId) && String(p.status).trim() === 'not_found') return false;
    return true;
  });
}

function submitReview(d) {
  var o = findOrder_(d.order_id, d.phone);
  if (String(o.status) !== 'delivered') fail_('BAD_STATE', 'You can review after your order is delivered.');
  if (hasReview_(o.order_id)) fail_('ALREADY_REVIEWED', 'You already reviewed this order. Thank you!');
  var rating = Math.floor(Number(d.rating));
  if (!(rating >= 1 && rating <= 5)) fail_('BAD_REQUEST', 'Choose a rating from 1 to 5');
  var text = clean_(d.text, 600);
  if (text.length < 10) fail_('BAD_REQUEST', 'Please write at least 10 characters');
  var photo = String(d.photo_url || '').trim();
  if (photo && (!/^https:\/\/[^\s]+$/i.test(photo) || photo.length > 500)) fail_('BAD_REQUEST', 'Photo link must be a valid https link');
  var row = addRow_('Reviews', { order_id: o.order_id, name: clean_(o.name, 80), district: clean_(o.district, 40), rating: rating, text: text, photo_url: photo, date: new Date(), approved: false });
  var sh = sh_('Reviews'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), ci = head.indexOf('approved');
  if (ci >= 0) { sh.getRange(row, ci + 1).insertCheckboxes(); sh.getRange(row, ci + 1).setValue(false); }
  return { status: 'received' };
}

function logEvents(d) {
  var list = Array.isArray(d.events) ? d.events.slice(0, 50) : [];
  var now = Date.now(), rows = [];
  list.forEach(function (ev) {
    if (!ev || ALLOWED_EVENTS.indexOf(String(ev.event)) < 0) return;
    var ts = ms_(ev.timestamp);
    if (isNaN(ts) || ts < now - DAY_MS || ts > now + 300000) ts = now;
    var meta = '';
    try { meta = ev.meta === undefined || ev.meta === null ? '' : (typeof ev.meta === 'string' ? ev.meta : JSON.stringify(ev.meta)); } catch (x) { meta = ''; }
    rows.push({
      timestamp: new Date(ts), session_id: clean_(ev.session_id, 64), anon_id: clean_(ev.anon_id, 64), event: String(ev.event),
      variant_id: clean_(ev.variant_id, 40), src: clean_(ev.src, 40), video_id: clean_(ev.video_id, 40), device: clean_(ev.device, 20),
      in_app_browser: clean_(ev.in_app_browser, 20), meta: clean_(meta, 1000)
    });
  });
  appendEvents_(rows);
  return { logged: rows.length };
}

function appendEvents_(objs) {
  if (!objs.length) return;
  var sh = sh_('Events'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var data = objs.map(function (o) { return head.map(function (h) { return Object.prototype.hasOwnProperty.call(o, h) ? o[h] : ''; }); });
  sh.getRange(sh.getLastRow() + 1, 1, data.length, head.length).setValues(data);
}

function serverEvent_(name, orderRow) {
  appendEvents_([{ timestamp: new Date(), session_id: String(orderRow.session_id || ''), anon_id: '', event: name,
    variant_id: String(orderRow.variant_id || ''), src: String(orderRow.src || ''), video_id: String(orderRow.video_id || ''),
    device: 'server', in_app_browser: '', meta: JSON.stringify({ order_id: String(orderRow.order_id) }) }]);
}

/* ============================== OUTBOX (WhatsApp/SMS queue) ============================== */

function colLetter_(idx) {
  var s = '', n = idx + 1;
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

// Queues one message per (order, key). Skips duplicates. Must be called with the lock held.
function queue_(order, key, tplKey, extra) {
  var c = config_(), channel = 'whatsapp:' + key;
  var t = table_('Outbox');
  for (var i = 0; i < t.rows.length; i++) {
    if (String(t.rows[i].order_id) === String(order.order_id) && String(t.rows[i].channel) === channel) return;
  }
  var site = String(c.site_url || '').replace(/\/+$/, ''), id = String(order.order_id);
  var vars = { order_id: id, window: c.delivery_window, site: site || 'our website', link: site + '/order/' + id, pay_link: site + '/order/' + id + '/pay', review_link: site + '/review/' + id };
  var msg = String(c[tplKey] || '').replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
  if (extra) msg += ' ' + extra;
  var row = addRow_('Outbox', { created_at: new Date(), order_id: id, phone: String(order.phone), channel: channel, message: msg, status: 'queued' });
  var sh = t.sh, head = t.head.length ? t.head : HEADERS.Outbox;
  var ci = head.indexOf('wa_link'), pi = head.indexOf('phone'), mi = head.indexOf('message');
  if (ci >= 0 && pi >= 0 && mi >= 0) {
    var P = colLetter_(pi) + row, M = colLetter_(mi) + row;
    sh.getRange(row, ci + 1).setFormula('=IF(' + M + '="","",HYPERLINK("https://wa.me/88"&' + P + '&"?text="&ENCODEURL(' + M + '),"Open WhatsApp"))');
  }
}

/* ============================== PAYMENT / ORDER SYNC ============================== */

// Recomputes Orders.status from the Payments rows. Only touches orders still in the payment stage.
function syncOrderFromPayments_(orderId) {
  var t = table_('Orders'), order = null;
  for (var i = 0; i < t.rows.length; i++) if (String(t.rows[i].order_id) === String(orderId)) order = t.rows[i];
  if (!order) return null;
  var cur = String(order.status);
  if (PAYMENT_STAGE.indexOf(cur) < 0) return { order: order, changed: false, status: cur };
  var pays = paymentsFor_(orderId);
  if (!pays.length) return { order: order, changed: false, status: cur };
  var latest = pays[pays.length - 1], next;
  if (latest.status === 'verified') next = receivedTotal_(pays) >= num_(order.price_charged) ? 'verified' : 'mismatch';
  else if (latest.status === 'pending') next = 'payment_pending';
  else next = latest.status;
  if (next === cur) return { order: order, changed: false, status: cur };
  patchRow_('Orders', order._row, { status: next });
  order.status = next;
  return { order: order, changed: true, status: next };
}

function onEditInstallable(e) {
  try {
    if (!e || !e.range) return;
    var sheet = e.range.getSheet(), name = sheet.getName();
    if (name !== 'Payments' && name !== 'Orders') return;
    var r1 = Math.max(2, e.range.getRow()), r2 = Math.min(e.range.getLastRow(), r1 + 199);
    if (r2 < r1) return;
    locked_(function () {
      for (var r = r1; r <= r2; r++) {
        if (name === 'Payments') handlePaymentRow_(r); else handleOrderRow_(r);
      }
    });
  } catch (err) {
    console.error('onEdit: ' + (err && err.stack ? err.stack : err));
  }
}

function rowObj_(sheetName, rowNum) {
  var sh = sh_(sheetName), lastCol = sh.getLastColumn();
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  var vals = sh.getRange(rowNum, 1, 1, lastCol).getValues()[0], o = { _row: rowNum };
  head.forEach(function (h, i) { if (h) o[h] = vals[i]; });
  return o;
}

function handlePaymentRow_(row) {
  var p = rowObj_('Payments', row), oid = String(p.order_id).trim();
  if (!oid) return;
  var st = String(p.status).trim();
  if (PAYMENT_STATUSES.indexOf(st) < 0) return;
  if (st !== 'pending') {
    var patch = {};
    if (!p.verified_at) patch.verified_at = new Date(); // doubles as "checked at" for mismatch / not_found
    if (st === 'verified' && p.amount_received === '') {
      var others = paymentsFor_(oid).filter(function (x) { return x._row !== row; });
      var order = null; table_('Orders').rows.forEach(function (r) { if (String(r.order_id) === oid) order = r; });
      if (order) patch.amount_received = Math.max(0, num_(order.price_charged) - receivedTotal_(others));
    }
    if (Object.keys(patch).length) patchRow_('Payments', row, patch);
  }
  var res = syncOrderFromPayments_(oid);
  if (res && res.changed) {
    var map = { verified: ['payment_verified', 'verified', 'msg_verified'], mismatch: ['amount_mismatch', 'mismatch', 'msg_mismatch'], not_found: ['not_found', 'not_found', 'msg_not_found'] };
    var m = map[res.status];
    if (m) { serverEvent_(m[0], res.order); queue_(res.order, 'pay' + row + ':' + m[1], m[2]); }
  }
}

function handleOrderRow_(row) {
  var o = rowObj_('Orders', row), st = String(o.status).trim();
  if (!String(o.order_id).trim() || ORDER_STATUSES.indexOf(st) < 0) return;
  var map = { packed: 'msg_packed', shipped: 'msg_shipped', delivered: 'msg_delivered', cancelled: 'msg_cancelled', refunded: 'msg_refunded' };
  if (!map[st]) return;
  var channel = 'ord:' + st;
  var existing = table_('Outbox').rows.some(function (r) { return String(r.order_id) === String(o.order_id) && String(r.channel) === 'whatsapp:' + channel; });
  if (existing) return;
  serverEvent_(st, o);
  queue_(o, channel, map[st]);
}

/* ============================== TIME-DRIVEN JOBS ============================== */

function autoCancel() {
  try {
    locked_(function () {
      var now = Date.now(), orders = table_('Orders').rows, pays = table_('Payments').rows, byOrder = {};
      pays.forEach(function (p) { var k = String(p.order_id); (byOrder[k] = byOrder[k] || []).push(p); });
      orders.forEach(function (o) {
        var st = String(o.status);
        if (st !== 'payment_pending' && st !== 'not_found') return;
        var rows = byOrder[String(o.order_id)] || [], latest = rows.length ? rows[rows.length - 1] : null;
        if (latest && String(latest.status).trim() === 'pending') return; // a TrxID is waiting for the owner to check
        var start = ms_(o.created_at);
        if (st === 'not_found' && latest && latest.verified_at) start = ms_(latest.verified_at);
        if (isNaN(start)) return;
        var age = now - start;
        if (age >= DAY_MS) {
          patchRow_('Orders', o._row, { status: 'cancelled' });
          serverEvent_('cancelled', o);
          queue_(o, 'ord:cancelled', 'msg_cancelled');
        } else if (st === 'payment_pending' && !rows.length && age >= 18 * 3600000) {
          queue_(o, 'reminder', 'msg_reminder');
        }
      });
    });
  } catch (err) { console.error('autoCancel: ' + (err && err.stack ? err.stack : err)); }
}

// Courier APIs differ per courier. Safe stub: does nothing unless Config.courier_api_enabled = TRUE and you implement it.
function courierSync() {
  try {
    if (String(config_().courier_api_enabled).toUpperCase() !== 'TRUE') return;
    console.log('courierSync: courier_api_enabled is TRUE but no courier API is implemented yet.');
  } catch (err) { console.error('courierSync: ' + err); }
}

function buildDailySummary(arg) {
  var day = typeof arg === 'string' ? arg : Utilities.formatDate(new Date(Date.now() - DAY_MS), TZ, 'yyyy-MM-dd');
  try {
    locked_(function () { buildSummaryFor_(day); });
  } catch (err) { console.error('buildDailySummary: ' + (err && err.stack ? err.stack : err)); }
}

function buildDailySummaryToday() { buildDailySummary(Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd')); }

function buildSummaryFor_(day) {
  var events = table_('Events').rows.filter(function (e) { return dayKey_(e.timestamp) === day; });
  var orders = table_('Orders').rows, pays = table_('Payments').rows, deliveries = table_('Deliveries').rows;
  var ordersById = {}, delById = {};
  orders.forEach(function (o) { ordersById[String(o.order_id)] = o; });
  deliveries.forEach(function (x) { delById[String(x.order_id)] = x; });

  var sup = table_('Supplier').rows, costSum = 0, costN = 0;
  sup.forEach(function (s) { if (num_(s.unit_cost) > 0) { costSum += num_(s.unit_cost); costN++; } });
  var unitCost = costN ? costSum / costN : 0;

  var sessions = {}, count = {}, vVisitors = {};
  events.forEach(function (e) {
    var ev = String(e.event), v = String(e.variant_id) || 'control';
    count[ev] = (count[ev] || 0) + 1;
    if (ev === 'page_view' && e.session_id) {
      sessions[e.session_id] = 1;
      (vVisitors[v] = vVisitors[v] || {})[e.session_id] = 1;
    }
  });

  var revenue = 0, verifiedOrders = {}, vStats = {};
  function vs(v) { v = v || 'control'; return vStats[v] = vStats[v] || { visitors: 0, orders: 0, revenue: 0, product_cost: 0, courier_cost: 0 }; }
  Object.keys(vVisitors).forEach(function (v) { vs(v).visitors = Object.keys(vVisitors[v]).length; });
  orders.forEach(function (o) { if (dayKey_(o.created_at) === day) vs(String(o.variant_id)).orders++; });

  pays.forEach(function (p) {
    var st = String(p.status).trim();
    var o = ordersById[String(p.order_id)];
    if ((st === 'verified' || st === 'mismatch') && dayKey_(p.verified_at) === day) {
      var amt = num_(p.amount_received);
      revenue += amt;
      if (o) vs(String(o.variant_id)).revenue += amt;
      if (st === 'verified' && o) verifiedOrders[String(o.order_id)] = o;
    }
    if (String(p.refund_status).trim().toLowerCase() === 'refunded' && dayKey_(p.refund_date) === day) {
      revenue -= num_(p.amount_received);
      if (o) vs(String(o.variant_id)).revenue -= num_(p.amount_received);
    }
  });

  var productCost = 0, courierCost = 0;
  Object.keys(verifiedOrders).forEach(function (id) {
    var o = verifiedOrders[id], pc = unitCost * num_(o.qty);
    productCost += pc; vs(String(o.variant_id)).product_cost += pc;
  });
  deliveries.forEach(function (x) {
    if (dayKey_(x.pickup_date) === day) {
      var c = num_(x.courier_charge); courierCost += c;
      var o = ordersById[String(x.order_id)];
      if (o) vs(String(o.variant_id)).courier_cost += c;
    }
  });
  var expenses = 0;
  table_('Expenses').rows.forEach(function (x) { if (dayKey_(x.date) === day) expenses += num_(x.amount); });

  var conv = {};
  Object.keys(vStats).forEach(function (v) {
    var s = vStats[v], profit = s.revenue - s.product_cost - s.courier_cost;
    conv[v] = {
      visitors: s.visitors, orders: s.orders, revenue: Math.round(s.revenue), profit: Math.round(profit),
      conversion: s.visitors ? Math.round(s.orders / s.visitors * 10000) / 100 : 0,
      profit_per_visitor: s.visitors ? Math.round(profit / s.visitors * 100) / 100 : 0
    };
  });

  upsert_('Daily_Summary', 'date', day, {
    sessions: Object.keys(sessions).length, order_now_clicks: count.order_now_click || 0, checkout_views: count.checkout_view || 0,
    orders_created: count.order_created || 0, payment_views: count.payment_view || 0, trx_submits: count.trx_submit || 0,
    verified: Object.keys(verifiedOrders).length, revenue: Math.round(revenue), product_cost: Math.round(productCost),
    courier_cost: Math.round(courierCost), expenses: Math.round(expenses),
    net_profit: Math.round(revenue - productCost - courierCost - expenses), conversion_by_variant: JSON.stringify(conv)
  });
  buildVideoTotals_(day, events, orders, pays);
}

// link_clicks grows once per day (guarded); orders and revenue are fully recomputed. Manual tiktok_views/hook untouched.
function buildVideoTotals_(day, events, orders, pays) {
  var props = PropertiesService.getScriptProperties(), done = props.getProperty('VIDEOS_DONE_DATE') || '';
  var clicks = {};
  if (day > done) {
    var seen = {};
    events.forEach(function (e) {
      var v = String(e.video_id).trim();
      if (e.event !== 'page_view' || !v) return;
      var k = v + '|' + e.session_id;
      if (seen[k]) return; seen[k] = 1;
      clicks[v] = (clicks[v] || 0) + 1;
    });
  }
  var paid = {}, byVideo = {};
  pays.forEach(function (p) {
    var st = String(p.status).trim();
    if (st === 'verified' || st === 'mismatch') paid[String(p.order_id)] = (paid[String(p.order_id)] || 0) + num_(p.amount_received);
  });
  orders.forEach(function (o) {
    var v = String(o.video_id).trim();
    if (!v || PAID_STATUSES.indexOf(String(o.status)) < 0) return;
    var b = byVideo[v] = byVideo[v] || { orders: 0, revenue: 0 };
    b.orders++; b.revenue += paid[String(o.order_id)] || 0;
  });
  var vt = table_('Videos'), existing = {};
  vt.rows.forEach(function (r) { existing[String(r.video_id)] = r; });
  var ids = {};
  Object.keys(clicks).concat(Object.keys(byVideo)).forEach(function (k) { ids[k] = 1; });
  Object.keys(ids).forEach(function (v) {
    var b = byVideo[v] || { orders: 0, revenue: 0 }, row = existing[v];
    var patch = { orders: b.orders, revenue: Math.round(b.revenue) };
    if (clicks[v]) patch.link_clicks = (row ? num_(row.link_clicks) : 0) + clicks[v];
    if (row) patchRow_('Videos', row._row, patch);
    else { patch.video_id = v; if (!patch.link_clicks) patch.link_clicks = 0; addRow_('Videos', patch); }
  });
  if (day > done) props.setProperty('VIDEOS_DONE_DATE', day);
}

function archiveEvents() {
  try {
    var archiveId = prop_('ARCHIVE_SHEET_ID');
    if (!archiveId) return;
    locked_(function () {
      var t = table_('Events');
      if (!t.rows.length) return;
      var cutoff = Date.now() - 7 * DAY_MS, keep = [], move = [];
      var lastCol = t.head.length, vals = t.sh.getRange(2, 1, t.sh.getLastRow() - 1, lastCol).getValues();
      var ti = t.head.indexOf('timestamp');
      vals.forEach(function (r) {
        var allBlank = r.every(function (c) { return c === ''; });
        if (allBlank) return;
        (ms_(r[ti]) < cutoff ? move : keep).push(r);
      });
      if (!move.length) return;
      var arch = SpreadsheetApp.openById(archiveId), as = arch.getSheetByName('Events');
      if (!as) { as = arch.insertSheet('Events'); as.getRange(1, 1, 1, lastCol).setValues([t.head]); as.setFrozenRows(1); }
      as.getRange(as.getLastRow() + 1, 1, move.length, lastCol).setValues(move); // archive first, delete after
      t.sh.getRange(2, 1, t.sh.getMaxRows() - 1, lastCol).clearContent();
      if (keep.length) t.sh.getRange(2, 1, keep.length, lastCol).setValues(keep);
    });
  } catch (err) { console.error('archiveEvents: ' + (err && err.stack ? err.stack : err)); }
}

/* ============================== SETUP ============================== */

function setupSheets() {
  var ss = ss_();
  Object.keys(HEADERS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var head = HEADERS[name];
    if (sh.getLastRow() === 0) sh.getRange(1, 1, 1, head.length).setValues([head]);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setBackground('#1F2937').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
    (TEXT_COLS[name] || []).forEach(function (c) {
      var i = head.indexOf(c);
      if (i >= 0) sh.getRange(2, i + 1, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat('@');
    });
  });
  listValidation_('Orders', 'status', ORDER_STATUSES);
  listValidation_('Payments', 'status', PAYMENT_STATUSES);
  listValidation_('Experiments', 'status', ['draft', 'running', 'stopped']);
  listValidation_('Outbox', 'status', ['queued', 'sent']);
  listValidation_('Payments', 'refund_status', ['none', 'requested', 'refunded']);
  var rv = ss.getSheetByName('Reviews'), rh = HEADERS.Reviews, ai = rh.indexOf('approved');
  rv.getRange(2, ai + 1, 998, 1).insertCheckboxes();
  var cfg = ss.getSheetByName('Config'), have = {};
  table_('Config').rows.forEach(function (r) { have[String(r.key).trim()] = 1; });
  CONFIG_DEFAULTS.forEach(function (kv) { if (!have[kv[0]]) cfg.appendRow(kv); });
  cfg.setColumnWidth(1, 180); cfg.setColumnWidth(2, 520);
  repairPhoneColumns();
  console.log('setupSheets done. Now set Script Property SECRET, fill Config (bkash_number, whatsapp_number, site_url), then run installTriggers().');
}

// One-time migration (safe to re-run): forces phone columns to plain text and
// restores the leading 0 on values Sheets stored as numbers. Run this after
// deploying a new Code.gs version so old orders can be found again.
function repairPhoneColumns() {
  var targets = [
    { sheet: 'Orders', cols: ['phone'] },
    { sheet: 'Payments', cols: ['payer_number'] },
    { sheet: 'Outbox', cols: ['phone'] }
  ];
  var fixed = 0;
  targets.forEach(function (t) {
    var sh = ss_().getSheetByName(t.sheet);
    if (!sh) return;
    var lastCol = sh.getLastColumn();
    if (lastCol < 1) return;
    var head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
    t.cols.forEach(function (c) {
      var ci = head.indexOf(c);
      if (ci < 0) return;
      if (sh.getMaxRows() >= 2) sh.getRange(2, ci + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@');
      if (sh.getLastRow() < 2) return;
      var vals = sh.getRange(2, ci + 1, sh.getLastRow() - 1, 1).getValues();
      for (var r = 0; r < vals.length; r++) {
        var raw = vals[r][0];
        if (raw === '' || raw === null || raw === undefined) continue;
        var key = phoneKey_(raw);
        if (key && String(raw) !== key) {
          sh.getRange(r + 2, ci + 1).setNumberFormat('@').setValue(key);
          fixed++;
        }
      }
    });
  });
  console.log('repairPhoneColumns: fixed ' + fixed + ' phone cell(s).');
}

function listValidation_(sheetName, col, list) {
  var sh = sh_(sheetName), i = HEADERS[sheetName].indexOf(col);
  if (i < 0) return;
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(false).build();
  sh.getRange(2, i + 1, Math.max(sh.getMaxRows() - 1, 1), 1).setDataValidation(rule);
}

var TRIGGER_FUNCS = ['onEditInstallable', 'autoCancel', 'courierSync', 'buildDailySummary', 'archiveEvents'];

function installTriggers() {
  removeTriggers();
  var ss = ss_();
  ScriptApp.newTrigger('onEditInstallable').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('autoCancel').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('courierSync').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('buildDailySummary').timeBased().atHour(1).everyDays(1).create();
  ScriptApp.newTrigger('archiveEvents').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).create();
  console.log('Triggers installed (no duplicates).');
}

function removeTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (TRIGGER_FUNCS.indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
}

// Run manually to check configuration.
function selfTest() {
  console.log('SECRET set: ' + !!prop_('SECRET'));
  Object.keys(HEADERS).forEach(function (n) { console.log(n + ': ' + (ss_().getSheetByName(n) ? 'ok' : 'MISSING')); });
  console.log('Config: ' + JSON.stringify(getConfig()));
  console.log('Time zone: ' + TZ + ' (should be Asia/Dhaka)');
}
