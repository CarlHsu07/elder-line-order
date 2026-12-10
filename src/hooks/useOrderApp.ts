import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_DATABASE } from '../data/defaultVendors';
import type { AppDatabase, MenuItem, OrderItem, Vendor } from '../types/order';
import { roundQuantity } from '../utils/messageFormatter';
import {
  cloneDefaultDatabase,
  loadActiveVendorId,
  loadCarts,
  loadDatabase,
  saveActiveVendorId,
  saveCarts,
  saveDatabase,
} from '../utils/storage';

export interface ToastState {
  id: number;
  text: string;
  type: 'success' | 'error';
}

function reconcileCartsWithDatabase(
  prevCarts: Record<string, OrderItem[]>,
  nextDb: AppDatabase,
): Record<string, OrderItem[]> {
  const vendorMap = new Map(nextDb.vendors.map((v) => [v.id, v]));
  const nextCarts: Record<string, OrderItem[]> = {};

  for (const [vendorId, items] of Object.entries(prevCarts)) {
    const vendor = vendorMap.get(vendorId);
    if (!vendor) continue;

    const menuMap = new Map(vendor.items.map((m) => [m.id, m]));
    const updatedItems: OrderItem[] = [];

    for (const cartItem of items) {
      const latestMenu = menuMap.get(cartItem.menuItemId);
      if (!latestMenu) continue;

      const validTagSet = new Set(latestMenu.quickTags ?? []);
      updatedItems.push({
        menuItemId: latestMenu.id,
        name: latestMenu.name,
        unit: latestMenu.defaultUnit,
        step: latestMenu.step,
        quantity: cartItem.quantity,
        selectedTags: cartItem.selectedTags.filter((tag) => validTagSet.has(tag)),
      });
    }

    if (updatedItems.length > 0) {
      nextCarts[vendorId] = updatedItems;
    }
  }

  return nextCarts;
}

export function useOrderApp() {
  const [database, setDatabase] = useState<AppDatabase>(() => loadDatabase());
  const [carts, setCarts] = useState<Record<string, OrderItem[]>>(() => loadCarts());
  const [activeVendorId, setActiveVendorId] = useState<string>(() => {
    const db = loadDatabase();
    const fallback = db.vendors[0]?.id ?? DEFAULT_DATABASE.vendors[0].id;
    const saved = loadActiveVendorId(fallback);
    return db.vendors.some((v) => v.id === saved) ? saved : fallback;
  });
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveDatabase(database);
  }, [database]);

  useEffect(() => {
    saveCarts(carts);
  }, [carts]);

  useEffect(() => {
    saveActiveVendorId(activeVendorId);
  }, [activeVendorId]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ id, text, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3200);
  }, []);

  const activeVendor: Vendor = useMemo(() => {
    return (
      database.vendors.find((v) => v.id === activeVendorId) ??
      database.vendors[0] ??
      DEFAULT_DATABASE.vendors[0]
    );
  }, [database.vendors, activeVendorId]);

  const activeCart: OrderItem[] = useMemo(() => {
    return carts[activeVendor.id] ?? [];
  }, [carts, activeVendor.id]);

  const addMenuItemToCart = useCallback(
    (menuItem: MenuItem) => {
      const vendorId = activeVendor.id;
      const step = menuItem.step > 0 ? menuItem.step : 1;

      setCarts((prev) => {
        const list = prev[vendorId] ?? [];
        const existingIndex = list.findIndex((item) => item.menuItemId === menuItem.id);

        if (existingIndex === -1) {
          const newItem: OrderItem = {
            menuItemId: menuItem.id,
            name: menuItem.name,
            unit: menuItem.defaultUnit,
            step,
            quantity: step,
            selectedTags: [],
          };
          return { ...prev, [vendorId]: [...list, newItem] };
        }

        const nextList = list.map((item, idx) =>
          idx === existingIndex
            ? {
                ...item,
                name: menuItem.name,
                unit: menuItem.defaultUnit,
                step,
                quantity: roundQuantity(item.quantity + step),
              }
            : item,
        );
        return { ...prev, [vendorId]: nextList };
      });
    },
    [activeVendor.id],
  );

  const adjustItemQuantity = useCallback(
    (menuItemId: string, delta: number) => {
      const vendorId = activeVendor.id;
      setCarts((prev) => {
        const list = prev[vendorId] ?? [];
        const nextList = list
          .map((item) =>
            item.menuItemId === menuItemId
              ? { ...item, quantity: roundQuantity(item.quantity + delta) }
              : item,
          )
          .filter((item) => item.quantity > 0);

        if (nextList.length === 0) {
          const rest = { ...prev };
          delete rest[vendorId];
          return rest;
        }
        return { ...prev, [vendorId]: nextList };
      });
    },
    [activeVendor.id],
  );

  const toggleItemTag = useCallback(
    (menuItemId: string, tag: string) => {
      const vendorId = activeVendor.id;
      setCarts((prev) => {
        const list = prev[vendorId] ?? [];
        const nextList = list.map((item) => {
          if (item.menuItemId !== menuItemId) return item;
          const exists = item.selectedTags.includes(tag);
          return {
            ...item,
            selectedTags: exists
              ? item.selectedTags.filter((t) => t !== tag)
              : [...item.selectedTags, tag],
          };
        });
        return { ...prev, [vendorId]: nextList };
      });
    },
    [activeVendor.id],
  );

  const clearActiveCart = useCallback(() => {
    const vendorId = activeVendor.id;
    setCarts((prev) => {
      if (!prev[vendorId]) return prev;
      const next = { ...prev };
      delete next[vendorId];
      return next;
    });
    showToast(`已清空「${activeVendor.name}」的清單`, 'success');
  }, [activeVendor.id, activeVendor.name, showToast]);

  const updateDatabase = useCallback(
    (nextDb: AppDatabase) => {
      setDatabase(nextDb);
      setCarts((prevCarts) => reconcileCartsWithDatabase(prevCarts, nextDb));
      setActiveVendorId((prevId) =>
        nextDb.vendors.some((v) => v.id === prevId) ? prevId : (nextDb.vendors[0]?.id ?? ''),
      );
    },
    [],
  );

  const resetToDefaultDatabase = useCallback(() => {
    const freshDb = cloneDefaultDatabase();
    setDatabase(freshDb);
    setCarts({});
    setActiveVendorId(freshDb.vendors[0]?.id ?? '');
    showToast('已還原為預設廠商與菜單', 'success');
  }, [showToast]);

  return {
    database,
    vendors: database.vendors,
    activeVendor,
    activeVendorId: activeVendor.id,
    setActiveVendorId,
    carts,
    activeCart,
    toast,
    showToast,
    addMenuItemToCart,
    adjustItemQuantity,
    toggleItemTag,
    clearActiveCart,
    updateDatabase,
    resetToDefaultDatabase,
  };
}
