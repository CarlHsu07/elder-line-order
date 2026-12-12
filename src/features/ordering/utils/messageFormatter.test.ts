import { describe, expect, it } from 'vitest';
import type { OrderItem, Vendor } from '../../../shared/types/order';
import {
  formatOrderLine,
  formatOrderMessage,
  formatQuantityWithUnit,
  formatStepText,
  roundQuantity,
} from './messageFormatter';

const sampleVendor: Vendor = {
  id: 'vendor-mushroom',
  name: '山珍香菇行',
  icon: '🍄',
  themeColor: 'amber',
  headerTemplate: '',
  footerTemplate: '',
  items: [],
};

describe('messageFormatter', () => {
  it('將 0.5 正確格式化為「半」而非 0.5', () => {
    expect(formatQuantityWithUnit(0.5, '斤')).toBe('半斤');
    expect(formatQuantityWithUnit(0.5, '顆')).toBe('半顆');
    expect(formatStepText(0.5, '斤')).toBe('半斤');
    expect(formatStepText(0.5)).toBe('半');
  });

  it('將整數與 N.5 正確格式化（例如 1斤、1斤半、5盒）', () => {
    expect(formatQuantityWithUnit(1, '斤')).toBe('1斤');
    expect(formatQuantityWithUnit(5, '盒')).toBe('5盒');
    expect(formatQuantityWithUnit(1.5, '斤')).toBe('1斤半');
    expect(formatQuantityWithUnit(2.5, '斤')).toBe('2斤半');
  });

  it('修正浮點數累加誤差', () => {
    expect(roundQuantity(0.5 + 0.5 + 0.5)).toBe(1.5);
    expect(roundQuantity(0.1 + 0.2)).toBe(0.3);
  });

  it('單筆品項輸出無空格且嚴格單行，有備註時以括號接在後方', () => {
    const seaSpaghetti: OrderItem = {
      menuItemId: '1',
      name: '海茸',
      unit: '斤',
      step: 0.5,
      quantity: 0.5,
      selectedTags: [],
    };
    expect(formatOrderLine(seaSpaghetti)).toBe('海茸半斤');

    const pork: OrderItem = {
      menuItemId: '2',
      name: '豬絞肉',
      unit: '斤',
      step: 0.5,
      quantity: 1,
      selectedTags: ['絞細一點', '瘦一點'],
    };
    expect(formatOrderLine(pork)).toBe('豬絞肉1斤 (絞細一點、瘦一點)');
  });

  it('直接輸出訂貨項目（無日期、無發文框架），完全符合預期範例', () => {
    const items: OrderItem[] = [
      { menuItemId: '1', name: '木耳', unit: '斤', step: 1, quantity: 1, selectedTags: [] },
      { menuItemId: '2', name: '香菇', unit: '斤', step: 1, quantity: 5, selectedTags: [] },
      { menuItemId: '3', name: '玉米筍', unit: '盒', step: 1, quantity: 5, selectedTags: [] },
      { menuItemId: '4', name: '海茸', unit: '斤', step: 0.5, quantity: 0.5, selectedTags: [] },
    ];

    expect(formatOrderMessage(sampleVendor, items)).toBe(
      ['木耳1斤', '香菇5斤', '玉米筍5盒', '海茸半斤'].join('\n'),
    );
  });

  it('若家屬在選填欄位填入開頭或結尾文字，可正常組合輸出', () => {
    const customVendor: Vendor = {
      ...sampleVendor,
      headerTemplate: '老闆你好，要訂：',
      footerTemplate: '謝謝！',
    };
    const items: OrderItem[] = [
      { menuItemId: '1', name: '木耳', unit: '斤', step: 1, quantity: 1, selectedTags: [] },
    ];

    expect(formatOrderMessage(customVendor, items)).toBe('老闆你好，要訂：\n木耳1斤\n謝謝！');
  });

  it('購物車為空時回傳空字串', () => {
    expect(formatOrderMessage(sampleVendor, [])).toBe('');
  });
});
