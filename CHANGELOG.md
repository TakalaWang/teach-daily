# 更新紀錄

## [1.2.4](https://github.com/TakalaWang/teach-daily/compare/v1.2.3...v1.2.4) (2026-12-28)


### Performance Improvements

* prevent startup layout shift and reuse question text during indexing ([#20](https://github.com/TakalaWang/teach-daily/issues/20)) ([cb4a4e4](https://github.com/TakalaWang/teach-daily/commit/cb4a4e4b70fbb50272c9aafa34cf4a5c73379ae2))

## [1.2.3](https://github.com/TakalaWang/teach-daily/compare/v1.2.2...v1.2.3) (2026-12-27)


### Bug Fixes

* **deps:** update compatible updates ([#17](https://github.com/TakalaWang/teach-daily/issues/17)) ([4e8f206](https://github.com/TakalaWang/teach-daily/commit/4e8f206c7fd0cd87db5b44a800cb4080503c10ef))

## [1.2.2](https://github.com/TakalaWang/teach-daily/compare/v1.2.1...v1.2.2) (2026-12-20)


### Bug Fixes

* **deps:** update compatible updates ([#15](https://github.com/TakalaWang/teach-daily/issues/15)) ([440b79f](https://github.com/TakalaWang/teach-daily/commit/440b79f2abcb0c572b8c087d4484bd1308cf7a97))

## [1.2.1](https://github.com/TakalaWang/teach-daily/compare/v1.2.0...v1.2.1) (2026-12-19)


### Bug Fixes

* require Node 26.15.1 or later on the 26.x line ([#13](https://github.com/TakalaWang/teach-daily/issues/13)) ([42aeb94](https://github.com/TakalaWang/teach-daily/commit/42aeb94315ceab54260a9cd9e473e945b6fe0654))

## [1.2.0](https://github.com/TakalaWang/teach-daily/compare/v1.1.0...v1.2.0) (2026-12-15)


### Features

* automate verified releases and production recovery ([#8](https://github.com/TakalaWang/teach-daily/issues/8)) ([e5ae0a8](https://github.com/TakalaWang/teach-daily/commit/e5ae0a8d31e073ef1e70429b2868c6bc4b1850c2))


### Bug Fixes

* run required PR checks on validated automation commits ([#10](https://github.com/TakalaWang/teach-daily/issues/10)) ([8f41019](https://github.com/TakalaWang/teach-daily/commit/8f4101950e87ab8d36ea767e6e0018a47225639d))

## [1.1.0](https://github.com/TakalaWang/teach-daily/compare/v1.0.0...v1.1.0) (2026-12-15)


### Features

* automate releases, report runtime errors and audit pages with Lighthouse CI ([#5](https://github.com/TakalaWang/teach-daily/issues/5)) ([3555f14](https://github.com/TakalaWang/teach-daily/commit/3555f14848ba241bbd730e8fc005f403b7c2417f))

## [1.0.0](https://github.com/TakalaWang/teach-daily/releases/tag/v1.0.0) · 2026-12-15

首次正式發行，支援手機與桌面瀏覽器，可安裝為 PWA。

- 收錄 348 份試卷與範例，共 12,358 個作答欄位。提供選擇題即時訂正、申論作答及 AI 輔助解析。
- 每回十題優先安排到期錯題。模擬考可調整時間，交卷後查看各大題用時與結果。
- 免登入即可練習。登入 Google 後可同步、匯出及刪除個人紀錄。
- 新增每日官方試卷比對與 GitHub Issue 通知，並提供 Renovate 更新設定。

解析仍需人工核對。申論不自動評分，題庫與原卷不在程式碼 MIT 授權範圍內。
