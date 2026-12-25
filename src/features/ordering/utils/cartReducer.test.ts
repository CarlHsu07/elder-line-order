import { describe, expect, it } from 'vitest';
import type { AppDatabase, MenuItem, Vendor } from '../../../shared/types/order';
import { cartReducer, reconcileOrderItemsWithVendor } from './cartReducer';

const mushroomItem: MenuItem = {
  id: 'item-shiitake',
  name: '香菇',
  defaultUnit: '斤',
  step: 1,
  quickTags: ['大朵', '中小朵'],
};

const seaSpaghettiItem: MenuItem = {
  id: 'item-sea',
  name: '海茸',
  defaultUnit: '斤',
  step: 0.5,
};

const sampleVendor: Vendor = {
  id: 'v-mushroom',
  name: '山珍香菇行',
  themeColor: 'amber',
  items: [mushroomItem, seaSpaghettiItem],
};

describe('cartReducer', () => {
  it('加入品項時以 step 作為初始數量，重複點選則累加 step', () => {
    let state = cartReducer({}, { type: 'ADD_ITEM', vendorId: 'v-mushroom', menuItem: seaSpaghettiItem });
    expect(state['v-mushroom']?.[0]?.quantity).toBe(0.5);

    state = cartReducer(state, { type: 'ADD_ITEM', vendorId: 'v-mushroom', menuItem: seaSpaghettiItem });
    expect(state['v-mushroom']?.[0]?.quantity).toBe(1);
  });

  it('方案 A：減量最多停留在最小單位 step，不自動刪除', () => {
    let state = cartReducer({}, { type: 'ADD_ITEM', vendorId: 'v-mushroom', menuItem: seaSpaghettiItem });
    state = cartReducer(state, {
      type: 'ADJUST_QTY',
      vendorId: 'v-mushroom',
      menuItemId: seaSpaghettiItem.id,
      delta: -0.5,
    });
    expect(state['v-mushroom']).toHaveLength(1);
    expect(state['v-mushroom']?.[0]?.quantity).toBe(0.5);

    state = cartReducer(state, {
      type: 'ADD_ITEM',
      vendorId: 'v-mushroom',
      menuItem: mushroomItem,
    });
    state = cartReducer(state, {
      type: 'ADJUST_QTY',
      vendorId: 'v-mushroom',
      menuItemId: mushroomItem.id,
      delta: -1,
    });
    expect(state['v-mushroom']?.[1]?.quantity).toBe(1);
  });

  it('獨立刪除後可用 RESTORE_ITEM 依原順序與備註復原', () => {
    let state = cartReducer({}, { type: 'ADD_ITEM', vendorId: 'v-mushroom', menuItem: mushroomItem });
    state = cartReducer(state, { type: 'ADD_ITEM', vendorId: 'v-mushroom', menuItem: seaSpaghettiItem });
    state = cartReducer(state, {
      type: 'TOGGLE_TAG',
      vendorId: 'v-mushroom',
      menuItemId: mushroomItem.id,
      tag: '大朵',
    });

    const removedSnapshot = state['v-mushroom']?.[0];
    if (!removedSnapshot) throw new Error('expected snapshot');

    state = cartReducer(state, {
      type: 'REMOVE_ITEM',
      vendorId: 'v-mushroom',
      menuItemId: mushroomItem.id,
    });
    expect(state['v-mushroom']).toHaveLength(1);

    state = cartReducer(state, {
      type: 'RESTORE_ITEM',
      vendorId: 'v-mushroom',
      item: removedSnapshot,
      index: 0,
    });
    expect(state['v-mushroom']).toHaveLength(2);
    expect(state['v-mushroom']?.[0]?.name).toBe('香菇');
    expect(state['v-mushroom']?.[0]?.selectedTags).toEqual(['大朵']);
  });

  it('RECONCILE_DB 與 reconcileOrderItemsWithVendor 能同步最新菜單並過濾已刪除項目', () => {
    const initial = cartReducer({}, { type: 'ADD_ITEM', vendorId: 'v-mushroom', menuItem: mushroomItem });
    const tagged = cartReducer(initial, {
      type: 'TOGGLE_TAG',
      vendorId: 'v-mushroom',
      menuItemId: mushroomItem.id,
      tag: '大朵',
    });

    const updatedDb: AppDatabase = {
      version: 1,
      vendors: [
        {
          ...sampleVendor,
          items: [
            {
              id: mushroomItem.id,
              name: '特選香菇',
              defaultUnit: '包',
              step: 1,
              quickTags: ['中小朵'],
            },
          ],
        },
      ],
    };

    const reconciled = cartReducer(tagged, { type: 'RECONCILE_DB', database: updatedDb });
    expect(reconciled['v-mushroom']?.[0]?.name).toBe('特選香菇');
    expect(reconciled['v-mushroom']?.[0]?.unit).toBe('包');
    expect(reconciled['v-mushroom']?.[0]?.selectedTags).toEqual([]);

    const historyReconciled = reconcileOrderItemsWithVendor(
      [
        {
          menuItemId: 'deleted-id',
          name: '舊商品',
          unit: '斤',
          step: 1,
          quantity: 2,
          selectedTags: [],
        },
        ...(tagged['v-mushroom'] ?? []),
      ],
      updatedDb.vendors[0]!,
    );
    expect(historyReconciled).toHaveLength(1);
    expect(historyReconciled[0]?.name).toBe('特選香菇');
  });

  it('菜單無變動時 RECONCILE_DB 應回傳原 state 參照，step 調大時自動 clamp 數量下限', () => {
    const initial = cartReducer(
      {},
      { type: 'ADD_ITEM', vendorId: 'v-mushroom', menuItem: seaSpaghettiItem },
    );
    expect(initial['v-mushroom']?.[0]?.quantity).toBe(0.5);

    const sameDb: AppDatabase = { version: 1, vendors: [sampleVendor] };
    const unchanged = cartReducer(initial, { type: 'RECONCILE_DB', database: sameDb });
    expect(unchanged).toBe(initial);

    const largerStepDb: AppDatabase = {
      version: 1,
      vendors: [
        {
          ...sampleVendor,
          items: [mushroomItem, { ...seaSpaghettiItem, step: 1 }],
        },
      ],
    };
    const clamped = cartReducer(initial, { type: 'RECONCILE_DB', database: largerStepDb });
    expect(clamped['v-mushroom']?.[0]?.step).toBe(1);
    expect(clamped['v-mushroom']?.[0]?.quantity).toBe(1);
  });
});
