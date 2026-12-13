const { chromium, webkit } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  for (const browser of [chromium, webkit]) {
    const b = await browser.launch();
    try {
      for (const width of [390, 1280, 320]) {
        const p = await b.newPage({
          viewport: { width, height: 844 },
          isMobile: width < 600,
        });
        p.setDefaultTimeout(15000);
        p.on("pageerror", (e) => {
          throw e;
        });
        p.on("dialog", (dialog) => dialog.accept());
        const click = (t) => p.getByText(t, { exact: true }).first().click();
        const snap = async (name) => {
          if (
            !(await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ))
          )
            assert.fail("overflow " + width + name);
        };
        await p.goto(process.argv[2] || "http://localhost:8787");
        await p.locator(".launch").waitFor();
        await snap("welcome");
        await click("選擇類別與科目");
        await click("國小");
        await snap("subjects");
        await click("數學能力測驗");
        await p.locator(".stem").waitFor();
        await p.locator(".choices button").first().click();
        await p.locator(".result").waitFor();
        await p.waitForFunction(() => {
          const indicator = document.querySelector(
            '[data-slot="progress-indicator"]',
          );
          const track = indicator.parentElement.getBoundingClientRect();
          const filled = indicator.getBoundingClientRect().right - track.left;
          return Math.abs(filled / track.width - 0.1) < 0.005;
        });
        await click("下一題");
        await p.reload();
        await p.locator(".launch").click();
        await p.locator(".stem").waitFor();
        assert(
          (await p.locator("article").innerText()).includes("數學能力測驗"),
        );
        await p
          .locator(width > 760 ? "header nav" : "footer nav")
          .getByText("模擬考")
          .click();
        await snap("exams");
        await click("開始模擬考");
        await p.locator(".choices button").first().click();
        await p.locator(".choices button").nth(1).click();
        assert.equal(await p.locator(".result").count(), 0);
        await snap("quiz");
        if (width < 761) assert(await p.locator("footer nav").isVisible());
        await click("標記");
        await click("下一題");
        await click("交卷");
        await p.locator(".sheet").waitFor();
        await snap("review");
        await p
          .locator(".sheet .numbers")
          .last()
          .getByText("1", { exact: true })
          .click();
        assert.equal(
          await p
            .locator(".choices button")
            .nth(1)
            .getAttribute("aria-pressed"),
          "true",
        );
        await click("交卷");
        await p.locator(".sheet button.primary").click();
        await p.getByText("模擬考結果").waitFor();
        assert.equal(await p.locator(".section-times tbody tr").count(), 3);
        await snap("results");
        await p
          .locator(width > 760 ? "header nav" : "footer nav")
          .getByText("題庫")
          .click();
        await snap("papers");
        await p.locator(".paper-row").nth(23).scrollIntoViewIfNeeded();
        await p.locator(".paper-row").nth(24).waitFor({ state: "attached" });
        assert.equal(await p.locator(".paper-actions a").count(), 0);
        await p.getByLabel(/^題型 ·/).click();
        await click("非選擇題");
        await p.getByLabel("關鍵字").fill("林老師參加研習後");
        await p.locator(".paper-actions button").first().click();
        await p.locator("textarea").fill("申論作答測試");
        await click("完成作答");
        await p.locator(".example summary").click();
        console.log(width, "passed");
        if (browser === chromium) {
          await p.waitForFunction(() => !!navigator.serviceWorker.controller);
          const client = await p.context().newCDPSession(p);
          const { installabilityErrors } = await client.send(
            "Page.getInstallabilityErrors",
          );
          assert.deepEqual(installabilityErrors, []);
          await p.context().setOffline(true);
          await p.reload();
          await p.locator(".launch").click();
          await p.locator(".stem").waitFor();
        }
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
})();
