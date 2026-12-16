# 🦉 紫梟單字 PlumOwl — 英／德文 Duolingo 風格單字記憶軟體

專為 **iPhone 17 Pro Max（PWA 加入主畫面）** 與 **電腦瀏覽器（Excel 批次管理）** 打造的個人英／德雙語單字闖關軟體。

## 核心特色
- **💜 紫色貓頭鷹吉祥物（PlumOwl）＋ Duolingo 立體按壓風格**：動態表情回饋、連擊 Combo、彩帶慶祝與清脆答題音效。
- **📊 單字級別完整統計**：每個單字即時記錄 **出現過幾次 / 答對過幾次 / 答錯過幾次 / 正確率**，支援頑固錯題榜與一鍵錯題特訓。
- **🎚️ 可調式 TOEIC Level（400 / 550 / 700 / 850 / 950+）與德文 CEFR（A1–C1）**：覺得例句太深或太淺，隨時切換等級並用 Gemini AI 即時重寫例句！
- **🇩🇪 德文專屬強化**：`der`（藍）/ `die`（紅）/ `das`（綠）冠詞色塊、複數形、動詞三態（`haben/sein`）、專屬冠詞快閃挑戰與內建 `ä ö ü ß` 快捷鍵盤。
- **📑 Excel 匯入／匯出 + Google Sheets 雲端雙向同步**：支援直接拖拉 `.xlsx / .csv` 匯入，並透過 Google Apps Script 同步到 Google Sheets，同時安全保護 `GOOGLE_API_KEY` 不外洩於 GitHub Pages。

## 本機開發啟動（Windows 電腦）
```bash
npm install
npm run dev
```
> 本機開發伺服器會自動安全讀取根目錄的 `.env`（`GOOGLE_API_KEY`），且 `.env` 已加入 `.gitignore`，**絕對不會被打包或推送到 GitHub**。

## 免費部署到 GitHub Pages
1. 在 GitHub 建立一個新 Repository（例如 `plumowl-vocab`），推送本專案至 `main` 分支。
2. 到 Repository 的 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**。
3. 等待 Workflow 完成後，用 iPhone 17 Pro Max 的 Safari 打開網址，點「分享 → 加入主畫面」即可當作原生 App 使用！

## 連結 Google Sheets 同步與線上版 Gemini AI
請將 `gas/Code.gs` 貼入 Google Sheets 的 Apps Script，並在「專案設定 → 指令碼屬性」填入 `GOOGLE_API_KEY` 與 `SYNC_PIN`，部署為網頁應用程式後，將 `/exec` 網址填入 App 的「設定同步」頁即可。
