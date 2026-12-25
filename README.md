# 長輩專用「多廠商一鍵訂菜 LINE 訊息產生器」

專為台灣長輩日常透過 LINE 向多家攤商訂貨設計的純前端離線 PWA 網頁應用程式。完全免打字、支援介面字級三段調整、各廠商購物車獨立保存，且支援每個品項獨立設定「單位」與「跳動單位」（例如海茸每次加 `半斤`，自動輸出 `海茸半斤` 而非 `0.5斤`）。

## 主要特色
- **極簡免打字流程**：點選廠商 ➔ 點選品項 ➔ 微調數量 ➔ 一鍵複製或傳送到 LINE。
- **直接輸出純淨訂貨項目**：無日期、無多餘問候框架，每項自成一行：
  ```text
  木耳1斤
  香菇5斤
  玉米筍5盒
  海茸半斤
  ```
- **防誤刪與單品一鍵刪除（方案 A）**：減量按鈕至最小單位即自動停用防誤刪，每張卡片右上提供獨立「刪除」按鈕，刪除後 5 秒內可一鍵「復原」。
- **今日已訂標記與訂貨紀錄**：送出 LINE 或複製後自動於廠商分頁加上「✓ 已訂」標記與送出時間（跨日自動重置），並保留最近 30 筆訂貨紀錄方便核對送菜或一鍵「再訂這組」；送出後亦提供 5 秒一鍵「清空此家」提示與「照上次再訂」快捷按鈕。
- **三段介面大小調整**：頂部 `Aa` 可即時切換「精巧 / 標準 / 大字」，無閃爍預載並適配 360px 窄螢幕與 Android 系統導覽列安全區。
- **低調防誤觸維護入口**：頁底設有低調維護入口，須長按 2 秒或輸入選配 4 位數家屬 PIN 碼方可進入；匯入設定檔前亦有二次確認防誤覆蓋。
- **支援離線 PWA**：內建 Service Worker 自動快取，在菜市場訊號微弱處也能秒開使用；支援 `.json` 設定檔備份與還原。

## 程式架構（v3 Modern Feature-based）
- `src/shared/`：Valibot 宣告式資料驗證與版本遷移（`schemas/databaseSchema.ts`）、`storage.ts`、`date.ts`、`ErrorBoundary`、`ConfirmModal`、`useToast`、`useAppPreferences`、`useVendorDatabase`、`useModalA11y`
- `src/features/ordering/`：純函式 `cartReducer.ts`、`useOrderCarts.ts`、`useOrderHistory.ts`、`messageFormatter.ts` 與訂菜介面元件（含延遲載入的 `OrderHistoryModal`）
- `src/features/admin/`：以 `React.lazy` 按需載入的家屬維護後台（拆分 `VendorManager`、`ItemManager`、`PreferencesSection`、`BackupSection`）

## 本機開發與驗證指令
```bash
npm install
npm run dev          # 啟動本地開發伺服器
npm run typecheck    # TypeScript 嚴格型別檢查 (strict + noUncheckedIndexedAccess)
npm run lint         # oxlint 靜態檢查
npm test             # 執行 Vitest + Testing Library 單元與整合測試
npm run build        # 生產環境打包並產生離線 PWA Service Worker (dist/)
```

## 免費部署指南

### 部署至 Vercel（最推薦）
1. 登入 [Vercel](https://vercel.com/) 並點選 **Add New Project**。
2. 選擇此 GitHub Repository (`elder-line-order`)，Framework Preset 會自動偵測為 **Vite**。
3. 直接點擊 **Deploy** 即可取得 HTTPS 網址，手機開啟後可使用瀏覽器「加入主畫面」作為 PWA 全螢幕 App 使用。

### 部署至 GitHub Pages
1. 若專案部署於子路徑（例如 `https://<帳號>.github.io/elder-line-order/`），請於 `vite.config.ts` 加入 `base: '/elder-line-order/'`。
2. 執行 `npm run build` 後將 `dist/` 發布至 `gh-pages` 分支，或於 GitHub Repository 的 **Settings ➔ Pages** 設定 GitHub Actions 自動發布。
