# 教檢日常

正式站 [teach.takalawang.dev](https://teach.takalawang.dev) · [題庫清冊](https://teach.takalawang.dev/coverage.csv)

訪客開站可直接答題，點選「全部類科」能限定報考類科。在第一題選答案前設定最方便。每日一回最多 10 題，依到期錯題、其他到期題、未作答題目排序。題庫可自選年度、科目和題型，點開試卷後能逐題練習或計時模擬考。舊考題採當時規定，答題時請注意法規版本。

## 帳號與隱私

- 首次登入選「首次使用，建立通行密鑰」。跨裝置使用同一把已同步的通行密鑰。另建一把會成為新帳號。未提供密鑰遺失後的人工帳號復原。
- 訪客答案只在分頁記憶體，重新整理、離站或換新回合會清除。登入按鈕可保存仍留在頁面的當回進度。顏色與字級偏好、公開題庫及程式資源會留在瀏覽器。
- 登入後，作答、筆記、草稿與複習資料同步到 D1。請等「儲存中」消失再換裝置。連線中斷時，原分頁已登入的更新暫存於 IndexedDB，連線恢復後重送。離線重開時不能驗證帳號，會進入訪客模式。圖檔需先連線開啟過。
- 申論不計分。可複製批改指令，外部 AI 的回饋可貼回「作答詳情」。本站不呼叫 AI。選擇題統計不代表教師資格考試成績。考點標籤以文字關鍵字匹配。
- 「我的」可匯出 JSON 或刪除帳號。多裝置請避免同時編輯同一回合或筆記，以最後成功同步的內容為準。

## 開發與發佈

使用 Node 24 與 npm，於本目錄執行以下命令。題庫與原卷已建置好，本機啟動無須下載官方資料。

```sh
npm ci
npm test
npm run build
npx wrangler d1 execute teach-daily --local --file schema.sql -y
npm run dev
```

開啟終端顯示的 localhost 位址。修改前端後重新執行 npm run build。保持本機 origin 用於 WebAuthn，開發命令已關閉依正式網域覆寫 origin 的行為。正式 Worker、網域及 D1 綁定在 wrangler.jsonc。確認 Wrangler 登入 TakalaWang 帳號後以 npm run deploy 發佈。現有 D1 已初始化，不需重建。新環境需使用自己的 account_id、database_id 與網域，先建空 D1 並執行 schema.sql。Cloudflare 控制台可檢視 Worker 請求與 D1 用量。未新增付費方案，實際用量依帳號共用額度計算。

### Google 登入

已設定 Google Identity Services 網頁用戶端，唯一授權 JavaScript 來源為 https://teach.takalawang.dev 。Worker 變數 GOOGLE_CLIENT_ID 為公開 ID，無需儲存 Client Secret。Google 與通行密鑰帳號分開保存。[隱私權政策](https://teach.takalawang.dev/privacy)

### 官方答題範例

112 年國小「課程教學與評量」非選第 3 題收錄[教師資格考試專案辦公室《素養導向試題問答集及試題範例》](https://tqa.rcpet.edu.tw/TEA_Exam/TEA06.aspx)第 11–13 頁的答題摘要。中等學校同題引用國小範例。未找到涵蓋所有年度的官方申論解答集。

## 題庫更新

資料來自[教育部歷屆試題](https://tqa.rcpet.edu.tw/TEA_Exam/TEA03.aspx)與[各科疑義釋復](https://tqa.rcpet.edu.tw/TEA_Exam/TEA04.aspx)。使用 Python 3.13、uv 與 Poppler 的 pdftotext。從新的暫存資料夾重新盤點可避免沿用舊資料。失敗時沿用同一 DATA 重新執行，核對缺漏後才發布。

```sh
export DATA="$(mktemp -d)"
uv venv "$DATA/venv" --python 3.13
uv pip install --python "$DATA/venv/bin/python" -r tools/requirements.txt
python3 tools/collect.py
python3 tools/archives.py
python3 tools/appeals.py
RENDER=1 "$DATA/venv/bin/python" tools/catalog.py
npm test
npm run build
```

1. 按年度和報考類科查詢，下載官方 PDF，以文件雜湊比對共用試卷。archives.py 另列整包內額外檔案，需核對封面及答案年份。95 年幼兒發展、100 年幼兒園教育原理、102 年幼兒園教育原理採整包補正。請保留此次補正的來源檔案。
2. 比對每年試題疑義決議，人工更新 tools/rulings.json。每行依序為場次、類科、科目關鍵字、選擇題號和修正答案。空類科代表適用各卷，AB 代表任一可接受，星號表示送分。切勿把申請人的主張當成委員會決議。
3. catalog.py 分欄抽取 PDF，核對答案題號，以 WebP 呈現原卷。匯入後檢查 public/coverage.csv 的轉錄及配對異常、隨機抽驗並核對新增年度。正式題號識別碼由場次、試卷內容雜湊和卷內順序組成，更新既有卷前需核對作答紀錄關聯。
4. 部署後在正式站用測試帳號驗證一回作答、重登、錯題、申論與刪除。不要將測試帳號留在正式站。

## 驗收紀錄

2026 年 12 月 13 日正式站以 Chromium 虛擬通行密鑰驗證註冊、保存訪客本回、錯題排程、筆記、收藏、申論指令、登出重登、隔離未登入瀏覽器與帳號刪除。已確認測試資料清除。正式站題庫 SHA-256 與本機相符。公開 DNS 與 TLS 正常，測試時本機 macOS 仍保留建立網域前的負快取，正式瀏覽器測試指定公開 DNS 查得的 Cloudflare 位址。

本機通過 5 項 Vitest 測試，Chromium 模擬寬度 320、375、390、430、1360 px，WebKit 與 Chromium 測試訪客重整、篩選、模擬考交卷和關鍵字搜尋，Chromium 測試離線重開。axe-core 對四個主頁初始狀態未報錯。尚未進行實體 iPhone 或 Android 驗收、完整 WCAG 人工稽核、負載測試及逐題人工校對。

本機瀏覽器回歸測試需先安裝 Playwright 的 Chromium 與 WebKit，並將本機伺服器啟動於 localhost:8787。執行 node tools/mobile.cjs 與 node tools/account.cjs。後者會建立並刪除一個本機測試帳號。
