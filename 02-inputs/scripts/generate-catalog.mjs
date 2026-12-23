#!/usr/bin/env node
// 苔火陶社 · 商品档案生成器（固定种子，确定性输出）
// 用法: node 02-inputs/scripts/generate-catalog.mjs
// 输出: 02-inputs/data/catalog.json（12 器型 × 4 釉色 × 2 规格 = 96 SKU）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '..', 'data', 'catalog.json');
const SEED = 8292;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const roundHalfUpPercent = (cents, keepPercent) => Math.floor((cents * keepPercent + 50) / 100);

const glazes = [
  { code: 'SW', slug: 'snow', name: '雪白', craft: '霜白釉', hex: '#EBE4D5', deep: '#C9BEA6', ink: '#3A352B',
    description: '草木灰与长石调成的霜白釉，1280℃ 还原焰里落下细密针孔，像初霜伏在田埂上。',
    story: '每一只的白都不完全相同。釉薄处透出胎骨的暖黄，积釉处泛一点青，是窑火留给它的签名。',
    pairing: '适合盛白茶、清汤与浅色茶点。' },
  { code: 'MG', slug: 'moss', name: '苔绿', craft: '苔痕青釉', hex: '#6E7C55', deep: '#3C4833', ink: '#F7F2E4',
    description: '松柴落灰配赭土铁质，窑火转青时凝成一层苔色。',
    story: '釉面有细小的橘皮纹，手指摸过去像刚下过雨的石头。火弱一点偏黄，火强一点沉入墨绿。',
    pairing: '适合乌龙、冷萃与带坚果气息的食物。' },
  { code: 'OC', slug: 'ochre', name: '赭石', craft: '火痕赭釉', hex: '#A65C3A', deep: '#6B3824', ink: '#FBF4E8',
    description: '缸沿、火舌与落灰留下的赭红，层层叠叠，像秋后山里的柿叶。',
    story: '边沿常有一圈被火舔过的深色火痕。那不是瑕疵，是每只器物与窑火单独谈过的条件。',
    pairing: '适合红茶、陈年普洱与烧烤、炖煮一类有烟火气的菜。' },
  { code: 'IG', slug: 'indigo', name: '靛灰', craft: '松烟靛釉', hex: '#59636D', deep: '#2F3742', ink: '#F2F0EA',
    description: '松烟与铁矿石在还原气氛里沉下来的靛灰，安静、微冷。',
    story: '光下会泛一点银蓝，像雨天远山。釉里藏着极细的铁斑，转动手里的器物才能看见。',
    pairing: '适合绿茶、海鲜与一切需要清爽收尾的时刻。' },
];

const categories = [
  { code: 'cup', name: '杯', blurb: '一人临窗，执一杯温度刚好的茶。' },
  { code: 'bowl', name: '碗', blurb: '盛一餐日常，也盛下慢下来的时间。' },
  { code: 'plate', name: '盘', blurb: '把食物摆好，本身就是一种款待。' },
  { code: 'tea', name: '茶器', blurb: '注水、出汤、藏茶，席上的三件要事。' },
];

const items = [
  { code: 'C01', slug: 'yun-jiao-cup', name: '云脚杯', category: 'cup',
    tagline: '杯脚微撇，像一片刚落地的云', weight: 190, editorialRank: 1, launchedAt: '2026-08-18',
    description: '薄胎宽口，杯脚外撇，握在指间轻而稳。适合乌龙、白茶与冷萃。',
    story: '名字来自杯底那一圈未施釉的云脚。手工拉坯后修足，露出胎骨的暖褐色，与釉面形成一道安静的边界。',
    material: '高岭土、长石、草木灰，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '单件 · 85 ml', short: '单件 85 ml', size: '口径 7.2 cm · 高 5.4 cm · 85 ml', priceCents: 19000 },
      { code: '02', name: '大号 · 130 ml', short: '大号 130 ml', size: '口径 8.4 cm · 高 6.2 cm · 130 ml', priceCents: 24800 },
    ] },
  { code: 'C02', slug: 'song-feng-cup', name: '松风杯', category: 'cup',
    tagline: '盏壁带一道旋纹，注水时像松涛掠过', weight: 90, editorialRank: 4, launchedAt: '2026-09-06',
    description: '外壁手工旋出细纹，聚香而不闷。是日常一人饮最常拿起的那一只。',
    story: '拉坯到一半时用竹刀旋出斜纹，烧成后釉在纹里积得厚一点，颜色就深一点。喝茶的时候，指尖有风穿松林的感觉。',
    material: '高岭土、长石、松柴灰，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '单件 · 100 ml', short: '单件 100 ml', size: '口径 7.6 cm · 高 5.8 cm · 100 ml', priceCents: 10950 },
      { code: '02', name: '大号 · 150 ml', short: '大号 150 ml', size: '口径 8.8 cm · 高 6.6 cm · 150 ml', priceCents: 13800 },
    ] },
  { code: 'C03', slug: 'yue-bai-cup', name: '月白压手杯', category: 'cup',
    tagline: '压手而不烫手，月白在掌心慢慢化开', weight: 95, editorialRank: 8, launchedAt: '2026-10-02',
    description: '杯身略沉，口沿外敞，适合需要慢慢喝的茶。',
    story: '老辈人叫它压手杯，是说端起来有分量、心就定了。我们收窄了圈足，让它落在桌上更稳。',
    material: '高岭土、长石、草木灰，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '单件 · 90 ml', short: '单件 90 ml', size: '口径 7.0 cm · 高 5.9 cm · 90 ml', priceCents: 10900 },
      { code: '02', name: '大号 · 140 ml', short: '大号 140 ml', size: '口径 8.2 cm · 高 6.8 cm · 140 ml', priceCents: 13600 },
    ] },
  { code: 'B01', slug: 'tai-hen-bowl', name: '苔痕饭碗', category: 'bowl',
    tagline: '手心大小的饭碗，盛得下日常的一餐', weight: 85, editorialRank: 2, launchedAt: '2026-07-21',
    description: '碗腹圆润、口沿微收，不挂汤汁。适合米饭、粥与小份汤面。',
    story: '碗心留了一道浅浅的旋坯痕，像雨后在石阶上的一道青苔。它不挑菜，什么都能盛。',
    material: '高岭土、长石、紫金土，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '小号 · 4.5 寸', short: '小号 4.5 寸', size: '口径 11.5 cm · 高 5.8 cm · 320 ml', priceCents: 8600 },
      { code: '02', name: '大号 · 5.5 寸', short: '大号 5.5 寸', size: '口径 14.0 cm · 高 6.8 cm · 520 ml', priceCents: 10200 },
    ] },
  { code: 'B02', slug: 'shuang-jiang-bowl', name: '霜降大碗', category: 'bowl',
    tagline: '霜降之后的一只大碗，热汤也不急', weight: 90, editorialRank: 5, launchedAt: '2026-09-28',
    description: '深腹宽口，保温好。适合汤面、炖菜与一人食的盖饭。',
    story: '深腹的器形让热气在碗里多停一会儿。口沿薄、碗底厚，端在手里从掌心暖上来。',
    material: '高岭土、长石、紫金土，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '中号 · 6 寸', short: '中号 6 寸', size: '口径 15.2 cm · 高 7.6 cm · 650 ml', priceCents: 12800 },
      { code: '02', name: '大号 · 7.5 寸', short: '大号 7.5 寸', size: '口径 19.0 cm · 高 9.0 cm · 1050 ml', priceCents: 15800 },
    ] },
  { code: 'B03', slug: 'shan-ai-bowl', name: '山霭汤碗', category: 'bowl',
    tagline: '碗壁上的一段留白，像山里的雾', weight: 98, editorialRank: 9, launchedAt: '2026-11-08',
    description: '釉面由口沿向碗心渐淡，留出一圈胎色。适合盛清汤与糖水。',
    story: '施釉时手要快，让釉从口沿往下流成一层薄雾。窑火一烧，薄处泛白、厚处沉下去，山霭就出来了。',
    material: '高岭土、长石、松柴灰，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '中号 · 6 寸', short: '中号 6 寸', size: '口径 15.0 cm · 高 8.0 cm · 700 ml', priceCents: 14200 },
      { code: '02', name: '大号 · 8 寸', short: '大号 8 寸', size: '口径 20.2 cm · 高 9.6 cm · 1350 ml', priceCents: 17600 },
    ] },
  { code: 'P01', slug: 'xi-shi-plate', name: '溪石平盘', category: 'plate',
    tagline: '浅浅一盘，像溪水漫过的石头', weight: 80, editorialRank: 3, launchedAt: '2026-08-30',
    description: '盘面平整微凹，适合沙拉、点心与一枚煎蛋。',
    story: '边缘不修得太齐，留着手捏的起伏。釉在盘心流得薄，在边沿积得厚，是最自然的一张餐桌风景。',
    material: '高岭土、长石、草木灰，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '小号 · 7 寸', short: '小号 7 寸', size: '直径 17.8 cm · 高 2.6 cm', priceCents: 11800 },
      { code: '02', name: '大号 · 9 寸', short: '大号 9 寸', size: '直径 22.8 cm · 高 3.0 cm', priceCents: 14800 },
    ] },
  { code: 'P02', slug: 'lian-ban-plate', name: '莲瓣浅盘', category: 'plate',
    tagline: '口沿如莲瓣，盛一点水果就很好看', weight: 85, editorialRank: 6, launchedAt: '2026-10-19',
    description: '八瓣起伏的花口，浅而宽，适合冷食与茶点。',
    story: '花口是在坯半干时一瓣一瓣捏出来的，烧成后会再展开一点。每一瓣的角度都不一样。',
    material: '高岭土、长石、草木灰，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '小号 · 7 寸', short: '小号 7 寸', size: '直径 17.8 cm · 高 3.2 cm', priceCents: 13600 },
      { code: '02', name: '大号 · 9 寸', short: '大号 9 寸', size: '直径 22.8 cm · 高 3.8 cm', priceCents: 16800 },
    ] },
  { code: 'P03', slug: 'song-yan-plate', name: '松烟圆盘', category: 'plate',
    tagline: '深一点的一只圆盘，装得下一整顿饭', weight: 88, editorialRank: 10, launchedAt: '2026-11-15',
    description: '盘沿微微立起，带汁的菜也不易流出。',
    story: '盘沿抬高两厘米，是我们试了很多次才定下的弧度。它可以是餐盘，也可以是岩茶席上的一方茶盘。',
    material: '高岭土、长石、松烟灰，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '小号 · 8 寸', short: '小号 8 寸', size: '直径 20.2 cm · 高 3.8 cm', priceCents: 15200 },
      { code: '02', name: '大号 · 10 寸', short: '大号 10 寸', size: '直径 25.4 cm · 高 4.2 cm', priceCents: 18800 },
    ] },
  { code: 'T01', slug: 'he-jing-pot', name: '鹤颈壶', category: 'tea',
    tagline: '长流如鹤颈，出水是一道细细的弧线', weight: 118, editorialRank: 7, launchedAt: '2026-09-12',
    description: '手冲壶形，壶嘴细长、断水利落，适合功夫茶与手冲。',
    story: '壶嘴从拉坯到接嘴要分三次修整，角度差一点，水线就散了。它不图快，只求每次出水都稳。',
    material: '高岭土、长石、松柴灰，1280℃ 还原焰烧成',
    care: '可手洗，壶嘴处请勿磕碰；避免骤冷骤热，不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '小号 · 220 ml', short: '小号 220 ml', size: '容量 220 ml · 高 12.6 cm', priceCents: 26800 },
      { code: '02', name: '大号 · 320 ml', short: '大号 320 ml', size: '容量 320 ml · 高 15.4 cm', priceCents: 32800 },
    ] },
  { code: 'T02', slug: 'gong-dao-pitcher', name: '公道分茶杯', category: 'tea',
    tagline: '把一壶茶分得均匀，是席上最安静的器', weight: 92, editorialRank: 11, launchedAt: '2026-09-24',
    description: '鹰嘴口沿，断水利落，容量刚好够三四人分饮。',
    story: '老茶客叫它公道杯。杯口那一点向外翻的弧线，是让茶汤在离口的瞬间收住。',
    material: '高岭土、长石、草木灰，1280℃ 还原焰烧成',
    care: '可手洗，避免骤冷骤热；不建议放入微波炉与洗碗机。',
    specs: [
      { code: '01', name: '小号 · 180 ml', short: '小号 180 ml', size: '容量 180 ml · 高 8.2 cm', priceCents: 11200 },
      { code: '02', name: '大号 · 260 ml', short: '大号 260 ml', size: '容量 260 ml · 高 9.8 cm', priceCents: 13600 },
    ] },
  { code: 'T03', slug: 'cang-cha-caddy', name: '藏茶罐', category: 'tea',
    tagline: '装着一罐茶，也装着一段时间', weight: 130, editorialRank: 12, launchedAt: '2026-11-02',
    description: '厚胎直口，配软木盖，避光防潮，适合存散茶与茶饼碎。',
    story: '罐口收得紧，盖子是老软木削的。放在茶席边，不说话，也知道里面藏着什么季节的茶。',
    material: '高岭土、长石、松烟灰，1280℃ 还原焰烧成；软木盖',
    care: '可手洗罐体，软木盖请用干布擦拭并保持干燥。',
    specs: [
      { code: '01', name: '小号 · 120 g', short: '小号 120 g', size: '高 8.8 cm · 直径 8.0 cm · 约 120 g', priceCents: 15600 },
      { code: '02', name: '大号 · 250 g', short: '大号 250 g', size: '高 11.6 cm · 直径 10.2 cm · 约 250 g', priceCents: 18800 },
    ] },
];

// 某个「器型 × 釉色」整体停烧/售罄的安排：让釉色筛选、仅看有货与售罄态都有真实可测的语义。
// 霜降大碗本轮全部售罄，用来看「仅看有货」与「很快回来」状态。
const UNAVAILABLE = {
  B02: ['SW', 'MG', 'OC', 'IG'],
  MG: ['T02', 'P03'],
  OC: ['P02', 'C03'],
  IG: ['T03', 'C01', 'P01'],
};
// 黄金场景所需的确定性库存（覆盖随机值）
const STOCK_OVERRIDES = {
  'C01-SW-01': 12, 'C01-SW-02': 6,
  'C02-SW-01': 9, 'C02-SW-02': 5, 'C02-MG-01': 7, 'C02-MG-02': 2,
  'C03-SW-01': 10, 'C03-SW-02': 3,
  'B01-SW-01': 14,
  'P01-MG-01': 8,
  'T01-SW-01': 4,
  'T02-SW-01': 15,
  'T03-SW-01': 8,
};

const rnd = mulberry32(SEED);
const skus = [];
const noteFromRoll = (roll) => (roll < 0.16 ? 0 : roll < 0.34 ? (roll < 0.25 ? 1 : 2) : 8 + Math.floor(rnd() * 16));
for (const item of items) {
  const truthy = {};
  for (const glaze of glazes) {
    const blocked = (UNAVAILABLE[item.code] || []).includes(glaze.code) || (UNAVAILABLE[glaze.code] || []).includes(item.code);
    const rolls = [rnd(), rnd()];
    let stocks;
    if (blocked) stocks = [0, 0];
    else {
      stocks = [noteFromRoll(rolls[0]), noteFromRoll(rolls[1])];
      if (stocks[0] === 0 && stocks[1] === 0) stocks[0] = 4 + Math.floor(rnd() * 4);
    }
    for (const spec of item.specs) {
      const key = item.code + '-' + glaze.code + '-' + spec.code;
      let stock = STOCK_OVERRIDES[key] !== undefined ? STOCK_OVERRIDES[key] : stocks[spec.code === '01' ? 0 : 1];
      if (blocked) stock = 0;
      truthy[key] = stock;
      skus.push({ code: 'TH-' + key, itemCode: item.code, glazeCode: glaze.code, specCode: spec.code, priceCents: spec.priceCents, stock });
    }
  }
}

const itemsOut = items.map((it) => {
  const { weight, ...rest } = it;
  return {
    ...rest,
    isNew: it.launchedAt >= '2026-11-01',
    listPriceCents: Math.min(...it.specs.map((s) => s.priceCents)),
    totalStock: skus.filter((s) => s.itemCode === it.code).reduce((a, s) => a + s.stock, 0),
    specs: it.specs.map((s) => ({ ...s, priceLabel: '¥' + (s.priceCents / 100).toFixed(2) })),
    skus: skus.filter((s) => s.itemCode === it.code),
  };
});
// 让 skus 的全局顺序稳定为 器型 → 釉色 → 规格
skus.sort((a, b) => {
  const ai = items.findIndex((x) => x.code === a.itemCode), bi = items.findIndex((x) => x.code === b.itemCode);
  if (ai !== bi) return ai - bi;
  const ag = glazes.findIndex((x) => x.code === a.glazeCode), bg = glazes.findIndex((x) => x.code === b.glazeCode);
  if (ag !== bg) return ag - bg;
  return a.specCode.localeCompare(b.specCode);
});
for (const it of itemsOut) it.skus = skus.filter((s) => s.itemCode === it.code);

const rules = {
  currency: 'CNY',
  minorUnit: 'cent',
  rounding: 'half-up at cent, integer arithmetic',
  discountTiers: [
    { minPieces: 5, percentOff: 15, label: '满 5 件 85 折' },
    { minPieces: 3, percentOff: 10, label: '满 3 件 9 折' },
    { minPieces: 0, percentOff: 0, label: '不足 3 件原价' },
  ],
  freeExpressThresholdCents: 39900,
  expressFeeCents: 1200,
  pickupFeeCents: 0,
  shippingBasis: 'discountedMerchandiseCents',
  phonePattern: '^1[3-9]\\d{9}$',
};

function priceCart(lines) {
  const detail = lines.map((l) => {
    const sku = skus.find((s) => s.code === l.sku);
    if (!sku) throw new Error('unknown sku ' + l.sku);
    return { sku: l.sku, qty: l.qty, unitPriceCents: sku.priceCents, lineTotalCents: sku.priceCents * l.qty };
  });
  const pieces = detail.reduce((a, l) => a + l.qty, 0);
  const subtotalCents = detail.reduce((a, l) => a + l.lineTotalCents, 0);
  const tier = rules.discountTiers.find((t) => pieces >= t.minPieces);
  const keep = 100 - tier.percentOff;
  const discountedMerchandiseCents = roundHalfUpPercent(subtotalCents, keep);
  const discountCents = subtotalCents - discountedMerchandiseCents;
  const ship = (method) => (method === 'pickup' ? 0 : discountedMerchandiseCents >= rules.freeExpressThresholdCents ? 0 : rules.expressFeeCents);
  const expressShippingCents = ship('express');
  const pickupShippingCents = 0;
  return { pieces, subtotalCents, tierLabel: tier.label, percentOff: tier.percentOff, discountCents, discountedMerchandiseCents,
    expressShippingCents, expressTotalCents: discountedMerchandiseCents + expressShippingCents,
    pickupShippingCents, pickupTotalCents: discountedMerchandiseCents + pickupShippingCents, lines: detail };
}

const goldenScenarios = [
  { id: 'two-cups-express', title: '2 件 · 原价 · 小计 ¥380.00 · 快递 ¥12', lines: [{ sku: 'TH-C01-SW-01', qty: 2 }], method: 'express', expected: priceCart([{ sku: 'TH-C01-SW-01', qty: 2 }]) },
  { id: 'four-items-express', title: '4 件 · 9 折后 ¥393.75 低于 ¥399 · 快递 ¥12', lines: [{ sku: 'TH-C02-SW-01', qty: 3 }, { sku: 'TH-C03-SW-01', qty: 1 }], method: 'express', expected: priceCart([{ sku: 'TH-C02-SW-01', qty: 3 }, { sku: 'TH-C03-SW-01', qty: 1 }]) },
  { id: 'four-items-pickup', title: '4 件 · 9 折 ¥393.75 · 窑口自提 ¥0', lines: [{ sku: 'TH-C02-SW-01', qty: 3 }, { sku: 'TH-C03-SW-01', qty: 1 }], method: 'pickup', expected: priceCart([{ sku: 'TH-C02-SW-01', qty: 3 }, { sku: 'TH-C03-SW-01', qty: 1 }]) },
  { id: 'five-items-express', title: '5 件 · 85 折 ¥465.38（半分进位）· 满 ¥399 免运', lines: [{ sku: 'TH-C02-SW-01', qty: 5 }], method: 'express', expected: priceCart([{ sku: 'TH-C02-SW-01', qty: 5 }]) },
  { id: 'three-items-express', title: '3 件 · 9 折 ¥295.65 · 快递 ¥12', lines: [{ sku: 'TH-C02-SW-01', qty: 3 }], method: 'express', expected: priceCart([{ sku: 'TH-C02-SW-01', qty: 3 }]) },
];

const catalog = {
  meta: {
    brand: '苔火陶社', title: '苔火陶社 · 器物档案', version: '1.0.0', seed: SEED,
    generatedBy: '02-inputs/scripts/generate-catalog.mjs', generatedAt: '2026-12-22T00:00:00.000Z',
    currency: 'CNY', itemCount: 12, glazeCount: 4, specCount: 2, skuCount: 96,
    license: 'CC BY 4.0（随项目授权声明附加 AI 训练、评测与改写许可）',
    notice: '全部品牌、器型、釉色、库存与窑口均为虚构原创，不含真实生产或交易数据。',
  },
  glazeOrder: glazes.map((g) => g.code),
  glazes, categories, items: itemsOut, rules, goldenScenarios,
  pickupPoints: [
    { id: 'longyao', name: '苔火龙窑 · 青岚镇', address: '青岚镇龙窑路七号', hours: '周三至周日 10:00–17:00', note: '可看开窑与落灰，取货请报订单号。' },
    { id: 'songfeng', name: '苔火松风窑 · 云溪乡', address: '云溪乡松风坳三号', hours: '周五至周一 09:30–16:30', note: '山间窑场，取货前请一日报备。' },
  ],
};

const check = {
  skuCount: skus.length,
  codesUnique: new Set(skus.map((s) => s.code)).size === 96,
  zero: skus.filter((s) => s.stock === 0).length,
  low: skus.filter((s) => s.stock === 1 || s.stock === 2).length,
  ample: skus.filter((s) => s.stock >= 3).length,
};
if (check.skuCount !== 96 || !check.codesUnique || !check.zero || !check.low || !check.ample) {
  throw new Error('catalog invariant failed: ' + JSON.stringify(check));
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ out: '02-inputs/data/catalog.json', items: itemsOut.length, skus: skus.length, stockStates: check, golden: goldenScenarios.map((g) => ({ id: g.id, total: g.expected[g.method + 'TotalCents'], discounted: g.expected.discountedMerchandiseCents })) }, null, 2));
