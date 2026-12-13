import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { officialExample } from "./example";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import { X, ChevronRight, Copy, Check } from "lucide-react";
import { groups, prompt, type Paper, type Q } from "./study";
import { api } from "./sync";
export const letters = "ABCD";
export const label = (p: Paper) =>
  p.groups.length === 5 ? "全類科" : p.groups.map((g) => groups[g]).join("、");
export const title = (q: Q) =>
  q.p.year + " · " + q.p.sub + " · " + q.part + "第 " + q.n + " 題";
export const date = (at: number | string) =>
  new Date(at).toLocaleString("zh-TW", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export function Sheet({
  name,
  close,
  children,
}: {
  name: string;
  close: () => void;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <Dialog.Root open onOpenChange={(v) => !v && close()}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            className="shade"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
          />
        </Dialog.Overlay>
        <Dialog.Content asChild aria-describedby={undefined}>
          <motion.div
            className="sheet"
            initial={reduce ? false : { opacity: 0, y: 75 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              y: reduce ? 0 : 55,
              transition: { duration: reduce ? 0 : 0.18 },
            }}
            transition={{ type: "spring", stiffness: 325, damping: 30 }}
          >
            <div className="row">
              <Dialog.Title>{name}</Dialog.Title>
              <Dialog.Close aria-label="關閉">
                <X />
              </Dialog.Close>
            </div>
            {children}
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Line({
  children,
  go,
  small,
}: {
  children: ReactNode;
  go: () => void;
  small?: ReactNode;
}) {
  return (
    <button className="line" onClick={go}>
      <span>
        {children}
        {small && <small>{small}</small>}
      </span>
      <ChevronRight size={18} />
    </button>
  );
}
export function Filter({
  name,
  value,
  options,
  set,
}: {
  name: string;
  value: string;
  options: string[];
  set: (value: string) => void;
}) {
  const [open, show] = useState(false);
  const label = (v: string) =>
    name === "類別" ? groups[v] || "全部類別" : v || "全部" + name;
  return (
    <>
      <button
        className="filter"
        aria-label={name + " · " + label(value)}
        aria-haspopup="dialog"
        onClick={() => show(true)}
      >
        <span>{label(value)}</span>
      </button>
      <AnimatePresence>
        {open && (
          <Sheet name={name} close={() => show(false)}>
            <div className={name === "科目" ? "subjects" : "categories"}>
              {options.map((v) => (
                <button
                  key={v}
                  aria-pressed={v === value}
                  onClick={() => {
                    set(v);
                    show(false);
                  }}
                >
                  {label(v)}
                </button>
              ))}
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}
export function Group({ v, set }: { v: string; set: (v: string) => void }) {
  return (
    <Filter
      name="類別"
      value={v}
      set={set}
      options={["", "30", "40", "10", "21", "22"]}
    />
  );
}
export function Login({
  done,
  save,
}: {
  done: () => Promise<void>;
  save: boolean;
}) {
  const [error, set] = useState(""),
    google = useRef<HTMLDivElement>(null);
  async function finish(token: string) {
    try {
      await api("auth/finish", { token });
      await done();
    } catch {
      set("驗證失敗或逾時，請再試一次。");
    }
  }
  useEffect(() => {
    api("auth/config")
      .then((config: any) => {
        if (!config.client) return set("Google 登入暫時無法使用。");
        const s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.onerror = () =>
          set("Google 登入元件載入失敗，請確認網路後再開啟登入視窗。");
        s.onload = () => {
          if (!google.current) return;
          const id = (window as any).google.accounts.id;
          id.initialize({
            client_id: config.client,
            callback: (r: { credential: string }) => finish(r.credential),
          });
          id.renderButton(google.current, {
            theme: "outline",
            size: "large",
            locale: "zh_TW",
          });
        };
        document.head.appendChild(s);
      })
      .catch(() => set("請連線後再登入。"));
  }, []);
  return (
    <div className="stack">
      <p>
        {save
          ? "登入後會將這回作答存入你的帳號。"
          : "登入後，新作答會儲存到你的帳號。"}
      </p>
      <div ref={google} />
      <small>
        <a href="/privacy" target="_blank" rel="noopener">
          隱私權政策 ↗
        </a>
      </small>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function Prompt({ q, v }: { q: Q; v: string }) {
  const [mode, set] = useState("模擬閱卷"),
    [copied, copy] = useState(false);
  const [manual, setManual] = useState(false);
  const value = prompt(q, v, mode);
  return (
    <div className="stack">
      <select
        value={mode}
        onChange={(e) => {
          set(e.target.value);
          copy(false);
          setManual(false);
        }}
      >
        {["模擬閱卷", "改善答案", "觀念教學"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <textarea
        rows={10}
        value={value}
        readOnly
        onFocus={(e) => e.target.select()}
      />
      {manual && <small role="alert">請點選上方文字並手動複製。</small>}
      <small>請先刪除個資，圖表請另附題圖。網站不會傳送作答給 AI。</small>
      <button
        className="primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            copy(true);
            setManual(false);
          } catch {
            setManual(true);
          }
        }}
      >
        {copied ? (
          <>
            <Check />
            已複製
          </>
        ) : (
          <>
            <Copy />
            複製 AI 指令
          </>
        )}
      </button>
    </div>
  );
}

export function Example({ q }: { q: Q }) {
  const ref = officialExample(q);
  if (!ref) return null;
  return (
    <details className="example">
      <summary>{ref.attribution}</summary>
      {ref.points.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <small>
        依{ref.source}整理。原文以國小類科為例，亦可採其他合理作法。
      </small>
    </details>
  );
}
