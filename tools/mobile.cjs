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
        p.on("dialog", () => assert.fail("Unexpected native dialog"));
        const click = (t) => p.getByText(t, { exact: true }).first().click();
        const snap = async (name) => {
          if (
            !(await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ))
          )
            assert.fail("overflow " + width + name);
        };
        if (width === 390)
          await p.addInitScript(() => {
            localStorage.group = "22";
            localStorage.subject = "";
          });
        await p.goto(process.argv[2] || "http://localhost:8787");
        await p.locator(".launch").waitFor();
        await snap("welcome");
        assert.equal(
          await p.locator(".landing h1").innerText(),
          "教檢歷屆試題",
        );
        assert.equal(
          await p.locator(".pick-scope").innerText(),
          "國小 · 全部科目",
        );
        const projects = p.getByRole("link", { name: /開發者的其他作品/ });
        const coffee = p.getByRole("link", { name: /請我喝杯咖啡/ });
        assert.equal(await projects.count(), 0);
        assert.equal(await coffee.count(), 0);
        await p
          .locator(width > 760 ? "header nav" : "footer nav")
          .getByText("我的")
          .click();
        await projects.scrollIntoViewIfNeeded();
        assert.equal(
          await projects.getAttribute("href"),
          "https://portaly.cc/TakalaWang",
        );
        assert.equal(await projects.getAttribute("target"), "_blank");
        assert.equal(await projects.getAttribute("rel"), "noopener noreferrer");
        await coffee.scrollIntoViewIfNeeded();
        assert.equal(
          await coffee.getAttribute("href"),
          "https://portaly.cc/TakalaWang/support",
        );
        assert.equal(await coffee.getAttribute("rel"), "noopener noreferrer");
        await snap("profile");
        await p.locator(".brand").click();
        await click("開始練習");
        await p.locator(".stem").waitFor();
        assert.equal(await projects.count(), 0);
        assert.equal(await coffee.count(), 0);
        assert.equal(
          await p.locator(".scope button").innerText(),
          "國小 · 全部科目",
        );
        await p.locator(".brand").click();
        await p.locator(".pick-scope").click();
        await click("國小");
        await snap("subjects");
        await click("數學能力測驗");
        await p.locator(".stem").waitFor();
        if (await p.locator("article textarea").count()) {
          await p.locator("article textarea").fill("練習作答");
          await click("完成作答");
        } else await p.locator(".choices button").first().click();
        await p.locator(".result").waitFor();
        await p.locator(".explanation p").waitFor();
        const feedback = new URL(
          await p.locator(".suggest-edit").getAttribute("href"),
        );
        assert.equal(feedback.protocol, "mailto:");
        assert.match(feedback.searchParams.get("subject"), /詳解修改建議/);
        assert.match(
          feedback.searchParams.get("body"),
          /題目 ID：\d+-[a-f0-9]+-\d+/,
        );
        assert(!feedback.searchParams.get("body").includes("練習作答"));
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
        await p.locator(".exam-list").waitFor();
        await p.getByLabel("類別 · 全部類別").waitFor();
        await p.getByLabel("年度 · 全部年度").waitFor();
        await p
          .locator(".exam-list .paper-row")
          .nth(23)
          .scrollIntoViewIfNeeded();
        await p
          .locator(".exam-list .paper-row")
          .nth(24)
          .waitFor({ state: "attached" });
        await snap("exams");
        await p.locator(".exam-list .paper-actions button").first().click();
        const mins = p.locator("#exam-minutes");
        assert.equal(await mins.inputValue(), "100");
        assert.equal(await p.locator(".clock").count(), 0);
        await mins.fill("0");
        assert(await p.locator(".exam-prep .primary").isDisabled());
        await mins.fill("45");
        await p.getByLabel("增加 5 分鐘").click();
        assert.equal(await mins.inputValue(), "50");
        await snap("preparation");
        await click("開始模擬考");
        await p.locator(".clock").waitFor();
        assert.match(
          await p.locator(".clock").innerText(),
          /^(50:00|49:\d{2})/,
        );
        await p.locator(".choices button").first().click();
        await p.locator(".choices button").nth(1).click();
        assert.equal(await p.locator(".result").count(), 0);
        assert.equal(await p.locator(".explanation").count(), 0);
        await snap("quiz");
        if (width < 761) assert(await p.locator("footer nav").isVisible());
        const dialog = p.getByRole("alertdialog");
        assert.equal(
          await p.locator(".bottom").getByText("交卷", { exact: true }).count(),
          0,
        );
        assert.equal(
          await p
            .locator('article [aria-label="收藏題目"], .exam-flag')
            .count(),
          0,
        );
        for (const selector of [".brand", ".login"]) {
          await p.locator(selector).click();
          await dialog.getByText("模擬考進行中").waitFor();
          await dialog.getByText("繼續作答").click();
          await dialog.waitFor({ state: "detached" });
        }
        assert.equal(
          await p
            .locator(".choices button")
            .nth(1)
            .getAttribute("aria-pressed"),
          "true",
        );
        await click("下一題");
        await p.getByLabel("題號導覽").click();
        await p
          .locator(".sheet")
          .getByRole("button", { name: "確認交卷" })
          .waitFor();
        await snap("review");
        await p.locator(".sheet .numbers button").last().click();
        await click("交卷");
        await dialog.getByText(/已答 1 題，未答/).waitFor();
        await dialog.getByText("確認交卷", { exact: true }).click();
        await p.getByText("模擬考結果").waitFor();
        assert.equal(await p.locator(".section-times tbody tr").count(), 3);
        await snap("results");
        await p.locator(".result-heading + .line").click();
        await p.locator(".sheet .explanation p").waitFor();
        await p.locator(".sheet .suggest-edit").waitFor();
        await p.getByLabel("關閉", { exact: true }).click();
        await p.locator(".sheet").waitFor({ state: "detached" });
        await p
          .locator(width > 760 ? "header nav" : "footer nav")
          .getByText("題庫")
          .click();
        await p.locator(".library").waitFor();
        await snap("papers");
        const sizes = await p
          .locator(".library .filters .filter")
          .evaluateAll((buttons) =>
            buttons.map((b) => [b.offsetWidth, b.offsetHeight]),
          );
        assert.equal(sizes.length, 6);
        assert(
          sizes.every(
            ([w, h]) => Math.abs(w - sizes[0][0]) <= 1 && h === sizes[0][1],
          ),
        );
        await p.locator(".paper-row").nth(23).scrollIntoViewIfNeeded();
        await p.locator(".paper-row").nth(24).waitFor({ state: "attached" });
        assert.equal(await p.locator(".paper-actions a").count(), 0);
        await p.locator(".library .paper-actions button").first().click();
        await p.locator(".prep-back").click();
        await p.getByLabel(/^題型 ·/).click();
        await click("非選擇題");
        await p.getByLabel("關鍵字").fill("林老師參加研習後");
        await p.locator(".paper-actions button").first().click();
        await p.locator("textarea").fill("申論作答測試");
        await click("完成作答");
        await p.locator(".explanation p").waitFor();
        const essayLink = new URL(
          await p.locator(".suggest-edit").getAttribute("href"),
        );
        assert(!essayLink.searchParams.get("body").includes("申論作答測試"));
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
          if (await p.locator("article textarea").count()) {
            await p.locator("article textarea").fill("離線作答");
            await click("完成作答");
          } else await p.locator(".choices button").first().click();
          await p.locator(".explanation p").waitFor();
        }
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
})();
