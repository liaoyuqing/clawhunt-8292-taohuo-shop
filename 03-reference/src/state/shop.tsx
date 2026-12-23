import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import catalogJson from '../data/catalog.json';
import type { Catalog } from '../lib/types';
import { createBrowserStorage } from '../lib/storage';
import { createShop, type ShopState, type ShopStore } from '../lib/shop';

export const APP_CATALOG = catalogJson as unknown as Catalog;

interface ShopContextValue {
  store: ShopStore;
  state: ShopState;
}

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children, catalog = APP_CATALOG }: { children: ReactNode; catalog?: Catalog }) {
  const [store] = useState<ShopStore>(() => createShop(catalog, createBrowserStorage()));
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  return <ShopContext.Provider value={{ store, state }}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const value = useContext(ShopContext);
  if (!value) throw new Error('useShop 必须在 ShopProvider 内使用');
  return value;
}

