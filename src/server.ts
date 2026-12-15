import { routePath } from "hono/route";
import { HTTPException } from "hono/http-exception";
import { receive, trackServer } from "./runtime-errors";
import { empty } from "./study";
import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { bodyLimit } from "hono/body-limit";
import { createRemoteJWKSet, jwtVerify } from "jose";
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const app = new Hono<{
  Bindings: { DB: D1Database; GOOGLE_CLIENT_ID: string };
  Variables: { user: string };
}>();
const tables = [
  "practice_sessions",
  "attempts",
  "review_cards",
  "bookmarks",
  "notes",
  "essay_drafts",
  "essay_feedback",
  "preferences",
];
const cookie = {
  httpOnly: true,
  secure: true,
  sameSite: "Lax" as const,
  path: "/",
};
app.use("*", bodyLimit({ maxSize: 512000 }), async (c, next) => {
  c.header("Cache-Control", "private,no-store");
  if (
    c.req.method !== "GET" &&
    (c.req.header("Origin") !== new URL(c.req.url).origin ||
      c.req.header("Content-Type") !== "application/json")
  )
    return c.text("拒絕跨站請求", 403);
  await next();
});
app.onError((err, c) => {
  if (err instanceof HTTPException && err.status < 500)
    return err.getResponse();
  trackServer(err, routePath(c));
  return c.text("服務暫時無法使用", 500);
});
app.post("/api/errors", (c) => receive(c.req.raw));
app.get("/api/auth/config", (c) =>
  c.json({ client: c.env.GOOGLE_CLIENT_ID || "" }),
);
app.post("/api/auth/finish", async (c) => {
  const { token } = await c.req.json<{ token?: string }>();
  if (!token || typeof token !== "string")
    return c.text("缺少 Google 驗證資料", 400);
  if (!c.env.GOOGLE_CLIENT_ID) return c.text("尚未設定 Google 登入", 503);
  const verified = await jwtVerify(token, keys, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: c.env.GOOGLE_CLIENT_ID,
    algorithms: ["RS256"],
    requiredClaims: ["sub", "exp"],
  }).catch(() => null);
  if (!verified?.payload.sub) return c.text("驗證失敗", 401);
  const user = "g:" + verified.payload.sub;
  const db = c.env.DB;
  const sid = crypto.randomUUID();
  await db.batch([
    db
      .prepare("INSERT OR IGNORE INTO users(id,name) VALUES(?,?)")
      .bind(user, String(verified.payload.name || "考生")),
    db.prepare("DELETE FROM sessions WHERE expires<?").bind(Date.now()),
    db
      .prepare("INSERT INTO sessions VALUES(?,?,?)")
      .bind(sid, user, Date.now() + 2592000000),
  ]);
  setCookie(c, "__Host-sid", sid, { ...cookie, maxAge: 2592000 });
  return c.json({ ok: true });
});
app.use("/api/*", async (c, next) => {
  const sid = getCookie(c, "__Host-sid");
  if (!sid)
    return c.req.path === "/api/account" && c.req.method === "GET"
      ? c.json({ user: "", name: "", data: empty() })
      : c.json(null, 401);
  const user = await c.env.DB.prepare(
    "SELECT user FROM sessions WHERE id=? AND expires>?",
  )
    .bind(sid, Date.now())
    .first<string>("user");
  if (!user) {
    deleteCookie(c, "__Host-sid", cookie);
    return c.json(null, 401);
  }
  c.set("user", user);
  await next();
});
app.post("/api/auth/logout", async (c) => {
  await c.env.DB.prepare("DELETE FROM sessions WHERE id=?")
    .bind(getCookie(c, "__Host-sid"))
    .run();
  deleteCookie(c, "__Host-sid", cookie);
  return c.json(true);
});
app.delete("/api/account", async (c) => {
  await c.env.DB.prepare("DELETE FROM users WHERE id=?")
    .bind(c.get("user"))
    .run();
  deleteCookie(c, "__Host-sid", cookie);
  return c.json(true);
});
app.get("/api/account", async (c) => {
  const user = c.get("user"),
    db = c.env.DB;
  const rows = await db.batch(
    tables.map((t) =>
      db.prepare("SELECT id,value FROM " + t + " WHERE user=?").bind(user),
    ),
  );
  const data = Object.fromEntries(
    tables.map((t, i) => [
      t,
      Object.fromEntries(
        rows[i].results.map((x: any) => [x.id, JSON.parse(x.value)]),
      ),
    ]),
  );
  return c.json({
    user,
    name: await db
      .prepare("SELECT name FROM users WHERE id=?")
      .bind(user)
      .first("name"),
    data,
  });
});
app.post("/api/practice/sync", async (c) => {
  const { user, changes } = await c.req.json<any>();
  if (
    user !== c.get("user") ||
    !Array.isArray(changes) ||
    !changes.length ||
    changes.length > 48
  )
    return c.text("資料格式錯誤", 400);
  const statements = [];
  for (const [table, id, value] of changes) {
    if (
      !tables.includes(table) ||
      typeof id !== "string" ||
      !/^[-a-zA-Z0-9_:]{1,180}$/.test(id) ||
      ["constructor", "__proto__", "prototype"].includes(id)
    )
      return c.text("格式錯誤", 400);
    const query =
      value === null && table !== "attempts"
        ? c.env.DB.prepare(
            "DELETE FROM " + table + " WHERE user=? AND id=?",
          ).bind(user, id)
        : c.env.DB.prepare(
            "INSERT INTO " +
              table +
              " VALUES(?,?,?) ON CONFLICT(user,id) DO " +
              (table === "attempts"
                ? "NOTHING"
                : "UPDATE SET value=excluded.value"),
          ).bind(user, id, JSON.stringify(value));
    statements.push(query);
  }
  await c.env.DB.batch(statements);
  return c.json(true);
});
export default app;
