import { describe, it, expect } from 'vitest';
import { enrichCart, mergeOnAdd, normalizeCart, totalPieces } from './cart';
import { effectiveStock, skuByCode } from './catalogView';
import type { CartLine, Catalog } from './types';
import type { InventoryMap } from './catalogView';
import catalogJson from '../data/catalog.json';

const CATALOG = catalogJson as unknown as Catalog;
const SKU_MAP = skuByCode(CATALOG);
const C01 = 'TH-C01-SW-01'; // 云脚杯 · 雪白 · 单件，190.00，种子库存 12
const C01B = 'TH-C01-SW-02'; // 云脚杯 · 雪白 · 大号，248.00，库存 6
const C02 = 'TH-C02-SW-01'; // 松风杯 · 雪白 · 单件，109.50，库存 9
const C02MG2 = 'TH-C02-MG-02'; // 松风杯 · 苔绿 · 大号，138.00，库存 2
const C03 = 'TH-C03-SW-01'; // 月白压手杯 · 雪白 · 单件，109.00，库存 10
const B02 = 'TH-B02-SW-01'; // 售罄

describe('cart.ts：mergeOnAdd 合并与限库存', () => {
  it('同一 SKU 合并累加', () => {
    expect(mergeOnAdd([], C01, 2, 12)).toEqual({ cart: [{ sku: C01, qty: 2 }], added: 2, totalQty: 2, capped: false });
    const second = mergeOnAdd([{ sku: C01, qty: 2 }], C01, 3, 12);
    expect(second).toEqual({ cart: [{ sku: C01, qty: 5 }], added: 3, totalQty: 5, capped: false });
  });

  it('不同 SKU / 规格 / 釉色各自成行，行序按首次加入', () => {
    let cart: CartLine[] = [];
    cart = mergeOnAdd(cart, C01, 1, 12).cart;
    cart = mergeOnAdd(cart, C01B, 2, 6).cart;
    cart = mergeOnAdd(cart, C02, 1, 9).cart;
    cart = mergeOnAdd(cart, C01, 2, 12).cart;
    expect(cart).toEqual([{ sku: C01, qty: 3 }, { sku: C01B, qty: 2 }, { sku: C02, qty: 1 }]);
    // 不修改入参数组/对象
    const original: CartLine[] = [{ sku: C01, qty: 1 }];
    const merged = mergeOnAdd(original, C01, 1, 12);
    expect(original).toEqual([{ sku: C01, qty: 1 }]);
    expect(merged.cart[0]).not.toBe(original[0]);
  });

  it('加入量超库存时截断并标记 capped', () => {
    const r = mergeOnAdd([], C02MG2, 99, 2);
    expect(r).toEqual({ cart: [{ sku: C02MG2, qty: 2 }], added: 2, totalQty: 2, capped: true });
    // 已满后再加：added 0，购物袋不变
    const r2 = mergeOnAdd(r.cart, C02MG2, 1, 2);
    expect(r2.added).toBe(0);
    expect(r2.capped).toBe(true);
    expect(r2.totalQty).toBe(2);
    expect(r2.cart).toEqual([{ sku: C02MG2, qty: 2 }]);
    // 部分加入：已有 1、库存 2，想加 5 → 只加 1
    const r3 = mergeOnAdd([{ sku: C02MG2, qty: 1 }], C02MG2, 5, 2);
    expect(r3).toEqual({ cart: [{ sku: C02MG2, qty: 2 }], added: 1, totalQty: 2, capped: true });
  });

  it('库存为 0 时不能加入；数量取整且至少 1', () => {
    expect(mergeOnAdd([{ sku: C01, qty: 2 }, { sku: C03, qty: 1 }], B02, 1, 0)).toEqual({ cart: [{ sku: C01, qty: 2 }, { sku: C03, qty: 1 }], added: 0, totalQty: 0, capped: true });
    expect(mergeOnAdd([], C01, 2.9, 12)).toMatchObject({ added: 2, totalQty: 2 });
    expect(mergeOnAdd([], C01, 0, 12)).toMatchObject({ added: 1, totalQty: 1 });
    expect(mergeOnAdd([], C01, -4, 12)).toMatchObject({ added: 1, totalQty: 1 });
  });

  it('totalPieces 为各行件数之和', () => {
    expect(totalPieces([])).toBe(0);
    expect(totalPieces([{ sku: C01, qty: 2 }, { sku: C03, qty: 1 }])).toBe(3);
  });
});

describe('cart.ts：normalizeCart 容忍脏数据并套用当前库存', () => {
  const inventory: InventoryMap = { [C01]: 3, [C03]: 2 };
  const stockOf = (code: string): number | undefined => {
    const sku = SKU_MAP.get(code);
    return sku ? effectiveStock(inventory, code, sku.stock) : undefined;
  };

  it('合并重复 SKU 后再截断；丢弃未知/售罄/非法', () => {
    const raw = [
      { sku: C01, qty: 2 },
      { sku: C01, qty: 2 }, // 合并为 4，被库存 3 截断
      { sku: C03, qty: 9 }, // 被库存 2 截断
      { sku: B02, qty: 1 }, // 售罄
      { sku: 'TH-UNKNOWN-99', qty: 1 }, // 未知
      { sku: C01, qty: -1 },
      null,
      'oops',
      { sku: C02, qty: 2.7 }, // 截断为整数 2
    ];
    expect(normalizeCart(raw, stockOf)).toEqual([{ sku: C01, qty: 3 }, { sku: C03, qty: 2 }, { sku: C02, qty: 2 }]);
  });

  it('非数组、坏值输入返回空袋', () => {
    for (const raw of [null, undefined, 'oops', 42, {}, []]) {
      expect(normalizeCart(raw, stockOf)).toEqual([]);
    }
    expect(normalizeCart([{ sku: 123, qty: 1 }, { sku: C01, qty: '2' }, { sku: C01, qty: NaN }, { sku: C01, qty: Infinity }], stockOf)).toEqual([]);
  });

  it('库存为 0 的 SKU 即便种子有库存也被移除', () => {
    const zeroStockOf = (code: string): number | undefined => (SKU_MAP.has(code) ? 0 : undefined);
    expect(normalizeCart([{ sku: C01, qty: 1 }], zeroStockOf)).toEqual([]);
  });
});

describe('cart.ts：enrichCart 行级展示数据', () => {
  it('补齐器物名、釉色、规格、单价、行小计与库存标记', () => {
    const lines = enrichCart(CATALOG, [{ sku: C01, qty: 2 }, { sku: C03, qty: 1 }], {});
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({
      sku: C01, qty: 2, stock: 12, unitPriceCents: 19000, lineTotalCents: 38000,
      itemCode: 'C01', itemName: '云脚杯', itemSlug: 'yun-jiao-cup', category: 'cup',
      glazeCode: 'SW', glazeName: '雪白', specCode: '01', specShort: '单件 85 ml',
      lowStock: false, atLimit: false,
    });
    expect(lines[1]).toMatchObject({
      sku: C03, qty: 1, stock: 10, unitPriceCents: 10900, lineTotalCents: 10900,
      itemCode: 'C03', itemName: '月白压手杯', glazeCode: 'SW', specCode: '01', specShort: '单件 90 ml',
    });
    expect(lines[0].glazeHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it('库存最多 2 件标 lowStock；行数量达到库存标 atLimit', () => {
    const low = enrichCart(CATALOG, [{ sku: C02MG2, qty: 2 }], {});
    expect(low[0]).toMatchObject({ stock: 2, lowStock: true, atLimit: true, unitPriceCents: 13800, lineTotalCents: 27600, specShort: '大号 150 ml', glazeName: '苔绿' });
    const notAtLimit = enrichCart(CATALOG, [{ sku: C02MG2, qty: 1 }], {});
    expect(notAtLimit[0]).toMatchObject({ stock: 2, lowStock: true, atLimit: false });
  });

  it('库存被本地订单扣减后按最新值展示（行金额仍按请求件数）', () => {
    const inv: InventoryMap = { [C01]: 1, [C03]: 0 };
    const lines = enrichCart(CATALOG, [{ sku: C01, qty: 3 }, { sku: C03, qty: 1 }], inv);
    expect(lines[0]).toMatchObject({ stock: 1, lowStock: true, atLimit: true, qty: 3, lineTotalCents: 57000 });
    expect(lines[1]).toMatchObject({ stock: 0, lowStock: false, atLimit: true, qty: 1 });
  });

  it('未知 SKU 被跳过，不产生残行', () => {
    expect(enrichCart(CATALOG, [{ sku: 'TH-GHOST-01', qty: 1 }, { sku: C01, qty: 1 }], {})).toHaveLength(1);
    expect(enrichCart(CATALOG, [], {})).toEqual([]);
  });
});
