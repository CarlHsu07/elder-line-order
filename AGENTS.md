# AGENTS.md — 長輩專用「多廠商一鍵訂菜 LINE 訊息產生器」

本文件供後續協作與維護的 AI Agent 及開發者快速掌握專案規範與指令。

## 1. 常用指令
- 啟動開發伺服器：`npm run dev`
- TypeScript 型別檢查：`npx tsc --noEmit`（或 `npx tsc -b --noEmit`）
- 執行單元測試（Vitest）：`npm test`（單次執行：`npx vitest run`）
- 生產環境打包：`npm run build`
- Lint 檢查：`npm run lint`

## 2. 架構與資料不寫死規範
- **純前端無後端**：不得引入 Express、Firebase、資料庫伺服器或登入驗證；亦禁止使用 Redux、MUI、Ant Design 等重型依賴。
- **資料不寫死**：所有廠商、主題色、品項、單位（`defaultUnit`）、跳動單位（`step`）、快捷備註與選填文字範本，皆須由 `AppDatabase`（`localStorage` 持久化 + JSON 匯入/匯出）動態驅動。`src/data/defaultVendors.ts` 僅供首次初始化與「還原預設菜單」使用。
- **Tailwind 動態色票安全**：`themeColor` 樣式必須透過 `VENDOR_THEMES` 靜態對照表映射，嚴禁動態拼接 class 字串（如 `` `bg-${color}-600` ``）。

## 3. 適老化與防跑版 UI/UX 規範
- **3 段可調介面大小**：透過 `html[data-ui-scale]` 切換 `sm (14px)`、`md (16px 預設)`、`lg (18px)`，記憶於 `localStorage`，確保 `360px` 窄螢幕亦不發生水平溢出（`scrollWidth <= innerWidth`）。
- **防誤刪數量機制（方案 A）**：購物車 `[-]` 鈕最低只減至該品項 `step` 即停用；移除品項一律透過獨立紅色「刪除」按鈕，刪除後須提供 5 秒可點擊「復原」的 Toast。
- **防誤觸維護入口**：維護後台入口必須維持低調置於頁底，且須經過 `AdminGuardModal`（預設長按 2 秒進度條解鎖，或選配 4 位數 PIN 鎖），嚴禁於頂部視覺熱區放置搶眼入口按鈕。
- **高對比色彩**：主要文字維持高對比深色（如 `text-slate-950`、`text-slate-800`）與明亮背景；僅允許於明確停用狀態按鈕使用較淡色系。
- **禁止原生瀏覽器彈窗**：絕對禁止 `window.alert()`、`window.confirm()`、`window.prompt()`，所有提示與二次確認一律使用 `ConfirmModal` 或大字體 `Toast`。

## 4. 訊息格式規則
- **無日期、無預設框架**：預設直接輸出純訂貨項目，不帶日期與問候語框架。
- **單位與跳動單位**：每個品項皆可自訂 `defaultUnit` 與 `step`（跳動單位）。當數量為 `0.5` 時，必須格式化為「半」（例如 `海茸半斤`，不得寫成 `0.5斤`）；超過 1 且帶有 `.5` 時格式化為「N單位半」（例如 `1斤半`）。
- **單行格式**：每筆品項嚴格自成一行，無多餘空格（如 `木耳1斤`、`香菇5斤`、`玉米筍5盒`、`海茸半斤`）；若有快捷備註則以括號接在該行後方。
