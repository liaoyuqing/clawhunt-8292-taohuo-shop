import type { Catalog, Item, Sku } from './types';

export type SortKey = 'editorial' | 'price-asc' | 'price-desc' | 'newest';
export type InventoryMap = Record<string, number>;

export interface CatalogQuery {
  q: string;
  forms: string[];
  glazes: string[];
  inStockOnly: boolean;
  sort: SortKey;
}

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'editorial', label: '编辑推荐' },
  { value: 'price-asc', label: '列表价从低到高' },
  { value: 'price-desc', label: '列表价从高到低' },
  { value: 'newest', label: '上新优先' },
];

export const DEFAULT_QUERY: CatalogQuery = { q: '', forms: [], glazes: [], inStockOnly: false, sort: 'editorial' };

/** 当前生效库存：本地已扣减量优先，否则取种子库存。 */
export function effectiveStock(inventory: InventoryMap, skuCode: string, fallback: number): number {
  const v = inventory[skuCode];
  return typeof v === 'number' ? v : fallback;
}

export function getSkuStock(sku: Sku, inventory: InventoryMap): number {
  return effectiveStock(inventory, sku.code, sku.stock);
}

export function skuByCode(catalog: Catalog): Map<string, Sku> {
  const map = new Map<string, Sku>();
  for (const item of catalog.items) for (const sku of item.skus) map.set(sku.code, sku);
  return map;
}

export function itemBySlug(catalog: Catalog, slug: string): Item | undefined {
  return catalog.items.find((i) => i.slug === slug);
}

function uniqueInOrder(values: string[], allowed: string[]): string[] {
  const set = new Set(values);
  return allowed.filter((v) => set.has(v));
}

/** 从 URL 查询参数解析目录状态；未知值被丢弃，默认值不落 URL。 */
export function parseCatalogQuery(params: URLSearchParams, catalog: Catalog): CatalogQuery {
  const q = (params.get('q') ?? '').trim();
  const formAllowed = catalog.categories.map((c) => c.code);
  const glazeAllowed = catalog.glazes.map((g) => g.code);
  const forms = uniqueInOrder(
    (params.get('form') ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    formAllowed,
  );
  const glazes = uniqueInOrder(
    (params.get('glaze') ?? '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean),
    glazeAllowed,
  );
  const sortRaw = params.get('sort') ?? 'editorial';
  const sort = (SORT_OPTIONS.some((o) => o.value === sortRaw) ? sortRaw : 'editorial') as SortKey;
  return { q, forms, glazes, inStockOnly: params.get('stock') === 'in', sort };
}

/** 序列化为不含问号的查询串；用逗号分隔同维多选，保持 URL 可读。 */
export function serializeCatalogQuery(query: CatalogQuery, catalog: Catalog): string {
  const parts: string[] = [];
  const q = query.q.trim();
  if (q) parts.push('q=' + encodeURIComponent(q));
  const forms = uniqueInOrder(query.forms, catalog.categories.map((c) => c.code));
  if (forms.length) parts.push('form=' + forms.join(','));
  const glazes = uniqueInOrder(query.glazes, catalog.glazes.map((g) => g.code));
  if (glazes.length) parts.push('glaze=' + glazes.join(','));
  if (query.inStockOnly) parts.push('stock=in');
  if (query.sort !== 'editorial') parts.push('sort=' + query.sort);
  return parts.join('&');
}

export function hasKeywordMatch(item: Item, catalog: Catalog, keyword: string): boolean {
  const needle = keyword.trim().toLowerCase();
  if (!needle) return true;
  if (item.name.toLowerCase().includes(needle)) return true;
  return catalog.glazes.some((g) => g.name.toLowerCase().includes(needle));
}

/** 该器物是否至少有一个在库 SKU 属于给定釉色。 */
export function itemHasStockInGlazes(item: Item, glazes: string[], inventory: InventoryMap): boolean {
  if (!glazes.length) return true;
  return item.skus.some((s) => glazes.includes(s.glazeCode) && getSkuStock(s, inventory) > 0);
}

export function itemHasAnyStock(item: Item, inventory: InventoryMap): boolean {
  return item.skus.some((s) => getSkuStock(s, inventory) > 0);
}

/**
 * R1 检索规则：
 * - 关键词：对器物名与釉色名去首尾空格、不区分大小写包含匹配；
 * - 器型：同维多选取并集；釉色：只保留该釉色当前仍有可售组合的器物（多选取并集）；
 * - 跨维取交集；仅看有货：只留至少一个在库 SKU 的器物；
 * - 排序：编辑推荐 / 列表价（全部 SKU 最低单价）升 / 降 / 上新。
 */
export function filterAndSortItems(catalog: Catalog, query: CatalogQuery, inventory: InventoryMap): Item[] {
  const needle = query.q.trim();
  const list = catalog.items.filter((item) => {
    if (needle && !hasKeywordMatch(item, catalog, needle)) return false;
    if (query.forms.length && !query.forms.includes(item.category)) return false;
    if (!itemHasStockInGlazes(item, query.glazes, inventory)) return false;
    if (query.inStockOnly && !itemHasAnyStock(item, inventory)) return false;
    return true;
  });
  const rank = (i: Item) => i.editorialRank;
  const sorted = [...list];
  switch (query.sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.listPriceCents - b.listPriceCents || rank(a) - rank(b));
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.listPriceCents - a.listPriceCents || rank(a) - rank(b));
      break;
    case 'newest':
      sorted.sort((a, b) => b.launchedAt.localeCompare(a.launchedAt) || rank(a) - rank(b));
      break;
    default:
      sorted.sort((a, b) => rank(a) - rank(b));
  }
  return sorted;
}

/** 结果区里的“可选组合”数：所选器物中、所选釉色下、当前库存 > 0 的 SKU 数。 */
export function countAvailableSkus(items: Item[], glazes: string[], inventory: InventoryMap): number {
  let n = 0;
  for (const item of items) {
    for (const sku of item.skus) {
      if (glazes.length && !glazes.includes(sku.glazeCode)) continue;
      if (getSkuStock(sku, inventory) > 0) n += 1;
    }
  }
  return n;
}

export function isQueryDefault(query: CatalogQuery): boolean {
  return query.q === '' && query.forms.length === 0 && query.glazes.length === 0 && !query.inStockOnly && query.sort === 'editorial';
}

