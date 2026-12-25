import { DEFAULT_DATABASE } from '../data/defaultVendors';
import {
  parseAndValidateDatabaseJson,
  parseOrderHistory,
  parseOrderItemsMap,
  validateDatabase,
} from '../schemas/databaseSchema';
import type { AppDatabase, OrderItem, OrderRecord, UiScale } from '../types/order';

export const DATABASE_STORAGE_KEY = 'elder_line_order_db_v1';
export const CARTS_STORAGE_KEY = 'elder_line_order_carts_v1';
export const LAST_ORDERS_STORAGE_KEY = 'elder_line_order_last_orders_v1';
export const ORDER_HISTORY_STORAGE_KEY = 'elder_line_order_history_v1';
export const ACTIVE_VENDOR_STORAGE_KEY = 'elder_line_order_active_vendor_v1';
export const UI_SCALE_STORAGE_KEY = 'elder_line_order_ui_scale_v1';
export const ADMIN_PIN_STORAGE_KEY = 'elder_line_order_admin_pin_v1';

export const MAX_ORDER_HISTORY = 30;

export type { ValidationResult } from '../schemas/databaseSchema';
export { parseAndValidateDatabaseJson, validateDatabase };

export function exportDatabaseToJson(database: AppDatabase): string {
  return JSON.stringify(database, null, 2);
}

export function cloneDefaultDatabase(): AppDatabase {
  return JSON.parse(JSON.stringify(DEFAULT_DATABASE)) as AppDatabase;
}

export function loadDatabase(storage: Storage | undefined = getSafeStorage()): AppDatabase {
  if (!storage) {
    return cloneDefaultDatabase();
  }

  try {
    const rawText = storage.getItem(DATABASE_STORAGE_KEY);
    if (!rawText) {
      return cloneDefaultDatabase();
    }
    const result = parseAndValidateDatabaseJson(rawText);
    return result.ok ? result.data : cloneDefaultDatabase();
  } catch {
    return cloneDefaultDatabase();
  }
}

export function saveDatabase(
  database: AppDatabase,
  storage: Storage | undefined = getSafeStorage(),
): boolean {
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(DATABASE_STORAGE_KEY, JSON.stringify(database));
    return true;
  } catch {
    return false;
  }
}

function loadOrderMapByKey(
  key: string,
  storage: Storage | undefined = getSafeStorage(),
): Record<string, OrderItem[]> {
  if (!storage) {
    return {};
  }
  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    return parseOrderItemsMap(parsed);
  } catch {
    return {};
  }
}

function saveOrderMapByKey(
  key: string,
  map: Record<string, OrderItem[]>,
  storage: Storage | undefined = getSafeStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(map));
  } catch {
    // 忽略儲存空間配額限制
  }
}

export function loadCarts(
  storage: Storage | undefined = getSafeStorage(),
): Record<string, OrderItem[]> {
  return loadOrderMapByKey(CARTS_STORAGE_KEY, storage);
}

export function saveCarts(
  carts: Record<string, OrderItem[]>,
  storage: Storage | undefined = getSafeStorage(),
): void {
  saveOrderMapByKey(CARTS_STORAGE_KEY, carts, storage);
}

export function loadLastOrders(
  storage: Storage | undefined = getSafeStorage(),
): Record<string, OrderItem[]> {
  return loadOrderMapByKey(LAST_ORDERS_STORAGE_KEY, storage);
}

export function saveLastOrders(
  lastOrders: Record<string, OrderItem[]>,
  storage: Storage | undefined = getSafeStorage(),
): void {
  saveOrderMapByKey(LAST_ORDERS_STORAGE_KEY, lastOrders, storage);
}

export function loadOrderHistory(
  storage: Storage | undefined = getSafeStorage(),
): OrderRecord[] {
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(ORDER_HISTORY_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    return parseOrderHistory(parsed).slice(0, MAX_ORDER_HISTORY);
  } catch {
    return [];
  }
}

export function saveOrderHistory(
  records: OrderRecord[],
  storage: Storage | undefined = getSafeStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(
      ORDER_HISTORY_STORAGE_KEY,
      JSON.stringify(records.slice(0, MAX_ORDER_HISTORY)),
    );
  } catch {
    // 忽略儲存空間配額限制
  }
}

export function loadActiveVendorId(
  fallbackVendorId: string,
  storage: Storage | undefined = getSafeStorage(),
): string {
  if (!storage) return fallbackVendorId;
  try {
    return storage.getItem(ACTIVE_VENDOR_STORAGE_KEY) || fallbackVendorId;
  } catch {
    return fallbackVendorId;
  }
}

export function saveActiveVendorId(
  vendorId: string,
  storage: Storage | undefined = getSafeStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(ACTIVE_VENDOR_STORAGE_KEY, vendorId);
  } catch {
    // 忽略儲存空間配額限制
  }
}

export function loadUiScale(
  storage: Storage | undefined = getSafeStorage(),
): UiScale {
  if (!storage) return 'md';
  try {
    const val = storage.getItem(UI_SCALE_STORAGE_KEY);
    if (val === 'sm' || val === 'md' || val === 'lg') {
      return val;
    }
    return 'md';
  } catch {
    return 'md';
  }
}

export function saveUiScale(
  scale: UiScale,
  storage: Storage | undefined = getSafeStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(UI_SCALE_STORAGE_KEY, scale);
  } catch {
    // 忽略儲存空間配額限制
  }
}

export function isValidAdminPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export function loadAdminPin(
  storage: Storage | undefined = getSafeStorage(),
): string | null {
  if (!storage) return null;
  try {
    const val = storage.getItem(ADMIN_PIN_STORAGE_KEY);
    return val && isValidAdminPin(val) ? val : null;
  } catch {
    return null;
  }
}

export function saveAdminPin(
  pin: string | null,
  storage: Storage | undefined = getSafeStorage(),
): boolean {
  if (!storage) return false;
  try {
    if (pin === null) {
      storage.removeItem(ADMIN_PIN_STORAGE_KEY);
      return true;
    }
    if (!isValidAdminPin(pin)) {
      return false;
    }
    storage.setItem(ADMIN_PIN_STORAGE_KEY, pin);
    return true;
  } catch {
    return false;
  }
}

function getSafeStorage(): Storage | undefined {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return undefined;
  }
  return undefined;
}
