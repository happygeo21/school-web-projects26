// Run from geo-exam-studio/ with Playwright available and a local HTTP server on port 8080.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = "http://127.0.0.1:8080/";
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
      async function png() {
        const [download] = await Promise.all([
          p.waitForEvent("download"),
          click("#png"),
        ]);
        const bytes = fs.readFileSync(await download.path());
        assert.equal(bytes.toString("ascii", 1, 4), "PNG");
        assert.equal(bytes.readUInt32BE(16), 1600);
        assert.equal(bytes.readUInt32BE(20), 1200);
      }
      await p.goto(base);
      await p.waitForSelector("#fast");
      await click("#expert");
      await p.waitForSelector("#cards article");
      await check();
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      if (width === 390) await shot("mobile");
      if (width === 1280) await shot("desktop");
      await click("#theme");
      await click("#theme");
      if (width === 390) await click("#filterBox summary");
      await p.selectOption("#subject", "한국지리탐구");
      await p.fill("#search", "총인구");
      assert.equal(await p.locator("#cards article").count(), 1);
      await click("#cards button:nth-child(2)");
      await p.fill("#prompt", "변형 문항 테스트");
      await click("#put");
      await check();
      await click("#modes button:nth-child(3)");
      assert.match(await p.innerText(".paper"), /인구 변화/);
      await tab(0);
      await click("#reset");
      await click("details.card summary");
      const [template] = await Promise.all([
        p.waitForEvent("download"),
        click("#tc"),
      ]);
      await p.setInputFiles("#file", await template.path());
      await click("#importBtn");
      assert.match(await p.innerText("#count"), /19문항/);
      if (width === 390) await click("#filterBox summary");
      await p.selectOption("#origin", "가져온 기출");
      assert.equal(await p.locator("#cards article").count(), 2);
      await click("#cards button");
      await click("#reset");
      for (let i = 4; i < 12; i++)
        await p.locator("#cards .primary").nth(i).click();
      await tab(1);
      await tab(2);
      for (let i = 0; i < 9; i++) {
        await p.selectOption("#kind", { index: i });
        assert.equal(await p.innerText("#error"), "");
        await check();
        if (i === 0 && width === 1280) await shot("graph");
        await png();
      }
      await click("#insert");
      assert.equal(await p.locator(".columns img").count(), 1);
      if (width === 390) {
        await click("#toggle");
        assert.ok(await p.locator(".columns img").isVisible());
        await click("#toggle");
      }
      await click("#remove");
      assert.equal(await p.locator(".columns img").count(), 0);
      await tab(3);
      await click("#fromGraph");
      await p.locator("canvas").scrollIntoViewIfNeeded();
      if (width === 390) {
        await click('[data-key="m"]');
        await p.locator("canvas").tap();
        assert.ok(await p.locator("#undo").isEnabled());
      }
      async function draw(key) {
        await click('[data-key="' + key + '"]');
        await p.locator("canvas").scrollIntoViewIfNeeded();
        const box = await p.locator("canvas").boundingBox();
        await p.mouse.move(box.x + 35, box.y + 42);
        await p.mouse.down();
        await p.mouse.move(box.x + 130, box.y + 102, { steps: 5 });
        await p.mouse.up();
      }
      await draw("s");
      await draw("T");
      const before = await p
        .locator("canvas")
        .evaluate((c) => c.toDataURL().length);
      await p.keyboard.press("Control+z");
      assert.notEqual(
        await p.locator("canvas").evaluate((c) => c.toDataURL().length),
        before,
      );
      await p.keyboard.press("Control+y");
      await png();
      await click("#insert");
      await tab(4);
      await click("#send");
      await check();
      await tab(4);
      await click("#attach");
      assert.equal(await p.locator(".columns table").count(), 1);
      await tab(5);
      for (let i = 0; i < 3; i++) {
        await p.locator("#modes button").nth(i).click();
        await p.emulateMedia({ media: "print" });
        assert.equal(await p.locator("nav").isVisible(), false);
        assert.ok(await p.locator(".paper").isVisible());
        if (!i) {
          assert.equal(
            await p
              .locator(".columns")
              .evaluate((el) => getComputedStyle(el).columnCount),
            "2",
          );
          if (width === 1280) {
            await p.evaluate(() => window.scrollTo(0, 0));
            if (process.env.SHOTS)
              await p.pdf({
                path: process.env.SHOTS + "/print.pdf",
                preferCSSPageSize: true,
              });
          }
        } else assert.ok(await p.locator(".paper table").isVisible());
        await p.emulateMedia({ media: "screen" });
      }
      await tab(0);
      await click("details.card summary");
      const [backup] = await Promise.all([
        p.waitForEvent("download"),
        click("#back"),
      ]);
      p.once("dialog", (d) => d.accept());
      await p.setInputFiles("#restore", await backup.path());
      await p.waitForSelector("details.card:not([open])");
      await tab(1);
      assert.equal(await p.locator(".columns table").count(), 1);
      await context.setOffline(true);
      await p.reload();
      await p.waitForSelector("#fast");
      await click("#expert");
      await p.waitForSelector("#cards article");
      assert.match(await p.innerText("#count"), /19문항/);
      await tab(5);
      assert.match(await p.innerText("#stats"), /10문항/);
      assert.deepEqual(issues, []);
      console.log(width, height, "PASS");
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
