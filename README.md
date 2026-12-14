[![教檢日常 · 臺灣教師資格考試練習](docs/images/header.svg)](https://teach.takalawang.dev)

<div align="center">

**用手機練習臺灣教師資格考試歷屆試題。免登入就能作答，交卷後逐題看解析。**

[![CI & CD](https://github.com/TakalaWang/teach-daily/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/TakalaWang/teach-daily/actions/workflows/ci.yml)
[![程式碼授權 MIT](https://img.shields.io/badge/code-MIT-106457)](LICENSE)
[![試卷 348 份](https://img.shields.io/badge/試卷-348_份-106457)](https://teach.takalawang.dev/coverage.csv)
[![題目 12,358 題](https://img.shields.io/badge/題目-12%2C358_題-106457)](#題庫範圍)

**[開始練習](https://teach.takalawang.dev)**　·　[回報勘誤](https://github.com/TakalaWang/teach-daily/issues/new?template=question.yml)　·　[參與開發](CONTRIBUTING.md)　·　[維護手冊](docs/maintenance.md)

</div>

<p align="center">
  <img src="docs/images/start.png" width="24%" alt="首頁的報考類別與模擬考入口">
  <img src="docs/images/practice.png" width="24%" alt="國小教育理念與實務選擇題">
  <img src="docs/images/exam.png" width="24%" alt="模擬考試卷、題數與時間">
  <img src="docs/images/essay.png" width="24%" alt="分段顯示的申論小題與作答欄">
</p>

## 用手機準備教檢

預設練習國小全部科目。按「開始練習」先做十題，或從「模擬考」選卷，[查看題型並調整時間](docs/images/preparation.png)。

| 使用情境 | 操作方式 |
| --- | --- |
| 每天練習 | 優先複習所選範圍內的到期錯題，再補新題。點選答案立即訂正。 |
| 計時模擬考 | 可改答與跳題。最後一題按「交卷」檢查未答題，也能從題號導覽提前交卷，時間到自動交卷。 |
| 查考古題 | 依類科、年度、科目、題型與關鍵字篩選。下滑自動載入，完整試卷進入模擬考，篩選後可按題數隨機練習。 |
| 複習錯題 | 從結果頁重練，或依錯誤原因、收藏與學習紀錄找出弱點。 |
| 練習申論 | 保存作答、複製 AI 回饋指令，另行貼回評語。申論不計分，網站不會自動把答案傳給 AI。 |

**訪客免登入。** 裝置會記住練習範圍，重新整理會清除訪客作答。用 Google 登入可儲存本回與跨裝置同步，並能在「我的」匯出或刪除資料。詳見[隱私權政策](https://teach.takalawang.dev/privacy)。

## 參與專案

| 我想… | 從這裡開始 |
| --- | --- |
| 幫忙校對 | 對照[逐卷清冊](https://teach.takalawang.dev/coverage.csv)，[回報題目或解析問題](https://github.com/TakalaWang/teach-daily/issues/new?template=question.yml) |
| 改善操作 | [回報網站問題](https://github.com/TakalaWang/teach-daily/issues/new?template=bug.yml) 或 [提出功能建議](https://github.com/TakalaWang/teach-daily/issues/new?template=feature.yml) |
| 修改程式 | 從[貢獻指南](CONTRIBUTING.md)找到對應元件、測試和送出 PR 的方式 |

[社群守則](CODE_OF_CONDUCT.md) · [安全通報](SECURITY.md) · [資料來源與授權](#資料來源與授權)

### 支持開發者

[![請我喝杯咖啡](https://img.shields.io/badge/☕_請我喝杯咖啡-DCF6E3?style=for-the-badge)](https://portaly.cc/TakalaWang/support)　[更多作品](https://portaly.cc/TakalaWang)

教檢日常的功能都免費。若這個工具幫你省下備考時間，歡迎單次贊助 [TakalaWang](https://github.com/TakalaWang)，支持我維護開源專案。

## 逐題解析

練習答完直接看[解題思路](docs/images/explanation.png)。模擬考交卷後，點結果頁的題目查看解析，漏答題也能看。申論、作文提供參考作答方向，另有官方範例的題目會分開標示。

12,358 筆題目都有預先整理的 AI 解析，首次快取後離線可讀。解析尚未逐題人工審查，不用於判分。相同題幹、選項、題組、題圖與答案的跨卷題目可共用解析。

點解析下方的「建議修改」會開啟郵件草稿，帶入類科、年度、科目、題號、題目 ID 和目前解析。填好後請自行送出。一般意見可從「我的」寄信給站長。

## 安裝與模擬考結果

在「我的」點「安裝教檢日常」。iPhone 或 iPad 可在 Safari 點「分享」→「加入主畫面」。首次連線並完成快取後，離線仍可開啟題庫與練習。題圖只保留近期瀏覽的頁面，Google 登入與跨裝置同步需要網路。

交卷後可看總用時、各大題作答進度和分秒。答對率以有答案且可計分的選擇題為分母，未答計分題也包含在內。申論與送分題不列入。模擬考離開畫面仍繼續倒數，時間計入目前題目，重訪時累加。舊紀錄沒有完整計時資料，不會補算。

[交卷畫面範例](docs/images/results.png) · [安裝與 App 打包說明](docs/pwa.md)

## 題庫範圍

涵蓋民國 94–115 年的國小、中等學校、幼兒園、特教身障與特教資優。107 年僅有範例，108 年分兩場。

| 試卷 | 選擇題欄位 | 非選擇、綜合及作文欄位 | 合計 |
| ---: | ---: | ---: | ---: |
| 336 份歷屆卷及 12 份範例 | 10,806 | 1,552 | 12,358 |

試題來自[教育部歷屆試題](https://tqa.rcpet.edu.tw/TEA_Exam/TEA03.aspx)及[試題疑義釋復](https://tqa.rcpet.edu.tw/TEA_Exam/TEA04.aspx)。全部選擇題均已收錄參考答案。圖表、特殊符號及題組可能有轉錄偏差，請對照原卷。歷屆法規適用時間不同，請留意題目年度。

[官方答題範例](https://tqa.rcpet.edu.tw/TEA_Exam/TEA06.aspx)已整理至 112 年國小「課程教學與評量」非選第 3 題及中等學校同題。本站為獨立練習工具，成績僅供複習參考。

<details>
<summary>桌機版題庫</summary>

![桌機版題庫篩選與模擬考入口](docs/images/desktop.png)

</details>

## 開發

採用 React、TypeScript、Tailwind CSS 和 [SmoothUI](https://smoothui.dev/) 的 Animated Tabs、Smooth Button、Reveal Text 和 Progress。Hono 在 Cloudflare Workers 上處理 Google 登入與同步，D1 儲存個人紀錄，ts-fsrs 安排複習。

使用 Node.js 24，在專案根目錄執行下列命令。題庫與原卷已隨專案附上。

```sh
npm ci
npm test
npm run build
npx wrangler d1 execute teach-daily --local --file schema.sql -y
npm run dev
```

## 測試與發布

[GitHub Actions](.github/workflows/ci.yml) 會對送往 main 的 PR 執行題庫驗證、型別檢查、建置、本機 D1 驗證和 Chromium、WebKit 操作測試。PR 不使用部署金鑰。

main 的程式變更通過檢查後，流程會部署到 Cloudflare 並核對正式站的前端版本、題庫、訪客狀態及 Google 登入設定。純文件更新略過正式部署。手動重跑請在 [Actions](https://github.com/TakalaWang/teach-daily/actions/workflows/ci.yml) 選擇 main。

[部署與題庫更新](docs/maintenance.md) · [產品範圍](PRODUCT.md) · [介面設計](DESIGN.md) · [SmoothUI 授權](src/smoothui/LICENSE)

## 資料來源與授權

本專案的原創程式碼採用 [MIT 授權](LICENSE)。專案內的 [SmoothUI 元件](src/smoothui/LICENSE) 保留原作者的 MIT 授權。

試題、原卷圖檔、引文、官方答案和答題範例來自[題庫範圍](#題庫範圍)所列來源。這些資料與 AI 解析不納入程式碼授權。重製或散布前，請分別確認來源與使用條件。
