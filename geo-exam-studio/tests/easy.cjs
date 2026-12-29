// Run from geo-exam-studio/ with Playwright and a local HTTP server (TEST_BASE_URL can override port 8080).
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = new URL(
  "/",
  process.env.TEST_BASE_URL || "http://127.0.0.1:8080/",
).href;
async function run() {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    for (const [width, height] of [
      [390, 844],
      [1280, 800],
      [1920, 1080],
    ]) {
      const context = await b.newContext({
        viewport: { width, height },
        hasTouch: width === 390,
      });
      const p = await context.newPage(),
        issues = [];
      p.setDefaultTimeout(5000);
      p.on("pageerror", (e) => {
        issues.push(e.message);
        console.error(e);
      });
      p.on("console", (m) => {
        if (m.type() === "error") issues.push(m.text());
      });
      p.on("request", (r) => {
        if (/^https?:/.test(r.url()) && !r.url().startsWith(base))
          issues.push(r.url());
      });
      p.on("requestfailed", (r) => issues.push(r.url()));
      const click = (s) => p.locator(s).first().click();
      async function check() {
        const extra = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        assert.equal(
          extra,
          0,
          (await p.locator("h1").innerText()) + " overflow " + extra,
        );
      }
      async function tab(i) {
        await p.locator("nav button").nth(i).click();
        await check();
      }
      async function shot(name) {
        if (process.env.SHOTS)
          await p.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
      }
      await p.goto(base);
      await p.waitForSelector("#fast");
      assert.equal(await p.locator(".choices button").count(), 4);
      assert.equal(await p.locator("nav button").count(), 0);
      await check();
      await shot("home-" + width);
      await click("#fast");
      assert.ok(await p.isVisible("#filterBox select"));
      assert.equal(await p.locator("nav button").count(), 3);
      await check();
      await shot("steps-" + width);
      await click("#expert");
      assert.equal(await p.locator("nav button").count(), 8);
      await check();
      await shot("expert-" + width);
      await click("#expert");
      for (let i = 0; i < 5; i++)
        await p.locator("#cards .primary").nth(i).click();
      assert.equal(
        await p.locator("#progress progress").getAttribute("value"),
        "5",
      );
      await click("#progress button");
      assert.equal(await p.inputValue("#paper"), "A4");
      await p.selectOption("#paper", "B4");
      assert.equal(await p.locator(".paper article").count(), 5);
      await check();
      for (let i = 0; i < 5; i++) await click("#order .row button:last-child");
      assert.ok(await p.isVisible("#emptySet"));
      await tab(1);
      assert.equal(await p.locator("#toolsRow button").count(), 5);
      await click("#toolsRow [data-page='7']");
      await p.waitForSelector("#mapView svg");
      await check();
      await click("#home");
      await click("#art");
      assert.equal(await p.locator("#pictures [data-page]").count(), 4);
      await check();
      await click("#pictures [data-page='3']");
      assert.ok(await p.isVisible("canvas"));
      await click("#home");
      await click("#convert");
      assert.ok(await p.isVisible("#rough"));
      await p.fill("#rough", "작성 중인 내용");
      await click("#expert");
      await click("#expert");
      assert.equal(await p.inputValue("#rough"), "작성 중인 내용");
      await click("#home");
      await click("#convert");
      assert.equal(await p.inputValue("#rough"), "작성 중인 내용");
      await click("#home");
      await click("#fast");
      await p.locator("summary", { hasText: "문항 파일 열기" }).click();
      await p.fill("#paste", "붙여넣은 문항 원문");
      await click("#home");
      await click("#fast");
      await p.locator("summary", { hasText: "문항 파일 열기" }).click();
      assert.equal(await p.inputValue("#paste"), "붙여넣은 문항 원문");
      await click("#home");
      await click("#sat");
      assert.equal(await p.inputValue("#targetPoints"), "50");
      assert.equal(await p.inputValue("#limitMinutes"), "40");
      assert.equal(await p.inputValue("#purpose"), "수능 연습");
      await check();
      await click("#pick");
      await tab(2);
      await click("#five");
      assert.equal(await p.locator("#order .grip").count(), 5);
      await click("#modes button:nth-child(4)");
      assert.equal(await p.locator(".paper tr").count(), 13);
      await check();
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        click("#hwpx"),
      ]);
      assert.ok(fs.statSync(await d.path()).size > 0);
      await click("#home");
      await click("#fast");
      assert.equal(
        await p.locator("#progress b").innerText(),
        "기존 세트 설정 유지 · 5문항",
      );
      assert.equal(await p.locator("#progress progress").count(), 0);
      await click("#progress button");
      assert.equal(await p.locator("#order .grip").count(), 5);
      assert.equal(await p.inputValue("#purpose"), "수능 연습");
      assert.equal(await p.inputValue("#targetPoints"), "50");
      assert.deepEqual(issues, []);
      console.log(width, height, "easy PASS");
      await context.close();
    }
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
