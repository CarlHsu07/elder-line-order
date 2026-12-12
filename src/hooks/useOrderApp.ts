import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_DATABASE } from '../data/defaultVendors';
import type { AppDatabase, MenuItem, OrderItem, UiScale, Vendor } from '../types/order';
import { roundQuantity } from '../utils/messageFormatter';
import {
  cloneDefaultDatabase,
  loadActiveVendorId,
  loadAdminPin,
  loadCarts,
  loadDatabase,
  loadUiScale,
  saveActiveVendorId,
  saveAdminPin,
  saveCarts,
  saveDatabase,
  saveUiScale,
} from '../utils/storage';

export interface ToastState {
  id: number;
  text: string;
  type: 'success' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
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
  const [uiScale, setUiScale] = useState<UiScale>(() => loadUiScale());
  const [adminPin, setAdminPinState] = useState<string | null>(() => loadAdminPin());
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
    saveUiScale(uiScale);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.uiScale = uiScale;
    }
  }, [uiScale]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (text: string, type: 'success' | 'error' = 'success', options?: ToastOptions) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = Date.now();
      setToast({
        id,
        text,
        type,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, options?.durationMs ?? 3200);
    },
    [],
  );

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

  /**
   * 方案 A：按 [-] 最多減至該品項最小跳動單位 (step)，不直接歸零移除；
   * 若要刪除品項，統一由獨立「刪除」按鈕處理，防止手滑誤刪。
   */
  const adjustItemQuantity = useCallback(
    (menuItemId: string, delta: number) => {
      const vendorId = activeVendor.id;
      setCarts((prev) => {
        const list = prev[vendorId] ?? [];
        const nextList = list.map((item) => {
          if (item.menuItemId !== menuItemId) return item;
          const minQty = item.step > 0 ? item.step : 1;
          const rawNext = roundQuantity(item.quantity + delta);
          const clampedNext = rawNext < minQty ? minQty : rawNext;
          return { ...item, quantity: clampedNext };
        });
        return { ...prev, [vendorId]: nextList };
      });
    },
    [activeVendor.id],
  );

  const removeItemFromCart = useCallback(
    (menuItemId: string) => {
      const vendorId = activeVendor.id;
      const currentList = carts[vendorId] ?? [];
      const removedIndex = currentList.findIndex((item) => item.menuItemId === menuItemId);
      if (removedIndex === -1) return;

      const removedItem = currentList[removedIndex];

      setCarts((prev) => {
        const list = prev[vendorId] ?? [];
        const nextList = list.filter((item) => item.menuItemId !== menuItemId);
        if (nextList.length === 0) {
          const rest = { ...prev };
          delete rest[vendorId];
          return rest;
        }
        return { ...prev, [vendorId]: nextList };
      });

      showToast(`已刪除「${removedItem.name}」`, 'success', {
        durationMs: 5000,
        actionLabel: '復原',
        onAction: () => {
          setCarts((prev) => {
            const list = prev[vendorId] ?? [];
            if (list.some((item) => item.menuItemId === removedItem.menuItemId)) {
              return prev;
            }
            const nextList = [...list];
            const insertAt = Math.min(removedIndex, nextList.length);
            nextList.splice(insertAt, 0, removedItem);
            return { ...prev, [vendorId]: nextList };
          });
          dismissToast();
        },
      });
    },
    [activeVendor.id, carts, dismissToast, showToast],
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

  const updateDatabase = useCallback((nextDb: AppDatabase) => {
    setDatabase(nextDb);
    setCarts((prevCarts) => reconcileCartsWithDatabase(prevCarts, nextDb));
    setActiveVendorId((prevId) =>
      nextDb.vendors.some((v) => v.id === prevId) ? prevId : (nextDb.vendors[0]?.id ?? ''),
    );
  }, []);

  const resetToDefaultDatabase = useCallback(() => {
    const freshDb = cloneDefaultDatabase();
    setDatabase(freshDb);
    setCarts({});
    setActiveVendorId(freshDb.vendors[0]?.id ?? '');
    showToast('已還原為預設廠商與菜單', 'success');
  }, [showToast]);

  const updateAdminPin = useCallback((pin: string | null): boolean => {
    const ok = saveAdminPin(pin);
    if (ok) {
      setAdminPinState(pin);
    }
    return ok;
  }, []);

  return {
    database,
    vendors: database.vendors,
    activeVendor,
    activeVendorId: activeVendor.id,
    setActiveVendorId,
    carts,
    activeCart,
    uiScale,
    setUiScale,
    adminPin,
    updateAdminPin,
    toast,
    showToast,
    dismissToast,
    addMenuItemToCart,
    adjustItemQuantity,
    removeItemFromCart,
    toggleItemTag,
    clearActiveCart,
    updateDatabase,
    resetToDefaultDatabase,
  };
}
