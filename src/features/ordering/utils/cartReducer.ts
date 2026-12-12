import type { AppDatabase, MenuItem, OrderItem, Vendor } from '../../../shared/types/order';
import { roundQuantity } from './messageFormatter';

export type CartsState = Record<string, OrderItem[]>;

export type CartAction =
  | { type: 'ADD_ITEM'; vendorId: string; menuItem: MenuItem }
  | { type: 'ADJUST_QTY'; vendorId: string; menuItemId: string; delta: number }
  | { type: 'REMOVE_ITEM'; vendorId: string; menuItemId: string }
  | { type: 'RESTORE_ITEM'; vendorId: string; item: OrderItem; index: number }
  | { type: 'TOGGLE_TAG'; vendorId: string; menuItemId: string; tag: string }
  | { type: 'CLEAR_VENDOR'; vendorId: string }
  | { type: 'LOAD_ITEMS'; vendorId: string; items: OrderItem[] }
  | { type: 'RECONCILE_DB'; database: AppDatabase }
  | { type: 'HYDRATE'; carts: CartsState }
  | { type: 'RESET_ALL' };

export function reconcileOrderItemsWithVendor(
  items: OrderItem[],
  vendor: Vendor,
): OrderItem[] {
  const menuMap = new Map(vendor.items.map((m) => [m.id, m]));
  const updated: OrderItem[] = [];

  for (const item of items) {
    const latestMenu = menuMap.get(item.menuItemId);
    if (!latestMenu) continue;

    const validTagSet = new Set(latestMenu.quickTags ?? []);
    updated.push({
      menuItemId: latestMenu.id,
      name: latestMenu.name,
      unit: latestMenu.defaultUnit,
      step: latestMenu.step > 0 ? latestMenu.step : 1,
      quantity: item.quantity,
      selectedTags: item.selectedTags.filter((tag) => validTagSet.has(tag)),
    });
  }

  return updated;
}

export function reconcileCartsWithDatabase(
  prevCarts: CartsState,
  nextDb: AppDatabase,
): CartsState {
  const vendorMap = new Map(nextDb.vendors.map((v) => [v.id, v]));
  const nextCarts: CartsState = {};

  for (const [vendorId, items] of Object.entries(prevCarts)) {
    const vendor = vendorMap.get(vendorId);
    if (!vendor) continue;

    const updatedItems = reconcileOrderItemsWithVendor(items, vendor);
    if (updatedItems.length > 0) {
      nextCarts[vendorId] = updatedItems;
    }
  }

  return nextCarts;
}

export function cartReducer(state: CartsState, action: CartAction): CartsState {
  switch (action.type) {
    case 'ADD_ITEM': {
      const list = state[action.vendorId] ?? [];
      const step = action.menuItem.step > 0 ? action.menuItem.step : 1;
      const existingIndex = list.findIndex((item) => item.menuItemId === action.menuItem.id);

      if (existingIndex === -1) {
        const newItem: OrderItem = {
          menuItemId: action.menuItem.id,
          name: action.menuItem.name,
          unit: action.menuItem.defaultUnit,
          step,
          quantity: step,
          selectedTags: [],
        };
        return { ...state, [action.vendorId]: [...list, newItem] };
      }

      const nextList = list.map((item, idx) =>
        idx === existingIndex
          ? {
              ...item,
              name: action.menuItem.name,
              unit: action.menuItem.defaultUnit,
              step,
              quantity: roundQuantity(item.quantity + step),
            }
          : item,
      );
      return { ...state, [action.vendorId]: nextList };
    }

    case 'ADJUST_QTY': {
      const list = state[action.vendorId];
      if (!list) return state;

      // 方案 A：按 [-] 最多減至該品項最小跳動單位 (step)，不直接歸零移除
      const nextList = list.map((item) => {
        if (item.menuItemId !== action.menuItemId) return item;
        const minQty = item.step > 0 ? item.step : 1;
        const rawNext = roundQuantity(item.quantity + action.delta);
        const clampedNext = rawNext < minQty ? minQty : rawNext;
        return { ...item, quantity: clampedNext };
      });
      return { ...state, [action.vendorId]: nextList };
    }

    case 'REMOVE_ITEM': {
      const list = state[action.vendorId];
      if (!list) return state;

      const nextList = list.filter((item) => item.menuItemId !== action.menuItemId);
      if (nextList.length === 0) {
        const rest = { ...state };
        delete rest[action.vendorId];
        return rest;
      }
      return { ...state, [action.vendorId]: nextList };
    }

    case 'RESTORE_ITEM': {
      const list = state[action.vendorId] ?? [];
      if (list.some((item) => item.menuItemId === action.item.menuItemId)) {
        return state;
      }
      const nextList = [...list];
      const insertAt = Math.max(0, Math.min(action.index, nextList.length));
      nextList.splice(insertAt, 0, action.item);
      return { ...state, [action.vendorId]: nextList };
    }

    case 'TOGGLE_TAG': {
      const list = state[action.vendorId];
      if (!list) return state;

      const nextList = list.map((item) => {
        if (item.menuItemId !== action.menuItemId) return item;
        const exists = item.selectedTags.includes(action.tag);
        return {
          ...item,
          selectedTags: exists
            ? item.selectedTags.filter((t) => t !== action.tag)
            : [...item.selectedTags, action.tag],
        };
      });
      return { ...state, [action.vendorId]: nextList };
    }

    case 'CLEAR_VENDOR': {
      if (!state[action.vendorId]) return state;
      const rest = { ...state };
      delete rest[action.vendorId];
      return rest;
    }

    case 'LOAD_ITEMS': {
      if (action.items.length === 0) return state;
      return {
        ...state,
        [action.vendorId]: action.items.map((item) => ({
          ...item,
          selectedTags: [...item.selectedTags],
        })),
      };
    }

    case 'RECONCILE_DB': {
      return reconcileCartsWithDatabase(state, action.database);
    }

    case 'HYDRATE': {
      return action.carts;
    }

    case 'RESET_ALL': {
      return {};
    }
  }
}
