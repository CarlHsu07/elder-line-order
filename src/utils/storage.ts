import { DEFAULT_DATABASE } from '../data/defaultVendors';
import type { AppDatabase, MenuItem, OrderItem, ThemeColor, UiScale, Vendor } from '../types/order';

export const DATABASE_STORAGE_KEY = 'elder_line_order_db_v1';
export const CARTS_STORAGE_KEY = 'elder_line_order_carts_v1';
export const ACTIVE_VENDOR_STORAGE_KEY = 'elder_line_order_active_vendor_v1';
export const UI_SCALE_STORAGE_KEY = 'elder_line_order_ui_scale_v1';
export const ADMIN_PIN_STORAGE_KEY = 'elder_line_order_admin_pin_v1';

const VALID_THEME_COLORS: ReadonlySet<ThemeColor> = new Set([
  'emerald',
  'rose',
  'amber',
  'blue',
  'purple',
]);

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateMenuItem(
  raw: unknown,
  vendorName: string,
  itemIndex: number,
): ValidationResult<MenuItem> {
  if (!isRecord(raw)) {
    return {
      ok: false,
      error: `「${vendorName}」第 ${itemIndex + 1} 項品項資料格式不正確`,
    };
  }

  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    return {
      ok: false,
      error: `「${vendorName}」第 ${itemIndex + 1} 項品項缺少有效的 id`,
    };
  }

  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) {
    return {
      ok: false,
      error: `「${vendorName}」第 ${itemIndex + 1} 項品項缺少名稱`,
    };
  }

  if (typeof raw.defaultUnit !== 'string' || raw.defaultUnit.trim().length === 0) {
    return {
      ok: false,
      error: `品項「${raw.name}」缺少預設單位（例如：斤、盒、把）`,
    };
  }

  let step = 1;
  if (raw.step !== undefined) {
    if (typeof raw.step !== 'number' || !Number.isFinite(raw.step) || raw.step <= 0) {
      return {
        ok: false,
        error: `品項「${raw.name}」的跳動單位必須是大於 0 的數字`,
      };
    }
    step = raw.step;
  }

  let quickTags: string[] | undefined;
  if (raw.quickTags !== undefined) {
    if (!Array.isArray(raw.quickTags) || !raw.quickTags.every((t) => typeof t === 'string')) {
      return {
        ok: false,
        error: `品項「${raw.name}」的快捷備註格式必須為文字陣列`,
      };
    }
    quickTags = raw.quickTags.map((t) => t.trim()).filter((t) => t.length > 0);
  }

  const category =
    typeof raw.category === 'string' && raw.category.trim().length > 0
      ? raw.category.trim()
      : undefined;

  return {
    ok: true,
    data: {
      id: raw.id.trim(),
      name: raw.name.trim(),
      defaultUnit: raw.defaultUnit.trim(),
      step,
      ...(category ? { category } : {}),
      ...(quickTags && quickTags.length > 0 ? { quickTags } : {}),
    },
  };
}

function validateVendor(raw: unknown, index: number): ValidationResult<Vendor> {
  if (!isRecord(raw)) {
    return { ok: false, error: `第 ${index + 1} 家廠商資料格式不正確` };
  }

  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    return { ok: false, error: `第 ${index + 1} 家廠商缺少有效的 id` };
  }

  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) {
    return { ok: false, error: `第 ${index + 1} 家廠商缺少名稱` };
  }

  const vendorName = raw.name.trim();

  if (typeof raw.themeColor !== 'string' || !VALID_THEME_COLORS.has(raw.themeColor as ThemeColor)) {
    return {
      ok: false,
      error: `廠商「${vendorName}」的主題色無效，僅支援 emerald、rose、amber、blue、purple`,
    };
  }

  if (raw.headerTemplate !== undefined && typeof raw.headerTemplate !== 'string') {
    return { ok: false, error: `廠商「${vendorName}」的開頭文字格式必須為字串` };
  }

  if (raw.footerTemplate !== undefined && typeof raw.footerTemplate !== 'string') {
    return { ok: false, error: `廠商「${vendorName}」的結尾文字格式必須為字串` };
  }

  if (!Array.isArray(raw.items)) {
    return { ok: false, error: `廠商「${vendorName}」缺少品項清單 (items)` };
  }

  const items: MenuItem[] = [];
  for (let i = 0; i < raw.items.length; i += 1) {
    const itemResult = validateMenuItem(raw.items[i], vendorName, i);
    if (!itemResult.ok) {
      return itemResult;
    }
    items.push(itemResult.data);
  }

  return {
    ok: true,
    data: {
      id: raw.id.trim(),
      name: vendorName,
      icon: typeof raw.icon === 'string' && raw.icon.trim() ? raw.icon.trim() : '🏪',
      themeColor: raw.themeColor as ThemeColor,
      headerTemplate: raw.headerTemplate ?? '',
      footerTemplate: raw.footerTemplate ?? '',
      items,
    },
  };
}

export function validateDatabase(raw: unknown): ValidationResult<AppDatabase> {
  if (!isRecord(raw)) {
    return { ok: false, error: '設定檔根結構必須是 JSON 物件' };
  }

  if (typeof raw.version !== 'number' || !Number.isFinite(raw.version) || raw.version < 1) {
    return { ok: false, error: '設定檔缺少有效的版本號 (version)' };
  }

  if (!Array.isArray(raw.vendors) || raw.vendors.length === 0) {
    return { ok: false, error: '設定檔至少需要包含一家廠商 (vendors)' };
  }

  const vendors: Vendor[] = [];
  for (let i = 0; i < raw.vendors.length; i += 1) {
    const vendorResult = validateVendor(raw.vendors[i], i);
    if (!vendorResult.ok) {
      return vendorResult;
    }
    vendors.push(vendorResult.data);
  }

  return {
    ok: true,
    data: {
      version: raw.version,
      vendors,
    },
  };
}

export function parseAndValidateDatabaseJson(jsonText: string): ValidationResult<AppDatabase> {
  if (!jsonText.trim()) {
    return { ok: false, error: '檔案內容是空的，請選擇有效的 JSON 設定檔' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'JSON 格式錯誤，檔案可能已損毀或不是正確的設定檔' };
  }

  return validateDatabase(parsed);
}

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

export function loadCarts(
  storage: Storage | undefined = getSafeStorage(),
): Record<string, OrderItem[]> {
  if (!storage) {
    return {};
  }
  try {
    const raw = storage.getItem(CARTS_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return {};
    }
    const cleanCarts: Record<string, OrderItem[]> = {};
    for (const [vendorId, list] of Object.entries(parsed)) {
      if (!Array.isArray(list)) continue;
      const validItems: OrderItem[] = [];
      for (const entry of list) {
        if (
          isRecord(entry) &&
          typeof entry.menuItemId === 'string' &&
          typeof entry.name === 'string' &&
          typeof entry.unit === 'string' &&
          typeof entry.quantity === 'number' &&
          entry.quantity > 0 &&
          Array.isArray(entry.selectedTags)
        ) {
          validItems.push({
            menuItemId: entry.menuItemId,
            name: entry.name,
            unit: entry.unit,
            step: typeof entry.step === 'number' && entry.step > 0 ? entry.step : 1,
            quantity: entry.quantity,
            selectedTags: entry.selectedTags.filter((t): t is string => typeof t === 'string'),
          });
        }
      }
      if (validItems.length > 0) {
        cleanCarts[vendorId] = validItems;
      }
    }
    return cleanCarts;
  } catch {
    return {};
  }
}

export function saveCarts(
  carts: Record<string, OrderItem[]>,
  storage: Storage | undefined = getSafeStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(CARTS_STORAGE_KEY, JSON.stringify(carts));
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
