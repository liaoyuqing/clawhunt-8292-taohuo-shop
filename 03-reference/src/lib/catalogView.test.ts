import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_QUERY, SORT_OPTIONS, countAvailableSkus, effectiveStock, filterAndSortItems,
  getSkuStock, hasKeywordMatch, isQueryDefault, itemBySlug, itemHasAnyStock, itemHasStockInGlazes,
  parseCatalogQuery, serializeCatalogQuery, skuByCode, type CatalogQuery,
} from './catalogView';
import type { Catalog } from './types';
import catalogJson from '../data/catalog.json';

const CATALOG = catalogJson as unknown as Catalog;
const raw = readFileSync(fileURLToPath(new URL('../../../02-inputs/data/catalog.json', import.meta.url)), 'utf8');
const inputCatalog = JSON.parse(raw) as Catalog;

function q(patch: Partial<CatalogQuery> = {}): CatalogQuery {
  return { ...DEFAULT_QUERY, ...patch };
}
function codes(items: { code: string }[]): string[] {
  return items.map((i) => i.code);
}

describe('catalog.json 结构与不变量（96 SKU）', () => {
  it('app 内嵌数据与 02-inputs/data/catalog.json 同值', () => {
    expect(CATALOG).toEqual(inputCatalog);
  });

  it('12 器型 × 4 釉色 × 2 规格 = 96 SKU，编码与组合唯一', () => {
    expect(CATALOG.items).toHaveLength(12);
    expect(CATALOG.glazes.map((g) => g.code)).toEqual(['SW', 'MG', 'OC', 'IG']);
    expect(CATALOG.glazeOrder).toEqual(['SW', 'MG', 'OC', 'IG']);
    expect(CATALOG.categories.map((c) => c.code)).toEqual(['cup', 'bowl', 'plate', 'tea']);
    const seen = new Set<string>();
    for (const item of CATALOG.items) {
      expect(item.specs.map((s) => s.code).sort()).toEqual(['01', '02']);
      expect(item.skus).toHaveLength(8);
      const combos = new Set<string>();
      for (const sku of item.skus) {
        seen.add(sku.code);
        combos.add(sku.glazeCode + '-' + sku.specCode);
        expect(sku.code).toBe('TH-' + item.code + '-' + sku.glazeCode + '-' + sku.specCode);
        expect(sku.code).toMatch(/^TH-[A-Z]\d{2}-(SW|MG|OC|IG)-(01|02)$/);
        expect(sku.itemCode).toBe(item.code);
        expect(['SW', 'MG', 'OC', 'IG']).toContain(sku.glazeCode);
        expect(Number.isInteger(sku.priceCents)).toBe(true);
        expect(sku.priceCents).toBeGreaterThan(0);
        expect(sku.priceCents).toBe(item.specs.find((s) => s.code === sku.specCode)!.priceCents);
        expect(Number.isInteger(sku.stock)).toBe(true);
        expect(sku.stock).toBeGreaterThanOrEqual(0);
      }
      expect(combos.size).toBe(8);
      expect(item.totalStock).toBe(item.skus.reduce((n, s) => n + s.stock, 0));
      expect(item.listPriceCents).toBe(Math.min(...item.skus.map((s) => s.priceCents)));
      expect(item.listPriceCents).toBe(Math.min(...item.specs.map((s) => s.priceCents)));
    }
    expect(seen.size).toBe(96);
    expect(skuByCode(CATALOG).size).toBe(96);
    expect(CATALOG.meta).toMatchObject({ itemCount: 12, glazeCount: 4, specCount: 2, skuCount: 96 });
  });

  it('三态库存：售罄 32 个、仅剩 1–2 件 9 个、充足 55 个（在库 64）', () => {
    let soldOut = 0; let low = 0; let ample = 0;
    for (const item of CATALOG.items) for (const sku of item.skus) {
      if (sku.stock === 0) soldOut += 1;
      else if (sku.stock <= 2) low += 1;
      else ample += 1;
    }
    expect({ soldOut, low, ample }).toEqual({ soldOut: 32, low: 9, ample: 55 });
  });

  it('存在全售罄器物（霜降大碗 B02），也存在仅剩 1 件与 2 件的 SKU', () => {
    const b02 = itemBySlug(CATALOG, 'shuang-jiang-bowl')!;
    expect(b02.code).toBe('B02');
    expect(b02.skus.every((s) => s.stock === 0)).toBe(true);
    expect(b02.totalStock).toBe(0);
    expect(CATALOG.items.some((i) => i.skus.some((s) => s.stock === 1))).toBe(true);
    expect(CATALOG.items.some((i) => i.skus.some((s) => s.stock === 2))).toBe(true);
    expect(itemBySlug(CATALOG, 'no-such-slug')).toBeUndefined();
  });
});

describe('catalogView：URL 查询解析与序列化', () => {
  it('默认查询不产生 URL 参数', () => {
    const parsed = parseCatalogQuery(new URLSearchParams(''), CATALOG);
    expect(parsed).toEqual(DEFAULT_QUERY);
    expect(isQueryDefault(parsed)).toBe(true);
    expect(serializeCatalogQuery(parsed, CATALOG)).toBe('');
    expect(serializeCatalogQuery(q({ sort: 'editorial', gh: undefined } as unknown as Partial<CatalogQuery>), CATALOG)).toBe('');
  });

  it('搜索/筛选/排序写入 URL 并可完整往返', () => {
    const params = new URLSearchParams('q=%E6%9D%AF&form=cup,tea&glaze=mg,sw&stock=in&sort=price-asc');
    const parsed = parseCatalogQuery(params, CATALOG);
    expect(parsed).toEqual({ q: '杯', forms: ['cup', 'tea'], glazes: ['SW', 'MG'], inStockOnly: true, sort: 'price-asc' });
    const serialized = serializeCatalogQuery(parsed, CATALOG);
    expect(serialized).toBe('q=%E6%9D%AF&form=cup,tea&glaze=SW,MG&stock=in&sort=price-asc');
    expect(parseCatalogQuery(new URLSearchParams(serialized), CATALOG)).toEqual(parsed);
    expect(isQueryDefault(parsed)).toBe(false);
  });

  it('未知值被丢弃、重复去重、默认值被省略', () => {
    const parsed = parseCatalogQuery(new URLSearchParams('q=++&form=UNKNOWN,cup,tea,cup&glaze=ZZ,oc,oc&sort=weird&stock=hmm'), CATALOG);
    expect(parsed).toEqual({ q: '', forms: ['cup', 'tea'], glazes: ['OC'], inStockOnly: false, sort: 'editorial' });
    expect(serializeCatalogQuery(q({ forms: ['tea', 'cup', 'tea'] }), CATALOG)).toBe('form=cup,tea');
    expect(serializeCatalogQuery(q({ sort: 'newest', glazes: ['IG', 'SW', 'IG'] }), CATALOG)).toBe('glaze=SW,IG&sort=newest');
    // stock 只认 in
    expect(parseCatalogQuery(new URLSearchParams('stock=all'), CATALOG).inStockOnly).toBe(false);
    expect(parseCatalogQuery(new URLSearchParams('stock=in'), CATALOG).inStockOnly).toBe(true);
    expect(SORT_OPTIONS.map((o) => o.value)).toEqual(['editorial', 'price-asc', 'price-desc', 'newest']);
  });

  it('关键词去除首尾空白并做包含匹配', () => {
    expect(parseCatalogQuery(new URLSearchParams('q=%20%20%E6%9D%AF%20'), CATALOG).q).toBe('杯');
    expect(codes(filterAndSortItems(CATALOG, q({ q: '杯' }), {}))).toEqual(['C01', 'C02', 'C03', 'T02']);
    expect(filterAndSortItems(CATALOG, q({ q: '杯' }), {})).toHaveLength(4);
    expect(filterAndSortItems(CATALOG, q({ q: '苔绿' }), {})).toHaveLength(12);
    expect(filterAndSortItems(CATALOG, q({ q: '不存在的器物xyz' }), {})).toHaveLength(0);
    expect(hasKeywordMatch(CATALOG.items[0], CATALOG, '苔绿')).toBe(true);
    expect(hasKeywordMatch(CATALOG.items[0], CATALOG, ' 杯 ')).toBe(true);
    expect(hasKeywordMatch(CATALOG.items[0], CATALOG, '水晶')).toBe(false);
  });
});

describe('catalogView：筛选与排序', () => {
  it('默认编辑推荐顺序', () => {
    expect(codes(filterAndSortItems(CATALOG, DEFAULT_QUERY, {}))).toEqual(['C01', 'B01', 'P01', 'C02', 'B02', 'P02', 'T01', 'C03', 'B03', 'P03', 'T02', 'T03']);
  });

  it('器型多选取并集', () => {
    expect(codes(filterAndSortItems(CATALOG, q({ forms: ['cup'] }), {}))).toEqual(['C01', 'C02', 'C03']);
    expect(codes(filterAndSortItems(CATALOG, q({ forms: ['tea'] }), {}))).toEqual(['T01', 'T02', 'T03']);
    expect(filterAndSortItems(CATALOG, q({ forms: ['cup', 'tea'] }), {})).toHaveLength(6);
    expect(filterAndSortItems(CATALOG, q({ forms: ['none'] }), {})).toHaveLength(0);
    expect(filterAndSortItems(CATALOG, q({ forms: ['none', 'cup'] }), {})).toHaveLength(3);
  });

  it('釉色筛选：只保留该釉色当前仍有可售组合的器物', () => {
    expect(codes(filterAndSortItems(CATALOG, q({ glazes: ['SW'] }), {}))).toEqual(['C01', 'B01', 'P01', 'C02', 'P02', 'T01', 'C03', 'B03', 'P03', 'T02', 'T03']);
    expect(codes(filterAndSortItems(CATALOG, q({ glazes: ['MG'] }), {}))).toEqual(['C01', 'B01', 'P01', 'C02', 'P02', 'T01', 'C03', 'B03', 'T03']);
    expect(codes(filterAndSortItems(CATALOG, q({ glazes: ['OC'] }), {}))).toEqual(['C01', 'B01', 'P01', 'C02', 'T01', 'B03', 'P03', 'T02', 'T03']);
    expect(codes(filterAndSortItems(CATALOG, q({ glazes: ['IG'] }), {}))).toEqual(['B01', 'C02', 'P02', 'T01', 'C03', 'B03', 'P03', 'T02']);
    // 苔绿：松风杯 MG-01/02 均有货（7/2），霜降大碗整碗售罄、松烟圆盘/公道分茶杯无苔绿可选
    expect(filterAndSortItems(CATALOG, q({ glazes: ['MG'] }), {}).map((i) => i.code)).toContain('C02');
    expect(filterAndSortItems(CATALOG, q({ glazes: ['MG'] }), {}).map((i) => i.code)).not.toContain('B02');
    expect(filterAndSortItems(CATALOG, q({ glazes: ['MG'] }), {}).length).toBe(9);
    expect(filterAndSortItems(CATALOG, q({ glazes: ['IG'] }), {}).length).toBe(8);
    expect(filterAndSortItems(CATALOG, q({ glazes: ['MG', 'IG'] }), {})).toHaveLength(11);
  });

  it('跨维取交集：杯 × 苔绿', () => {
    const result = filterAndSortItems(CATALOG, q({ forms: ['cup'], glazes: ['MG'] }), {});
    expect(codes(result)).toEqual(['C01', 'C02', 'C03']);
    expect(result.every((i) => i.category === 'cup')).toBe(true);
    expect(filterAndSortItems(CATALOG, q({ forms: ['tea'], glazes: ['MG'] }), {}).length).toBe(2);
  });

  it('仅看有货排除全售罄的霜降大碗；有库存覆盖后恢复', () => {
    const inStock = filterAndSortItems(CATALOG, q({ inStockOnly: true }), {});
    expect(codes(inStock)).toEqual(['C01', 'B01', 'P01', 'C02', 'P02', 'T01', 'C03', 'B03', 'P03', 'T02', 'T03']);
    expect(itemHasAnyStock(CATALOG.items.find((i) => i.code === 'B02')!, {})).toBe(false);
    expect(codes(filterAndSortItems(CATALOG, q({ inStockOnly: true }), { 'TH-B02-SW-01': 3 }))).toHaveLength(12);
    expect(filterAndSortItems(CATALOG, q({ inStockOnly: true, forms: ['bowl'] }), {}).map((i) => i.code)).toEqual(['B01', 'B03']);
  });

  it('清单按库存动态变化：某釉色全部卖完后筛选不再列出', () => {
    const c01 = CATALOG.items.find((i) => i.code === 'C01')!;
    const mgStock = c01.skus.filter((s) => s.glazeCode === 'MG');
    const inv = Object.fromEntries(mgStock.map((s) => [s.code, 0]));
    expect(itemHasStockInGlazes(c01, ['MG'], {})).toBe(true);
    expect(itemHasStockInGlazes(c01, ['MG'], inv)).toBe(false);
    expect(filterAndSortItems(CATALOG, q({ glazes: ['MG'] }), inv)).toHaveLength(8);
  });

  it('排序：编辑推荐 / 列表价升 / 降 / 上新', () => {
    expect(codes(filterAndSortItems(CATALOG, q({ sort: 'price-asc' }), {}))).toEqual(['B01', 'C03', 'C02', 'T02', 'P01', 'B02', 'P02', 'B03', 'P03', 'T03', 'C01', 'T01']);
    expect(codes(filterAndSortItems(CATALOG, q({ sort: 'price-desc' }), {}))).toEqual(['T01', 'C01', 'T03', 'P03', 'B03', 'P02', 'B02', 'P01', 'T02', 'C02', 'C03', 'B01']);
    expect(codes(filterAndSortItems(CATALOG, q({ sort: 'newest' }), {}))).toEqual(['P03', 'B03', 'T03', 'P02', 'C03', 'B02', 'T02', 'T01', 'C02', 'P01', 'C01', 'B01']);
    const asc = filterAndSortItems(CATALOG, q({ sort: 'price-asc' }), {}).map((i) => i.listPriceCents);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    expect(asc[0]).toBe(8600);
    expect(asc[asc.length - 1]).toBe(26800);
  });

  it('组合筛选 + 排序：杯类、仅看有货、价升', () => {
    expect(codes(filterAndSortItems(CATALOG, q({ forms: ['cup'], inStockOnly: true, sort: 'price-asc' }), {}))).toEqual(['C03', 'C02', 'C01']);
    expect(codes(filterAndSortItems(CATALOG, q({ q: '杯', sort: 'price-desc' }), {}))).toEqual(['C01', 'T02', 'C02', 'C03']);
  });
});

describe('catalogView：库存与计数辅助', () => {
  it('effectiveStock / getSkuStock 用本地扣减覆盖种子库存', () => {
    expect(effectiveStock({}, 'X', 7)).toBe(7);
    expect(effectiveStock({ X: 0 }, 'X', 7)).toBe(0);
    expect(effectiveStock({ X: 3 }, 'X', 7)).toBe(3);
    const c01sw01 = skuByCode(CATALOG).get('TH-C01-SW-01')!;
    expect(c01sw01.stock).toBe(12);
    expect(getSkuStock(c01sw01, {})).toBe(12);
    expect(getSkuStock(c01sw01, { 'TH-C01-SW-01': 5 })).toBe(5);
  });

  it('countAvailableSkus：在库组合计数随釉色与库存变化', () => {
    const all = CATALOG.items;
    expect(countAvailableSkus(all, [], {})).toBe(64);
    expect(countAvailableSkus(all, ['SW'], {})).toBe(19);
    expect(countAvailableSkus(all, ['MG'], {})).toBe(16);
    expect(countAvailableSkus(all, ['OC'], {})).toBe(15);
    expect(countAvailableSkus(all, ['IG'], {})).toBe(14);
    expect(countAvailableSkus(all, ['MG', 'OC'], {})).toBe(31);
    const cups = filterAndSortItems(CATALOG, q({ forms: ['cup'] }), {});
    expect(countAvailableSkus(cups, [], {})).toBe(18);
    expect(countAvailableSkus(cups, ['MG'], {})).toBe(5);
    expect(countAvailableSkus(all, ['SW'], { 'TH-C01-SW-01': 0, 'TH-C01-SW-02': 0 })).toBe(17);
  });
});
