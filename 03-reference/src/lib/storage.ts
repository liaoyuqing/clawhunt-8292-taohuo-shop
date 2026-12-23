export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STORAGE_KEYS = {
  cart: 'taohuo.cart.v1',
  inventory: 'taohuo.inventory.v1',
  orders: 'taohuo.orders.v1',
  delivery: 'taohuo.delivery.v1',
} as const;

/** 浏览器 localStorage 适配；不可用（隐私模式/被禁用）时退回内存存储。 */
export function createBrowserStorage(): KeyValueStorage {
  try {
    const ls = window.localStorage;
    const probe = '__taohuo_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return {
      getItem: (key) => ls.getItem(key),
      setItem: (key, value) => ls.setItem(key, value),
      removeItem: (key) => ls.removeItem(key),
    };
  } catch {
    return createMemoryStorage();
  }
}

/** 测试与降级用内存存储；传入 initial 可预置历史数据。 */
export function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { dump(): Record<string, string> } {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    dump: () => Object.fromEntries(map.entries()),
  };
}

