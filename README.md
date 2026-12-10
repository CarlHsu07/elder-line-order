# 長輩專用「多廠商一鍵訂菜 LINE 訊息產生器」

專為台灣長輩日常透過 LINE 向多家攤商訂貨設計的純前端 PWA 網頁應用程式。完全免打字、字體超大、高對比、各廠商購物車獨立保存，且支援每個品項獨立設定「單位」與「跳動單位」（例如海茸每次加 `半斤`，自動輸出 `海茸半斤` 而非 `0.5斤`）。

## 主要特色
- **極簡免打字流程**：點選廠商 ➔ 點選品項 ➔ 微調數量 ➔ 一鍵複製或傳送到 LINE。
- **直接輸出純淨訂貨項目**：無日期、無多餘問候框架，每項自成一行：
  ```text
  木耳1斤
  香菇5斤
  玉米筍5盒
  海茸半斤
  ```
- **每品項獨立單位與跳動單位**：後台可為每項商品分別設定單位（斤、盒、把、顆等）與跳動單位（`0.5`、`1`、`2`、`5` 等），`0.5` 自動轉為「半」。
- **多廠商獨立購物車**：切換廠商互不干擾，並同步保存於 `localStorage`。
- **家屬維護後台**：支援廠商/品項 CRUD、排序、JSON 設定檔匯出/匯入（含格式驗證與中文錯誤提示）與還原預設。

## 本機開發與驗證指令
```bash
npm install
npm run dev          # 啟動本地開發伺服器
npm run typecheck    # TypeScript 型別檢查 (tsc -b --noEmit)
npm test             # 執行 Vitest 單元測試
npm run build        # 生產環境打包 (輸出至 dist/)
```

## 免費部署指南

### 部署至 Vercel（最推薦）
1. 登入 [Vercel](https://vercel.com/) 並點選 **Add New Project**。
2. 選擇此 GitHub Repository (`elder-line-order`)，Framework Preset 會自動偵測為 **Vite**。
3. 直接點擊 **Deploy** 即可取得 HTTPS 網址，手機開啟後可使用瀏覽器「加入主畫面」作為 PWA 全螢幕 App 使用。

### 部署至 GitHub Pages
1. 若專案部署於子路徑（例如 `https://<帳號>.github.io/elder-line-order/`），請於 `vite.config.ts` 加入 `base: '/elder-line-order/'`。
2. 執行 `npm run build` 後將 `dist/` 發布至 `gh-pages` 分支，或於 GitHub Repository 的 **Settings ➔ Pages** 設定 GitHub Actions 自動建置。
