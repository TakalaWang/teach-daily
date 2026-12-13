# 教檢日常 PWA

[正式站](https://teach.takalawang.dev/) · [應用程式資訊清單](https://teach.takalawang.dev/manifest.webmanifest) · [Service Worker](https://teach.takalawang.dev/sw.js)

## 安裝

- iPhone 和 iPad 在 Safari 點分享，選「加入主畫面」。若有「作為網頁 App 打開」選項，請開啟。
- Android 在 Chrome 開啟網站，進入「我的」點「安裝教檢日常」，也可從瀏覽器選單加入主畫面。
- Chrome 或 Edge 桌面版可使用網址列的安裝入口。

首次安裝請連線等待快取完成。下載完成的更新會在下次開啟或重新整理時顯示，不會自動中斷作答。訪客答案不會因為安裝而永久保存。登入後請確認同步完成再換裝置。

## 打包成商店版本

1. 使用 [PWABuilder](https://www.pwabuilder.com/) 檢查正式站網址 `https://teach.takalawang.dev/`。網站由 Cloudflare Workers 提供登入、同步與題庫，商店版仍需維持正式站服務。
2. 選定發行平台與永久應用程式識別碼，再產生對應的原生專案。Android 的 Trusted Web Activity 需要依實際應用程式簽章設定 Digital Asset Links。iOS 需要在 Xcode 設定團隊與簽署。
3. 使用正式簽章測試登入、回到 App、離線啟動及同步。在內嵌瀏覽器中不得直接執行 Google OAuth，請依 [Google OAuth 政策](https://developers.google.com/identity/protocols/oauth2/policies) 使用支援的系統授權流程。
4. 匯出並簽署安裝檔後，依目標商店要求準備隱私揭露、截圖和審核資料。不要把簽章金鑰、憑證或密碼提交到 GitHub。

## 維護

正式環境使用 Vite PWA 外掛及 Workbox。預先快取網站程式、圖示與題庫，依使用情況快取最近 100 張原卷頁面。API 與第三方登入不進入 Service Worker 快取。透過 [CI 工作流程](../.github/workflows/ci.yml) 檢查安裝條件與離線啟動。
