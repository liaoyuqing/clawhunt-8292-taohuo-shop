import type { Page } from '@playwright/test';

export const KEY = {
  cart: 'taohuo.cart.v1',
  inventory: 'taohuo.inventory.v1',
  orders: 'taohuo.orders.v1',
  delivery: 'taohuo.delivery.v1',
} as const;

export interface CartSeed { sku: string; qty: number }
export interface DeliverySeed { method: 'express' | 'pickup'; pickupPointId: string }

/** 通过真实浏览器 localStorage 预置购物袋/配送偏好，然后由页面完整重载读取。 */
export async function seedShop(page: Page, options: { cart?: CartSeed[]; delivery?: DeliverySeed }) {
  await page.goto('/');
  await page.evaluate(({ cart, delivery }) => {
    window.localStorage.removeItem('taohuo.orders.v1');
    window.localStorage.removeItem('taohuo.inventory.v1');
    window.localStorage.removeItem('taohuo.cart.v1');
    if (cart && cart.length > 0) window.localStorage.setItem('taohuo.cart.v1', JSON.stringify(cart));
    window.localStorage.setItem('taohuo.delivery.v1', JSON.stringify(delivery ?? { method: 'express', pickupPointId: 'longyao' }));
  }, { cart: options.cart, delivery: options.delivery });
}

export async function readStored<T = unknown>(page: Page, key: string): Promise<T | null> {
  return page.evaluate((k) => {
    const raw = window.localStorage.getItem(k);
    if (raw === null) return null;
    try { return JSON.parse(raw) as T; } catch { return null; }
  }, key) as Promise<T | null>;
}

export async function visibleCardCodes(page: Page): Promise<(string | null)[]> {
  return page.locator('[data-testid="product-card"]').evaluateAll((els) => els.map((el) => el.getAttribute('data-item')));
}

export async function fillExpressForm(page: Page, recipient = '林小满', phone = '13800001234', address = '浙江省杭州市青岚镇龙窑路八号') {
  await page.locator('#field-recipient').fill(recipient);
  await page.locator('#field-phone').fill(phone);
  await page.locator('#field-address').fill(address);
}
