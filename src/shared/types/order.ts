export type ThemeColor = 'emerald' | 'rose' | 'amber' | 'blue' | 'purple';

export interface MenuItem {
  id: string;
  name: string;          // 例如："木耳"、"香菇"、"玉米筍"、"海茸"
  defaultUnit: string;   // 例如："斤"、"盒"、"顆"、"把"、"包"、"元"
  step: number;          // 跳動單位，例如：0.5（半斤）、1、2、5
  category?: string;     // 選填分類，例如："乾貨"、"葉菜類"
  quickTags?: string[];  // 免打字快捷備註，例如：["要嫩一點", "切好"]
}

export interface Vendor {
  id: string;
  name: string;            // 例如："山珍香菇乾貨行"
  icon?: string;           // Emoji 圖示，例如："🍄"、"🥬"、"🥩"、"🍎"
  themeColor: ThemeColor;  // 廠商識別色
  headerTemplate?: string; // 選填開頭文字（預設空白，直接輸出訂貨項目）
  footerTemplate?: string; // 選填結尾文字（預設空白，直接輸出訂貨項目）
  items: MenuItem[];       // 該廠商專屬品項
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  unit: string;
  step: number;
  quantity: number;      // 支援依 step 遞增（例如 0.5, 1, 1.5, 2）
  selectedTags: string[];// 已點選的快捷備註
}

export type UiScale = 'sm' | 'md' | 'lg';

export type OrderChannel = 'line' | 'copy';

export interface OrderRecord {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorIcon?: string;
  sentAt: string;        // ISO 時間戳記
  dateKey: string;       // 本地日期鍵 YYYY-MM-DD
  message: string;       // 實際送出的完整訊息文字
  items: OrderItem[];    // 當時訂購的品項快照
  channel: OrderChannel; // 送出方式：LINE 或複製文字
}

// 儲存於 localStorage 與匯出 JSON 的根結構
export interface AppDatabase {
  version: number;       // 用於未來資料結構升級相容，初始為 1
  vendors: Vendor[];
}
