# 教檢日常｜資料來源與著作權

教檢日常是獨立維護的教師資格考試練習工具。考試資訊與評分以主辦單位公告為準。

## 授權範圍

[MIT 授權](LICENSE)適用於本專案的原創程式碼。取用程式碼時請保留著作權與授權聲明。[SmoothUI](src/smoothui/LICENSE) 保留原作者的授權，其他第三方元件依各自授權條件使用。

題庫、原卷影像、參考答案、範例、解析及截圖中的試題素材均不納入上述程式碼授權。依[智慧財產局說明](https://www.tipo.gov.tw/tw/copyright/692-16866.html)，依法令舉行的考試試題本身不受著作權保護。試題引用的文章、插圖、照片，以及另行撰寫的解答或示例，可能有獨立的權利。專案未逐一確認這些素材的再散布權利，使用前請確認適用條件。

## 題庫來源

| 內容 | 來源及整理方式 |
| --- | --- |
| 歷屆試題與原卷 | [教師資格考試歷屆試題及參考答案](https://tqa.rcpet.edu.tw/TEA_Exam/TEA03.aspx)。題文轉錄至 `public/bank.json`，原卷與答案頁轉成 `public/original/` 下的 WebP 圖片。可查閱[逐卷清冊](public/coverage.csv)。 |
| 答案與更正 | 對照[各科試題疑義及釋復](https://tqa.rcpet.edu.tw/TEA_Exam/TEA04.aspx)整理。部分答案另經核對補正，來源與處理方式見[維護手冊](docs/maintenance.md)。 |
| 申論範例 | [教師資格考試專案辦公室公布的範例](https://tqa.rcpet.edu.tw/TEA_Exam/TEA06.aspx)以摘要呈現，詳見 [src/example.ts](src/example.ts)。 |
| 逐題解析 | `public/explanations.json` 為 AI 輔助整理的學習參考，未經逐題人工審查，不代表官方評分標準。 |

## 著作權疑義與下架申請

請私下寄信至 [ccwangtakala@gmail.com](mailto:ccwangtakala@gmail.com?subject=%E6%95%99%E6%AA%A2%E6%97%A5%E5%B8%B8%20%E8%91%97%E4%BD%9C%E6%AC%8A%E9%80%9A%E5%A0%B1)，提供以下資訊，方便維護者定位及處理。

- 網址或檔案路徑，或試卷年度、類科、科目與題號。
- 涉及的作品、原始出處，以及權利或代理關係說明。
- 希望更正、補註或移除的範圍，以及可聯絡的電子郵件。

請勿在公開 Issue 張貼個人資料或權利證明文件。維護者會核對網站和儲存庫中的相關內容，依查核結果補註、更正或移除，並回覆來信。一般轉錄或解析勘誤可使用[題目回報表單](https://github.com/TakalaWang/teach-daily/issues/new?template=question.yml)。
