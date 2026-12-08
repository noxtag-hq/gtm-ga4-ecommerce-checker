// GA4 Ecommerce Checker, a GTM variable template by noxtag (https://noxtag.com/tools/ga4-ecommerce-checker/)
// The same code runs in GTM's sandbox and in the browser tool on noxtag.com.
const copyFromDataLayer = require('copyFromDataLayer');
const getType = require('getType');
const makeNumber = require('makeNumber');
const makeString = require('makeString');
const Math = require('Math');
const Object = require('Object');
const JSON = require('JSON');
const logToConsole = require('logToConsole');
const localStorage = require('localStorage');
const templateStorage = require('templateStorage');

const ECOM_EVENTS = ['view_item_list', 'select_item', 'view_item', 'add_to_cart', 'remove_from_cart',
  'view_cart', 'add_to_wishlist', 'begin_checkout', 'add_shipping_info', 'add_payment_info',
  'purchase', 'refund', 'view_promotion', 'select_promotion'];
const VALUE_EVENTS = ['add_to_cart', 'remove_from_cart', 'view_cart', 'add_to_wishlist', 'begin_checkout',
  'add_shipping_info', 'add_payment_info', 'purchase', 'refund'];
const UA_KEYS = ['detail', 'add', 'remove', 'checkout', 'checkout_option', 'purchase', 'refund',
  'impressions', 'click', 'promoView', 'promoClick', 'currencyCode'];
const STORE_KEY = 'noxtag_ga4_txids';

const MESSAGES = {
  ua_format: 'Universal Analytics (Enhanced Ecommerce) format. GA4 tags ignore it: push ecommerce.items instead.',
  no_ecommerce: 'GA4 ecommerce event without an ecommerce object.',
  no_items: 'items is missing or empty. GA4 needs at least one item for this event.',
  items_not_array: 'items is not an array.',
  item_no_id: 'An item has neither item_id nor item_name. GA4 drops items without one.',
  price_is_string: 'An item price is text, not a number.',
  price_invalid: 'An item price is not a number GA4 can read (currency symbol or comma?).',
  quantity_invalid: 'An item quantity is not a whole number above 0.',
  value_missing: 'value is missing. Revenue for this event will be 0.',
  value_invalid: 'value is not a number GA4 can read.',
  value_is_string: 'value is text, not a number.',
  currency_missing: 'currency is missing. GA4 ignores value without a currency.',
  currency_invalid: 'currency is not a 3-letter ISO 4217 code such as USD.',
  value_mismatch: 'value differs from the sum of item price x quantity (shipping or tax included?).',
  transaction_id_missing: 'transaction_id is missing. GA4 cannot dedupe the purchase.',
  duplicate_transaction: 'This transaction_id was already sent. Thank-you page reload?'
};

function isNum(v) {
  const t = getType(v);
  if (t === 'number') return v === v;
  if (t === 'string') { const n = makeNumber(v); return v !== '' && n === n; }
  return false;
}
function toNum(v) { return getType(v) === 'number' ? v : makeNumber(v); }
function isCurrency(c) {
  if (getType(c) !== 'string' || c.length !== 3) return false;
  for (let i = 0; i < 3; i++) { const ch = c.charAt(i); if (ch < 'A' || ch > 'Z') return false; }
  return true;
}

function check(eventName, ecom, opts) {
  const issues = [];
  const add = (code) => { if (issues.indexOf(code) < 0) issues.push(code); };
  const isEcomEvent = ECOM_EVENTS.indexOf(eventName) > -1;
  const t = getType(ecom);
  if (t !== 'object') {
    if (isEcomEvent) add('no_ecommerce');
    return issues;
  }
  const keys = Object.keys(ecom);
  let ua = false;
  for (let i = 0; i < keys.length; i++) { if (UA_KEYS.indexOf(keys[i]) > -1) ua = true; }
  if (ua && getType(ecom.items) === 'undefined') { add('ua_format'); return issues; }
  if (!isEcomEvent && eventName) return issues;

  const items = ecom.items;
  const itemsOptional = eventName === 'refund';
  let sum = 0;
  let sumOk = true;
  if (getType(items) === 'undefined' || getType(items) === 'null') {
    if (!itemsOptional) add('no_items');
    sumOk = false;
  } else if (getType(items) !== 'array') {
    add('items_not_array'); sumOk = false;
  } else {
    if (items.length === 0 && !itemsOptional) add('no_items');
    if (items.length === 0) sumOk = false;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (getType(it) !== 'object') {
        add('item_no_id'); sumOk = false;
      } else {
        const hasId = (it.item_id !== undefined && it.item_id !== null && makeString(it.item_id) !== '') ||
          (it.item_name !== undefined && it.item_name !== null && makeString(it.item_name) !== '');
        if (!hasId) add('item_no_id');
        let price = 0;
        if (it.price === undefined || it.price === null) {
          sumOk = false;
        } else if (!isNum(it.price)) {
          add('price_invalid'); sumOk = false;
        } else {
          if (getType(it.price) === 'string') add('price_is_string');
          price = toNum(it.price);
        }
        let qty = 1;
        if (it.quantity !== undefined && it.quantity !== null) {
          if (!isNum(it.quantity) || toNum(it.quantity) <= 0 || Math.floor(toNum(it.quantity)) !== toNum(it.quantity)) {
            add('quantity_invalid'); sumOk = false;
          } else qty = toNum(it.quantity);
        }
        sum = sum + price * qty;
      }
    }
  }

  const hasValue = ecom.value !== undefined && ecom.value !== null && ecom.value !== '';
  if (!hasValue) {
    if (eventName === 'purchase') add('value_missing');
  } else if (!isNum(ecom.value)) {
    add('value_invalid');
  } else if (getType(ecom.value) === 'string') {
    add('value_is_string');
  }
  const noCurrency = ecom.currency === undefined || ecom.currency === null || ecom.currency === '';
  if (noCurrency) {
    if (hasValue || eventName === 'purchase') add('currency_missing');
  } else if (!isCurrency(ecom.currency)) {
    add('currency_invalid');
  }
  if (opts.checkValue && hasValue && isNum(ecom.value) && sumOk && VALUE_EVENTS.indexOf(eventName) > -1) {
    const v = toNum(ecom.value);
    const tol = opts.tolerance;
    const base = sum > 0 ? sum : 1;
    if (Math.abs(v - sum) / base * 100 > tol && Math.abs(v - sum) > 0.01) add('value_mismatch');
  }
  if (eventName === 'purchase' || eventName === 'refund') {
    const tx = ecom.transaction_id;
    if (tx === undefined || tx === null || makeString(tx) === '') add('transaction_id_missing');
    else if (eventName === 'purchase' && opts.checkDuplicates && isDuplicate(makeString(tx), opts.eventId)) add('duplicate_transaction');
  }
  return issues;
}

// Remembers transaction ids across page loads (localStorage) and within the page (templateStorage),
// keyed by the data layer event id so repeated evaluations of the same push are not counted twice.
function isDuplicate(tx, eventId) {
  const seenHere = templateStorage.getItem('tx_' + tx);
  if (seenHere !== undefined && seenHere !== null) return seenHere !== eventId;
  let list = [];
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) { const parsed = JSON.parse(raw); if (getType(parsed) === 'array') list = parsed; }
  const before = list.indexOf(tx) > -1;
  if (before) { templateStorage.setItem('tx_' + tx, 'previous_page'); return true; }
  templateStorage.setItem('tx_' + tx, eventId);
  list.push(tx);
  if (list.length > 50) list = list.slice(list.length - 50);
  localStorage.setItem(STORE_KEY, JSON.stringify(list));
  return false;
}

const ecom = data.ecommerceSource === 'variable' ? data.ecommerceVariable : copyFromDataLayer('ecommerce');
const eventName = data.eventName ? makeString(data.eventName) : makeString(copyFromDataLayer('event') || '');
const opts = {
  checkValue: data.checkValue !== false,
  tolerance: isNum(data.tolerance) ? toNum(data.tolerance) : 5,
  checkDuplicates: data.checkDuplicates === true,
  eventId: makeString(copyFromDataLayer('gtm.uniqueEventId'))
};
const issues = check(eventName, ecom, opts);

if (data.logIssues && issues.length) {
  logToConsole('GA4 Ecommerce Checker (noxtag): ' + eventName, issues.map((c) => c + ': ' + MESSAGES[c]));
}

if (data.output === 'valid') return issues.length === 0;
if (data.output === 'count') return issues.length;
if (data.output === 'list') return issues.map((c) => ({ code: c, message: MESSAGES[c] }));
const summary = issues.length ? issues.join(',') : 'ok';
return summary.length > 100 ? summary.slice(0, 100) : summary;
