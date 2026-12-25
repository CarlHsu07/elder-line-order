import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { ToastOptions } from '../../../shared/hooks/useToast';
import type { AppDatabase, MenuItem, OrderItem, Vendor } from '../../../shared/types/order';
import {
  CARTS_STORAGE_KEY,
  LAST_ORDERS_STORAGE_KEY,
  loadCarts,
  loadLastOrders,
  saveCarts,
  saveLastOrders,
} from '../../../shared/utils/storage';
import {
  cartReducer,
  reconcileCartsWithDatabase,
  reconcileOrderItemsWithVendor,
  type CartsState,
} from '../utils/cartReducer';

interface UseOrderCartsParams {
  activeVendor: Vendor;
  showToast: (text: string, type?: 'success' | 'error', options?: ToastOptions) => void;
  dismissToast: () => void;
}

export function useOrderCarts({
  activeVendor,
  showToast,
  dismissToast,
}: UseOrderCartsParams) {
  const [carts, dispatch] = useReducer(cartReducer, undefined, () => loadCarts());
  const [lastOrders, setLastOrders] = useState<CartsState>(() => loadLastOrders());
  const cartsRef = useRef<CartsState>(carts);
  const lastHydratedCartsRef = useRef<CartsState | null>(null);
  const lastHydratedLastOrdersRef = useRef<CartsState | null>(null);

  useEffect(() => {
    cartsRef.current = carts;
    if (lastHydratedCartsRef.current === carts) {
      lastHydratedCartsRef.current = null;
      return;
    }
    saveCarts(carts);
  }, [carts]);

  useEffect(() => {
    if (lastHydratedLastOrdersRef.current === lastOrders) {
      lastHydratedLastOrdersRef.current = null;
      return;
    }
    saveLastOrders(lastOrders);
  }, [lastOrders]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === CARTS_STORAGE_KEY) {
        const nextCarts = loadCarts();
        lastHydratedCartsRef.current = nextCarts;
        dispatch({ type: 'HYDRATE', carts: nextCarts });
      } else if (event.key === LAST_ORDERS_STORAGE_KEY) {
        const nextLastOrders = loadLastOrders();
        lastHydratedLastOrdersRef.current = nextLastOrders;
        setLastOrders(nextLastOrders);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const activeCart: OrderItem[] = useMemo(() => {
    return carts[activeVendor.id] ?? [];
  }, [carts, activeVendor.id]);

  const activeLastOrder: OrderItem[] = useMemo(() => {
    const raw = lastOrders[activeVendor.id] ?? [];
    if (raw.length === 0) return [];
    return reconcileOrderItemsWithVendor(raw, activeVendor);
  }, [lastOrders, activeVendor]);

  const addMenuItemToCart = useCallback(
    (menuItem: MenuItem) => {
      dispatch({ type: 'ADD_ITEM', vendorId: activeVendor.id, menuItem });
    },
    [activeVendor.id],
  );

  const adjustItemQuantity = useCallback(
    (menuItemId: string, delta: number) => {
      dispatch({ type: 'ADJUST_QTY', vendorId: activeVendor.id, menuItemId, delta });
    },
    [activeVendor.id],
  );

  const removeItemFromCart = useCallback(
    (menuItemId: string) => {
      const vendorId = activeVendor.id;
      const currentList = cartsRef.current[vendorId] ?? [];
      const removedIndex = currentList.findIndex((item) => item.menuItemId === menuItemId);
      if (removedIndex === -1) return;

      const removedItem = currentList[removedIndex];
      if (!removedItem) return;

      dispatch({ type: 'REMOVE_ITEM', vendorId, menuItemId });

      showToast(`已刪除「${removedItem.name}」`, 'success', {
        durationMs: 5000,
        actionLabel: '復原',
        onAction: () => {
          dispatch({ type: 'RESTORE_ITEM', vendorId, item: removedItem, index: removedIndex });
          dismissToast();
        },
      });
    },
    [activeVendor.id, dismissToast, showToast],
  );

  const toggleItemTag = useCallback(
    (menuItemId: string, tag: string) => {
      dispatch({ type: 'TOGGLE_TAG', vendorId: activeVendor.id, menuItemId, tag });
    },
    [activeVendor.id],
  );

  const clearActiveCart = useCallback(() => {
    dispatch({ type: 'CLEAR_VENDOR', vendorId: activeVendor.id });
    showToast(`已清空「${activeVendor.name}」的清單`, 'success');
  }, [activeVendor.id, activeVendor.name, showToast]);

  const recordLastOrder = useCallback(() => {
    const vendorId = activeVendor.id;
    const currentItems = cartsRef.current[vendorId] ?? [];
    if (currentItems.length === 0) return;

    const snapshot = currentItems.map((item) => ({
      ...item,
      selectedTags: [...item.selectedTags],
    }));

    setLastOrders((prev) => ({
      ...prev,
      [vendorId]: snapshot,
    }));
  }, [activeVendor.id]);

  const restoreLastOrder = useCallback(() => {
    if (activeLastOrder.length === 0) return;
    dispatch({
      type: 'LOAD_ITEMS',
      vendorId: activeVendor.id,
      items: activeLastOrder,
    });
    showToast(`已帶入上次訂購的 ${activeLastOrder.length} 項`, 'success');
  }, [activeLastOrder, activeVendor.id, showToast]);

  const loadVendorItems = useCallback(
    (vendor: Vendor, items: OrderItem[]): number => {
      const reconciled = reconcileOrderItemsWithVendor(items, vendor);
      if (reconciled.length === 0) {
        showToast(`「${vendor.name}」這筆紀錄的品項皆已從菜單中移除`, 'error');
        return 0;
      }

      dispatch({
        type: 'LOAD_ITEMS',
        vendorId: vendor.id,
        items: reconciled,
      });

      const skippedCount = items.length - reconciled.length;
      showToast(
        skippedCount > 0
          ? `已帶入「${vendor.name}」的 ${reconciled.length} 項（略過 ${skippedCount} 項已移除品項）`
          : `已帶入「${vendor.name}」的 ${reconciled.length} 項`,
        'success',
      );
      return reconciled.length;
    },
    [showToast],
  );

  const reconcileWithDatabase = useCallback((database: AppDatabase) => {
    dispatch({ type: 'RECONCILE_DB', database });
    setLastOrders((prev) => reconcileCartsWithDatabase(prev, database));
  }, []);

  const resetAllCarts = useCallback(() => {
    dispatch({ type: 'RESET_ALL' });
    setLastOrders({});
  }, []);

  return {
    carts,
    activeCart,
    activeLastOrder,
    addMenuItemToCart,
    adjustItemQuantity,
    removeItemFromCart,
    toggleItemTag,
    clearActiveCart,
    recordLastOrder,
    restoreLastOrder,
    loadVendorItems,
    reconcileWithDatabase,
    resetAllCarts,
  };
}
