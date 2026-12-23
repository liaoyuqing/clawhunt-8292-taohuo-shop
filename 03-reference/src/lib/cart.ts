import type { CartLine, Catalog, EnrichedCartLine } from './types';
import { effectiveStock, type InventoryMap } from './catalogView';

export interface MergeResult {
  cart: CartLine[];
  added: number;
  totalQty: number;
  capped: boolean;
}

/** 同一 SKU 合并累加，数量上限为当前库存；不同规格/釉色各自成行。 */
export function mergeOnAdd(cart: CartLine[], skuCode: string, qty: number, stock: number): MergeResult {
  const existing = cart.find((l) => l.sku === skuCode);
  const current = existing ? existing.qty : 0;
  const desired = Math.max(1, Math.floor(qty));
  const room = Math.max(0, stock - current);
  const added = Math.min(desired, room);
  const totalQty = current + added;
  let next: CartLine[];
  if (added <= 0) {
    next = cart.map((l) => ({ ...l }));
  } else if (existing) {
    next = cart.map((l) => (l.sku === skuCode ? { sku: l.sku, qty: totalQty } : { ...l }));
  } else {
    next = [...cart.map((l) => ({ ...l })), { sku: skuCode, qty: added }];
  }
  return { cart: next, added, totalQty, capped: totalQty >= stock };
}

/**
 * 读取本地购物袋时的规范化：合并重复 SKU、丢弃未知/售罄/非法数量、
 * 把超过当前库存的件数压到库存上限。stockOf 返回 undefined 表示未知 SKU。
 */
export function normalizeCart(raw: unknown, stockOf: (skuCode: string) => number | undefined): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const merged = new Map<string, number>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const sku = (entry as { sku?: unknown }).sku;
    const qty = (entry as { qty?: unknown }).qty;
    if (typeof sku !== 'string' || typeof qty !== 'number' || !Number.isFinite(qty)) continue;
    const intQty = Math.floor(qty);
    if (intQty <= 0) continue;
    merged.set(sku, (merged.get(sku) ?? 0) + intQty);
  }
  const out: CartLine[] = [];
  for (const [sku, qty] of merged) {
    const stock = stockOf(sku);
    if (stock === undefined || stock <= 0) continue;
    out.push({ sku, qty: Math.min(qty, stock) });
  }
  return out;
}

export function totalPieces(cart: CartLine[]): number {
  return cart.reduce((sum, l) => sum + l.qty, 0);
}

export function enrichCart(catalog: Catalog, cart: CartLine[], inventory: InventoryMap): EnrichedCartLine[] {
  const out: EnrichedCartLine[] = [];
  for (const line of cart) {
    let found: { item: Catalog['items'][number]; sku: Catalog['items'][number]['skus'][number] } | null = null;
    for (const item of catalog.items) {
      const sku = item.skus.find((s) => s.code === line.sku);
      if (sku) { found = { item, sku }; break; }
    }
    if (!found) continue;
    const { item, sku } = found;
    const glaze = catalog.glazes.find((g) => g.code === sku.glazeCode)!;
    const spec = item.specs.find((s) => s.code === sku.specCode)!;
    const stock = effectiveStock(inventory, sku.code, sku.stock);
    out.push({
      sku: sku.code,
      qty: line.qty,
      stock,
      unitPriceCents: sku.priceCents,
      lineTotalCents: sku.priceCents * line.qty,
      itemCode: item.code,
      itemName: item.name,
      itemSlug: item.slug,
      category: item.category,
      glazeCode: glaze.code,
      glazeName: glaze.name,
      glazeHex: glaze.hex,
      glazeDeep: glaze.deep,
      specCode: spec.code,
      specName: spec.name,
      specShort: spec.short,
      lowStock: stock > 0 && stock <= 2,
      atLimit: line.qty >= stock,
    });
  }
  return out;
}

