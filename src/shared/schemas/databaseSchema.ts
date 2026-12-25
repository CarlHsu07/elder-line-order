import * as v from 'valibot';
import type { AppDatabase, OrderItem, OrderRecord } from '../types/order';

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const ThemeColorSchema = v.picklist(
  ['emerald', 'rose', 'amber', 'blue', 'purple'],
  '主題色無效，僅支援 emerald、rose、amber、blue、purple',
);

const NonEmptyTrimmedString = (missingMessage: string) =>
  v.pipe(v.string(missingMessage), v.trim(), v.minLength(1, missingMessage));

export const MenuItemSchema = v.object(
  {
    id: NonEmptyTrimmedString('品項缺少有效的 id'),
    name: NonEmptyTrimmedString('品項缺少名稱'),
    defaultUnit: NonEmptyTrimmedString('缺少預設單位（例如：斤、盒、把）'),
    step: v.pipe(
      v.number('跳動單位必須是大於 0 的數字'),
      v.check((val) => Number.isFinite(val) && val > 0, '跳動單位必須是大於 0 的數字'),
    ),
    category: v.optional(
      v.pipe(
        v.string('分類格式必須為文字'),
        v.trim(),
        v.transform((val) => (val.length > 0 ? val : undefined)),
      ),
    ),
    quickTags: v.optional(
      v.pipe(
        v.array(
          v.pipe(v.string('快捷備註格式必須為文字陣列'), v.trim()),
          '快捷備註格式必須為文字陣列',
        ),
        v.transform((arr) => {
          const filtered = arr.filter((t) => t.length > 0);
          return filtered.length > 0 ? filtered : undefined;
        }),
      ),
    ),
  },
  '品項資料格式不正確',
);

export const VendorSchema = v.object(
  {
    id: NonEmptyTrimmedString('廠商缺少有效的 id'),
    name: NonEmptyTrimmedString('廠商缺少名稱'),
    icon: v.optional(
      v.pipe(
        v.string('圖示格式必須為文字'),
        v.trim(),
        v.transform((val) => (val.length > 0 ? val : '🏪')),
      ),
      '🏪',
    ),
    themeColor: ThemeColorSchema,
    headerTemplate: v.optional(v.string('開頭文字格式必須為字串'), ''),
    footerTemplate: v.optional(v.string('結尾文字格式必須為字串'), ''),
    items: v.array(MenuItemSchema, '缺少品項清單 (items)'),
  },
  '廠商資料格式不正確',
);

export const AppDatabaseSchema = v.object(
  {
    version: v.pipe(
      v.number('設定檔缺少有效的版本號 (version)'),
      v.check((val) => Number.isFinite(val) && val >= 1, '設定檔缺少有效的版本號 (version)'),
    ),
    vendors: v.pipe(
      v.array(VendorSchema, '設定檔至少需要包含一家廠商 (vendors)'),
      v.minLength(1, '設定檔至少需要包含一家廠商 (vendors)'),
    ),
  },
  '設定檔根結構必須是 JSON 物件',
);

export const OrderItemSchema = v.object({
  menuItemId: v.pipe(v.string(), v.minLength(1)),
  name: v.pipe(v.string(), v.minLength(1)),
  unit: v.pipe(v.string(), v.minLength(1)),
  step: v.optional(
    v.pipe(
      v.number(),
      v.check((val) => Number.isFinite(val) && val > 0),
    ),
    1,
  ),
  quantity: v.pipe(
    v.number(),
    v.check((val) => Number.isFinite(val) && val > 0),
  ),
  selectedTags: v.array(v.string()),
});

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 資料庫版本遷移與相容性正規化管線：
 * - 為舊版缺少 step 的品項自動補上預設值 1
 * - 確保後續 version 升級有統一入口（其他選填預設值由 Valibot Schema 處理）
 */
export function migrateDatabase(raw: unknown): unknown {
  if (!isPlainRecord(raw)) {
    return raw;
  }

  const migratedVendors = Array.isArray(raw.vendors)
    ? raw.vendors.map((vendor) => {
        if (!isPlainRecord(vendor)) return vendor;

        const migratedItems = Array.isArray(vendor.items)
          ? vendor.items.map((item) => {
              if (!isPlainRecord(item)) return item;
              return item.step === undefined ? { ...item, step: 1 } : item;
            })
          : vendor.items;

        return {
          ...vendor,
          items: migratedItems,
        };
      })
    : raw.vendors;

  return {
    ...raw,
    vendors: migratedVendors,
  };
}

function formatDatabaseIssue(
  issues: v.BaseIssue<unknown>[],
  migratedRoot: unknown,
): string {
  const first = issues[0];
  if (!first) return '設定檔格式驗證失敗';

  const path = first.path ?? [];
  let vendorLabel = '';
  let itemLabel = '';

  if (isPlainRecord(migratedRoot) && Array.isArray(migratedRoot.vendors)) {
    const vendorSegment = path[1];
    if (path[0]?.key === 'vendors' && vendorSegment && typeof vendorSegment.key === 'number') {
      const vIndex = vendorSegment.key;
      const vendorRaw = migratedRoot.vendors[vIndex];
      const vendorName =
        isPlainRecord(vendorRaw) && typeof vendorRaw.name === 'string' && vendorRaw.name.trim()
          ? vendorRaw.name.trim()
          : '';
      vendorLabel = vendorName ? `廠商「${vendorName}」` : `第 ${vIndex + 1} 家廠商`;

      const itemSegment = path[3];
      if (
        path[2]?.key === 'items' &&
        isPlainRecord(vendorRaw) &&
        Array.isArray(vendorRaw.items) &&
        itemSegment &&
        typeof itemSegment.key === 'number'
      ) {
        const iIndex = itemSegment.key;
        const itemRaw = vendorRaw.items[iIndex];
        const itemName =
          isPlainRecord(itemRaw) && typeof itemRaw.name === 'string' && itemRaw.name.trim()
            ? itemRaw.name.trim()
            : '';
        itemLabel = itemName ? `品項「${itemName}」` : `「${vendorName || `第 ${vIndex + 1} 家`}」第 ${iIndex + 1} 項品項`;
      }
    }
  }

  const msg = first.message;
  if (itemLabel) {
    if (msg.includes('品項')) {
      return msg.replace(/^品項/, itemLabel);
    }
    return `${itemLabel}的${msg}`;
  }
  if (vendorLabel) {
    if (msg.includes('廠商')) {
      return msg.replace(/^廠商/, vendorLabel);
    }
    return `${vendorLabel}的${msg}`;
  }
  return msg;
}

export function validateDatabase(raw: unknown): ValidationResult<AppDatabase> {
  const migrated = migrateDatabase(raw);
  const parsed = v.safeParse(AppDatabaseSchema, migrated);

  if (!parsed.success) {
    return {
      ok: false,
      error: formatDatabaseIssue(parsed.issues, migrated),
    };
  }

  const vendorIds = new Set<string>();
  for (const vendor of parsed.output.vendors) {
    if (vendorIds.has(vendor.id)) {
      return {
        ok: false,
        error: `廠商「${vendor.name}」的識別碼 (${vendor.id}) 重複，請確認設定檔`,
      };
    }
    vendorIds.add(vendor.id);

    const itemIds = new Set<string>();
    for (const item of vendor.items) {
      if (itemIds.has(item.id)) {
        return {
          ok: false,
          error: `廠商「${vendor.name}」內有重複的品項識別碼 (${item.id})，請確認設定檔`,
        };
      }
      itemIds.add(item.id);
    }
  }

  const cleanDatabase: AppDatabase = {
    version: parsed.output.version,
    vendors: parsed.output.vendors.map((vendor) => ({
      id: vendor.id,
      name: vendor.name,
      icon: vendor.icon,
      themeColor: vendor.themeColor,
      headerTemplate: vendor.headerTemplate,
      footerTemplate: vendor.footerTemplate,
      items: vendor.items.map((item) => ({
        id: item.id,
        name: item.name,
        defaultUnit: item.defaultUnit,
        step: item.step,
        ...(item.category ? { category: item.category } : {}),
        ...(item.quickTags ? { quickTags: item.quickTags } : {}),
      })),
    })),
  };

  return { ok: true, data: cleanDatabase };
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

export function parseOrderItemsMap(raw: unknown): Record<string, OrderItem[]> {
  if (!isPlainRecord(raw)) {
    return {};
  }

  const cleanMap: Record<string, OrderItem[]> = {};
  for (const [vendorId, list] of Object.entries(raw)) {
    if (!Array.isArray(list)) continue;
    const validItems: OrderItem[] = [];
    for (const entry of list) {
      const result = v.safeParse(OrderItemSchema, entry);
      if (result.success) {
        validItems.push(result.output);
      }
    }
    if (validItems.length > 0) {
      cleanMap[vendorId] = validItems;
    }
  }
  return cleanMap;
}

const OrderChannelSchema = v.picklist(['line', 'copy']);

export const OrderRecordSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  vendorId: v.pipe(v.string(), v.minLength(1)),
  vendorName: v.pipe(v.string(), v.minLength(1)),
  vendorIcon: v.optional(v.string()),
  sentAt: v.pipe(v.string(), v.minLength(1)),
  dateKey: v.pipe(v.string(), v.regex(/^\d{4}-\d{2}-\d{2}$/)),
  message: v.pipe(v.string(), v.minLength(1)),
  items: v.pipe(v.array(OrderItemSchema), v.minLength(1)),
  channel: OrderChannelSchema,
});

export function parseOrderHistory(raw: unknown): OrderRecord[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const validRecords: OrderRecord[] = [];
  for (const entry of raw) {
    const result = v.safeParse(OrderRecordSchema, entry);
    if (result.success) {
      validRecords.push(result.output);
    }
  }
  return validRecords;
}
