# 音序 MUSICA 3.0

[下載 Windows 桌面 App](https://github.com/willy0099887/musica/releases/latest/download/MUSICA-Windows-x64-Setup.exe) · [使用指南與免安裝版](WINDOWS.md) · [開啟 GitHub Pages](https://willy0099887.github.io/musica/) · [部署紀錄](https://github.com/willy0099887/musica/actions) · [協作說明](CONTRIBUTING.md) · [版本紀錄](CHANGELOG.md)

繁體中文樂理練習室。GitHub Pages 由本專案的 main 分支產生，訪客不需要登入 ChatGPT 或訂閱 Plus。個人練習紀錄不會提交到 GitHub。先在舊網址的「偏好設定」匯出 JSON，再到新網址匯入；跨網域不會自動共用紀錄。

## 功能與資料

- 8 個主題、64 堂課，包含隨堂測驗、筆記、收藏和錯題複習；全站搜尋可用 Ctrl + K。
- 15 種音階與調式、21 種和弦、轉位、五度圈、可發聲鋼琴與吉他／Drop D／貝斯指板。
- 樂理聽辨、五線譜、節拍器、複拍子與 Swing。和弦工作台由使用者選擇四個位置後試聽或匯出 MIDI。
- 調音器、全站音量與靜音、專注計時、練習日誌及最近七天統計。
- 樂譜庫保留原站 23 份譜。圖像譜可翻頁、縮放、標記小節、跟拍；跟拍不是音符辨識。LOST AND FOUND 有四張來源照、七個閱讀頁、參考 PDF 與段落說明，從第 173 頁開始，影像只到 D 段開頭。
- 我的匯入：本機 Guitar Pro 與 MusicXML 交給 alphaTab，支援多聲部、靜音／獨奏、速度、段落循環；PDF 和圖片保留閱讀方式。
- 安裝型 PWA，首次連網後在設定頁等候「離線內容已就緒」。新版準備好時，關閉所有音序分頁再開啟即可。設定頁可另存第 9 版單檔 HTML。離線檔是舊版備援，不會隨新版自動升級。

## Windows 11 與 PowerShell

安裝 Node.js 24 與 Git for Windows。下載原始碼並解壓縮，或使用以下指令取得專案：

```powershell
git clone https://github.com/willy0099887/musica.git
Set-Location .\musica
npm.cmd ci
npm.cmd start
```

開啟終端機顯示的本機網址。開發時有即時更新。停止本機服務請按 Ctrl + C。

```powershell
npm.cmd run check
npm.cmd run preview
```

check 依序執行 TypeScript 型別檢查、Vite 正式建置、產生離線內容與測試。正式環境使用 HTTPS，測試麥克風與 PWA 時請用本機 localhost 或 HTTPS；不要直接開啟 dist 裡的 index.html。版本鎖定於 package-lock.json：React 19.3.1、TypeScript 7.1.2、Vite 8.4.6、alphaTab 1.9.0。

## 修改與維護

| 路徑 | 用途 |
| --- | --- |
| src/data/curriculum.json | 課程文字、測驗及固定 ID |
| src/data/songs.json、public/scores | 樂譜目錄、每小節座標、譜面與參考檔 |
| src/music.ts、src/tuning.ts、src/audio.ts | 音名、和弦、拍速、音準與音訊 |
| src/model.ts、src/store.tsx、src/backup.ts、src/files.ts | 進度、備份、計時及本機檔案 |
| src/pages、src/main.tsx、src/style.css | 頁面、路由與響應式樣式 |
| scripts/offline.mjs、scripts/service-worker.js | 快取檔案與離線更新 |
| archive/v2 | 第 9 版的單檔備援來源，請保留 |
| src-tauri、src/platform.ts、src/DesktopControls.tsx | 桌面程式、另存新檔與視窗控制 |
| .github/workflows/windows.yml、scripts/windows-check.ps1 | Windows 發行與安裝驗證 |
| .github/workflows/pages.yml | PR 測試與主分支自動發布 |

學習資料沿用瀏覽器 localStorage 的 musica-progress-v1（schema 1）。逐頁與跨頁跟拍分開儲存，V3 匯出檔包含兩者。匯入前會顯示摘要，還原前留一份本機備份。IndexedDB 的使用者譜檔不在 JSON 內，請另行保存原檔。原站、Pages、本機預覽和下載的單檔版各有自己的儲存空間。清除網站資料或使用無痕視窗可能使紀錄消失。

## 託管與回復

Pages 的發布來源選 GitHub Actions。合併到 main 後自動執行檢查，通過才發佈 dist；也可以在 Actions 重新執行。查看網站「更新紀錄」中的部署與程式變更連結。要復原時，回復造成問題的提交並讓檢查再跑一次，避免強制改寫歷史。原 ChatGPT Sites 是另一個獨立發布位置，不會隨 main 自動同步。

使用相對資源和雜湊網址，可部署於子目錄。GitHub Actions 不需要 ChatGPT、Gemini 或其他 AI 金鑰。請勿提交私人練習備份、未授權樂譜或任何密碼。套件授權隨建置輸出至 credits.txt，原有譜面與影像權利仍屬各權利人。
