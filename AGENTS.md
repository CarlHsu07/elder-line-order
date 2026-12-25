# AGENTS.md — 長輩專用「多廠商一鍵訂菜 LINE 訊息產生器」

本文件供後續協作與維護的 AI Agent 及開發者快速掌握專案規範與指令。

## 1. 常用指令
- 啟動開發伺服器：`npm run dev`
- TypeScript 型別檢查：`npm run typecheck`（`tsc -b --noEmit`）
- 執行單元與整合測試（Vitest + Testing Library）：`npm test`
- 生產環境打包（含離線 PWA Service Worker）：`npm run build`
- Lint 檢查：`npm run lint`

## 2. 現代化模組架構 (Feature-based Architecture)
- `src/shared/`：型別（`types/`）、Valibot 宣告式驗證與遷移管線（`schemas/databaseSchema.ts`）、持久化工具（`utils/storage.ts`、`utils/date.ts`）、共用 Hooks（`useToast`、`useAppPreferences`、`useVendorDatabase`、`useModalA11y` 含焦點限制）與全域元件（`ErrorBoundary`、`ConfirmModal`、`ToastBanner`）。
- `src/features/ordering/`：點菜核心領域，包含 `cartReducer.ts`（純函式 Reducer）、`useOrderCarts.ts`、`useOrderHistory.ts`、`messageFormatter.ts` 及主畫面元件（`VendorTabs`、`MenuGrid`、`OrderCart`、`LinePreviewBar`、延遲載入的 `OrderHistoryModal`）。
- `src/features/admin/`：以 `React.lazy` 延遲載入的家屬維護後台模組（`AdminGuardModal`、`AdminModal`、`VendorManager`、`ItemManager`、`PreferencesSection`、`BackupSection`）。
- **嚴格型別與純前端約束**：維持 `"strict": true` 與 `"noUncheckedIndexedAccess": true`；不得引入 Express、Firebase 或登入伺服器，亦禁止 Redux / MUI / Ant Design，且不加入震動回饋（`navigator.vibrate`）。
- **資料不寫死與靜態色票**：所有廠商與品項由 `AppDatabase` 動態驅動；`themeColor` 僅能透過 `VENDOR_THEMES` 靜態映射。

## 3. 適老化與防跑版 UI/UX 規範
- **3 段可調介面大小**：透過 `index.html` 同步預讀與 `html[data-ui-scale]` 切換 `sm (14px)`、`md (16px 預設)`、`lg (18px)`，搭配 `viewport-fit=cover` 確保 Android 系統導覽列安全區生效且 `360px` 窄螢幕零水平溢出。
- **防誤刪數量機制（方案 A）**：購物車 `[-]` 鈕最低只減至該品項 `step` 即停用；僅小數跳動單位（`step < 1`）顯示 `+1` 快捷鈕；移除品項一律透過獨立紅色「刪除」按鈕，刪除後提供 5 秒可點擊「復原」的 Toast。
- **今日已訂標記與訂貨紀錄**：點擊「傳送到 LINE」或「複製文字」時自動記錄該筆訂貨快照（保留最近 30 筆，跨日自動重置今日標記），於廠商分頁顯示「✓ 已訂」標記與上方「今日已訂（HH:mm）」提醒列，並在 `OrderHistoryModal` 支援依日期核對、單筆刪除、清空與「再訂這組」。送出後的 Toast 亦提供 5 秒一鍵「清空此家」選項。
- **防誤觸維護入口與匯入保護**：維護後台入口置於頁底低調區，並須經過 `AdminGuardModal`（預設長按 2 秒進度條解鎖，或選配 4 位數 PIN 鎖）；匯入 `.json` 設定檔須經二次確認顯示廠商與品項摘要後才覆蓋。
- **禁止原生瀏覽器彈窗**：嚴禁 `window.alert()`、`window.confirm()`、`window.prompt()`。

## 4. 訊息格式規則
- **無日期、無預設框架**：預設直接輸出純訂貨項目，不帶日期與問候語框架。
- **單位與跳動單位**：每個品項皆可自訂 `defaultUnit` 與 `step`。`0.5` 顯示為「半」（如 `海茸半斤`）；超過 1 且帶 `.5` 顯示為「N單位半」（如 `1斤半`）；單行無多餘空格。
