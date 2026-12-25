import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_DATABASE } from '../data/defaultVendors';
import {
  exportDatabaseToJson,
  loadAdminPin,
  loadCarts,
  loadDatabase,
  loadLastOrders,
  loadOrderHistory,
  loadUiScale,
  MAX_ORDER_HISTORY,
  ORDER_HISTORY_STORAGE_KEY,
  parseAndValidateDatabaseJson,
  saveAdminPin,
  saveCarts,
  saveDatabase,
  saveLastOrders,
  saveOrderHistory,
  saveUiScale,
  UI_SCALE_STORAGE_KEY,
} from './storage';

describe('storage & Valibot Schema 匯入驗證', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('無儲存資料時回傳預設資料庫，並可正確儲存與讀取', () => {
    const initial = loadDatabase();
    expect(initial.vendors.length).toBeGreaterThanOrEqual(3);
    expect(initial.vendors[0]?.name).toBe('山珍香菇行');

    const firstVendor = initial.vendors[0];
    if (!firstVendor) throw new Error('expected default vendor');

    const modified = {
      ...initial,
      vendors: [
        {
          ...firstVendor,
          name: '自訂香菇行',
        },
      ],
    };

    expect(saveDatabase(modified)).toBe(true);
    const reloaded = loadDatabase();
    expect(reloaded.vendors).toHaveLength(1);
    expect(reloaded.vendors[0]?.name).toBe('自訂香菇行');
  });

  it('合法 JSON 匯出後再匯入應完整保留所有廠商與跳動單位 step', () => {
    const exported = exportDatabaseToJson(DEFAULT_DATABASE);
    const result = parseAndValidateDatabaseJson(exported);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.version).toBe(1);
      const mushroomVendor = result.data.vendors.find((v) => v.id === 'vendor-mushroom');
      const seaSpaghetti = mushroomVendor?.items.find((i) => i.name === '海茸');
      expect(seaSpaghetti?.defaultUnit).toBe('斤');
      expect(seaSpaghetti?.step).toBe(0.5);
    }
  });

  it('舊版未填寫 step 欄位的 JSON 應透過 migrateDatabase 自動補上預設值 1', () => {
    const legacyJson = JSON.stringify({
      version: 1,
      vendors: [
        {
          id: 'v1',
          name: '傳統菜攤',
          themeColor: 'emerald',
          items: [{ id: 'i1', name: '高麗菜', defaultUnit: '顆' }],
        },
      ],
    });

    const result = parseAndValidateDatabaseJson(legacyJson);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.vendors[0]?.items[0]?.step).toBe(1);
      expect(result.data.vendors[0]?.headerTemplate).toBe('');
      expect(result.data.vendors[0]?.icon).toBe('🏪');
    }
  });

  it('損毀的 JSON 或空字串應安全攔截並回傳清楚中文錯誤訊息', () => {
    const emptyResult = parseAndValidateDatabaseJson('   ');
    expect(emptyResult.ok).toBe(false);
    if (!emptyResult.ok) {
      expect(emptyResult.error).toContain('空的');
    }

    const corruptResult = parseAndValidateDatabaseJson('{ invalid json !!!');
    expect(corruptResult.ok).toBe(false);
    if (!corruptResult.ok) {
      expect(corruptResult.error).toContain('JSON 格式錯誤');
    }
  });

  it('缺少必要欄位或無效的 step / themeColor 應安全攔截並提示原因', () => {
    const missingVendors = parseAndValidateDatabaseJson(JSON.stringify({ version: 1, vendors: [] }));
    expect(missingVendors.ok).toBe(false);
    if (!missingVendors.ok) {
      expect(missingVendors.error).toContain('至少需要包含一家廠商');
    }

    const badTheme = parseAndValidateDatabaseJson(
      JSON.stringify({
        version: 1,
        vendors: [{ id: 'v1', name: '菜攤', themeColor: 'pink', items: [] }],
      }),
    );
    expect(badTheme.ok).toBe(false);
    if (!badTheme.ok) {
      expect(badTheme.error).toContain('主題色無效');
    }

    const badStep = parseAndValidateDatabaseJson(
      JSON.stringify({
        version: 1,
        vendors: [
          {
            id: 'v1',
            name: '菜攤',
            themeColor: 'emerald',
            items: [{ id: 'i1', name: '海茸', defaultUnit: '斤', step: -0.5 }],
          },
        ],
      }),
    );
    expect(badStep.ok).toBe(false);
    if (!badStep.ok) {
      expect(badStep.error).toContain('跳動單位必須是大於 0');
    }
  });

  it('能正確保存與讀取多廠商獨立購物車與上次訂購紀錄', () => {
    saveCarts({
      'vendor-mushroom': [
        { menuItemId: 'i1', name: '海茸', unit: '斤', step: 0.5, quantity: 0.5, selectedTags: [] },
      ],
      'vendor-meat': [
        {
          menuItemId: 'i2',
          name: '豬絞肉',
          unit: '斤',
          step: 0.5,
          quantity: 1,
          selectedTags: ['絞細一點'],
        },
      ],
    });

    const loaded = loadCarts();
    expect(loaded['vendor-mushroom']).toHaveLength(1);
    expect(loaded['vendor-mushroom']?.[0]?.quantity).toBe(0.5);
    expect(loaded['vendor-meat']?.[0]?.selectedTags).toEqual(['絞細一點']);

    saveLastOrders({
      'vendor-mushroom': [
        { menuItemId: 'i1', name: '海茸', unit: '斤', step: 0.5, quantity: 1, selectedTags: [] },
      ],
    });
    const loadedHistory = loadLastOrders();
    expect(loadedHistory['vendor-mushroom']).toHaveLength(1);
    expect(loadedHistory['vendor-mushroom']?.[0]?.quantity).toBe(1);
  });

  it('能正確讀寫介面大小 uiScale，無效值時安全降級為 md', () => {
    expect(loadUiScale()).toBe('md');
    saveUiScale('sm');
    expect(loadUiScale()).toBe('sm');
    saveUiScale('lg');
    expect(loadUiScale()).toBe('lg');

    window.localStorage.setItem(UI_SCALE_STORAGE_KEY, 'invalid-size');
    expect(loadUiScale()).toBe('md');
  });

  it('家屬 PIN 碼僅接受 4 位數字，並支援清除', () => {
    expect(loadAdminPin()).toBeNull();
    expect(saveAdminPin('123')).toBe(false);
    expect(saveAdminPin('abcd')).toBe(false);
    expect(loadAdminPin()).toBeNull();

    expect(saveAdminPin('1688')).toBe(true);
    expect(loadAdminPin()).toBe('1688');

    expect(saveAdminPin(null)).toBe(true);
    expect(loadAdminPin()).toBeNull();
  });

  it('攔截重複的廠商識別碼與品項識別碼', () => {
    const dupVendor = parseAndValidateDatabaseJson(
      JSON.stringify({
        version: 1,
        vendors: [
          { id: 'v1', name: '菜攤A', themeColor: 'emerald', items: [] },
          { id: 'v1', name: '菜攤B', themeColor: 'rose', items: [] },
        ],
      }),
    );
    expect(dupVendor.ok).toBe(false);
    if (!dupVendor.ok) {
      expect(dupVendor.error).toContain('重複');
    }

    const dupItem = parseAndValidateDatabaseJson(
      JSON.stringify({
        version: 1,
        vendors: [
          {
            id: 'v1',
            name: '菜攤A',
            themeColor: 'emerald',
            items: [
              { id: 'i1', name: '高麗菜', defaultUnit: '顆', step: 1 },
              { id: 'i1', name: '大白菜', defaultUnit: '顆', step: 1 },
            ],
          },
        ],
      }),
    );
    expect(dupItem.ok).toBe(false);
    if (!dupItem.ok) {
      expect(dupItem.error).toContain('重複');
    }
  });

  it('能正確保存、過濾與限制訂貨紀錄（最多 30 筆）', () => {
    expect(loadOrderHistory()).toEqual([]);

    const sampleRecords = Array.from({ length: MAX_ORDER_HISTORY + 5 }, (_, idx) => ({
      id: `order-${idx}`,
      vendorId: 'vendor-mushroom',
      vendorName: '山珍香菇行',
      vendorIcon: '🍄',
      sentAt: new Date(2026, 11, 25, 8, idx).toISOString(),
      dateKey: '2026-12-25',
      message: `香菇${idx + 1}斤`,
      items: [
        {
          menuItemId: 'm-shiitake',
          name: '香菇',
          unit: '斤',
          step: 1,
          quantity: idx + 1,
          selectedTags: [],
        },
      ],
      channel: idx % 2 === 0 ? ('line' as const) : ('copy' as const),
    }));

    saveOrderHistory(sampleRecords);
    const loaded = loadOrderHistory();
    expect(loaded).toHaveLength(MAX_ORDER_HISTORY);
    expect(loaded[0]?.id).toBe('order-0');
    expect(loaded[MAX_ORDER_HISTORY - 1]?.id).toBe(`order-${MAX_ORDER_HISTORY - 1}`);

    // 混入損毀或格式錯誤的紀錄時應安全過濾
    window.localStorage.setItem(
      ORDER_HISTORY_STORAGE_KEY,
      JSON.stringify([
        sampleRecords[0],
        { id: 'bad-1', vendorId: 'v1', dateKey: 'not-a-date', items: [] },
        null,
      ]),
    );
    const filtered = loadOrderHistory();
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe('order-0');
  });
});
