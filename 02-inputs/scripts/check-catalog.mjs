#!/usr/bin/env node
// 校验数据模式、目录不变量与黄金计价场景。仅用 Node 内置模块，输出相对路径。
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const inputs = path.resolve(here, '..');
const root = path.resolve(inputs, '..');
const catalogPath = path.join(inputs, 'data', 'catalog.json');
const syncedPath = path.join(root, '03-reference', 'src', 'data', 'catalog.json');
const schemaPath = path.join(inputs, 'schema', 'catalog.schema.json');
const [catalog, schema, inputBytes, syncedBytes] = await Promise.all([
  fs.readFile(catalogPath, 'utf8').then(JSON.parse),
  fs.readFile(schemaPath, 'utf8').then(JSON.parse),
  fs.readFile(catalogPath), fs.readFile(syncedPath),
]);
const errors = [];
const fail = (message) => errors.push(message);
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

// 轻量 JSON Schema 2020-12 校验器，只实现本模式实际使用的关键字。
function validate(node, schemaNode, at) {
  if (schemaNode.$ref) {
    const key = schemaNode.$ref.split('/').pop();
    return validate(node, schema.$defs[key], at);
  }
  if ('const' in schemaNode && JSON.stringify(node) !== JSON.stringify(schemaNode.const)) fail(`${at}: 应为常量 ${JSON.stringify(schemaNode.const)}`);
  if (schemaNode.enum && !schemaNode.enum.includes(node)) fail(`${at}: 不在枚举 ${JSON.stringify(schemaNode.enum)}`);
  const t = schemaNode.type;
  const isInt = typeof node === 'number' && Number.isInteger(node);
  if (t === 'object' && (node === null || Array.isArray(node) || typeof node !== 'object')) return fail(`${at}: 应为对象`);
  if (t === 'array' && !Array.isArray(node)) return fail(`${at}: 应为数组`);
  if (t === 'string' && typeof node !== 'string') return fail(`${at}: 应为字符串`);
  if (t === 'integer' && !isInt) return fail(`${at}: 应为整数`);
  if (t === 'boolean' && typeof node !== 'boolean') return fail(`${at}: 应为布尔`);
  if (typeof node === 'string') {
    if (schemaNode.minLength && node.length < schemaNode.minLength) fail(`${at}: 长度不足`);
    if (schemaNode.pattern && !new RegExp(schemaNode.pattern).test(node)) fail(`${at}: 不匹配 ${schemaNode.pattern}`);
    if (schemaNode.format === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(node)) fail(`${at}: 日期格式错误`);
    if (schemaNode.format === 'date-time' && Number.isNaN(Date.parse(node))) fail(`${at}: 时间格式错误`);
  }
  if (typeof node === 'number') {
    if (schemaNode.minimum !== undefined && node < schemaNode.minimum) fail(`${at}: 小于最小值`);
    if (schemaNode.maximum !== undefined && node > schemaNode.maximum) fail(`${at}: 大于最大值`);
  }
  if (Array.isArray(node)) {
    if (schemaNode.minItems !== undefined && node.length < schemaNode.minItems) fail(`${at}: 元素不足`);
    if (schemaNode.maxItems !== undefined && node.length > schemaNode.maxItems) fail(`${at}: 元素过多`);
    if (schemaNode.uniqueItems && new Set(node.map((x) => JSON.stringify(x))).size !== node.length) fail(`${at}: 元素重复`);
    if (schemaNode.items) node.forEach((child, i) => validate(child, schemaNode.items, `${at}[${i}]`));
  }
  if (t === 'object' && node !== null && !Array.isArray(node)) {
    for (const key of schemaNode.required ?? []) if (!(key in node)) fail(`${at}.${key}: 缺少必填字段`);
    for (const [key, val] of Object.entries(node)) {
      if (schemaNode.properties && key in schemaNode.properties) validate(val, schemaNode.properties[key], `${at}.${key}`);
      else if (schemaNode.additionalProperties === false) fail(`${at}.${key}: 不允许的额外字段`);
    }
  }
}
validate(catalog, schema, 'catalog');

if (sha(inputBytes) !== sha(syncedBytes)) fail('02-inputs 与 03-reference 的 catalog.json 不一致');
const { items, glazes, categories, rules, goldenScenarios, meta } = catalog;
if (items.length !== 12) fail('器型数量不是 12');
if (glazes.length !== 4) fail('釉色数量不是 4');
if (new Set(glazes.map((g) => g.code)).size !== 4) fail('釉色编码重复');
if (categories.length !== 4) fail('器型分类数量不是 4');
for (const category of categories) if (items.filter((i) => i.category === category.code).length !== 3) fail(`${category.code}: 应有 3 款器型`);
const allSkus = items.flatMap((item) => item.skus);
const skuByCode = new Map(allSkus.map((sku) => [sku.code, sku]));
if (allSkus.length !== 96 || skuByCode.size !== 96) fail('SKU 数量应为 96 且编码唯一');
if (new Set(items.map((i) => i.code)).size !== 12 || new Set(items.map((i) => i.slug)).size !== 12) fail('器型编码或 slug 重复');
for (const item of items) {
  if (item.specs.length !== 2) fail(`${item.code}: 规格数量不是 2`);
  if (item.skus.length !== 8) fail(`${item.code}: SKU 数量不是 8`);
  const seen = new Set();
  for (const sku of item.skus) {
    const key = `${sku.glazeCode}/${sku.specCode}`;
    if (seen.has(key)) fail(`${item.code}: 组合重复 ${key}`);
    seen.add(key);
    if (sku.itemCode !== item.code) fail(`${sku.code}: itemCode 不一致`);
    const spec = item.specs.find((s) => s.code === sku.specCode);
    if (!spec) fail(`${sku.code}: 规格不存在`);
    else if (spec.priceCents !== sku.priceCents) fail(`${sku.code}: 价格与规格不一致`);
    if (sku.code !== `TH-${item.code}-${sku.glazeCode}-${sku.specCode}`) fail(`${sku.code}: 编码组成不一致`);
  }
  for (const glaze of glazes) for (const spec of item.specs) if (!seen.has(`${glaze.code}/${spec.code}`)) fail(`${item.code}: 缺少组合 ${glaze.code}/${spec.code}`);
  if (item.totalStock !== item.skus.reduce((sum, sku) => sum + sku.stock, 0)) fail(`${item.code}: totalStock 不等于库存之和`);
  if (item.listPriceCents !== Math.min(...item.skus.map((sku) => sku.priceCents))) fail(`${item.code}: listPriceCents 不是最低 SKU 价`);
  for (const spec of item.specs) if (spec.priceLabel !== `¥${(spec.priceCents / 100).toFixed(2)}`) fail(`${item.code}/${spec.code}: priceLabel 不一致`);
}
const stockClass = (n) => (n === 0 ? 'soldOut' : n <= 2 ? 'lowStock' : 'ample');
const tally = { soldOut: 0, lowStock: 0, ample: 0 };
for (const sku of allSkus) tally[stockClass(sku.stock)] += 1;
if (!tally.soldOut || !tally.lowStock || !tally.ample) fail('库存三态未全部出现');

// 独立按整数分重算黄金场景，不复用生成器函数。
const roundHalfUp = (cents, keepPercent) => Math.floor((cents * keepPercent + 50) / 100);
const recompute = (scenario) => {
  const detail = scenario.lines.map(({ sku, qty }) => {
    const record = skuByCode.get(sku);
    if (!record) fail(`${scenario.id}: 未知 SKU ${sku}`);
    return { sku, qty, unitPriceCents: record.priceCents, lineTotalCents: record.priceCents * qty };
  });
  const pieces = detail.reduce((a, l) => a + l.qty, 0);
  const subtotalCents = detail.reduce((a, l) => a + l.lineTotalCents, 0);
  const tier = [...rules.discountTiers].sort((a, b) => b.minPieces - a.minPieces).find((t) => pieces >= t.minPieces);
  const discountedMerchandiseCents = roundHalfUp(subtotalCents, 100 - tier.percentOff);
  const discountCents = subtotalCents - discountedMerchandiseCents;
  const expressShippingCents = discountedMerchandiseCents >= rules.freeExpressThresholdCents ? 0 : rules.expressFeeCents;
  return { pieces, subtotalCents, tierLabel: tier.label, percentOff: tier.percentOff, discountCents, discountedMerchandiseCents, expressShippingCents, expressTotalCents: discountedMerchandiseCents + expressShippingCents, pickupShippingCents: rules.pickupFeeCents, pickupTotalCents: discountedMerchandiseCents + rules.pickupFeeCents, lines: detail };
};
const goldenLines = [];
for (const scenario of goldenScenarios) {
  const expected = recompute(scenario);
  if (JSON.stringify(expected) !== JSON.stringify(scenario.expected)) fail(`${scenario.id}: expected 与独立重算不一致`);
  const shelf = scenario.expected.lines.some((l) => l.qty > skuByCode.get(l.sku).stock);
  if (shelf) fail(`${scenario.id}: 订货量超过种子库存`);
  goldenLines.push(`  ${scenario.id}: 件数 ${expected.pieces} / 小计 ¥${(expected.subtotalCents / 100).toFixed(2)} / 折扣 -¥${(expected.discountCents / 100).toFixed(2)} / 折后 ¥${(expected.discountedMerchandiseCents / 100).toFixed(2)} / 快递运费 ¥${(expected.expressShippingCents / 100).toFixed(2)} / 快递应付 ¥${(expected.expressTotalCents / 100).toFixed(2)} / 自提应付 ¥${(expected.pickupTotalCents / 100).toFixed(2)}`);
}

console.log('苔火陶社 · 数据校验（Node ' + process.version + '）');
console.log(`模式校验: ${validateErrorsBefore()}`);
function validateErrorsBefore() { return errors.filter((e) => e.startsWith('catalog')).length === 0 ? 'PASS' : 'FAIL'; }
console.log(`版本/种子: ${meta.version} / ${meta.seed}; 文件一致: ${sha(inputBytes) === sha(syncedBytes) ? 'PASS' : 'FAIL'}; 2 份 catalog SHA-256 前 16 位 ${sha(inputBytes).slice(0, 16)}`);
console.log(`器型 ${items.length} / 釉色 ${glazes.length} / 规格 ${items[0].specs.length} / 唯一 SKU ${skuByCode.size}`);
console.log(`库存三态 SKU 数: 售罄 ${tally.soldOut} / 仅余 1–2 件 ${tally.lowStock} / 充足 ${tally.ample}`);
for (const category of categories) console.log(`  器型 ${category.name}: ${items.filter((i) => i.category === category.code).map((i) => i.code + ' ' + i.name).join(', ')}`);
for (const glaze of glazes) {
  const list = allSkus.filter((s) => s.glazeCode === glaze.code);
  const available = list.filter((s) => s.stock > 0).length;
  const itemCount = items.filter((i) => i.skus.some((s) => s.glazeCode === glaze.code && s.stock > 0)).length;
  console.log(`  釉色 ${glaze.name}(${glaze.code}): SKU ${list.length} / 在库 ${available} / 有货器型 ${itemCount}`);
}
console.log('黄金场景（独立重算）:');
goldenLines.forEach((line) => console.log(line));
if (errors.length) { console.error(`FAIL: ${errors.length} 个问题`); errors.slice(0, 20).forEach((e) => console.error('  - ' + e)); process.exit(1); }
console.log('RESULT: PASS（模式、目录不变量、SKU 唯一性、三态、黄金场景全部通过）');
