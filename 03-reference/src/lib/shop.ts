import type {
  CartLine, Catalog, DeliveryInfo, DeliveryMethod, EnrichedCartLine, Glaze,
  Item, Order, OrderLine, PricingBreakdown, Sku, StockConflict, Spec,
} from './types';
import { computePricing } from './pricing';
import { validateCheckout, type CheckoutForm, type FieldErrors } from './checkout';
import { mergeOnAdd, normalizeCart, enrichCart } from './cart';
import { effectiveStock, skuByCode, type InventoryMap } from './catalogView';
import { makeOrderId } from './ids';
import { STORAGE_KEYS, type KeyValueStorage } from './storage';

export interface DeliveryPreference {
  method: DeliveryMethod;
  pickupPointId: string;
}

export interface ShopState {
  /** 仅记录被本地订单扣减过的 SKU：skuCode -> 剩余库存（绝对值）。 */
  inventory: InventoryMap;
  cart: CartLine[];
  orders: Order[];
  delivery: DeliveryPreference;
}

export interface AddToCartResult {
  ok: boolean;
  reason?: 'sold-out' | 'unknown' | 'capped';
  added: number;
  totalQty: number;
  cart: CartLine[];
  message: string;
}

export interface PlaceOrderInput {
  requestKey: string;
  lines: CartLine[];
  form: CheckoutForm;
  method: DeliveryMethod;
}

export type PlaceOrderResult =
  | { status: 'ok'; order: Order; duplicate: false }
  | { status: 'duplicate'; order: Order; duplicate: true }
  | { status: 'conflict'; conflicts: StockConflict[] }
  | { status: 'invalid'; errors: FieldErrors }
  | { status: 'empty' };

export interface ShopStore {
  readonly catalog: Catalog;
  getState(): ShopState;
  subscribe(listener: () => void): () => void;
  getStock(skuCode: string): number;
  getSeedStock(skuCode: string): number;
  getCartLines(): EnrichedCartLine[];
  addToCart(skuCode: string, qty?: number): AddToCartResult;
  setQty(skuCode: string, qty: number): { qty: number; cart: CartLine[] };
  removeLine(skuCode: string): CartLine[];
  clearCart(): CartLine[];
  setDeliveryMethod(method: DeliveryMethod): DeliveryPreference;
  setPickupPoint(pickupPointId: string): DeliveryPreference;
  placeOrder(input: PlaceOrderInput): PlaceOrderResult;
  getOrder(id: string): Order | null;
}

export interface CreateShopOptions {
  now?: () => Date;
  random?: () => number;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function parseJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function createShop(catalog: Catalog, storage: KeyValueStorage, options: CreateShopOptions = {}): ShopStore {
  const now = options.now ?? (() => new Date());
  const random = options.random ?? Math.random;
  const skuMap = skuByCode(catalog);
  const itemMap = new Map<string, Item>(catalog.items.map((i) => [i.code, i]));
  const glazeMap = new Map<string, Glaze>(catalog.glazes.map((g) => [g.code, g]));
  const specMap = new Map<string, Spec>();
  for (const item of catalog.items) for (const spec of item.specs) specMap.set(item.code + '-' + spec.code, spec);
  const seedStock = (skuCode: string): number => skuMap.get(skuCode)?.stock ?? 0;

  function loadInventory(): InventoryMap {
    const raw = parseJson(storage.getItem(STORAGE_KEYS.inventory));
    const out: InventoryMap = {};
    if (!isRecord(raw)) return out;
    for (const [code, value] of Object.entries(raw)) {
      const sku = skuMap.get(code);
      if (!sku) continue;
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) continue;
      // 本地库存只允许被扣减，不允许超过种子库存。
      out[code] = Math.min(value, sku.stock);
    }
    return out;
  }

  function loadOrders(): Order[] {
    const raw = parseJson(storage.getItem(STORAGE_KEYS.orders));
    if (!Array.isArray(raw)) return [];
    return raw.filter((o): o is Order => {
      if (!isRecord(o)) return false;
      return (
        typeof o.id === 'string' && typeof o.requestKey === 'string' && typeof o.createdAt === 'string' &&
        Array.isArray(o.lines) && isRecord(o.pricing) && isRecord(o.delivery)
      );
    });
  }

  function loadDelivery(): DeliveryPreference {
    const fallback: DeliveryPreference = { method: 'express', pickupPointId: catalog.pickupPoints[0]?.id ?? '' };
    const raw = parseJson(storage.getItem(STORAGE_KEYS.delivery));
    if (!isRecord(raw)) return fallback;
    const method: DeliveryMethod = raw.method === 'pickup' ? 'pickup' : 'express';
    const pointId = typeof raw.pickupPointId === 'string' && catalog.pickupPoints.some((p) => p.id === raw.pickupPointId)
      ? raw.pickupPointId : fallback.pickupPointId;
    return { method, pickupPointId: pointId };
  }

  function loadCart(inventory: InventoryMap): CartLine[] {
    const raw = parseJson(storage.getItem(STORAGE_KEYS.cart));
    return normalizeCart(raw, (code) => {
      const sku = skuMap.get(code);
      return sku ? effectiveStock(inventory, code, sku.stock) : undefined;
    });
  }

  function freshStock(inventory: InventoryMap, sku: Sku): number {
    return effectiveStock(inventory, sku.code, sku.stock);
  }

  function describeSku(skuCode: string): { itemName: string; glazeName: string; specShort: string } {
    const sku = skuMap.get(skuCode);
    if (!sku) return { itemName: skuCode, glazeName: '', specShort: '' };
    return {
      itemName: itemMap.get(sku.itemCode)?.name ?? sku.itemCode,
      glazeName: glazeMap.get(sku.glazeCode)?.name ?? sku.glazeCode,
      specShort: specMap.get(sku.itemCode + '-' + sku.specCode)?.short ?? sku.specCode,
    };
  }

  const initialInventory = loadInventory();
  let state: ShopState = {
    inventory: initialInventory,
    cart: loadCart(initialInventory),
    orders: loadOrders(),
    delivery: loadDelivery(),
  };
  // 持久化一份规范化后的购物袋（例如剔除已售罄行、压回库存上限）。
  if (state.cart.length) storage.setItem(STORAGE_KEYS.cart, JSON.stringify(state.cart));
  else storage.removeItem(STORAGE_KEYS.cart);

  const listeners = new Set<() => void>();
  const emit = () => { listeners.forEach((fn) => fn()); };

  function persistCart(cart: CartLine[]) {
    if (cart.length) storage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    else storage.removeItem(STORAGE_KEYS.cart);
  }

  function persistDelivery(delivery: DeliveryPreference) {
    storage.setItem(STORAGE_KEYS.delivery, JSON.stringify(delivery));
  }

  function updateCart(cart: CartLine[]): CartLine[] {
    state = { ...state, cart };
    persistCart(cart);
    emit();
    return cart;
  }

  const store: ShopStore = {
    catalog,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    getSeedStock: seedStock,
    getStock(skuCode) {
      const sku = skuMap.get(skuCode);
      if (!sku) return 0;
      return effectiveStock(state.inventory, skuCode, sku.stock);
    },
    getCartLines: () => enrichCart(catalog, state.cart, state.inventory),

    addToCart(skuCode, qty = 1) {
      const sku = skuMap.get(skuCode);
      if (!sku) return { ok: false, reason: 'unknown', added: 0, totalQty: 0, cart: state.cart, message: '未找到该器物组合' };
      const stock = effectiveStock(state.inventory, skuCode, sku.stock);
      const wanted = Math.max(1, Math.floor(Number(qty) || 1));
      if (stock <= 0) {
        return { ok: false, reason: 'sold-out', added: 0, totalQty: 0, cart: state.cart, message: '此组合已售罄，暂时无法加入购物袋' };
      }
      const res = mergeOnAdd(state.cart, skuCode, wanted, stock);
      if (res.added <= 0) {
        return {
          ok: false, reason: 'capped', added: 0, totalQty: res.totalQty, cart: state.cart,
          message: '已达库存上限，购物袋已有 ' + res.totalQty + ' 件',
        };
      }
      const cart = updateCart(res.cart);
      const message = res.capped
        ? '已加入 ' + res.added + ' 件，已达库存上限（共 ' + res.totalQty + ' 件）'
        : '已加入购物袋，现有 ' + res.totalQty + ' 件';
      return { ok: true, added: res.added, totalQty: res.totalQty, cart, message };
    },

    setQty(skuCode, qty) {
      if (!skuMap.has(skuCode)) return { qty: 0, cart: state.cart };
      const stock = effectiveStock(state.inventory, skuCode, seedStock(skuCode));
      const nextQty = Math.min(Math.max(0, Math.floor(Number(qty) || 0)), stock);
      let cart: CartLine[];
      if (nextQty <= 0 || stock <= 0) cart = state.cart.filter((l) => l.sku !== skuCode);
      else if (state.cart.some((l) => l.sku === skuCode)) cart = state.cart.map((l) => (l.sku === skuCode ? { sku: skuCode, qty: nextQty } : l));
      else cart = [...state.cart, { sku: skuCode, qty: nextQty }];
      const saved = updateCart(cart);
      return { qty: nextQty, cart: saved };
    },

    removeLine(skuCode) {
      return updateCart(state.cart.filter((l) => l.sku !== skuCode));
    },

    clearCart() {
      return updateCart([]);
    },

    setDeliveryMethod(method) {
      const delivery: DeliveryPreference = { ...state.delivery, method: method === 'pickup' ? 'pickup' : 'express' };
      state = { ...state, delivery };
      persistDelivery(delivery);
      emit();
      return delivery;
    },

    setPickupPoint(pickupPointId) {
      if (!catalog.pickupPoints.some((p) => p.id === pickupPointId)) return state.delivery;
      const delivery: DeliveryPreference = { ...state.delivery, pickupPointId };
      state = { ...state, delivery };
      persistDelivery(delivery);
      emit();
      return delivery;
    },

    getOrder(id) {
      return state.orders.find((o) => o.id === id) ?? null;
    },

    placeOrder(input) {
      const { requestKey, form, method } = input;
      // 1) 防御性合并提交行（不 clamp 到库存，超限必须报冲突而不是悄悄改量）。
      const merged = new Map<string, number>();
      for (const line of input.lines ?? []) {
        if (!line || typeof line.sku !== 'string') continue;
        const qty = Math.floor(Number(line.qty));
        if (!Number.isFinite(qty) || qty <= 0) continue;
        merged.set(line.sku, (merged.get(line.sku) ?? 0) + qty);
      }
      // 2) 提交时重新读取最新的本地订单与库存（同浏览器其它标签页可能已扣减）。
      const freshInventory = loadInventory();
      const freshOrders = loadOrders();
      const existing = freshOrders.find((o) => o.requestKey === requestKey);
      if (existing) return { status: 'duplicate', order: existing, duplicate: true };
      const errors = validateCheckout(method, form, catalog);
      if (Object.keys(errors).length > 0) return { status: 'invalid', errors };
      if (merged.size === 0) return { status: 'empty' };
      // 3) 逐行复核库存：任一行不足或未知，整单不成立、不扣库、不写订单。
      const conflicts: StockConflict[] = [];
      const orderLines: OrderLine[] = [];
      const decrements: { sku: string; remaining: number }[] = [];
      for (const [skuCode, qty] of merged) {
        const sku = skuMap.get(skuCode);
        if (!sku) {
          conflicts.push({ sku: skuCode, ...describeSku(skuCode), requested: qty, available: 0, reason: 'unknown-sku' });
          continue;
        }
        const available = freshStock(freshInventory, sku);
        if (qty > available) {
          conflicts.push({
            sku: skuCode, ...describeSku(skuCode), requested: qty, available,
            reason: available <= 0 ? 'sold-out' : 'exceeds-stock',
          });
          continue;
        }
        const item = itemMap.get(sku.itemCode)!;
        const glaze = glazeMap.get(sku.glazeCode)!;
        const spec = specMap.get(sku.itemCode + '-' + sku.specCode)!;
        orderLines.push({
          sku: sku.code, itemCode: item.code, itemName: item.name, itemSlug: item.slug, category: item.category,
          glazeCode: glaze.code, glazeName: glaze.name, specCode: spec.code, specName: spec.name, specShort: spec.short,
          unitPriceCents: sku.priceCents, qty, lineTotalCents: sku.priceCents * qty,
        });
        decrements.push({ sku: sku.code, remaining: available - qty });
      }
      if (conflicts.length > 0) return { status: 'conflict', conflicts };
      // 4) 计算金额与配送信息。
      const pieces = orderLines.reduce((sum, l) => sum + l.qty, 0);
      const subtotal = orderLines.reduce((sum, l) => sum + l.lineTotalCents, 0);
      const pricing: PricingBreakdown = computePricing(subtotal, pieces, method, catalog.rules);
      const point = method === 'pickup' ? catalog.pickupPoints.find((p) => p.id === form.pickupPointId) ?? null : null;
      const delivery: DeliveryInfo = {
        method,
        recipient: form.recipient.trim(),
        phone: form.phone.trim(),
        address: method === 'express' ? form.address.trim() : '',
        pickupPointId: point ? point.id : null,
        pickupPointName: point ? point.name : null,
        pickupPointAddress: point ? point.address : null,
        pickupPointHours: point ? point.hours : null,
      };
      const createdAt = now();
      const order: Order = {
        id: makeOrderId(createdAt, freshOrders.map((o) => o.id), random),
        requestKey,
        createdAt: createdAt.toISOString(),
        status: 'confirmed',
        catalogVersion: catalog.meta.version,
        lines: orderLines,
        pricing,
        delivery,
      };
      // 5) 成功后一次性落盘：库存扣减、订单追加、购物袋清空。
      const nextInventory: InventoryMap = { ...freshInventory };
      for (const d of decrements) nextInventory[d.sku] = d.remaining;
      const nextOrders = [...freshOrders, order];
      storage.setItem(STORAGE_KEYS.inventory, JSON.stringify(nextInventory));
      storage.setItem(STORAGE_KEYS.orders, JSON.stringify(nextOrders));
      storage.removeItem(STORAGE_KEYS.cart);
      state = { ...state, inventory: nextInventory, orders: nextOrders, cart: [] };
      emit();
      return { status: 'ok', order, duplicate: false };
    },
  };
  return store;
}

