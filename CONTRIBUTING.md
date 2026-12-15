# 參與教檢日常

[回報勘誤](https://github.com/TakalaWang/teach-daily/issues/new?template=question.yml) · [操作問題](https://github.com/TakalaWang/teach-daily/issues/new?template=bug.yml) · [功能提案](https://github.com/TakalaWang/teach-daily/issues/new?template=feature.yml)

## 第一次參與

挑一題你熟悉的考題，核對原卷與解析。若解析引用了不同年度的法規、算式不對或漏解選項，請附上題號、你看到的內容和更正依據。也可以在網站的解析下方按「建議修改」，用郵件回報。

請勿在公開討論貼上個人作答、帳號或登入資訊。遇到資料外洩或權限問題，請依[安全通報方式](SECURITY.md)私下聯絡。

## 在本機練習

使用 Node.js 24，在儲存庫根目錄執行以下指令。訪客練習不需要正式站金鑰或 Google 帳號。

```sh
npm ci
npm run build
npx wrangler d1 execute teach-daily --local --file schema.sql -y
npm run dev -- --port 8787
```

打開 [localhost:8787](http://localhost:8787)，按「開始練習」並完成一題。修改前端後請重新執行 `npm run build`，再重新整理。請保留 D1 指令的 `--local`。

## 從哪裡改

| 想改善的地方 | 先看這裡 |
| --- | --- |
| 首頁與練習範圍 | [Welcome](src/Welcome.tsx)、[Setup](src/Setup.tsx) |
| 題目排版與詳解 | [question](src/question.tsx)、[Explanation](src/Explanation.tsx) |
| 模擬考計時與結果 | [timing](src/timing.ts)、[ExamReport](src/ExamReport.tsx) |
| 錯題複習與同步 | [study](src/study.ts)、[sync](src/sync.ts)、[server](src/server.ts) |
| 轉錄與答案修正 | [轉錄勘誤](tools/errata.json)、[疑義決議](tools/rulings.json)、[題庫更新流程](docs/maintenance.md#題庫更新) |

修正題庫時保留題目 ID，避免既有作答失去對應。請核對同題的解析與跨卷版本，並附原卷頁碼或釋復公告。只修改產出的 bank.json 會在下次重建時被覆蓋。

## 送出 Pull Request

1. 從最新的 main 建立分支，每次聚焦一個問題。大幅改動作答流程前，先用 Issue 描述練習情境。
2. 執行 `npm test` 和 `npm run build`。修正邏輯時請補能重現問題的測試。介面變更請附手機畫面與驗證步驟。
3. 向 main 送出 PR，連結相關 Issue。CI 會另外測試本機 D1、Chromium 和 WebKit，無須自行部署。

請只提交有權分享的內容，並標明第三方來源。討論請遵守[社群守則](CODE_OF_CONDUCT.md)。

## Releases and diagnostics

Use Conventional Commits for squash titles. A `fix` increments the patch version, a `feat` the minor version and a breaking change the major version. Release Please maintains a version PR on main. Verified bot release PRs merge after CI. The resulting tag and GitHub Release are published automatically. Renovate may merge minor and patch updates after required checks. Major dependency upgrades and external contributions still need a maintainer.

Lighthouse CI audits the local production build of the homepage three times. The median must reach 75 for performance, 90 for accessibility and 90 for SEO. Download the Lighthouse artifact from the CI run within seven days.

Search Cloudflare Workers Logs for `runtime_error`. Browser exceptions and rejected promises are grouped by error type and generated line/column, up to five distinct reports per page load. Treat browser events as untrusted. The reporter omits messages, URLs, raw stacks and user content. Server events include the operation. Run `node --test .github/check-errors.mjs` to verify the payload locally.

The Worker deployment snapshots the serving version before publishing. A failed production check restores that version only if the failed version is still serving all traffic. D1 data stays in place. Failed main workflows open an assigned issue.
