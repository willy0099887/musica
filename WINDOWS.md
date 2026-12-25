# 音序 MUSICA｜Windows 11 x64 桌面 App

[下載安裝檔](https://github.com/willy0099887/musica/releases/latest/download/MUSICA-Windows-x64-Setup.exe) · [免安裝版](https://github.com/willy0099887/musica/releases/latest/download/MUSICA-Windows-x64.exe) · [發行紀錄](https://github.com/willy0099887/musica/releases)

## 選一個檔案即可

- **MUSICA-Windows-x64-Setup.exe**：雙擊安裝後，到「開始」搜尋 MUSICA，可釘選到工作列。移除時使用 Windows「設定 → 應用程式 → 已安裝的應用程式」。
- **MUSICA-Windows-x64.exe**：存到固定資料夾後雙擊開啟。個人資料保存在這台電腦的使用者帳號下，複製 EXE 不會帶走練習紀錄。

兩種版本都有獨立視窗，內建課程、譜面、字型和音源。日常練習可離線使用，無須登入 ChatGPT。若缺少 WebView2，請在連網時執行安裝版，讓它補齊元件。外部教學連結與更新下載需要網路。

本版未簽署程式碼，Windows 可能顯示「未知的發行者」。在下載資料夾開啟 PowerShell，可核對同一版 [SHA256SUMS.txt](https://github.com/willy0099887/musica/releases/latest/download/SHA256SUMS.txt) 的值；若不符請勿執行。

```powershell
Get-FileHash .\MUSICA-Windows-x64-Setup.exe -Algorithm SHA256
```

## 從網頁版搬移進度

1. 在平常練習的網址和瀏覽器，選「偏好設定 → 學習備份 → 匯出 JSON」。[GitHub Pages 版設定](https://willy0099887.github.io/musica/#settings)
2. 在 App 按 **Ctrl + ,**。若已有進度，先另存一份備份。暫停計時，選「匯入備份」，核對課程、筆記、練習與跟譜設定數量，按「確認還原」。
3. 還原會取代學習資料和同名跟譜設定，並非雙向同步。選錯時，可下載「上次還原前的備份」再匯入。
4. 個人的 Guitar Pro、MusicXML、圖片或 PDF 原檔請另外保存，按 **Ctrl + O** 進入匯入頁。內建的 23 份譜不用再匯入。

## 看譜和練習

3.0.1 起，按下琴鍵或指板就發聲，不需等放開。可先啟動節拍器或播放電子譜，再切到吉他指板練習。按「播放中」旁的名稱能回到原工具。試聽鍵旁的方形按鈕只停試聽，保留伴奏；音量旁的方形按鈕可全部停止。

| 在音序視窗按下 | 功能 |
| --- | --- |
| Ctrl + Shift + P | 視窗置頂或取消置頂，方便搭配錄音軟體看譜 |
| Esc | 全部停止（開啟對話框時先關閉對話框） |
| F11 | 進入或離開全螢幕 |
| Ctrl + O | 匯入樂譜頁 |
| Ctrl + K | 全站搜尋 |
| Ctrl + , | 偏好設定 |
| Alt + ← / → | 上一頁或下一頁 |

再次開啟程式會帶回原本的視窗。若調音器沒有訊號，請檢查 Windows 的麥克風權限和預設輸入裝置。

## 更新及開發

一般使用者：從「偏好設定 → 查看新版與下載」取得更新。先備份學習紀錄與譜檔，關閉桌面程式，再執行新版安裝檔或替換免安裝檔。網頁發布與電腦更新分開，App 不會在背景自動替換。

開發者：在 Windows 11 安裝 Node.js 24、Rust stable MSVC、含 C++ 桌面開發工具與 Windows SDK 的 Visual Studio Build Tools，以及 WebView2。於原始碼根目錄開啟 PowerShell：

```powershell
npm.cmd ci
npm.cmd run check
npm.cmd run desktop:dev
```

停止開發模式後執行 `npm.cmd run desktop:build`。安裝檔在 `src-tauri\target\release\bundle\nsis`。正式發行使用 GitHub Actions 的 Windows 工作流程：它會另外擷取安裝包中的主程式，驗證免安裝與實際安裝後的啟動、關閉及 SHA-256。安裝測試只限暫用的 Windows runner。

發行新版時同步調整 src-tauri/tauri.conf.json、Cargo.toml、Cargo.lock、介面版本及 CHANGELOG.md。保留 identifier 與資料格式。main 通過測試後才會發布新的 windows-v版本號；既有版本不覆蓋。詳見 [協作說明](CONTRIBUTING.md)。
