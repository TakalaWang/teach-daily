import { officialExample } from "./example";
import { createEmptyCard, fsrs, Rating, type Card } from "ts-fsrs";
export const groups: Record<string, string> = {
  "10": "幼兒園",
  "21": "特教身障",
  "22": "特教資優",
  "30": "國小",
  "40": "中等學校",
};
export type Paper = {
  source: string;
  id: string;
  year: string;
  groups: string[];
  sub: string;
  mins: number;
  pages: number;
  key: string;
  keys: number;
  qs: Item[];
};
type Item = {
  part: "選擇題" | "綜合題" | "非選擇題" | "寫作";
  ruling?: boolean;
  n: number;
  t: string;
  o: string[];
  a: string;
  c: string;
  simple: boolean;
};
export type Q = Item & { id: string; p: Paper; topic: string };
export type Picked = {
  v: string;
  unsure?: boolean;
  flag?: boolean;
  reason?: string;
  easy?: boolean;
  sec?: number;
};
export type Round = {
  id: string;
  ids: string[];
  i: number;
  title: string;
  start: number;
  end?: number;
  deadline?: number;
  seconds?: Record<string, number>;
  picks: Record<string, Picked>;
  checked: Record<string, boolean>;
};
export type Attempt = Picked & {
  id: string;
  at: number;
  q: string;
  r: string;
  ok: boolean | null;
};
export type Data = {
  practice_sessions: Record<string, Round>;
  attempts: Record<string, Attempt>;
  review_cards: Record<string, Card>;
  bookmarks: Record<string, boolean>;
  notes: Record<string, string>;
  essay_feedback: Record<string, string>;
  essay_drafts: Record<string, string>;
  preferences: Record<string, string>;
};
export type Change = {
  [K in keyof Data]: [K, string, Data[K][string] | null];
}[keyof Data];
export const empty = (): Data => ({
  practice_sessions: {},
  attempts: {},
  review_cards: {},
  bookmarks: {},
  notes: {},
  essay_feedback: {},
  essay_drafts: {},
  preferences: {},
});
export const topics =
  "皮亞傑 維高斯基 布魯納 鷹架 建構主義 課程設計 差異化教學 合作學習 教學法 形成性評量 信度 效度 常態分配 班級經營 行為主義 正增強 學習動機 自我效能 道德發展 依附 認知發展 融合教育 個別化教育 特殊教育法 自閉症 學習障礙 資優 教師法 教育基本法 教育機會均等 教育哲學 教育社會學 多元文化 性別平等 諮商 親師 幼兒園教保活動課程大綱 幼兒發展 機率 面積 分數 修辭 成語 讀音 字音 字形".split(
    " ",
  );
export const indexBank = (papers: Paper[]) =>
  papers.flatMap((p) =>
    p.qs.map((q, i) => ({
      ...q,
      // The paper-only pen and answer-sheet instructions precede the actual question.
      c: q.c.replace(
        /^(?:非選擇題|綜合題)\(占\d+分\)說明：.{0,260}?(?:該題不予計分|(?:不得|不可)擅自更改題號|並自行書寫題號後依序作答)。/u,
        "",
      ),
      t: q.t
        .replace(
          /^(寫作\(占\d+分\))說明：無須抄題，.{0,160}?題目：/u,
          "$1\n題目：",
        )
        .replace(/試題至此為止[。！]?$/u, ""),
      id: p.id + "-" + i,
      p,
      topic: topics.find((x) => (q.t + q.o.join("")).includes(x)) || p.sub,
    })),
  );
export const mark = (q: Q, v: string) =>
  !q.a || !q.o.length || !v ? null : q.a === "*" || q.a.includes(v);
const scheduler = fsrs();
export function review(q: Q, a: Attempt, card?: Card) {
  if (a.ok === null || q.a === "*") return null;
  return scheduler.next(
    card || createEmptyCard(new Date(a.at)),
    new Date(a.at),
    !a.ok
      ? Rating.Again
      : a.unsure
        ? Rating.Hard
        : a.easy
          ? Rating.Easy
          : Rating.Good,
  ).card;
}
export function round(qs: Q[], title = "每日練習", mins = 0): Round {
  const start = Date.now();
  return {
    id: crypto.randomUUID(),
    ids: qs.map((q) => q.id),
    i: 0,
    title,
    start,
    seconds: mins ? {} : undefined,
    deadline: mins ? start + mins * 60000 : undefined,
    picks: {},
    checked: {},
  };
}
export function history(d: Data) {
  return Object.values(d.attempts).sort((a, b) => b.at - a.at);
}
export function shuffle<T>(items: T[]) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[k]] = [arr[k], arr[i]];
  }
  return arr;
}
export function daily(
  all: Q[],
  d: Data,
  group: string,
  subject = "",
  now = Date.now(),
) {
  const latest = new Map(
    history(d)
      .reverse()
      .map((a) => [a.q, a]),
  );
  const pool = all.filter(
    (q) =>
      q.a &&
      q.o.length &&
      q.a !== "*" &&
      (!group || q.p.groups.includes(group)) &&
      (!subject || q.p.sub === subject),
  );
  const due = pool.filter((q) => +new Date(d.review_cards[q.id]?.due) <= now);
  const rank = (q: Q) =>
    latest.get(q.id)?.ok === false ? 0 : latest.get(q.id)?.unsure ? 1 : 2;
  due.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      +new Date(d.review_cards[a.id].due) - +new Date(d.review_cards[b.id].due),
  );
  const fresh = pool.filter((q) => !latest.has(q.id) && q.simple);
  const primary = fresh.filter((q) => parseInt(q.p.year) >= 110);
  const first = group
    ? undefined
    : primary.find(
        (q) => q.n === 12 && q.p.year === "115 年" && q.p.groups.length === 5,
      );
  const batch = [
    ...due,
    ...(!latest.size && first ? [first] : []),
    ...shuffle(primary),
    ...shuffle(fresh),
    ...shuffle(pool.filter((q) => !latest.has(q.id))),
  ];
  return [...new Set(batch)].slice(0, 10);
}
export function prompt(q: Q, v: string, mode: string) {
  const ref = officialExample(q);
  return [
    "請以臺灣教師資格考試閱卷教師的角度進行「" + mode + "」。",
    q.p.year +
      " " +
      q.p.groups.map((g) => groups[g]).join("、") +
      " " +
      q.p.sub +
      " 第" +
      q.n +
      "題",
    q.c,
    q.t,
    "我的作答：" + v,
    ref &&
      [
        ref.attribution,
        ref.source,
        ...ref.points,
        "請接受其他有理據的答案，範例並非唯一給分標準。",
      ].join("\n"),
    "依題內配分逐項檢視得分要點、概念錯誤、遺漏處及可行的修改方式，並提供一份考場可寫完的示範答案與複習方向。",
    mode === "模擬閱卷"
      ? "請估計各項及總得分，說明依據。"
      : "請著重" + mode + "，不用評分。",
    "這是模擬評閱。若缺少圖表、配分或評分規準，請說明限制，勿虛構官方資料。",
  ]
    .filter(Boolean)
    .join("\n\n");
}
