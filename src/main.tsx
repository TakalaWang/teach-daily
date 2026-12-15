import { listen, trackClient } from "./runtime-errors";
import { contact } from "./feedback";
import { Explanation } from "./Explanation";
import { ExamPrep } from "./ExamPrep";
import { Activity } from "react";
import { Notice, useNotice } from "./Notice";
import { QuestionFigure } from "./QuestionFigure";
import { Welcome } from "./Welcome";
import Progress from "./smoothui/progress";
import SmoothButton from "./smoothui/smooth-button";
import {
  motion,
  MotionConfig,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";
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
  Coffee,
  Settings2,
  Bookmark,
  StickyNote,
  ArrowRight,
  Check,
  Grid2x2,
  ChevronLeft,
  ExternalLink,
  Mail,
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
import { Line, Group, Login, Prompt, Sheet, letters, title, date } from "./ui";
import { Exams, Library, Reviews, Stats } from "./library";
import "./style.css";
listen();
const root = createRoot(document.getElementById("root")!, {
  onUncaughtError: trackClient,
  onRecoverableError: trackClient,
});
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
  const [category, setCategory] = useState<string>(prefs.practiceGroup ?? "30"),
    [subject, setSubject] = useState<string>(prefs.practiceSubject || ""),
    [group, choose] = useState(""),
    [r, R] = useState(() => loadRound(d, category, prefs.practiceSubject));
  const [preview, setPreview] = useState<Paper>();
  const listScroll = useRef(0);
  function prepare(p: Paper) {
    listScroll.current = window.scrollY;
    setPreview(p);
    scrollTo(0, 0);
  }
  function backToList() {
    setPreview(undefined);
    requestAnimationFrame(() => scrollTo(0, listScroll.current));
  }
  const { notice, ask } = useNotice();
  const reduce = useReducedMotion();
  const [direction, setDirection] = useState(1);
  const [home, showHome] = useState(!d.practice_sessions[r.id]);
  const welcome = home || !r.ids.length;
  const [tab, T] = useState(0),
    [sheet, H] = useState(""),
    [detail, I] = useState<Q>(),
    [save, V] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [theme, M] = useState(localStorage.theme || "auto"),
    [font, F] = useState(Number(localStorage.font) || 19);
  const [now, tick] = useState(Date.now());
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
    setPreview(undefined);
    T(i);
    close();
    scrollTo(0, 0);
  }
  async function start(qs: Q[], s: string, mins = 0) {
    if (!qs.length) {
      void ask({
        title: "已完成本範圍",
        description: "目前沒有到期複習或新題目。可以到題庫自選試卷。",
      });
      return;
    }
    if (
      !user &&
      active &&
      !r.end &&
      !(await ask({
        title: "開始新的一回？",
        description: "目前的訪客作答進度將會清除。",
        action: "開始新回合",
      }))
    )
      return;
    if (user && r.ids.length && !r.end)
      write([["practice_sessions", r.id, active ? r : null]]);
    const next = round(qs, s, mins);
    if (user) saveRound(next);
    else {
      R(next);
      D(empty());
      ref.current = empty();
    }
    showHome(false);
    started.current = Date.now();
    tick(Date.now());
    go(0);
    return true;
  }
  async function begin(g: string, sub: string) {
    if (!(await start(daily(all, d, g, sub), "每日練習"))) return;
    choose(g);
    setCategory(g);
    setSubject(sub);
    if (user)
      write([
        ["preferences", "practiceGroup", g],
        ["preferences", "practiceSubject", sub],
      ]);
    else {
      localStorage.practiceGroup = g;
      localStorage.practiceSubject = sub;
    }
  }
  function enter(preserve = false) {
    if (inExam) return H("模擬考進行中");
    V(preserve);
    H("登入");
  }
  function inspect(x: Q) {
    I(x);
    H("作答詳情");
  }
  function nav(i: number) {
    if (r.deadline && Date.now() >= r.deadline) return commit(true);
    setDirection(i > r.i ? 1 : -1);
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
      showHome(false);
      go(0);
    }
    saveRound(x, changes);
  }
  async function logged() {
    const a = await account();
    if (!a.user) throw Error("session");
    U(a.user);
    N(a.name);
    const configured = a.data.preferences.practiceSubject != null;
    const pref = configured ? a.data.preferences.practiceGroup : category;
    const sub = configured ? a.data.preferences.practiceSubject : subject;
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
        configured ? sub : localStorage.practiceSubject,
      );
      R(next);
      showHome(!a.data.practice_sessions[next.id]);
      if (next.deadline) go(0);
    }
    if (!configured && localStorage.practiceSubject != null)
      changes.push(
        ["preferences", "practiceGroup", pref],
        ["preferences", "practiceSubject", sub],
      );
    ref.current = apply(a.data, changes);
    D(ref.current);
    if (changes.length) await queue(a.user, changes, S);
    close();
  }
  async function logout(remove = false) {
    if (sync) {
      void ask({
        title: "同步尚未完成",
        description: "請等作答紀錄同步完成後再試。",
      });
      return;
    }
    if (
      remove &&
      !(await ask({
        title: "刪除帳號？",
        description: "帳號、筆記與所有作答紀錄將永久刪除，無法復原。",
        action: "永久刪除",
        danger: true,
      }))
    )
      return;
    try {
      await api(
        remove ? "account" : "auth/logout",
        {},
        remove ? "DELETE" : "POST",
      );
      location.reload();
    } catch {
      void ask({ title: "無法連線", description: "請確認網路連線後再試。" });
    }
  }
  const groupsUI = <Group v={group} set={choose} />;
  const setup = <Setup all={all} begin={begin} />;
  const range =
    !category && !subject
      ? "全部題目"
      : (groups[category] || "全部類別") + " · " + (subject || "全部科目");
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
  const progressText = `已答 ${r.ids.length - missing.length} 題，未答 ${missing.length} 題。`;
  const inExam = exam && !r.end;
  const selectedTab = tab === 0 && inExam ? 4 : tab;
  function visitHome() {
    if (inExam) return H("模擬考進行中");
    showHome(true);
    go(0);
  }
  const switchTab = (i: number) => {
    if (inExam && i !== 4) {
      H("模擬考進行中");
      return;
    }
    if (i === 0 && r.end) showHome(true);
    go(inExam ? 0 : i);
  };
  const attempts = (x: Q) => records.filter((a) => a.q === x.id);
  const toolbar = (
    <nav aria-label="主要功能">
      <TabsRoot value={selectedTab} onValueChange={(v) => switchTab(Number(v))}>
        <TabsList variant="segment" aria-label="主要功能">
          {[0, 4, 1, 2, 3].map((i) => {
            const Icon = icons[i];
            return (
              <TabsTab
                key={i}
                value={i}
                aria-current={i === selectedTab ? "page" : undefined}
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
          <button className="brand" onClick={visitHome}>
            <img src="/logo.svg" alt="" />
            教檢日常
          </button>
          {toolbar}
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
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          initial={reduce ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{
            pointerEvents: "none",
            opacity: 0,
            y: reduce ? 0 : -10,
            transition: { duration: reduce ? 0 : 0.13 },
          }}
          transition={{
            duration: reduce ? 0 : 0.32,
            ease: [0.18, 0.82, 0.25, 1],
          }}
          key={
            tab === 0 ? (welcome ? "welcome" : r.end ? "result" : "round") : tab
          }
        >
          {tab === 0 && welcome && (
            <Welcome
              scope={range}
              resume={!r.end && (active || !!d.practice_sessions[r.id])}
              start={() => {
                if (!r.end && (active || d.practice_sessions[r.id])) {
                  showHome(false);
                  return;
                }
                begin(category, subject);
              }}
              configure={() => H("練習設定")}
              exam={() => switchTab(4)}
            />
          )}
          {preview && (
            <ExamPrep
              paper={preview}
              back={backToList}
              begin={(mins) =>
                start(
                  all.filter((q) => q.p === preview),
                  "模擬考",
                  mins,
                )
              }
            />
          )}
          {tab === 4 && (
            <Activity mode={preview ? "hidden" : "visible"}>
              <Exams {...{ papers, prepare }} />
            </Activity>
          )}
          {tab === 0 && !welcome && !r.end && (
            <>
              <div className={exam ? "row session timed" : "row session"}>
                <button
                  onClick={() =>
                    exam
                      ? H("題號導覽")
                      : r.title === "每日練習"
                        ? visitHome()
                        : switchTab(1)
                  }
                >
                  {!exam && <ChevronLeft />}
                  {r.title}
                </button>
                {r.title === "每日練習" && (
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
                        {Math.floor(sec / 60)}:
                        {String(sec % 60).padStart(2, "0")}
                      </span>
                    </>
                  )}
                  <b>{r.i + 1}</b> / {r.ids.length}
                  <Grid2x2 />
                </button>
              </div>
              <Progress
                value={r.ids.length - missing.length}
                max={r.ids.length}
              />
              <AnimatePresence initial={false} mode="wait" custom={direction}>
                <motion.article
                  key={q.id}
                  custom={direction}
                  variants={{
                    enter: (d: number) => ({ opacity: 0, x: d * 32 }),
                    leave: (d: number) => ({
                      pointerEvents: "none" as const,
                      opacity: 0,
                      x: -d * 24,
                      transition: { duration: reduce ? 0 : 0.13 },
                    }),
                  }}
                  initial={reduce ? false : "enter"}
                  animate={{ opacity: 1, x: 0 }}
                  exit="leave"
                  transition={{
                    duration: reduce ? 0 : 0.29,
                    ease: [0.2, 0.8, 0.2, 1],
                  }}
                >
                  <div className="row meta">
                    <span>
                      {q.p.year} · {q.p.sub} · {q.part}第 {q.n} 題
                    </span>
                  </div>
                  {q.c && (
                    <p className="reading">
                      <QuestionText text={q.c} />
                    </p>
                  )}
                  <h1 className="stem">
                    <QuestionText text={q.t} />
                  </h1>
                  <QuestionFigure q={q} />
                  {q.o.length ? (
                    <div className="choices">
                      {q.o.map((o, i) => {
                        const l = letters[i],
                          selected = pick.v === l,
                          correct = checked && (q.a.includes(l) || q.a === "*");
                        return (
                          <motion.button
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.21, delay: i * 0.035 }}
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
                            <QuestionText
                              text={!o || o === l ? "選項 " + l : o}
                            />
                            {selected && checked && ok === false ? (
                              <X />
                            ) : (
                              (correct || (selected && !exam)) && <Check />
                            )}
                          </motion.button>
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
                            saveRound(r, [
                              ["essay_drafts", q.id, pick.v || null],
                            ]);
                        }}
                        readOnly={checked}
                      />
                      <small>
                        {pick.v.length} 字 · 不計分
                        {user ? "，草稿自動儲存" : "，登入後可保存"}
                      </small>
                      {!pick.v && d.essay_drafts[q.id] && (
                        <button
                          onClick={() => update({ v: d.essay_drafts[q.id] })}
                        >
                          載入上次草稿
                        </button>
                      )}
                    </>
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
                              ? "未取得官方答案，不計分"
                              : "已完成作答"
                            : ok
                              ? "答對了！"
                              : "答錯了，正解是 " + q.a.split("").join(" 或 ")}
                      </h2>
                      {q.ruling && <small>已依官方釋復修正</small>}
                      <Explanation q={q} />
                      {ok === false && (
                        <div
                          className="reasons"
                          role="group"
                          aria-label="錯誤原因"
                        >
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
                                  [
                                    [
                                      "notes",
                                      q.id + ":" + r.id,
                                      reason || null,
                                    ],
                                  ],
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
                </motion.article>
              </AnimatePresence>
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
                  <SmoothButton
                    variant="solid"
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
                  </SmoothButton>
                ) : (
                  <SmoothButton
                    variant="solid"
                    className="primary"
                    onClick={() =>
                      r.i + 1 < r.ids.length
                        ? nav(r.i + 1)
                        : exam || missing.length
                          ? H("確認交卷")
                          : commit(true)
                    }
                  >
                    {r.i + 1 < r.ids.length
                      ? !pick.v && !exam
                        ? "跳過"
                        : "下一題"
                      : exam
                        ? "交卷"
                        : "完成本回"}
                    <ArrowRight />
                  </SmoothButton>
                )}
              </div>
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
              <h2 className="result-heading">作答紀錄與筆記</h2>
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
                  {r.checked[id]
                    ? summary(d.attempts[r.id + ":" + id])
                    : "未答"}
                  　{by.get(id)!.t.slice(0, 32)}
                </Line>
              ))}
            </section>
          )}
          {tab === 1 && (
            <Activity mode={preview ? "hidden" : "visible"}>
              <Library {...{ papers, all, start, d, group, choose, prepare }} />
            </Activity>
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
              <a
                className="line"
                href={`mailto:${contact}?subject=${encodeURIComponent("【教檢日常】網站建議")}`}
              >
                <span>
                  寄信給站長<small>{contact}</small>
                </span>
                <Mail aria-hidden="true" />
              </a>
              <a
                className="line"
                href="/privacy"
                target="_blank"
                rel="noopener"
              >
                隱私權政策
                <ExternalLink />
              </a>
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
                        showHome(false);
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
              <Line go={() => H("資料來源")}>資料來源</Line>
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
              <a
                className="line"
                href="https://portaly.cc/TakalaWang"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>
                  開發者的其他作品<small>幕間 OnStage · EMT</small>
                </span>
                <ExternalLink aria-hidden="true" />
              </a>
              <a
                className="line"
                href="https://portaly.cc/TakalaWang/support"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>
                  請我喝杯咖啡<small>自願支持開發者 · 所有功能免費</small>
                </span>
                <Coffee aria-hidden="true" />
              </a>
            </section>
          )}
        </motion.main>
      </AnimatePresence>
      <footer>{toolbar}</footer>
      <AnimatePresence>
        {notice}
        {(sheet === "確認交卷" || sheet === "模擬考進行中") && (
          <Notice
            key="submit"
            title={
              sheet === "模擬考進行中"
                ? sheet
                : exam
                  ? "確認交卷？"
                  : "結束練習？"
            }
            description={
              progressText +
              (sheet === "模擬考進行中"
                ? "\n倒數中，交卷後才能離開或登入。"
                : exam
                  ? "\n交卷後無法修改答案。"
                  : "")
            }
            action={exam ? "確認交卷" : "確認結束"}
            cancel="繼續作答"
            close={close}
            accept={() => commit(true)}
            review={
              missing.length ? () => nav(r.ids.indexOf(missing[0])) : undefined
            }
          />
        )}
        {sheet && sheet !== "確認交卷" && sheet !== "模擬考進行中" && (
          <Sheet key="sheet" name={sheet} close={close}>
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
                  試題取自教育部歷屆教師資格考試，民國 107
                  年僅有範例。圖表與特殊符號可能有轉錄誤差。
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
                    </button>
                  ))}
                </div>
                <div className="submit-summary">
                  <small>
                    {progressText}
                    {exam && "交卷後無法修改答案。"}
                  </small>
                  <SmoothButton
                    variant="solid"
                    className="primary"
                    onClick={() => commit(true)}
                  >
                    {exam ? "確認交卷" : "結束練習"}
                  </SmoothButton>
                </div>
                {!exam && <Line go={() => switchTab(1)}>返回題庫</Line>}
              </>
            )}
            {sheet === "AI 批改指令" && <Prompt q={q} v={pick.v} />}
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
                <QuestionFigure q={detail} />
                {detail.o.map((o, i) => (
                  <p key={i}>
                    {letters[i]}　<QuestionText text={o} />
                  </p>
                ))}
                {detail.o.length > 0 && (
                  <strong>
                    {detail.a === "*"
                      ? "官方送分"
                      : detail.a
                        ? "參考答案　" + detail.a.split("").join(" 或 ")
                        : "未取得官方答案，不計分"}
                  </strong>
                )}
                <Explanation q={detail} />
                {!detail.o.length && <Example q={detail} />}
                {attempts(detail).length === 0 && <p>這題尚未作答。</p>}
                {attempts(detail).map((a) => (
                  <details key={a.id} open>
                    <summary>
                      {summary(a)} · {date(a.at)} · {a.sec} 秒
                    </summary>
                    <p>
                      {a.v} {d.notes[detail.id + ":" + a.r]}
                    </p>
                    {!detail.o.length && (
                      <>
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
                {user && (
                  <button
                    className="outline"
                    aria-pressed={!!d.bookmarks[detail.id]}
                    onClick={() =>
                      write([
                        [
                          "bookmarks",
                          detail.id,
                          !d.bookmarks[detail.id] || null,
                        ],
                      ])
                    }
                  >
                    <Bookmark
                      fill={d.bookmarks[detail.id] ? "currentColor" : "none"}
                    />
                    {d.bookmarks[detail.id] ? "已收藏" : "收藏題目"}
                  </button>
                )}
                {user ? (
                  <label className="detail-note">
                    <span>
                      <StickyNote />
                      筆記
                    </span>
                    {note(detail.id, "notes", "記下觀念與容易混淆的地方")}
                  </label>
                ) : (
                  <button onClick={() => enter(active)}>
                    登入後收藏與寫筆記
                  </button>
                )}
              </div>
            )}
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}
Promise.all([fetch("/bank.json").then((r) => r.json()), account()])
  .then(([data, initial]) => {
    papers = data as Paper[];
    all = indexBank(papers);
    by = new Map(all.map((q) => [q.id, q]));
    root.render(
      <MotionConfig reducedMotion="user">
        <App initial={initial} />
      </MotionConfig>,
    );
  })
  .catch(() =>
    root.render(
      <button onClick={() => location.reload()}>
        載入失敗，請連線後重新整理
      </button>,
    ),
  );
