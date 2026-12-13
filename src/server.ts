import { empty } from "./study";
import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { bodyLimit } from "hono/body-limit";
import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import { createRemoteJWKSet, jwtVerify, base64url } from "jose";
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const app = new Hono<{
  Bindings: { DB: D1Database; GOOGLE_CLIENT_ID?: string };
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
app.get("/api/auth/config", (c) =>
  c.json({ client: c.env.GOOGLE_CLIENT_ID || "" }),
);
app.post("/api/auth/start", async (c) => {
  const { register } = await c.req.json<any>();
  const rpID = new URL(c.req.url).hostname;
  const id = crypto.randomUUID();
  const options = register
    ? await generateRegistrationOptions({
        rpName: "教檢日常",
        rpID,
        userName: "教檢考生 " + id.slice(0, 6),
        authenticatorSelection: {
          residentKey: "required",
          userVerification: "required",
        },
      })
    : await generateAuthenticationOptions({
        rpID,
        userVerification: "required",
      });
  const db = c.env.DB;
  await db.batch([
    db.prepare("DELETE FROM challenges WHERE expires<?").bind(Date.now()),
    db
      .prepare("INSERT INTO challenges VALUES(?,?,?)")
      .bind(id, options.challenge, Date.now() + 180000),
  ]);
  setCookie(c, "__Host-challenge", id, { ...cookie, maxAge: 180 });
  return c.json(options);
});
app.post("/api/auth/finish", async (c) => {
  const { response, register, token } = await c.req.json<any>();
  if (!response && !token) return c.text("缺少驗證資料", 400);
  const db = c.env.DB;
  const { hostname: expectedRPID, origin: expectedOrigin } = new URL(c.req.url);
  let user = "";
  if (token && !c.env.GOOGLE_CLIENT_ID)
    return c.text("尚未設定 Google 登入", 400);
  if (token && c.env.GOOGLE_CLIENT_ID) {
    const { payload } = await jwtVerify(token, keys, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: c.env.GOOGLE_CLIENT_ID,
      algorithms: ["RS256"],
    });
    if (!payload.sub || !payload.exp) return c.text("驗證失敗", 401);
    user = "g:" + payload.sub;
    await db
      .prepare("INSERT OR IGNORE INTO users VALUES(?,NULL,?)")
      .bind(user, String(payload.name || "考生"))
      .run();
  } else {
    const row = await db
      .prepare(
        "DELETE FROM challenges WHERE id=? AND expires>? RETURNING challenge",
      )
      .bind(getCookie(c, "__Host-challenge") || "", Date.now())
      .first<{ challenge: string }>();
    if (!row) return c.text("登入已逾時", 401);
    const args = {
      response,
      expectedOrigin,
      expectedRPID,
      expectedChallenge: row.challenge,
      requireUserVerification: true,
    };
    if (register) {
      const result = await verifyRegistrationResponse(args);
      if (!result.verified || !result.registrationInfo)
        return c.text("驗證失敗", 401);
      const cred = result.registrationInfo.credential;
      user = "p:" + cred.id;
      await db
        .prepare("INSERT INTO users VALUES(?,?,?)")
        .bind(
          user,
          JSON.stringify({
            ...cred,
            publicKey: base64url.encode(cred.publicKey),
          }),
          "考生",
        )
        .run();
    } else {
      user = "p:" + response.id;
      const entry = await db
        .prepare("SELECT credential FROM users WHERE id=?")
        .bind(user)
        .first<string>("credential");
      if (!entry) return c.text("找不到通行密鑰", 401);
      const credential = JSON.parse(entry);
      const result = await verifyAuthenticationResponse({
        ...args,
        credential: {
          ...credential,
          publicKey: base64url.decode(credential.publicKey),
        },
      });
      if (!result.verified) return c.text("驗證失敗", 401);
      credential.counter = result.authenticationInfo.newCounter;
      await db
        .prepare("UPDATE users SET credential=? WHERE id=?")
        .bind(JSON.stringify(credential), user)
        .run();
    }
  }
  const sid = crypto.randomUUID();
  await db.batch([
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
