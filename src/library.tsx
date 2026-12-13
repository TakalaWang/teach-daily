import { Example } from "./ui";
import { officialExample } from "./example";
import { useState } from "react";
import { Search, Shuffle, Clock3, BookOpen, ChevronDown } from "lucide-react";
import { Group, label, Line, title, date, letters } from "./ui";
import {
  shuffle,
  history,
  type Q,
  type Paper,
  type Data,
  type Attempt,
} from "./study";
type Start = (qs: Q[], name: string, minutes?: number) => void;
type Props = { all: Q[]; start: Start; d: Data; group: string };
export function Library({
  all,
  start,
  d,
  group,
  papers,
  choose,
  open,
}: {
  papers: Paper[];
  choose: (v: string) => void;
  open: (p: Paper) => void;
} & Props) {
  const [year, Y] = useState(""),
    [sub, S] = useState(""),
    [type, T] = useState(""),
    [state, F] = useState(""),
    [text, U] = useState(""),
    [count, N] = useState(10),
    [limit, L] = useState(24);
  const seen = new Set(history(d).map((a) => a.q));
  const eligible = papers.filter(
    (p) =>
      (!group || p.groups.includes(group)) &&
      (!year || year === p.year) &&
      (!sub || p.sub === sub),
  );
  const set = new Set(eligible);
  const word = text.trim().normalize("NFKC").toLowerCase();
  const list = all.filter(
    (q) =>
      set.has(q.p) &&
      (!type || !!q.o.length === (type === "選擇題")) &&
      (!state || seen.has(q.id) === (state === "已作答")) &&
      (!word ||
        [q.t, ...q.o, q.c, q.topic]
          .join("")
          .normalize("NFKC")
          .toLowerCase()
          .includes(word)),
  );
  const filtered = !!(word || type || state);
  return (
    <section>
      <h1>歷屆題庫</h1>
      <p>民國 94–115 年 · {papers.length} 份試卷與範例</p>
      <button
        onClick={() => start(
          all.filter(q => officialExample(q) && q.p.groups.includes(group === "40" ? "40" : "30")),
          "官方範例練習"
        )}
      >
        練習官方範例題 · 評量即學習 →
      </button>
      <div className="search">
        <Search />
        <input
          placeholder="搜尋題目、選項或考點"
          aria-label="關鍵字"
          value={text}
          onChange={(e) => U(e.target.value)}
        />
      </div>
      <div className="filters">
        <Group v={group} set={choose} />
        <select
          aria-label="年度"
          value={year}
          onChange={(e) => Y(e.target.value)}
        >
          <option value="">全部年度</option>
          {[...new Set(papers.map((p) => p.year))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="科目"
          value={sub}
          onChange={(e) => S(e.target.value)}
        >
          <option value="">全部科目</option>
          {[...new Set(papers.map((p) => p.sub))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="題型"
          value={type}
          onChange={(e) => T(e.target.value)}
        >
          <option value="">所有題型</option>
          <option>選擇題</option>
          <option>非選擇題</option>
        </select>
        <select
          aria-label="作答狀態"
          value={state}
          onChange={(e) => F(e.target.value)}
        >
          <option value="">作答狀態</option>
          <option>未作答</option>
          <option>已作答</option>
        </select>
      </div>
      <div className="row tools">
        <select
          aria-label="練習題數"
          value={count}
          onChange={(e) => N(+e.target.value)}
        >
          {[5, 10, 20, 30, 50].map((n) => (
            <option value={n} key={n}>
              {n} 題
            </option>
          ))}
        </select>
        <button
          className="primary"
          disabled={!list.length}
          onClick={() => start(shuffle(list).slice(0, count), "自訂練習")}
        >
          <Shuffle />
          隨機練習
        </button>
      </div>
      <small>
        符合 {list.length} 題 · 107 年僅有範例題。歷屆法規請以當年度為準。
      </small>
      {!list.length && <p>沒有符合的題目，請放寬篩選條件。</p>}
      {filtered
        ? list.slice(0, limit).map((q) => (
            <details key={q.id}>
              <summary>
                {q.t.slice(0, 60)}
                <small>{title(q)}</small>
              </summary>
              <p>{q.t}</p>
              {q.o.map((o, i) => (
                <p key={i}>
                  {letters[i]}　{o}
                </p>
              ))}
              <button onClick={() => start([q], "單題練習")}>練習這題</button>
              {officialExample(q) ? (
                <Example q={q} />
              ) : (
                <details>
                  <summary>查看答案</summary>
                  {q.a === "*" ? "送分" : q.a || "未提供標準答案"}
                </details>
              )}
            </details>
          ))
        : eligible.slice(0, limit).map((p) => (
            <details key={p.id}>
              <summary>
                {p.year}　{p.sub}
                <small>
                  {label(p)} · {p.qs.length} 題 ·{" "}
                  {p.key ? p.mins + " 分鐘" : "範例題"}
                </small>
              </summary>
              <div className="tools">
                <button
                  onClick={() =>
                    start(
                      list.filter((q) => q.p === p),
                      "整卷練習",
                    )
                  }
                >
                  <BookOpen />
                  整卷練習
                </button>
                {p.key && (
                  <button
                    onClick={() =>
                      start(
                        list.filter((q) => q.p === p),
                        "模擬考試",
                        p.mins,
                      )
                    }
                  >
                    <Clock3 />
                    模擬考
                  </button>
                )}
                <button onClick={() => open(p)}>檢視原卷</button>
              </div>
              <div className="numbers">
                {list
                  .filter((q) => q.p === p)
                  .map((q) => (
                    <button
                      className={seen.has(q.id) ? "picked" : ""}
                      key={q.id}
                      onClick={() => start([q], "單題練習")}
                    >
                      {q.o.length ? "" : "非"}
                      {q.n}
                    </button>
                  ))}
              </div>
            </details>
          ))}
      {(filtered ? list : eligible).length > limit && (
        <button className="outline" onClick={() => L(limit + 36)}>
          載入更多
          <ChevronDown />
        </button>
      )}
    </section>
  );
}
const pct = (rows: Attempt[]) =>
  rows.length
    ? Math.round((100 * rows.filter((a) => a.ok).length) / rows.length) + "%"
    : "尚無紀錄";
export function Reviews({
  all,
  d,
  start,
  group,
  inspect,
}: Props & { inspect: (q: Q) => void }) {
  const [tab, set] = useState("到期"),
    [limit, L] = useState(30);
  const rows = history(d),
    wrong = new Map<string, number>();
  for (const a of rows)
    if (a.ok === false) wrong.set(a.q, (wrong.get(a.q) || 0) + 1);
  const latest = new Map([...rows].reverse().map((a) => [a.q, a]));
  const sets: Record<string, Q[]> = {
    到期: [],
    錯題: [],
    不確定: [],
    收藏: [],
    筆記: [],
    申論: [],
  };
  for (const q of all) {
    if (group && !q.p.groups.includes(group)) continue;
    if (+new Date(d.review_cards[q.id]?.due) <= Date.now()) sets.到期.push(q);
    if (wrong.has(q.id)) sets.錯題.push(q);
    if (latest.get(q.id)?.unsure) sets.不確定.push(q);
    if (d.bookmarks[q.id]) sets.收藏.push(q);
    if (d.notes[q.id]) sets.筆記.push(q);
    if (!q.o.length && latest.has(q.id)) sets.申論.push(q);
  }
  sets.錯題.sort((a, b) => wrong.get(b.id)! - wrong.get(a.id)!);
  const qs = sets[tab];
  return (
    <section>
      <h1>複習清單</h1>
      <div className="tabs">
        {Object.entries(sets).map(([s, items]) => (
          <button
            className={tab === s ? "picked" : ""}
            key={s}
            onClick={() => set(s)}
          >
            {s} {items.length}
          </button>
        ))}
      </div>
      {qs.length ? (
        <>
          <button
            className="primary"
            onClick={() => start(qs.slice(0, 10), tab + "複習")}
          >
            開始複習 {Math.min(10, qs.length)} 題
          </button>
          {qs.slice(0, limit).map((q) => (
            <Line
              key={q.id}
              go={() => inspect(q)}
              small={title(q) + " · 錯 " + (wrong.get(q.id) || 0) + " 次"}
            >
              {q.t.slice(0, 50)}
            </Line>
          ))}
          {limit < qs.length && (
            <button onClick={() => L(limit + 30)}>更多題目</button>
          )}
        </>
      ) : (
        <p>目前沒有符合的題目。完成練習後，這裡會整理你需要再看的內容。</p>
      )}
    </section>
  );
}
export function Stats({
  all,
  d,
  start,
  inspect,
}: {
  all: Q[];
  d: Data;
  start: Start;
  inspect: (q: Q) => void;
}) {
  const rows = history(d),
    map = new Map(all.map((q) => [q.id, q])),
    graded = rows.filter((a) => a.ok !== null && map.has(a.q));
  const first = [
    ...new Map([...graded].reverse().map((a) => [a.q, a])).values(),
  ];
  const ids = new Set(first.map((a) => a.id)),
    again = graded.filter((a) => !ids.has(a.id));
  const chunks = (fn: (q: Q) => string) =>
    Object.entries(Object.groupBy(graded, (a) => fn(map.get(a.q)!))).map(
      ([k, v]) => ({ k, v: v! }),
    );
  const weak = chunks((q) => q.topic)
    .filter((t) => t.v.some((a) => !a.ok))
    .sort(
      (a, b) =>
        b.v.filter((x) => !x.ok).length - a.v.filter((x) => !x.ok).length,
    )
    .slice(0, 8);
  return (
    <>
      <h2>學習分析</h2>
      <p>
        已練習 {new Set(rows.map((a) => a.q)).size} / {all.length} 題，累計作答{" "}
        {rows.length} 次
      </p>
      <p>
        初答 {pct(first)}（{first.length} 題） · 複習 {pct(again)}（
        {again.length} 次）
      </p>
      {graded.length > 0 && (
        <>
          <p>
            平均{" "}
            {Math.round(
              graded.reduce((s, a) => s + (a.sec || 0), 0) / graded.length,
            )}{" "}
            秒 · 猜對占比{" "}
            {pct(graded.map((a) => ({ ...a, ok: !!a.unsure && a.ok })))}
          </p>
          {[7, 30].map((day) => {
            const recent = graded.filter(
              (a) => Date.now() - a.at < day * 86400000,
            );
            return (
              <p key={day}>
                近 {day} 天　{recent.length} 次 · 正確率 {pct(recent)}
              </p>
            );
          })}
          <p>
            穩定記憶{" "}
            {
              Object.values(d.review_cards).filter((c) => c.stability >= 21)
                .length
            }{" "}
            題 · 到期{" "}
            {
              Object.values(d.review_cards).filter(
                (c) => +new Date(c.due) <= Date.now(),
              ).length
            }{" "}
            題
          </p>
          <details>
            <summary>各科表現</summary>
            {chunks((q) => q.p.sub).map(({ k, v }) => (
              <p key={k}>
                {k} · {v.length} 次<br />
                初答 {pct(v.filter((a) => ids.has(a.id)))}　複習{" "}
                {pct(v.filter((a) => !ids.has(a.id)))}
              </p>
            ))}
          </details>
        </>
      )}
      {weak.length > 0 && (
        <>
          <h2>弱點特訓</h2>
          <small>依題目關鍵字及錯誤次數整理</small>
          {weak.map(({ k, v }) => (
            <Line
              key={k}
              go={() =>
                start(
                  shuffle(all.filter((q) => q.topic === k && q.a)).slice(0, 10),
                  "弱點特訓",
                )
              }
              small={v.length + " 次作答 · 正確率 " + pct(v)}
            >
              {k}
            </Line>
          ))}
        </>
      )}
      <h2>作答紀錄</h2>
      {Object.values(d.practice_sessions)
        .sort((a, b) => b.start - a.start)
        .map((r) => (
          <details key={r.id}>
            <summary>
              {r.title} · {r.end ? "已完成" : "進行中"}
              <small>
                {date(r.start)} · {Object.keys(r.checked).length} /{" "}
                {r.ids.length} 題
              </small>
            </summary>
            {r.ids
              .filter((id) => map.has(id) && r.checked[id])
              .map((id) => (
                <Line
                  key={id}
                  go={() => inspect(map.get(id)!)}
                  small={title(map.get(id)!)}
                >
                  {map.get(id)!.t.slice(0, 48)}
                </Line>
              ))}
          </details>
        ))}
    </>
  );
}
