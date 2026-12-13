const { chromium, webkit } = require("@playwright/test"),
  assert = require("node:assert/strict");
const url = "http://localhost:8787";
(async () => {
  const b = await chromium.launch({});
  try {
    const c = await b.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const p = await c.newPage();
    p.setDefaultTimeout(20000);
    p.on("console", (m) => console.log(m.text().slice(0, 175)));
    p.on("pageerror", (e) => console.log("ERROR", e.message));
    p.on("response", (r) => {
      if (r.url().includes("/api/"))
        console.log(r.status(), r.url().split("/api/")[1]);
    });
    p.on("dialog", (d) => d.accept());
    const text = (s) => p.getByText(s, { exact: true }).first(),
      click = (s) => text(s).click();
    await p.goto(url);
    await p.locator(".choices button").first().waitFor();
    for (const w of [320, 375, 390, 430, 1360]) {
      await p.setViewportSize({ width: w, height: 844 });
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
    await p.setViewportSize({ width: 390, height: 844 });
    const cd = await c.newCDPSession(p);
    await cd.send("WebAuthn.enable");
    await cd.send("WebAuthn.addVirtualAuthenticator", {
      options: {
        protocol: "ctap2",
        transport: "internal",
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    });
    await p.locator(".choices button").nth(1).click();
    await click("確認答案");
    await p.locator(".miss").waitFor();
    await click("登入");
    await click("首次使用，建立通行密鑰");
    await p.locator(".sheet").waitFor({ state: "hidden" });
    await p.waitForTimeout(750);
    const data = () =>
      p.evaluate(async () => {
        const r = await fetch("/api/account");
        return r.ok ? (await r.json()).data : null;
      });
    let a = await data();
    assert.equal(Object.keys(a.attempts).length, 1);
    assert.equal(Object.keys(a.review_cards).length, 1);
    await p.reload();
    await p.locator(".miss").waitFor();
    await click("下一題");
    await p.getByLabel("收藏題目").click();
    await click("筆記");
    await p.locator("textarea").fill("sync test");
    await click("儲存筆記");
    await p.waitForTimeout(700);
    a = await data();
    assert.equal(Object.keys(a.bookmarks).length, 1);
    assert.equal(Object.values(a.notes)[0], "sync test");
    await click("教檢日常");
    await p.locator("footer").getByText("題庫").click();
    await p.getByLabel("題型").selectOption({ label: "非選擇題" });
    await p.locator("summary").first().click();
    await click("練習這題");
    await p.locator("textarea").fill("申論作答測試");
    await click("完成作答");
    await click("複製 AI 批改指令");
    assert(
      (await p.locator(".sheet textarea").inputValue()).includes(
        "申論作答測試",
      ),
    );
    await p.getByLabel("關閉").click();
    await click("完成本回");
    await p.waitForTimeout(700);
    assert.equal(Object.keys((await data()).attempts).length, 2);
    let other = await b.newPage();
    await other.goto(url);
    assert.equal(
      await other.evaluate(async () => {
        const r = await fetch("/api/account");
        return r.ok ? (await r.json())?.user || null : null;
      }),
      null,
    );
    await p.locator("footer").getByText("我的").click();
    await click("登出");
    await text("登入").waitFor();
    await click("登入");
    await click("使用通行密鑰登入");
    await p.locator(".sheet").waitFor({ state: "hidden" });
    assert.equal(Object.keys((await data()).attempts).length, 2);
    await p.locator("footer").getByText("我的").click();
    await click("刪除帳號及紀錄");
    await text("登入").waitFor();
    console.log("success");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
