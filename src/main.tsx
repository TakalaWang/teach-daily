import { Install, useInstallation } from "./Install";
import { ExamReport } from "./ExamReport";
import { recordTime, duration } from "./timing";
import { TabsRoot, TabsList, TabsTab, TabsIndicator } from "./smoothui";
import { QuestionText } from "./question";
import { Setup } from "./Setup";
import { Example } from "./ui";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  BookOpen,
  History,
  UserRound,
  Settings2,
  Bookmark,
  StickyNote,
  ArrowRight,
  Check,
  Flag,
  FileText,
  Grid2x2,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Timer,
  X,
} from "lucide-react";
import {
  type Q,
  type Paper,
  type Round,
  type Change,
  type Attempt,
  type Picked,
  type Data,
  history,
  daily,
  round,
  review,
  mark,
  indexBank,
  groups,
  empty,
} from "./study";
import { api, apply, queue, account, type Account } from "./sync";
import {
  Line,
  Group,
  Login,
  Original,
  Prompt,
  Sheet,
  letters,
  title,
  date,
} from "./ui";
import { Exams, Library, Reviews, Stats } from "./library";
import "./style.css";
const root = createRoot(document.getElementById("root")!);
const tabs = ["練習", "題庫", "複習", "我的", "模擬考"],
  icons = [Sun, BookOpen, History, UserRound, Timer];
let papers: Paper[], all: Q[], by: Map<string, Q>;
function summary(a: Attempt) {
  return a.ok === null ? "已記錄" : a.ok ? "答對" : "答錯";
}
function loadRound(d: Data, group: string, subject?: string) {
  return (
    Object.values(d.practice_sessions)
      .filter((r) => !r.end && r.ids.every((id) => by.has(id)))
      .sort((a, b) => b.start - a.start)[0] ||
    round(subject == null ? [] : daily(all, d, group, subject))
  );
}
function App({ initial }: { initial: Account }) {
  const installation = useInstallation();
  const [user, U] = useState(initial.user),
    [name, N] = useState(initial.name),
    [d, D] = useState(initial.data),
    [sync, S] = useState("");
  const prefs = user ? d.preferences : localStorage;
  const [category, setCategory] = useState<string>(prefs.group || ""),
    [subject, setSubject] = useState<string>(prefs.subject || ""),
    [group, choose] = useState(category),
    [r, R] = useState(() => loadRound(d, category, prefs.subject));
  const welcome = !r.ids.length;
  const [tab, T] = useState(0),
    [sheet, H] = useState(""),
    [paper, P] = useState<Paper>(),
    [detail, I] = useState<Q>(),
    [save, V] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [theme, M] = useState(localStorage.theme || "auto"),
    [font, F] = useState(Number(localStorage.font) || 19);
  const [now, tick] = useState(Date.now()),
    [focused, B] = useState(false);
  const started = useRef(Date.now()),
    ref = useRef(d);
  const q = by.get(r.ids[r.i])!,
    pick = r.picks[r.ids[r.i]] || { v: "" },
    checked = !!r.checked[r.ids[r.i]],
    exam = !!r.deadline,
    ok = q ? mark(q, pick.v) : null;
  const active = Object.values(r.picks).some((x) => !!x.v);
  const records = history(d),
    mine = records.filter((a) => a.r === r.id);
  const sec = Math.max(0, Math.ceil(((r.deadline || 0) - now) / 1000));
  function write(changes: Change[]) {
    const next = apply(ref.current, changes);
    ref.current = next;
    D(next);
    if (user) queue(user, changes, S);
  }
  function saveRound(x: Round, changes: Change[] = []) {
    R(x);
    write([...changes, ["practice_sessions", x.id, x]]);
  }
  function update(delta: Partial<Picked>, instant = true) {
    if (r.deadline && Date.now() >= r.deadline) return commit(true);
    const x = { ...r, picks: { ...r.picks, [q.id]: { ...pick, ...delta } } };
    R(x);
    if (instant && user) saveRound(x);
  }
  useEffect(() => {
    if (!q || !user || checked || q.o.length || !r.picks[r.ids[r.i]] || r.end)
      return;
    const t = setTimeout(
      () => saveRound(r, [["essay_drafts", q.id, pick.v || null]]),
      600,
    );
    return () => clearTimeout(t);
  }, [pick.v, checked, user, r.id, r.i, r.end]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.setProperty("--reading", font + "px");
    localStorage.theme = theme;
    localStorage.font = font;
  }, [theme, font]);
  useEffect(() => {
    const offline = () => setOnline(false);
    const retry = () => {
      setOnline(true);
      tick(Date.now());
      if (user) queue(user, [], S);
    };
    window.addEventListener("online", retry);
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", retry);
    };
  }, [user]);
  useEffect(() => {
    if (r.end || !r.deadline) return;
    const refresh = () => tick(Date.now());
    const t = setInterval(refresh, 500);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [r.id, r.end]);
  useEffect(() => {
    if (r.deadline && !r.end && sec <= 0) commit(true);
  }, [r.id, r.end, sec]);
  function close() {
    H("");
  }
  function go(i: number) {
    T(i);
    close();
    scrollTo(0, 0);
  }
  function start(qs: Q[], s: string, mins = 0) {
    if (!qs.length) {
      alert("目前沒有待複習或未作答的題目。可以到題庫自選試卷。");
      return;
    }
    if (
      !user &&
      active &&
      !r.end &&
      !confirm("開始新練習會取代訪客的本回進度。確定開始？")
    )
      return;
    if (user && !welcome && !r.end)
      write([["practice_sessions", r.id, active ? r : null]]);
    const next = round(qs, s, mins);
    if (user) saveRound(next);
    else {
      R(next);
      D(empty());
      ref.current = empty();
    }
    B(s !== "每日練習");
    started.current = Date.now();
    tick(Date.now());
    go(0);
    return true;
  }
  function begin(g: string, sub: string) {
    if (!start(daily(all, d, g, sub), "每日練習")) return;
    choose(g);
    setCategory(g);
    setSubject(sub);
    if (user)
      write([
        ["preferences", "group", g],
        ["preferences", "subject", sub],
      ]);
    else {
      localStorage.group = g;
      localStorage.subject = sub;
    }
  }
  function enter(preserve = false) {
    V(preserve);
    H("登入");
  }
  function inspect(x: Q) {
    I(x);
    H("作答詳情");
  }
  function original(p: Paper, key = false) {
    P(p);
    H(key ? "答案卷" : "原始試卷");
  }
  function nav(i: number) {
    if (r.deadline && Date.now() >= r.deadline) return commit(true);
    const x = { ...recordTime(r, Date.now()), i };
    if (user) saveRound(x);
    else R(x);
    started.current = Date.now();
    close();
    scrollTo(0, 0);
  }
  function commit(end = false, choice?: string) {
    const at = Math.min(Date.now(), r.deadline ?? Infinity),
      x = {
        ...recordTime(r, at),
        checked: { ...r.checked },
        picks: { ...r.picks },
      },
      changes: Change[] = [];
    if (choice) x.picks[q.id] = { ...pick, v: choice };
    for (const id of end ? r.ids : [q.id]) {
      if (x.checked[id]) continue;
      const item = by.get(id)!,
        p = x.picks[id];
      if (!p?.v.trim() || (!exam && end)) continue;
      const a: Attempt = {
        ...p,
        id: r.id + ":" + id,
        q: id,
        r: r.id,
        at,
        ok: mark(item, p.v),
        sec:
          x.seconds?.[id] ??
          (p.sec || 0) +
            (id === q.id
              ? Math.max(0, Math.round((at - started.current) / 1000))
              : 0),
      };
      x.checked[id] = true;
      changes.push(["attempts", a.id, a]);
      const card = review(item, a, d.review_cards[id]);
      if (card) changes.push(["review_cards", id, card]);
      if (!item.o.length) changes.push(["essay_drafts", id, null]);
    }
    if (end) {
      x.end = at;
      B(false);
      go(0);
    }
    saveRound(x, changes);
  }
  async function logged() {
    const a = await account();
    if (!a.user) throw Error("session");
    U(a.user);
    N(a.name);
    const configured = a.data.preferences.subject != null;
    const pref = configured ? a.data.preferences.group : category;
    const sub = configured ? a.data.preferences.subject : subject;
    choose(pref);
    setCategory(pref);
    setSubject(sub);
    const changes: Change[] = [];
    if ((save && active) || (exam && !r.end)) {
      changes.push(["practice_sessions", r.id, r]);
      for (const row of mine) {
        changes.push(["attempts", row.id, row]);
        const reason = d.notes[row.q + ":" + row.r];
        if (reason) changes.push(["notes", row.q + ":" + row.r, reason]);
        const card = review(by.get(row.q)!, row, a.data.review_cards[row.q]);
        if (card) changes.push(["review_cards", row.q, card]);
      }
    } else {
      const next = loadRound(
        a.data,
        pref,
        configured ? sub : localStorage.subject,
      );
      R(next);
      if (next.deadline) go(0);
    }
    if (!configured && localStorage.subject != null)
      changes.push(
        ["preferences", "group", pref],
        ["preferences", "subject", sub],
      );
    ref.current = apply(a.data, changes);
    D(ref.current);
    if (changes.length) await queue(a.user, changes, S);
    close();
  }
  async function logout(remove = false) {
    if (sync) {
      alert("請先完成同步。");
      return;
    }
    if (remove && !confirm("永久刪除帳號、筆記和所有作答紀錄？無法復原。"))
      return;
    try {
      await api(
        remove ? "account" : "auth/logout",
        {},
        remove ? "DELETE" : "POST",
      );
      location.reload();
    } catch {
      alert("無法連線，請稍後再試。");
    }
  }
  function bookmark() {
    if (!user) return enter(active);
    write([["bookmarks", q.id, !d.bookmarks[q.id] || null]]);
  }
  const groupsUI = <Group v={group} set={choose} />;
  const setup = <Setup all={all} begin={begin} />;
  const range =
    (groups[category] || "全部類別") + " · " + (subject || "全部科目");
  const login = (
    <button className="outline" onClick={() => enter(active)}>
      <LogIn />
      {active ? "登入並儲存本回" : "登入以同步紀錄"}
    </button>
  );
  const wrong = mine.filter((a) => a.ok === false).map((a) => by.get(a.q)!);
  const missing = r.ids.filter((id) =>
    exam ? !r.picks[id]?.v.trim() : !r.checked[id],
  );
  const flagged = r.ids.filter((id) => r.picks[id]?.flag);
  const switchTab = (i: number) => {
    if (exam && !r.end && i !== 0) {
      H("確認交卷");
      return;
    }
    B(false);
    go(i);
  };
  const attempts = (x: Q) => records.filter((a) => a.q === x.id);
  const toolbar = (
    <nav aria-label="主要功能">
      <TabsRoot value={tab} onValueChange={(v) => switchTab(Number(v))}>
        <TabsList variant="segment" aria-label="主要功能">
          {[0, 4, 1, 2, 3].map((i) => {
            const Icon = icons[i];
            return (
              <TabsTab
                key={i}
                value={i}
                aria-current={i === tab ? "page" : undefined}
              >
                <Icon />
                {tabs[i]}
              </TabsTab>
            );
          })}
          <TabsIndicator />
        </TabsList>
      </TabsRoot>
    </nav>
  );
  const note = (
    id: string,
    table: "notes" | "essay_feedback",
    placeholder: string,
  ) => (
    <textarea
      rows={5}
      placeholder={placeholder}
      aria-label={placeholder}
      defaultValue={d[table][id]}
      onBlur={(e) => write([[table, id, e.target.value || null]])}
    />
  );
  return (
    <>
      <header>
        <div className="bar">
          <button className="brand" onClick={() => switchTab(0)}>
            <img src="/logo.svg" alt="" />
            教檢日常
          </button>
          {!focused && (!exam || r.end) && toolbar}
          <div className="actions">
            <button aria-label="閱讀設定" onClick={() => H("閱讀設定")}>
              <Settings2 />
            </button>
            <button
              className="login"
              onClick={() => (user ? switchTab(3) : enter(active))}
            >
              <UserRound />
              {user ? name : "登入"}
            </button>
          </div>
        </div>
      </header>
      {!online && (
        <small className="offline">
          離線練習 · {user ? "連線後同步" : "此頁作答不會保存"}
        </small>
      )}
      {sync && (
        <button className="sync" onClick={() => queue(user, [], S)}>
          {sync}
        </button>
      )}
      <main key={tab}>
        {tab === 0 && welcome && (
          <section className="welcome">
            {setup}
            <button className="exam-entry" onClick={() => switchTab(4)}>
              <Timer />
              模擬考
              <ChevronRight />
            </button>
            <a
              className="policy"
              href="/privacy"
              target="_blank"
              rel="noopener"
            >
              隱私權政策
            </a>
          </section>
        )}
        {tab === 4 && <Exams {...{ papers, all, group, choose, start }} />}
        {tab === 0 && !welcome && !r.end && (
          <>
            <div className={exam ? "row session timed" : "row session"}>
              <button
                onClick={() =>
                  exam
                    ? H("題號導覽")
                    : focused
                      ? switchTab(r.title === "每日練習" ? 0 : 1)
                      : H("練習設定")
                }
              >
                {exam ? null : focused ? <ChevronLeft /> : <Sun />}
                {r.title}
              </button>
              {!focused && r.title === "每日練習" && (
                <span className="scope">
                  <button
                    onClick={() => H("練習設定")}
                    aria-label="變更練習範圍"
                  >
                    {range}
                  </button>
                </span>
              )}
              <button aria-label="題號導覽" onClick={() => H("題號導覽")}>
                {exam && (
                  <>
                    <span className="clock">
                      <Timer />
                      {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}
                    </span>
                  </>
                )}
                <b>{r.i + 1}</b> / {r.ids.length}
                <Grid2x2 />
              </button>
            </div>
            <div className="track">
              {r.ids.map((id, i) => (
                <span
                  key={id}
                  className={
                    i === r.i
                      ? "current"
                      : r.checked[id] || r.picks[id]?.v
                        ? "filled"
                        : ""
                  }
                />
              ))}
            </div>
            <article key={q.id}>
              <div className="row meta">
                <span>
                  {q.p.year} · {q.p.sub} · {q.part}第 {q.n} 題
                </span>
                <button
                  aria-label="收藏題目"
                  aria-pressed={!!d.bookmarks[q.id]}
                  onClick={bookmark}
                >
                  <Bookmark
                    fill={d.bookmarks[q.id] ? "currentColor" : "none"}
                  />
                </button>
              </div>
              {q.c && (
                <p className="reading">
                  <QuestionText text={q.c} />
                </p>
              )}
              <h1 className="stem">
                <QuestionText text={q.t} />
              </h1>
              {!q.simple &&
                (q.o.length > 0 ||
                  q.p.sub.includes("數學") ||
                  /下圖|下表|如圖|右圖/.test(q.t)) && (
                  <button className="notice" onClick={() => original(q.p)}>
                    <FileText />
                    圖文排版請對照原卷作答
                  </button>
                )}
              {q.o.length ? (
                <div className="choices">
                  {q.o.map((o, i) => {
                    const l = letters[i],
                      selected = pick.v === l,
                      correct = checked && (q.a.includes(l) || q.a === "*");
                    return (
                      <button
                        disabled={checked}
                        aria-pressed={selected}
                        key={i}
                        className={
                          correct
                            ? "correct"
                            : selected
                              ? checked && ok === false
                                ? "bad"
                                : "selected"
                              : ""
                        }
                        onClick={() => {
                          B(true);
                          if (exam) update({ v: l });
                          else {
                            commit(false, l);
                            requestAnimationFrame(() =>
                              document
                                .querySelector(".result")
                                ?.scrollIntoView({ block: "nearest" }),
                            );
                          }
                        }}
                      >
                        <b>{l}</b>
                        <QuestionText text={!o || o === l ? "選項 " + l : o} />
                        {selected && checked && ok === false ? (
                          <X />
                        ) : (
                          (correct || (selected && !exam)) && <Check />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <>
                  <textarea
                    placeholder="在此寫下你的答案…"
                    rows={7}
                    value={pick.v}
                    onChange={(e) => update({ v: e.target.value }, false)}
                    onBlur={() => {
                      if (user && !checked)
                        saveRound(r, [["essay_drafts", q.id, pick.v || null]]);
                    }}
                    readOnly={checked}
                  />
                  <small>
                    {pick.v.length} 字 · 不計分
                    {user ? "，草稿自動儲存" : "，登入後可保存"}
                  </small>
                  {!pick.v && d.essay_drafts[q.id] && (
                    <button onClick={() => update({ v: d.essay_drafts[q.id] })}>
                      載入上次草稿
                    </button>
                  )}
                </>
              )}
              {!exam && !checked && !!q.o.length && (
                <div className="row confidence">
                  <label>
                    <input
                      type="checkbox"
                      checked={!!pick.unsure}
                      onChange={(e) =>
                        update({ unsure: e.target.checked, easy: false })
                      }
                    />
                    不太確定
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!pick.easy}
                      onChange={(e) =>
                        update({ easy: e.target.checked, unsure: false })
                      }
                    />
                    非常熟悉
                  </label>
                </div>
              )}
              {checked && (
                <div
                  className={"result " + (ok === false ? "miss" : "")}
                  role="status"
                >
                  <h2>
                    {q.a === "*"
                      ? "官方送分"
                      : ok === null
                        ? q.o.length
                          ? "無標準答案，不計分"
                          : "已完成作答"
                        : ok
                          ? "答對了！"
                          : "答錯了，正解是 " + q.a.split("").join(" 或 ")}
                  </h2>
                  {q.ruling && (
                    <a
                      href="https://tqa.rcpet.edu.tw/TEA_Exam/TEA04.aspx"
                      target="_blank"
                      rel="noreferrer"
                    >
                      依官方試題疑義釋復修正 ↗
                    </a>
                  )}
                  {ok === false && (
                    <div className="reasons" role="group" aria-label="錯誤原因">
                      {[
                        "觀念不熟",
                        "粗心",
                        "看錯題目",
                        "容易混淆",
                        "時間不足",
                      ].map((s) => (
                        <button
                          key={s}
                          aria-pressed={pick.reason === s}
                          onClick={() => {
                            const reason = pick.reason === s ? "" : s;
                            saveRound(
                              {
                                ...r,
                                picks: {
                                  ...r.picks,
                                  [q.id]: { ...pick, reason },
                                },
                              },
                              [["notes", q.id + ":" + r.id, reason || null]],
                            );
                          }}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                  {!q.o.length && (
                    <>
                      <Example q={q} />
                      <button onClick={() => H("AI 批改指令")}>
                        複製 AI 批改指令
                      </button>
                    </>
                  )}
                  {user && d.review_cards[q.id] && (
                    <small>
                      下次複習　{date(String(d.review_cards[q.id].due))}
                    </small>
                  )}
                </div>
              )}
              <div className="tools foot">
                <button onClick={() => original(q.p)}>
                  <FileText />
                  原卷
                </button>
                {checked && q.p.key && (
                  <button onClick={() => original(q.p, true)}>答案卷</button>
                )}
                <button onClick={() => (user ? H("個人筆記") : enter(active))}>
                  <StickyNote />
                  筆記
                </button>
                {exam ? (
                  <button onClick={() => update({ flag: !pick.flag })}>
                    <Flag />
                    {pick.flag ? "已標記" : "標記"}
                  </button>
                ) : (
                  <button onClick={() => inspect(q)}>
                    <History />
                    紀錄
                  </button>
                )}
              </div>
            </article>
            <div className="bottom">
              <button
                className="prev"
                aria-label="上一題"
                disabled={!r.i}
                onClick={() => nav(r.i - 1)}
              >
                <ChevronLeft />
              </button>
              {!exam && !checked && !q.o.length ? (
                <button
                  className="primary"
                  disabled={!pick.v.trim()}
                  onClick={() => {
                    commit();
                    requestAnimationFrame(() =>
                      document
                        .querySelector(".result")
                        ?.scrollIntoView({ block: "nearest" }),
                    );
                  }}
                >
                  完成作答
                  <ArrowRight />
                </button>
              ) : (
                <button
                  className="primary"
                  onClick={() =>
                    r.i + 1 < r.ids.length
                      ? nav(r.i + 1)
                      : exam
                        ? H("確認交卷")
                        : missing.length
                          ? H("確認交卷")
                          : commit(true)
                  }
                >
                  {r.i + 1 < r.ids.length
                    ? !pick.v && !exam
                      ? "跳過"
                      : "下一題"
                    : exam
                      ? "檢查並交卷"
                      : "完成本回"}
                  <ArrowRight />
                </button>
              )}
              {exam && r.i + 1 < r.ids.length && (
                <button onClick={() => H("確認交卷")}>交卷</button>
              )}
            </div>
            {!focused && !user && (
              <small className="hint">
                <a
                  style={{ display: "inline", textDecoration: "underline" }}
                  href="/privacy"
                  target="_blank"
                  rel="noopener"
                >
                  隱私權政策
                </a>
              </small>
            )}
          </>
        )}
        {tab === 0 && !welcome && r.end && (
          <section>
            <h1>{exam ? "模擬考結果" : "本回完成"}</h1>
            {exam ? (
              <ExamReport round={r} bank={by} data={d} />
            ) : (
              <p>
                答對 {mine.filter((a) => a.ok).length} 題 · 答錯{" "}
                {mine.filter((a) => a.ok === false).length} 題 · 未計分{" "}
                {mine.filter((a) => a.ok === null).length} 題 · 未答{" "}
                {r.ids.length - mine.length} 題
              </p>
            )}
            {wrong.length > 0 && (
              <button
                className="primary"
                onClick={() => start(wrong, "錯題複習")}
              >
                重練錯題 · {wrong.length} 題
              </button>
            )}
            {!user && login}
            <button
              className={wrong.length ? "outline" : "primary"}
              onClick={() =>
                exam
                  ? switchTab(4)
                  : start(daily(all, d, category, subject), "每日練習")
              }
            >
              {exam ? "選擇試卷" : "再練一回"}
              <ArrowRight />
            </button>
            <Line go={() => H("練習設定")}>選擇練習範圍</Line>
            {r.ids.map((id, i) => (
              <Line
                key={id}
                go={() => inspect(by.get(id)!)}
                small={
                  title(by.get(id)!) +
                  (r.seconds ? " · " + duration(r.seconds[id] || 0) : "")
                }
              >
                {i + 1}　
                {r.checked[id] ? summary(d.attempts[r.id + ":" + id]) : "未答"}
                　{by.get(id)!.t.slice(0, 32)}
              </Line>
            ))}
          </section>
        )}
        {tab === 1 && (
          <Library
            {...{ papers, all, start, d, group, choose }}
            open={original}
          />
        )}
        {tab === 2 && (
          <>
            {!user && login}
            {groupsUI}
            <Reviews {...{ d, start, all, group, inspect }} />
          </>
        )}
        {tab === 3 && (
          <section>
            <h1>{user ? name : "訪客練習"}</h1>
            {!user && (
              <>
                <p>訪客作答只保留在目前頁面。重整或離開後會清除。</p>
                {login}
              </>
            )}
            <Install {...installation} />
            <Line small={range} go={() => H("練習設定")}>
              每日練習設定
            </Line>
            {user &&
              Object.values(d.practice_sessions)
                .filter((x) => !x.end)
                .map((x) => (
                  <Line
                    key={x.id}
                    go={() => {
                      R(x);
                      go(0);
                    }}
                    small={date(x.start)}
                  >
                    繼續{x.title} · 第 {x.i + 1} 題
                  </Line>
                ))}
            <Stats {...{ all, d, start, inspect }} />
            <Line go={() => H("閱讀設定")}>閱讀設定</Line>
            <Line go={() => H("資料來源")}>資料來源與隱私</Line>
            {user && (
              <>
                <Line
                  go={() => {
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(
                      new Blob([JSON.stringify(d, null, 2)], {
                        type: "application/json",
                      }),
                    );
                    a.download = "教檢日常.json";
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                  }}
                >
                  匯出學習資料
                </Line>
                <Line go={() => logout()}>登出</Line>
                <Line go={() => logout(true)}>刪除帳號及紀錄</Line>
              </>
            )}
          </section>
        )}
      </main>
      {!focused && (!exam || r.end) && <footer>{toolbar}</footer>}
      {sheet && (
        <Sheet name={sheet} close={close}>
          {sheet === "登入" && <Login save={save} done={logged} />}
          {sheet === "閱讀設定" && (
            <div className="stack">
              <p>題目字級　{font}px</p>
              <input
                aria-label="題目字級"
                type="range"
                min={16}
                max={28}
                value={font}
                onChange={(e) => F(+e.target.value)}
              />
              <p className="sample">讓閱讀更舒適，專心練習每一道題。</p>
              <select
                aria-label="外觀"
                value={theme}
                onChange={(e) => M(e.target.value)}
              >
                <option value="auto">跟隨系統</option>
                <option value="light">淺色模式</option>
                <option value="dark">深色模式</option>
              </select>
              <Line go={() => H("資料來源")}>關於教檢日常</Line>
            </div>
          )}
          {sheet === "資料來源" && (
            <div className="stack">
              <p>
                本站為獨立練習工具。題庫來自教育部，民國 107
                年僅有範例。文字由程式擷取，圖表、特殊符號與題組請核對原卷。答案以官方最新公告為準。
              </p>
              <a
                href="https://tqa.rcpet.edu.tw/TEA_Exam/TEA03.aspx"
                target="_blank"
              >
                官方試卷與答案 ↗
              </a>
              <a
                href="https://tqa.rcpet.edu.tw/TEA_Exam/TEA04.aspx"
                target="_blank"
              >
                試題疑義釋復 ↗
              </a>
              <a href="/privacy" target="_blank" rel="noopener">
                隱私權政策 ↗
              </a>
              <a href="/coverage.csv">下載題庫清冊</a>
              <p>
                訪客的作答只存在本頁。登入後，帳號識別資料、作答、筆記及複習排程會存到
                Cloudflare
                D1，尚未同步的內容暫存在裝置，可在「我的」匯出或刪除。請勿在答案中填寫可辨識學生的資訊。
              </p>
            </div>
          )}
          {sheet === "練習設定" && (
            <div className="stack">
              {setup}
              <Line go={() => switchTab(1)}>改選歷屆試卷</Line>
            </div>
          )}
          {sheet === "題號導覽" && (
            <>
              <div className="numbers">
                {r.ids.map((id, i) => (
                  <button
                    key={id}
                    aria-current={r.i === i ? "step" : undefined}
                    className={r.picks[id]?.v ? "picked" : ""}
                    onClick={() => nav(i)}
                  >
                    {i + 1}
                    {r.picks[id]?.flag ? " ⚑" : ""}
                  </button>
                ))}
              </div>
              <Line go={() => H("確認交卷")}>
                {exam ? "檢查並交卷" : "結束練習"}
              </Line>
              {!exam && <Line go={() => switchTab(1)}>返回題庫</Line>}
            </>
          )}
          {sheet === "確認交卷" && (
            <>
              <p>
                已答 {r.ids.length - missing.length} / {r.ids.length} 題
              </p>
              {[
                { label: "未答", ids: missing },
                { label: "已標記", ids: flagged },
              ].map(
                ({ label, ids }) =>
                  ids.length > 0 && (
                    <div key={label}>
                      <strong>
                        {label} · {ids.length}
                      </strong>
                      <div className="numbers">
                        {ids.map((id) => (
                          <button
                            key={id}
                            onClick={() => nav(r.ids.indexOf(id))}
                          >
                            {r.ids.indexOf(id) + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  ),
              )}
              <button className="primary" onClick={() => commit(true)}>
                確認交卷
              </button>
            </>
          )}
          {sheet === "個人筆記" && (
            <>
              {note(q.id, "notes", "記下觀念與容易混淆的地方")}
              <button
                className="primary"
                onClick={() => {
                  if (document.activeElement instanceof HTMLTextAreaElement)
                    document.activeElement.blur();
                  close();
                }}
              >
                儲存筆記
              </button>
            </>
          )}
          {sheet === "AI 批改指令" && <Prompt q={q} v={pick.v} />}
          {paper && ["原始試卷", "答案卷"].includes(sheet) && (
            <Original p={paper} answer={sheet === "答案卷"} />
          )}
          {sheet === "作答詳情" && detail && (
            <div className="stack">
              <small>{title(detail)}</small>
              {detail.c && (
                <p>
                  <QuestionText text={detail.c} />
                </p>
              )}
              <p>
                <QuestionText text={detail.t} />
              </p>
              {detail.o.map((o, i) => (
                <p key={i}>
                  {letters[i]}　<QuestionText text={o} />
                </p>
              ))}
              {attempts(detail).length === 0 && <p>這題尚未作答。</p>}
              {attempts(detail).map((a) => (
                <details key={a.id} open>
                  <summary>
                    {summary(a)} · {date(a.at)} · {a.sec} 秒
                  </summary>
                  <p>
                    {a.v} {a.unsure ? "（不確定）" : ""}{" "}
                    {d.notes[detail.id + ":" + a.r]}
                  </p>
                  {detail.a && (
                    <p>參考答案　{detail.a === "*" ? "送分" : detail.a}</p>
                  )}
                  {!detail.o.length && (
                    <>
                      <Example q={detail} />
                      <Prompt q={detail} v={a.v} />
                      {user &&
                        note(
                          a.id,
                          "essay_feedback",
                          "貼上外部 AI 回饋，離開欄位後儲存",
                        )}
                    </>
                  )}
                </details>
              ))}
              {d.notes[detail.id] && <p>筆記　{d.notes[detail.id]}</p>}
              <button onClick={() => original(detail.p)}>查看原卷</button>
              <button
                className="primary"
                onClick={() =>
                  start(
                    all.filter((q) => q.p === detail.p),
                    "整卷練習",
                  )
                }
              >
                整卷練習
              </button>
            </div>
          )}
        </Sheet>
      )}
    </>
  );
}
Promise.all([fetch("/bank.json").then((r) => r.json()), account()])
  .then(([data, initial]) => {
    papers = data as Paper[];
    all = indexBank(papers);
    by = new Map(all.map((q) => [q.id, q]));
    root.render(<App initial={initial} />);
  })
  .catch(() =>
    root.render(
      <button onClick={() => location.reload()}>
        載入失敗，請連線後重新整理
      </button>,
    ),
  );
