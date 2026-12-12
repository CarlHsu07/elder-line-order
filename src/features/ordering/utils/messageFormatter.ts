import type { OrderItem, Vendor } from '../../../shared/types/order';

/**
 * 修正浮點數誤差，保留最多兩位小數
 */
export function roundQuantity(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * 將數量與單位轉為台灣習慣的顯示格式：
 * - 0.5 + "斤" -> "半斤"
 * - 1 + "斤"   -> "1斤"
 * - 1.5 + "斤" -> "1斤半"
 * - 5 + "盒"   -> "5盒"
 */
export function formatQuantityWithUnit(quantity: number, unit: string): string {
  const cleanUnit = unit.replace(/[\r\n]+/g, '').trim();
  const q = roundQuantity(quantity);

  if (Math.abs(q - 0.5) < 0.001) {
    return `半${cleanUnit}`;
  }

  const whole = Math.floor(q);
  const frac = roundQuantity(q - whole);
  if (whole >= 1 && Math.abs(frac - 0.5) < 0.001) {
    return `${whole}${cleanUnit}半`;
  }

  return `${q}${cleanUnit}`;
}

/**
 * 將跳動單位顯示為按鈕文字（例如 0.5 顯示為 "半"）
 */
export function formatStepText(step: number, unit = ''): string {
  const cleanUnit = unit.trim();
  const rounded = roundQuantity(step);
  if (Math.abs(rounded - 0.5) < 0.001) {
    return `半${cleanUnit}`;
  }
  return `${rounded}${cleanUnit}`;
}

/**
 * 格式化單一訂貨項目為單行文字，例如：
 * - "木耳1斤"
 * - "海茸半斤"
 * - "豬絞肉半斤 (絞細一點、瘦一點)"
 */
export function formatOrderLine(item: OrderItem): string {
  const cleanName = item.name.replace(/[\r\n]+/g, ' ').trim();
  const qtyUnit = formatQuantityWithUnit(item.quantity, item.unit);
  const cleanTags = item.selectedTags
    .map((tag) => tag.replace(/[\r\n]+/g, ' ').trim())
    .filter((tag) => tag.length > 0);

  if (cleanTags.length > 0) {
    return `${cleanName}${qtyUnit} (${cleanTags.join('、')})`;
  }
  return `${cleanName}${qtyUnit}`;
}

/**
 * 產生可直接傳送至 LINE 的純淨訂貨清單訊息。
 * 預設無日期、無發文框架；購物車為空時回傳空字串。
 */
export function formatOrderMessage(vendor: Vendor, items: OrderItem[]): string {
  if (items.length === 0) {
    return '';
  }

  const lines: string[] = [];
  const header = vendor.headerTemplate?.trim();
  if (header) {
    lines.push(header);
  }

  for (const item of items) {
    lines.push(formatOrderLine(item));
  }

  const footer = vendor.footerTemplate?.trim();
  if (footer) {
    lines.push(footer);
  }

  return lines.join('\n');
}
