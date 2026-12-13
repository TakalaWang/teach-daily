const { chromium, webkit } = require("@playwright/test"),
  assert = require("node:assert/strict");
const url = "http://localhost:8787";
(async () => {
  for (let kind of ["webkit", "chrome"]) {
    const b =
      kind === "webkit" ? await webkit.launch({}) : await chromium.launch({});
    try {
      const c = await b.newContext({
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      });
      const p = await c.newPage();
      p.setDefaultTimeout(8000);
      p.on("pageerror", (e) => console.error("ERROR", e.message));
      p.on("dialog", (d) => d.accept());
      const click = (s) => p.getByText(s, { exact: true }).first().click();
      await p.goto(url);
      await p.locator(".stem").waitFor();
      await p.getByLabel("報考類科").selectOption("40");
      await p.locator(".choices button").first().click();
      await click("確認答案");
      await p.locator(".result").waitFor();
      await p.reload();
      await p.locator(".stem").waitFor();
      assert.equal(await p.locator(".result").count(), 0);
      await p.locator("footer").getByText("題庫").click();
      await p.getByLabel("年度").selectOption({ label: "108 年第2次" });
      await p.getByLabel("報考類科").selectOption("40");
      await p.locator("summary").first().click();
      await click("模擬考");
      await p.locator(".choices button").first().click();
      await click("下一題");
      await click("交卷");
      await p.locator(".sheet .primary").click();
      await p.getByText("本回完成", { exact: true }).waitFor();
      console.log(kind, "exam ok");
      await p.locator("footer").getByText("題庫").click();
      await p.getByLabel("關鍵字").fill("皮亞傑");
      await p.locator("summary").first().click();
      await click("練習這題");
      await p.locator(".stem").waitFor();
      console.log(kind, "search ok");
      if (kind === "chrome") {
        await c.setOffline(true);
        await p.reload();
        await p.locator(".stem").waitFor();
        console.log("offline ok");
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
