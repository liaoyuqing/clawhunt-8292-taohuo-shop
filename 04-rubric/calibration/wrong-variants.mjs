#!/usr/bin/env node
// Three intentionally wrong variants for rubric calibration. No app code is imported here:
// each pair implements the same small contract so the rubric predicate can be checked
// against a correct baseline and a known-wrong implementation (positive's negative control).
export const SCENARIO = {
  cal01: { subtotalCents: 43750, pieces: 4, method: 'express', thresholdCents: 39900, feeCents: 1200 },
  cal02: { sku: 'TH-B02-SW-01', stock: 0, qty: 1, lowSku: 'TH-C02-MG-02', lowStock: 2, lowQty: 3 },
  cal03: { sku: 'TH-C01-SW-02', stock: 6, qty: 2, submits: 5 }
};

// ---------- CAL-01: shipping basis ----------
export function tier(cents, pieces) {
  const keep = pieces >= 5 ? 85 : pieces >= 3 ? 90 : 100;
  return Math.floor((cents * keep + 50) / 100);
}
export function correctShippingBasis({ subtotalCents, pieces, method, feeCents }) {
  const discounted = tier(subtotalCents, pieces);
  const shipping = method === 'express' ? (discounted >= 39900 ? 0 : feeCents) : 0;
  return { discounted, shipping, total: discounted + shipping };
}
// Wrong: free-shipping decision made on the amount BEFORE the tier discount.
export function wrongShippingBasisBeforeDiscount({ subtotalCents, pieces, method, feeCents }) {
  const discounted = tier(subtotalCents, pieces);
  const shipping = method === 'express' ? (subtotalCents >= 39900 ? 0 : feeCents) : 0;
  return { discounted, shipping, total: discounted + shipping };
}
// FIN-02 predicate: express shipping must be decided only by discountedMerchandise.
export function checkFin02(result, s = SCENARIO.cal01) {
  const expectedDiscounted = tier(s.subtotalCents, s.pieces);
  const expectedShipping = s.method === 'express' ? (expectedDiscounted >= s.thresholdCents ? 0 : s.feeCents) : 0;
  return result.shipping === expectedShipping && result.total === expectedDiscounted + expectedShipping && result.discounted === expectedDiscounted;
}

// ---------- CAL-02: sold-out guard ----------
export function correctAdd(cart, sku, qty, stock) {
  const items = { ...cart };
  const current = items[sku] || 0;
  const room = Math.max(0, stock - current);
  const added = stock <= 0 ? 0 : Math.min(room, Math.max(1, qty));
  if (added > 0) items[sku] = current + added;
  return { items, added, reason: added === 0 ? 'sold-out-or-capped' : undefined };
}
// Wrong: ignores that effective stock is zero and happily adds a sold-out combination.
export function wrongAddSoldOut(cart, sku, qty, _stock) {
  const items = { ...cart };
  const added = Math.max(1, qty);
  items[sku] = (items[sku] || 0) + added;
  return { items, added, reason: undefined };
}
// FUN-03 predicate: a sold-out SKU must reject; a low-stock SKU may be bought up to its stock.
export function checkFun03(soldOutResult, lowStockResult, s = SCENARIO.cal02) {
  const rejected = soldOutResult.added === 0 && !soldOutResult.items[s.sku];
  const lowAllowed = lowStockResult.added > 0 && lowStockResult.added <= s.lowStock && lowStockResult.items[s.lowSku] === s.lowStock;
  return rejected && lowAllowed;
}

// ---------- CAL-03: idempotent submit ----------
function freshState(s) { return { inventory: { [s.sku]: s.stock }, orders: [], cart: { [s.sku]: s.qty } }; }
export function correctSubmit(state, s, requestKey) {
  const existing = state.orders.find(o => o.requestKey === requestKey);
  if (existing) return { state, result: 'duplicate', order: existing };
  const next = { inventory: { ...state.inventory }, orders: [...state.orders], cart: { ...state.cart } };
  const qty = next.cart[s.sku] || 0;
  if (qty <= 0 || qty > (next.inventory[s.sku] || 0)) return { state, result: 'conflict' };
  const order = { id: 'TF-CAL-' + String(next.orders.length + 1).padStart(4, '0'), requestKey, lines: [{ sku: s.sku, qty }] };
  next.orders.push(order);
  next.inventory[s.sku] -= qty;
  delete next.cart[s.sku];
  return { state: next, result: 'ok', order };
}
// Wrong: every submit appends a new order and deducts again, even for the same requestKey.
export function wrongSubmitNonIdempotent(state, s) {
  const next = { inventory: { ...state.inventory }, orders: [...state.orders], cart: { ...state.cart } };
  // Wrong: reuses the attempted quantity on every submit even after the cart was cleared.
  const qty = s.qty;
  const order = { id: 'TF-CAL-' + String(next.orders.length + 1).padStart(4, '0'), requestKey: 'ignored', lines: [{ sku: s.sku, qty }] };
  next.orders.push(order);
  next.inventory[s.sku] = Math.max(0, (next.inventory[s.sku] || 0) - qty);
  delete next.cart[s.sku];
  return { state: next, result: 'ok', order };
}
// FIN-09 predicate: five submits with one requestKey => one order, one deduction, four duplicates, empty cart.
export function checkFin09(finalState, results, s = SCENARIO.cal03) {
  return finalState.orders.length === 1 && finalState.orders[0].requestKey === 'req-cal-fixed' && finalState.inventory[s.sku] === s.stock - s.qty && Object.keys(finalState.cart).length === 0 && results.filter(r => r.result === 'duplicate').length === s.submits - 1;
}

export function runCal01() {
  const s = SCENARIO.cal01;
  const correct = correctShippingBasis(s);
  const wrong = wrongShippingBasisBeforeDiscount(s);
  return { correct, wrong, baselinePass: checkFin02(correct), mutantPass: checkFin02(wrong) };
}
export function runCal02() {
  const s = SCENARIO.cal02;
  const base = checkFun03(correctAdd({}, s.sku, s.qty, s.stock), correctAdd({}, s.lowSku, s.lowQty, s.lowStock));
  const wrong = checkFun03(wrongAddSoldOut({}, s.sku, s.qty, s.stock), wrongAddSoldOut({}, s.lowSku, s.lowQty, s.lowStock));
  return { correct: { soldOut: correctAdd({}, s.sku, s.qty, s.stock), lowStock: correctAdd({}, s.lowSku, s.lowQty, s.lowStock) }, wrong: { soldOut: wrongAddSoldOut({}, s.sku, s.qty, s.stock), lowStock: wrongAddSoldOut({}, s.lowSku, s.lowQty, s.lowStock) }, baselinePass: base, mutantPass: wrong };
}
export function runCal03() {
  const s = SCENARIO.cal03;
  const correctResults = []; let cs = freshState(s);
  for (let i = 0; i < s.submits; i++) { const r = correctSubmit(cs, s, 'req-cal-fixed'); correctResults.push(r); cs = r.state; }
  const wrongResults = []; let ws = freshState(s);
  for (let i = 0; i < s.submits; i++) { const r = wrongSubmitNonIdempotent(ws, s); wrongResults.push(r); ws = r.state; }
  return { correct: { finalState: cs, results: correctResults.map(r => r.result) }, wrong: { finalState: ws, results: wrongResults.map(r => r.result) }, baselinePass: checkFin09(cs, correctResults), mutantPass: checkFin09(ws, wrongResults) };
}
