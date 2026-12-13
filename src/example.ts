import type { Q } from "./study";

export function officialExample(q: Q) {
  if (
    q.o.length ||
    q.p.year !== "112 年" ||
    q.p.sub !== "課程教學與評量" ||
    q.n !== 3 ||
    !q.t.startsWith("林老師參加研習後") ||
    !q.t.includes("評量即學習")
  )
    return null;
  return {
    source:
      "教師資格考試專案辦公室試題研發組《素養導向試題問答集及試題範例》（113 年 1 月 31 日），第 11–13 頁",
    attribution: q.p.groups.includes("30")
      ? "官方答題範例摘要"
      : "國小同題的官方範例摘要",
    points: [
      "概念（4 分）｜讓學生運用評量結果檢視自己的思考過程，主動調整下一步的學習。",
      "策略（6 分）｜至少寫出三種具體做法。例如讓各組依事先公布的規準自評報告、用提問引導學生反思資料分析的方法、在觀摩其他組的報告後說明自己會如何修改。",
    ],
  };
}
