# 維護手冊

[專案首頁](../README.md) · [正式站](https://teach.takalawang.dev)

## 帳號與隱私

- 首次選擇報考類別與練習科目，可直接以訪客開始。瀏覽器會記住訪客的練習範圍。登入一律使用 Google，帳號偏好可跨裝置同步。
- 訪客答案只在分頁記憶體，重新整理、離站或換新回合會清除。登入按鈕可保存仍留在頁面的當回進度。顏色與字級偏好、公開題庫及程式資源會留在瀏覽器。
- 登入後，作答、筆記、草稿與複習資料同步到 D1。請等「儲存中」消失再換裝置。連線中斷時，原分頁已登入的更新暫存於 IndexedDB，連線恢復後重送。離線重開時不能驗證帳號，會進入訪客模式。圖檔需先連線開啟過。
- 申論不計分。可複製批改指令，外部 AI 的回饋可貼回「作答詳情」。本站不呼叫 AI。選擇題統計不代表教師資格考試成績。考點標籤以文字關鍵字匹配。
- 「我的」可匯出 JSON 或刪除帳號。多裝置請避免同時編輯同一回合或筆記，以最後成功同步的內容為準。

## 開發與發佈

使用 Node 24 與 npm，於儲存庫根目錄執行以下命令。題庫與原卷已建置好，本機啟動無須下載官方資料。

```sh
npm ci
npm test
npm run build
npx wrangler d1 execute teach-daily --local --file schema.sql -y
npm run dev
```

開啟終端顯示的 localhost 位址。修改前端後重新執行 npm run build。正式 Worker、網域及 D1 綁定在 wrangler.jsonc。推送至 main 後由 GitHub Actions 發布。現有 D1 已初始化，不需重建。新環境需使用自己的 account_id、database_id 與網域，先建空 D1 並執行 schema.sql。Cloudflare 控制台可檢視 Worker 請求與 D1 用量。未新增付費方案，實際用量依帳號共用額度計算。

### Google 登入

已設定 Google Identity Services 網頁用戶端，唯一授權 JavaScript 來源為 https://teach.takalawang.dev 。Worker 變數 GOOGLE_CLIENT_ID 為公開 ID，無需儲存 Client Secret。[隱私權政策](https://teach.takalawang.dev/privacy)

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
"$DATA/venv/bin/python" tools/figures.py
npm test
npm run build
```

1. 按年度和報考類科查詢，下載官方 PDF，以文件雜湊比對共用試卷。archives.py 另列整包內額外檔案，需核對封面及答案年份。95 年幼兒發展、100 年幼兒園教育原理、102 年幼兒園教育原理採整包補正。請保留此次補正的來源檔案。
2. 比對每年試題疑義決議，人工更新 tools/rulings.json。每行依序為場次、類科、科目關鍵字、選擇題號和修正答案。空類科代表適用各卷，AB 代表任一可接受，星號表示送分。切勿把申請人的主張當成委員會決議。
3. catalog.py 分欄抽取 PDF，核對答案題號，以 WebP 呈現原卷。匯入後檢查 public/coverage.csv 的轉錄及配對異常、隨機抽驗並核對新增年度。正式題號識別碼由場次、試卷內容雜湊和卷內順序組成，更新既有卷前需核對作答紀錄關聯。
4. 按原卷校正轉錄時，將變動欄位放在 `tools/errata.json`，鍵為完整題目 ID（卷內索引從 0 起）。必要時在 `tools/figures.py` 指定原卷頁碼。變更題目或答案時同步檢查 `public/explanations.json` 中對應的解題理由、計算和申論作答方向。不要以 AI 解析填補缺失的計分答案。
5. 執行 `npm test` 核對題目與解析的 ID 集合。瀏覽器測試檢查作答後顯示、考試中隱藏及離線讀取，部署驗證比對正式站與建置產物的解析檔。
6. 部署後在正式站用測試帳號驗證一回作答、重登、錯題、申論與刪除。不要將測試帳號留在正式站。

## 驗收紀錄

登入正式站後應以同一個 Google 帳號驗證跨裝置同步。

使用 npm test 驗證題庫與抽題。啟動本機服務後，執行 node tools/account.cjs 驗證訪客與無效登入請求。安裝 Playwright Chromium 及 WebKit 後執行 node tools/mobile.cjs 測試類別選科、立即回饋、模擬考改答與交卷、題庫篩選和申論。可在指令後指定本機網址，預設為 http://localhost:8787 。尚未進行實體手機驗收或逐題人工校對。

## GitHub Actions

- 只有 main 的部署工作會在執行 Wrangler 時讀取儲存庫密鑰 `CLOUDFLARE_API_TOKEN`。部署權限需限於目標 Cloudflare 帳戶。輪換時先替換 GitHub Secret，手動執行 main 流程且確認正式站正常後，再撤銷舊憑證。
- 提交前使用 `npm ci` 與 Node.js 24。測試使用本機 D1。正式部署不會套用 schema.sql，不會清空現有使用者紀錄。
- 若部署後驗證失敗，先在 Actions 查看失敗步驟與版本。確認服務異常時，可由 Cloudflare 的 Worker 部署紀錄回復上一個已知正常的版本，再提交修正。回復 Worker 不會回復資料庫。
- CI 的瀏覽器測試使用訪客流程，登入檢查涵蓋無效請求及設定。真實 Google 同意畫面與跨裝置登入另行驗收。

110 年國語文兩卷第 26–35 題的補充答案保存於 `tools/errata.json`，依[考生彙整](https://www.dcard.tw/f/teacher/p/236512958)與題文核對。共用卷第 26–30 題對應幼兒園卷第 31–35 題。日後若取得完整原始答案檔，請先比對再移除對應補正。

## 歷屆題目複核

判分沿用當年答案及釋復。對照歷史題目時，另查原始法規的生效日。涉及健康與安全的舊題請查當前主管機關指引，勿將考題選項直接當成操作指示。

| 題目 | 複核資料 |
| --- | --- |
| 115 年幼兒園「學習者發展與適性輔導」第 5 題，火災避難 | [內政部消防署說明](https://www.moi.gov.tw/News_Content.aspx?n=4&s=335768&sms=9009) |
| 同卷第 10 題，腸病毒 | [疾管署常見問答](https://www.cdc.gov.tw/Category/QAPage/uWGc1UXjKbX7uC1uTG5_2Q) |
| 112 年幼兒園「學習者發展與適性輔導」第 17、23 題 | [新竹臺大分院藥劑部](https://www.hch.gov.tw/?aid=626&iid=947&page_name=detail&pid=81)、[NIH 維生素 B12](https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/) |
| 111 年特教「學習者發展與適性輔導」第 4 題 | [教育部特殊教育學生及幼兒鑑定辦法](https://edu.law.moe.gov.tw/LawContent.aspx?id=FL009187)，請選歷史版本 |
| 108 年第二次幼兒發展與輔導第 11 題，蜂螫 | [NHS 昆蟲叮螫指引](https://www.nhs.uk/conditions/insect-bites-and-stings/) |
| 99 年幼兒發展與輔導第 11 題，題幹數據與答案有疑義 | [MSD Manual 的 Apgar 評分表](https://www.msdmanuals.com/professional/pediatrics/perinatal-problems/neonatal-resuscitation) |

## 公開儲存庫前

- 確認原創程式碼的授權與適用範圍，保留第三方授權。逐項核對 `public/original/`、題庫、解析、範例及截圖的再散布條件。若有不能公開的檔案，也要處理 Git 歷史與過去的發行包。
- 掃描完整 Git 歷史、Actions 紀錄與附件，確認不含憑證、個人作答或測試帳號。若曾提交憑證，先撤銷並輪替。確認安全通報信箱適合公開。
- 從乾淨的副本依[貢獻指南](../CONTRIBUTING.md)啟動訪客練習。確認外部 PR 無法取得部署金鑰，並檢查 main 分支的合併權限。
- 確認 [Issue 表單](https://github.com/TakalaWang/teach-daily/issues/new/choose)、安全通報及授權連結後再切換公開狀態。

### 啟用咖啡贊助

先用登出狀態打開維護者提供的 Buy Me a Coffee 個人頁，確認收款對象。將下方兩處 USERNAME 換成該頁的帳號，依 [GitHub 贊助按鈕說明](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/displaying-a-sponsor-button-in-your-repository) 將設定放在預設分支的 `.github/FUNDING.yml`。

```yaml
buy_me_a_coffee: USERNAME
```

在 README 的「參與專案」加入以下按鈕，並確認兩個入口都指向同一位收款者。

```md
[![請我喝杯咖啡](https://img.shields.io/badge/請我喝杯咖啡-FFDD00?logo=buymeacoffee&logoColor=222222)](https://buymeacoffee.com/USERNAME)
```
