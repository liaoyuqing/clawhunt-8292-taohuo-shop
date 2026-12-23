import { describe, it, expect } from 'vitest';
import { createShop, type CreateShopOptions, type PlaceOrderResult } from './shop';
import { createMemoryStorage, STORAGE_KEYS } from './storage';
import { emptyCheckoutForm, type CheckoutForm } from './checkout';
import type { Catalog, Order } from './types';
import type { InventoryMap } from './catalogView';
import catalogJson from '../data/catalog.json';

const CATALOG = catalogJson as unknown as Catalog;
const C01 = 'TH-C01-SW-01'; // 云脚杯 · 雪白 · 单件，190.00，库存 12
const C02 = 'TH-C02-SW-01'; // 松风杯 · 雪白 · 单件，109.50，库存 9
const C03 = 'TH-C03-SW-01'; // 月白压手杯 · 雪白 · 单件，109.00，库存 10
const B02 = 'TH-B02-SW-01'; // 霜降大碗 · 雪白 · 单件，售罄

const NOW = new Date(2026, 11, 23, 10, 22, 0);

function seededRandom(seed = 20261223): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const EXPRESS_FORM: CheckoutForm = {
  recipient: ' 林知夏 ',
  phone: ' 13800001234 ',
  address: ' 浙江省杭州市余杭区瓶窑镇窑火路 18 号 ',
  pickupPointId: '',
};
const PICKUP_FORM: CheckoutForm = {
  recipient: ' 周窑 ',
  phone: ' 13800001234 ',
  address: '',
  pickupPointId: 'songfeng',
};

function makeShop(storage = createMemoryStorage(), opts: CreateShopOptions = {}) {
  return createShop(CATALOG, storage, { now: () => NOW, random: seededRandom(), ...opts });
}
function expectOk(r: PlaceOrderResult) {
  if (r.status !== 'ok') throw new Error('期望 ok，实际 ' + JSON.stringify(r));
  return r;
}
function expectDuplicate(r: PlaceOrderResult) {
  if (r.status !== 'duplicate') throw new Error('期望 duplicate，实际 ' + JSON.stringify(r));
  return r;
}
function expectConflict(r: PlaceOrderResult) {
  if (r.status !== 'conflict') throw new Error('期望 conflict，实际 ' + JSON.stringify(r));
  return r;
}
function snapshot(storage: ReturnType<typeof createMemoryStorage>): Record<string, string> {
  return JSON.parse(JSON.stringify(storage.dump())) as Record<string, string>;
}
const ORDER_ID_RE = /^TF-20261223-[2-9A-HJ-NP-Z]{4}$/;

describe('shop.ts：购物袋动作（合并、限库存、售罄禁选）', () => {
  it('同 SKU 合并至库存上限；已达上限后再加返回 capped 且不改袋', () => {
    const storage = createMemoryStorage();
    const store = makeShop(storage);
    const first = store.addToCart(C01, 8);
    expect(first).toMatchObject({ ok: true, added: 8, totalQty: 8 });
    expect(first.cart).toEqual([{ sku: C01, qty: 8 }]);
    const second = store.addToCart(C01, 8);
    expect(second).toMatchObject({ ok: true, added: 4, totalQty: 12 });
    expect(second.reason).toBeUndefined();
    expect(second.message).toContain('上限');
    expect(second.message).toContain('12');
    const third = store.addToCart(C01, 1);
    expect(third).toMatchObject({ ok: false, reason: 'capped', added: 0, totalQty: 12 });
    expect(third.cart).toEqual([{ sku: C01, qty: 12 }]);
    expect(store.getState().cart).toEqual([{ sku: C01, qty: 12 }]);
    expect(store.getCartLines()[0]).toMatchObject({ qty: 12, stock: 12, atLimit: true });
    // 加入购物袋不扣库存
    expect(store.getStock(C01)).toBe(12);
    // 持久化了合并后的单行
    expect(JSON.parse(storage.dump()[STORAGE_KEYS.cart] as string)).toEqual([{ sku: C01, qty: 12 }]);
  });

  it('不同 SKU 分行；默认加 1 件；未知/售罄被拒绝', () => {
    const storage = createMemoryStorage();
    const store = makeShop(storage);
    expect(store.addToCart(C01, 2)).toMatchObject({ ok: true, added: 2, totalQty: 2 });
    expect(store.addToCart(C03, 1)).toMatchObject({ ok: true, added: 1, totalQty: 1 });
    expect(store.addToCart(C02)).toMatchObject({ ok: true, added: 1, totalQty: 1 });
    expect(store.getState().cart).toEqual([{ sku: C01, qty: 2 }, { sku: C03, qty: 1 }, { sku: C02, qty: 1 }]);

    const soldOut = store.addToCart(B02, 1);
    expect(soldOut).toMatchObject({ ok: false, reason: 'sold-out', added: 0, totalQty: 0 });
    expect(soldOut.message).toContain('售罄');
    const unknown = store.addToCart('TH-GHOST-01', 1);
    expect(unknown).toMatchObject({ ok: false, reason: 'unknown', added: 0, totalQty: 0 });
    // 失败动作不改动购物袋与持久化
    expect(store.getState().cart).toEqual([{ sku: C01, qty: 2 }, { sku: C03, qty: 1 }, { sku: C02, qty: 1 }]);
  });

  it('setQty：上限为当前库存、0 移除、未知/售罄不落行', () => {
    const store = makeShop();
    store.addToCart(C01, 2);
    expect(store.setQty(C01, 99)).toEqual({ qty: 12, cart: [{ sku: C01, qty: 12 }] });
    expect(store.setQty(C01, 3)).toEqual({ qty: 3, cart: [{ sku: C01, qty: 3 }] });
    expect(store.setQty(C03, 2)).toEqual({ qty: 2, cart: [{ sku: C01, qty: 3 }, { sku: C03, qty: 2 }] });
    // 减到 0 等价移除
    const removed = store.setQty(C03, 0);
    expect(removed.qty).toBe(0);
    expect(removed.cart).toEqual([{ sku: C01, qty: 3 }]);
    // 未知或售罄 SKU 不进入购物袋
    expect(store.setQty('TH-GHOST-01', 2).qty).toBe(0);
    expect(store.setQty(B02, 2).qty).toBe(0);
    expect(store.getState().cart.some((l) => l.sku === B02 || l.sku === 'TH-GHOST-01')).toBe(false);
    // 小数向下取整
    expect(store.setQty(C01, 2.9).qty).toBe(2);
  });

  it('removeLine / clearCart 并持久化', () => {
    const storage = createMemoryStorage();
    const store = makeShop(storage);
    store.addToCart(C01, 2);
    store.addToCart(C03, 1);
    expect(store.removeLine('TH-GHOST-01')).toEqual([{ sku: C01, qty: 2 }, { sku: C03, qty: 1 }]);
    expect(store.removeLine(C03)).toEqual([{ sku: C01, qty: 2 }]);
    expect(JSON.parse(storage.dump()[STORAGE_KEYS.cart] as string)).toEqual([{ sku: C01, qty: 2 }]);
    expect(store.clearCart()).toEqual([]);
    expect(storage.dump()[STORAGE_KEYS.cart]).toBeUndefined();
    expect(store.getState().cart).toEqual([]);
    expect(store.getCartLines()).toEqual([]);
  });

  it('getStock / getSeedStock：未知 SKU 为 0', () => {
    const store = makeShop();
    expect(store.getStock(C01)).toBe(12);
    expect(store.getSeedStock(C01)).toBe(12);
    expect(store.getStock(B02)).toBe(0);
    expect(store.getStock('TH-GHOST-01')).toBe(0);
    expect(store.getSeedStock('TH-GHOST-01')).toBe(0);
    expect(store.getSeedStock.length).toBe(1);
  });
});

describe('shop.ts：持久化读取、规范化与容错', () => {
  it('加载时合并重复、截断超库存、丢弃未知/售罄/负数；库存只认合法非负整数且不超过种子', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.cart]: JSON.stringify([
        { sku: C01, qty: 3 }, { sku: C01, qty: 3 }, { sku: C02, qty: 999 }, { sku: C03, qty: 2 },
        { sku: B02, qty: 1 }, { sku: 'TH-GHOST-01', qty: 2 }, { sku: C01, qty: -1 }, { sku: C01, qty: 'x' },
      ]),
      [STORAGE_KEYS.inventory]: JSON.stringify({ [C01]: 4, [C02]: 999, [C03]: -1, 'TH-GHOST-01': 5, [B02]: 1.5, [C01 + 'X']: 2 }),
      [STORAGE_KEYS.orders]: '{}',
      [STORAGE_KEYS.delivery]: JSON.stringify({ method: 'pickup', pickupPointId: 'songfeng' }),
    });
    const store = makeShop(storage);
    // C01: 合并 6 → 库存 4 截断；C02: 999 → 种子 9；C03: 库存 -1 无效 → 种子 10；B02/未知丢弃
    expect(store.getState().cart).toEqual([{ sku: C01, qty: 4 }, { sku: C02, qty: 9 }, { sku: C03, qty: 2 }]);
    expect(store.getState().inventory).toEqual({ [C01]: 4, [C02]: 9 });
    expect(store.getStock(C01)).toBe(4);
    expect(store.getStock(C02)).toBe(9);
    expect(store.getStock(C03)).toBe(10);
    expect(store.getStock(B02)).toBe(0);
    expect(store.getState().orders).toEqual([]);
    expect(store.getState().delivery).toEqual({ method: 'pickup', pickupPointId: 'songfeng' });
    // 规范化后的购物袋回写 localStorage；坏订单被丢弃
    expect(JSON.parse(storage.dump()[STORAGE_KEYS.cart] as string)).toEqual([{ sku: C01, qty: 4 }, { sku: C02, qty: 9 }, { sku: C03, qty: 2 }]);
    expect(storage.dump()[STORAGE_KEYS.orders]).toBe('{}');
  });

  it('坏 JSON、错误类型与越界的配送偏好都安全回退', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.cart]: 'not-json{{{', [STORAGE_KEYS.inventory]: '[]', [STORAGE_KEYS.orders]: 'null',
      [STORAGE_KEYS.delivery]: JSON.stringify({ method: 'teleport', pickupPointId: 'nowhere' }),
    });
    const store = makeShop(storage);
    expect(store.getState().cart).toEqual([]);
    expect(store.getState().inventory).toEqual({});
    expect(store.getState().orders).toEqual([]);
    expect(store.getState().delivery).toEqual({ method: 'express', pickupPointId: 'longyao' });
    expect(storage.dump()[STORAGE_KEYS.cart]).toBeUndefined();
    // 无任何存储时默认快递 + 第一家窑口
    expect(makeShop(createMemoryStorage()).getState().delivery).toEqual({ method: 'express', pickupPointId: 'longyao' });
  });

  it('购物袋、配送偏好跨会话保留（重新创建 store 读取同一存储）', () => {
    const storage = createMemoryStorage();
    const a = makeShop(storage);
    a.addToCart(C01, 2);
    a.setDeliveryMethod('pickup');
    a.setPickupPoint('songfeng');
    const b = makeShop(storage);
    expect(b.getState().cart).toEqual([{ sku: C01, qty: 2 }]);
    expect(b.getState().delivery).toEqual({ method: 'pickup', pickupPointId: 'songfeng' });
    expect(b.setPickupPoint('nowhere').pickupPointId).toBe('songfeng');
    expect(b.setDeliveryMethod('teleport' as 'express').method).toBe('express');
    // 清空后重新加载为空袋
    a.clearCart();
    expect(makeShop(storage).getState().cart).toEqual([]);
  });
});

describe('shop.ts：提交订单成功路径', () => {
  it('四件 9 折 + 快递：一次落盘、逐 SKU 扣库、清空购物袋、写入确认页所需订单', () => {
    const storage = createMemoryStorage();
    const store = makeShop(storage);
    store.addToCart(C02, 3);
    store.addToCart(C03, 1);
    expect(store.getState().cart).toEqual([{ sku: C02, qty: 3 }, { sku: C03, qty: 1 }]);

    const result = expectOk(store.placeOrder({ requestKey: 'req-success-1', lines: store.getState().cart, form: EXPRESS_FORM, method: 'express' }));
    const order: Order = result.order;
    expect(result.duplicate).toBe(false);
    expect(order.id).toMatch(ORDER_ID_RE);
    expect(order.requestKey).toBe('req-success-1');
    expect(order.createdAt).toBe(NOW.toISOString());
    expect(order.status).toBe('confirmed');
    expect(order.catalogVersion).toBe(CATALOG.meta.version);
    expect(order.lines.map((l) => [l.sku, l.itemName, l.glazeName, l.specShort, l.unitPriceCents, l.qty, l.lineTotalCents])).toEqual([
      [C02, '松风杯', '雪白', '单件 100 ml', 10950, 3, 32850],
      [C03, '月白压手杯', '雪白', '单件 90 ml', 10900, 1, 10900],
    ]);
    expect(order.pricing).toMatchObject({
      method: 'express', pieces: 4, subtotalCents: 43750, percentOff: 10, tierLabel: '满 3 件 9 折',
      discountCents: 4375, discountedMerchandiseCents: 39375, shippingCents: 1200, shippingLabel: '快递配送',
      totalCents: 40575, freeShippingGapCents: 525, thresholdCents: 39900,
      nextTier: { needPieces: 1, percentOff: 15, label: '满 5 件 85 折' },
    });
    expect(order.delivery).toEqual({
      method: 'express', recipient: '林知夏', phone: '13800001234', address: '浙江省杭州市余杭区瓶窑镇窑火路 18 号',
      pickupPointId: null, pickupPointName: null, pickupPointAddress: null, pickupPointHours: null,
    });

    // 成功后的状态：订单 1 条、库存扣减、车清空
    expect(store.getState().orders).toHaveLength(1);
    expect(store.getState().cart).toEqual([]);
    expect(store.getState().inventory).toEqual({ [C02]: 6, [C03]: 9 });
    expect(store.getStock(C02)).toBe(6);
    expect(store.getStock(C03)).toBe(9);
    expect(store.getStock(C01)).toBe(12);
    expect(store.getOrder(order.id)).toEqual(order);
    expect(store.getOrder('TF-20261223-ZZZZ')).toBeNull();
    expect(store.getCartLines()).toEqual([]);
    // 一次落盘到存储
    expect(JSON.parse(storage.dump()[STORAGE_KEYS.orders] as string)).toHaveLength(1);
    expect(JSON.parse(storage.dump()[STORAGE_KEYS.inventory] as string)).toEqual({ [C02]: 6, [C03]: 9 });
    expect(storage.dump()[STORAGE_KEYS.cart]).toBeUndefined();

    // 刷新/重开（新的 store 实例）后订单详情与库存仍在
    const refreshed = makeShop(storage);
    expect(refreshed.getState().orders).toHaveLength(1);
    expect(refreshed.getOrder(order.id)).toEqual(order);
    expect(refreshed.getState().cart).toEqual([]);
    expect(refreshed.getState().inventory).toEqual({ [C02]: 6, [C03]: 9 });
    expect(refreshed.getStock(C02)).toBe(6);

    // 第二单：新的 requestKey 可继续下单，订单号不冲突、库存继续累减
    refreshed.addToCart(C01, 2);
    const second = expectOk(refreshed.placeOrder({ requestKey: 'req-success-2', lines: refreshed.getState().cart, form: EXPRESS_FORM, method: 'express' }));
    expect(second.order.id).not.toBe(order.id);
    expect(second.order.id).toMatch(ORDER_ID_RE);
    expect(refreshed.getState().orders).toHaveLength(2);
    expect(refreshed.getState().inventory).toEqual({ [C02]: 6, [C03]: 9, [C01]: 10 });
    expect(refreshed.getState().cart).toEqual([]);
    expect(refreshed.getOrder(order.id)).toEqual(order);
    expect(refreshed.getOrder(second.order.id)).toEqual(second.order);
  });

  it('窑口自提：免运、无需地址、取货点快照写入订单，库存同样扣减', () => {
    const storage = createMemoryStorage();
    const store = makeShop(storage);
    store.addToCart(C02, 3);
    const result = expectOk(store.placeOrder({ requestKey: 'req-pickup-1', lines: [{ sku: C02, qty: 3 }], form: PICKUP_FORM, method: 'pickup' }));
    const order = result.order;
    const point = CATALOG.pickupPoints.find((p) => p.id === 'songfeng')!;
    expect(order.pricing).toMatchObject({
      method: 'pickup', pieces: 3, subtotalCents: 32850, percentOff: 10, tierLabel: '满 3 件 9 折',
      discountCents: 3285, discountedMerchandiseCents: 29565, shippingCents: 0, shippingLabel: '窑口自提 · 免运费',
      totalCents: 29565, freeShippingGapCents: 0, thresholdCents: 39900,
    });
    expect(order.delivery).toEqual({
      method: 'pickup', recipient: '周窑', phone: '13800001234', address: '',
      pickupPointId: 'songfeng', pickupPointName: point.name, pickupPointAddress: point.address, pickupPointHours: point.hours,
    });
    expect(order.delivery.pickupPointName).toContain('松风窑');
    expect(store.getState().inventory).toEqual({ [C02]: 6 });
    expect(store.getState().orders).toHaveLength(1);
    expect(store.getState().cart).toEqual([]);
    expect(storage.dump()[STORAGE_KEYS.cart]).toBeUndefined();
  });

  it('五件 85 折、折后小数四舍五入到分后免运（desk-check ¥547.50 → ¥465.38）', () => {
    const store = makeShop();
    store.addToCart(C02, 5);
    const result = expectOk(store.placeOrder({ requestKey: 'req-five-1', lines: store.getState().cart, form: EXPRESS_FORM, method: 'express' }));
    expect(result.order.pricing).toMatchObject({
      pieces: 5, subtotalCents: 54750, percentOff: 15, tierLabel: '满 5 件 85 折',
      discountCents: 8212, discountedMerchandiseCents: 46538, shippingCents: 0, totalCents: 46538,
      shippingLabel: '快递配送 · 免运费', freeShippingGapCents: 0, nextTier: null,
    });
    expect(store.getState().inventory).toEqual({ [C02]: 4 });
  });

  it('提交时防御性合并重复 SKU 行，并忽略 0/负数/非法数量行', () => {
    const store = makeShop();
    const result = expectOk(store.placeOrder({
      requestKey: 'req-merge-1',
      lines: [{ sku: C02, qty: 2 }, { sku: C02, qty: 1 }, { sku: C03, qty: 0 }, { sku: C03, qty: -3 }, { sku: 'TH-GHOST-01', qty: 0 }],
      form: EXPRESS_FORM,
      method: 'express',
    }));
    expect(result.order.lines).toHaveLength(1);
    expect(result.order.lines[0]).toMatchObject({ sku: C02, qty: 3, lineTotalCents: 32850 });
    expect(result.order.pricing.pieces).toBe(3);
    expect(store.getState().inventory).toEqual({ [C02]: 6 });
  });
});

describe('shop.ts：幂等（防双击/回车/回退二次成单）', () => {
  it('同一 requestKey 重复提交只扣一次库存、只写一单，并返回同一订单', () => {
    const storage = createMemoryStorage();
    const store = makeShop(storage);
    store.addToCart(C02, 3);
    const lines = store.getState().cart;
    const first = expectOk(store.placeOrder({ requestKey: 'req-idem-1', lines, form: EXPRESS_FORM, method: 'express' }));
    const afterFirst = snapshot(storage);

    const dup = expectDuplicate(store.placeOrder({ requestKey: 'req-idem-1', lines, form: EXPRESS_FORM, method: 'express' }));
    expect(dup.duplicate).toBe(true);
    expect(dup.order).toEqual(first.order);
    expect(store.getState().orders).toHaveLength(1);
    expect(store.getState().inventory).toEqual({ [C02]: 6 });
    expect(snapshot(storage)).toEqual(afterFirst);
    // 库存只扣一次（种子 9 − 3 = 6），不是 3
    expect(store.getStock(C02)).toBe(6);

    // 即使提交期间用户重新加购，旧 requestKey 再次提交仍返回原订单，且不触碰新购物袋与库存
    store.addToCart(C01, 1);
    const afterAdd = snapshot(storage);
    const late = expectDuplicate(store.placeOrder({ requestKey: 'req-idem-1', lines: [{ sku: C01, qty: 1 }], form: EXPRESS_FORM, method: 'express' }));
    expect(late.order.id).toBe(first.order.id);
    expect(store.getState().orders).toHaveLength(1);
    expect(store.getState().cart).toEqual([{ sku: C01, qty: 1 }]);
    expect(store.getState().inventory).toEqual({ [C02]: 6 });
    expect(snapshot(storage)).toEqual(afterAdd);
  });

  it('重复提交即便表单失效也先命中已有订单（不产生二次校验错误）；新 requestKey 才会成新单', () => {
    const store = makeShop();
    store.addToCart(C01, 1);
    const first = expectOk(store.placeOrder({ requestKey: 'req-key-A', lines: store.getState().cart, form: EXPRESS_FORM, method: 'express' }));
    const replay = expectDuplicate(store.placeOrder({ requestKey: 'req-key-A', lines: [{ sku: C01, qty: 1 }], form: emptyCheckoutForm(), method: 'pickup' }));
    expect(replay.order.id).toBe(first.order.id);
    expect(store.getState().orders).toHaveLength(1);
  });
});

describe('shop.ts：提交逐行复核库存，冲突整单不成立', () => {
  it('任一行不足/售罄/未知，整单不成立：不扣库、不写订单、不清空车；调整后同 requestKey 可成功', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.inventory]: JSON.stringify({ [C02]: 2 }),
      [STORAGE_KEYS.cart]: JSON.stringify([{ sku: C02, qty: 2 }, { sku: C01, qty: 2 }]),
    });
    const store = makeShop(storage);
    expect(store.getState().cart).toEqual([{ sku: C02, qty: 2 }, { sku: C01, qty: 2 }]);
    const before = snapshot(storage);
    const beforeState = JSON.parse(JSON.stringify(store.getState()));

    // 模拟提交行数量异常（超过库存 2）：整单被拦截，C01 也一件不扣
    const conflict = expectConflict(store.placeOrder({
      requestKey: 'req-atomic-1', lines: [{ sku: C02, qty: 3 }, { sku: C01, qty: 2 }], form: EXPRESS_FORM, method: 'express',
    }));
    expect(conflict.conflicts).toEqual([
      { sku: C02, itemName: '松风杯', glazeName: '雪白', specShort: '单件 100 ml', requested: 3, available: 2, reason: 'exceeds-stock' },
    ]);
    expect(snapshot(storage)).toEqual(before);
    expect(store.getState()).toEqual(beforeState);
    expect(store.getState().orders).toEqual([]);
    expect(store.getState().inventory).toEqual({ [C02]: 2 });
    expect(store.getStock(C01)).toBe(12);
    expect(storage.dump()[STORAGE_KEYS.orders]).toBeUndefined();

    // 售罄行与未知 SKU 也一并列进冲突；合法行 C01 仍不落库
    const soldOutAndUnknown = expectConflict(store.placeOrder({
      requestKey: 'req-atomic-2', lines: [{ sku: B02, qty: 1 }, { sku: C01, qty: 2 }, { sku: 'TH-GHOST-01', qty: 1 }], form: EXPRESS_FORM, method: 'express',
    }));
    expect(soldOutAndUnknown.conflicts.map((c) => [c.sku, c.reason, c.requested, c.available])).toEqual([
      [B02, 'sold-out', 1, 0],
      ['TH-GHOST-01', 'unknown-sku', 1, 0],
    ]);
    expect(soldOutAndUnknown.conflicts[1].itemName).toBe('TH-GHOST-01');
    expect(snapshot(storage)).toEqual(before);
    expect(store.getState().orders).toEqual([]);
    expect(store.getState().inventory).toEqual({ [C02]: 2 });
    expect(store.getState().cart).toEqual([{ sku: C02, qty: 2 }, { sku: C01, qty: 2 }]);

    // 调整购物袋到可用量后用原 requestKey 重试（此前未成功，故不是 duplicate）：成功且金额按 4 件 9 折、≥399 免运
    store.setQty(C02, 2);
    const retry = expectOk(store.placeOrder({ requestKey: 'req-atomic-1', lines: store.getState().cart, form: EXPRESS_FORM, method: 'express' }));
    expect(retry.duplicate).toBe(false);
    expect(retry.order.lines.map((l) => [l.sku, l.qty])).toEqual([[C02, 2], [C01, 2]]);
    expect(retry.order.pricing).toMatchObject({
      pieces: 4, subtotalCents: 59900, percentOff: 10, tierLabel: '满 3 件 9 折',
      discountCents: 5990, discountedMerchandiseCents: 53910, shippingCents: 0, totalCents: 53910,
      shippingLabel: '快递配送 · 免运费', freeShippingGapCents: 0,
    });
    expect(store.getState().orders).toHaveLength(1);
    expect(store.getState().inventory).toEqual({ [C02]: 0, [C01]: 10 });
    expect(store.getState().cart).toEqual([]);
    expect(storage.dump()[STORAGE_KEYS.cart]).toBeUndefined();
  });

  it('重复 SKU 行先合并再复核：6 + 7 超过库存 9 报 requested 13，而非两行各自放行', () => {
    const store = makeShop();
    const conflict = expectConflict(store.placeOrder({
      requestKey: 'req-merge-conflict', lines: [{ sku: C02, qty: 6 }, { sku: C02, qty: 7 }], form: EXPRESS_FORM, method: 'express',
    }));
    expect(conflict.conflicts).toHaveLength(1);
    expect(conflict.conflicts[0]).toMatchObject({ sku: C02, requested: 13, available: 9, reason: 'exceeds-stock' });
    expect(store.getState().orders).toEqual([]);
    expect(store.getState().inventory).toEqual({});
    expect(store.getStock(C02)).toBe(9);
  });

  it('同浏览器其它标签页已扣减库存时，提交使用最新落盘库存而不是旧内存快照', () => {
    const storage = createMemoryStorage({ [STORAGE_KEYS.cart]: JSON.stringify([{ sku: C01, qty: 10 }]) });
    const tabA = makeShop(storage);
    const tabB = makeShop(storage);
    expect(tabB.getState().cart).toEqual([{ sku: C01, qty: 10 }]);

    const first = expectOk(tabA.placeOrder({ requestKey: 'req-tab-A', lines: tabA.getState().cart, form: EXPRESS_FORM, method: 'express' }));
    expect(tabA.getState().inventory).toEqual({ [C01]: 2 });
    expect(tabA.getState().orders).toHaveLength(1);
    const afterA = snapshot(storage);

    // tabB 内存仍是旧车（10 件）与旧库存（12 件），但提交必须复核最新库存 2 件 → 冲突且不重复扣库
    expect(tabB.getStock(C01)).toBe(12);
    const staleConflict = expectConflict(tabB.placeOrder({ requestKey: 'req-tab-B', lines: tabB.getState().cart, form: EXPRESS_FORM, method: 'express' }));
    expect(staleConflict.conflicts).toHaveLength(1);
    expect(staleConflict.conflicts[0]).toMatchObject({ sku: C01, requested: 10, available: 2, reason: 'exceeds-stock' });
    expect(snapshot(storage)).toEqual(afterA);
    expect(JSON.parse(storage.dump()[STORAGE_KEYS.orders] as string)).toHaveLength(1);
    expect(JSON.parse(storage.dump()[STORAGE_KEYS.inventory] as string)).toEqual({ [C01]: 2 });

    // 同一 requestKey 在另一标签页重放也命中已有订单，不扣第二次库存
    const replay = expectDuplicate(tabB.placeOrder({ requestKey: 'req-tab-A', lines: [{ sku: C01, qty: 2 }], form: EXPRESS_FORM, method: 'express' }));
    expect(replay.order.id).toBe(first.order.id);
    expect(snapshot(storage)).toEqual(afterA);

    // 第三个会话（刷新后）读到的订单与库存是最新值，购物袋已空
    const refreshed = makeShop(storage);
    expect(refreshed.getState().orders).toHaveLength(1);
    expect(refreshed.getOrder(first.order.id)).toEqual(first.order);
    expect(refreshed.getState().inventory).toEqual({ [C01]: 2 });
  });
});

describe('shop.ts：表单校验与空车分支', () => {
  it('表单不合格时 status=invalid，返回字段错误且不写订单/库存/购物袋', () => {
    const storage = createMemoryStorage();
    const store = makeShop(storage);
    store.addToCart(C01, 1);
    const before = snapshot(storage);

    const empty = store.placeOrder({ requestKey: 'req-invalid-1', lines: store.getState().cart, form: emptyCheckoutForm(), method: 'express' });
    expect(empty.status).toBe('invalid');
    if (empty.status !== 'invalid') throw new Error('unreachable');
    expect(Object.keys(empty.errors).sort()).toEqual(['address', 'phone', 'recipient']);
    expect(snapshot(storage)).toEqual(before);
    expect(store.getState().orders).toEqual([]);
    expect(store.getState().inventory).toEqual({});

    const badPhone = store.placeOrder({ requestKey: 'req-invalid-2', lines: store.getState().cart, form: { ...EXPRESS_FORM, phone: '12345' }, method: 'express' });
    expect(badPhone.status).toBe('invalid');
    if (badPhone.status !== 'invalid') throw new Error('unreachable');
    expect(Object.keys(badPhone.errors)).toEqual(['phone']);

    const badPickup = store.placeOrder({ requestKey: 'req-invalid-3', lines: store.getState().cart, form: { ...PICKUP_FORM, pickupPointId: '' }, method: 'pickup' });
    expect(badPickup.status).toBe('invalid');
    if (badPickup.status !== 'invalid') throw new Error('unreachable');
    expect(Object.keys(badPickup.errors).sort()).toEqual(['pickupPointId']);
    expect(snapshot(storage)).toEqual(before);
    expect(store.getState().cart).toEqual([{ sku: C01, qty: 1 }]);
  });

  it('空提交行（表单合格）返回 empty，不产生空订单', () => {
    const storage = createMemoryStorage();
    const store = makeShop(storage);
    const result = store.placeOrder({ requestKey: 'req-empty-1', lines: [], form: EXPRESS_FORM, method: 'express' });
    expect(result).toEqual({ status: 'empty' });
    expect(store.getState().orders).toEqual([]);
    expect(storage.dump()[STORAGE_KEYS.orders]).toBeUndefined();
    expect(storage.dump()[STORAGE_KEYS.inventory]).toBeUndefined();
    expect(store.getState().cart).toEqual([]);
  });
});

describe('shop.ts：订阅通知', () => {
  it('addToCart/setQty/removeLine/clearCart 触发通知；取消订阅后不再触发', () => {
    const store = makeShop();
    let calls = 0;
    const unsub = store.subscribe(() => { calls += 1; });
    store.addToCart(C01, 1);
    expect(calls).toBe(1);
    store.setQty(C01, 2);
    expect(calls).toBe(2);
    store.removeLine(C01);
    expect(calls).toBe(3);
    store.clearCart();
    expect(calls).toBe(4);
    unsub();
    store.addToCart(C01, 1);
    expect(calls).toBe(4);
  });

  it('提交订单：成功触发 1 次；冲突、无效、重复不触发', () => {
    const store = makeShop();
    let calls = 0;
    store.subscribe(() => { calls += 1; });
    store.addToCart(C02, 3); // 1
    const before = calls;
    // 表单无效：不 emit
    const invalid = store.placeOrder({ requestKey: 'req-emit-bad', lines: store.getState().cart, form: emptyCheckoutForm(), method: 'express' });
    expect(invalid.status).toBe('invalid');
    expect(calls).toBe(before);
    // 冲突：不 emit
    const conflict = store.placeOrder({ requestKey: 'req-emit-conflict', lines: [{ sku: C02, qty: 99 }], form: EXPRESS_FORM, method: 'express' });
    expect(conflict.status).toBe('conflict');
    expect(calls).toBe(before);
    // 成功：emit 一次
    const ok = store.placeOrder({ requestKey: 'req-emit-ok', lines: store.getState().cart, form: EXPRESS_FORM, method: 'express' });
    expect(ok.status).toBe('ok');
    expect(calls).toBe(before + 1);
    // 重复：不再 emit
    const dup = store.placeOrder({ requestKey: 'req-emit-ok', lines: [{ sku: C02, qty: 3 }], form: EXPRESS_FORM, method: 'express' });
    expect(dup.status).toBe('duplicate');
    expect(calls).toBe(before + 1);
  });

  it('配送方式切换与取货点变更会 emit 并落盘', () => {
    const storage = createMemoryStorage();
    const store = makeShop(storage);
    let calls = 0;
    store.subscribe(() => { calls += 1; });
    expect(store.setDeliveryMethod('pickup')).toEqual({ method: 'pickup', pickupPointId: 'longyao' });
    expect(calls).toBe(1);
    expect(store.setPickupPoint('songfeng')).toEqual({ method: 'pickup', pickupPointId: 'songfeng' });
    expect(calls).toBe(2);
    const bad = store.setPickupPoint('nowhere');
    expect(bad).toEqual({ method: 'pickup', pickupPointId: 'songfeng' });
    expect(calls).toBe(2); // 无效取货点直接返回，不通知
    expect(JSON.parse(storage.dump()[STORAGE_KEYS.delivery] as string)).toEqual({ method: 'pickup', pickupPointId: 'songfeng' });
  });
});

// 帮助 TypeScript 确认库存键类型被使用
const _typecheck: InventoryMap = {};
void _typecheck;
