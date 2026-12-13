import { openDB } from "idb";
import { empty, type Change, type Data } from "./study";
export async function api(
  path: string,
  body?: unknown,
  method = body ? "POST" : "GET",
) {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw Error(String(r.status));
  return r.json();
}
export type Account = { user: string; name: string; data: Data };
export function apply(d: Data, changes: Change[]) {
  const next = { ...d };
  for (const [table, id, value] of changes) {
    const map = { ...next[table] } as Record<string, unknown>;
    if (value === null) delete map[id];
    else map[id] = value;
    Object.assign(next, { [table]: map });
  }
  return next;
}
const storage = () =>
  openDB("teach-queue", 1, {
    upgrade(db) {
      db.createObjectStore("changes", { autoIncrement: true });
    },
  });
let task = Promise.resolve();
export function queue(
  user: string,
  changes: Change[],
  notify: (s: string) => void,
) {
  if (!user) return;
  if (changes.length) notify("儲存中");
  task = task
    .then(async () => {
      const db = await storage();
      for (let i = 0; i < changes.length; i += 40)
        await db.add("changes", { user, changes: changes.slice(i, i + 40) });
      const keys = await db.getAllKeys("changes");
      for (const key of keys) {
        const item = await db.get("changes", key);
        if (item?.user !== user) continue;
        await api("practice/sync", item);
        await db.delete("changes", key);
      }
      notify("");
    })
    .catch(() => notify("尚未同步，點此重試"));
  return task;
}
export async function account(): Promise<Account> {
  try {
    let a = (await api("account")) as Account;
    const db = await storage();
    if ((await db.getAll("changes")).some((x) => x.user === a.user)) {
      await queue(a.user, [], () => {});
      a = (await api("account")) as Account;
      for (const row of await db.getAll("changes"))
        if (row.user === a.user) a.data = apply(a.data, row.changes);
    }
    return a;
  } catch {
    return { user: "", name: "", data: empty() };
  }
}
