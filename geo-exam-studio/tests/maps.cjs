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
      async function download(id, scale) {
        const [d] = await Promise.all([p.waitForEvent("download"), click(id)]);
        const bytes = fs.readFileSync(await d.path());
        if (scale) {
          assert.equal(bytes.readUInt32BE(16), 800 * scale);
          assert.equal(bytes.readUInt32BE(20), 600 * scale);
          if (process.env.SHOTS && width === 1280)
            fs.writeFileSync(process.env.SHOTS + "/export.png", bytes);
        } else {
          assert.match(bytes.toString(), /^<svg/);
          assert.doesNotMatch(bytes.toString(), /NaN|undefined|<script|href=/);
        }
      }
      async function insertMap() {
        await click("#mapInsert");
        await p.locator(".columns img").first().waitFor({ state: "attached" });
        assert.equal(await p.locator(".columns img").count(), 1);
      }
      async function drag(selector) {
        const el = p.locator(selector).first();
        await el.scrollIntoViewIfNeeded();
        const before = await el.getAttribute("transform");
        const { x, y, width: w, height: h } = await el.boundingBox();
        await p.mouse.move(x + w / 2, y + h / 2);
        await p.mouse.down();
        await p.mouse.move(x + w / 2 + 28, y + h / 2 + 30, { steps: 5 });
        await p.mouse.up();
        assert.notEqual(await el.getAttribute("transform"), before);
      }
      async function capture(name) {
        if (width === 1280 && process.env.SHOTS) {
          await p
            .locator("#work")
            .screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
        }
      }
      await p.goto(base);
      await p.waitForSelector("#fast");
      await click("#expert");
      await p.waitForSelector("#cards article");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await click("#quick summary");
      await p.fill(
        "#rough",
        "3. 발문?\n<보기> ㄱ. 예\n① 가 ② 나 ③ 다 ④ 라 ⑤ 마\n정답: ③\n해설: 테스트",
      );
      assert.equal(await p.inputValue("#answer"), "3");
      await p.fill("#prompt", "검토 완료 문항");
      await check();
      await click("#review button");
      assert.match(
        await p.locator("#cards article").first().innerText(),
        /검토 완료 문항/,
      );
      await tab(2);
      await click("#gridTab");
      await p.fill('[data-r="1"][data-c="1"]', "-7");
      await check();
      await capture("table");
      await click("#csvTab");
      assert.match(await p.inputValue("#data"), /1,-7,18/);
      await p.fill("#data", "월,온도,비\n1,-5,1\n2,3,10");
      await click("#gridTab");
      assert.equal(await p.inputValue('[data-r="1"][data-c="1"]'), "-5");
      await tab(6);
      await p.selectOption("#texture", "무늬");
      await p.selectOption("#paint", "4");
      await p.locator('[data-code="KR-11"]').first().click({ force: true });
      await drag("#legend");
      await capture("statistics");
      for (let i = 0; i < 4; i++) {
        await p.selectOption("#kind", { index: i });
        for (const area of ["한국", "세계"]) {
          await p.selectOption("#area", area);
          if (area === "세계") await p.selectOption("#center", "태평양");
          assert.equal(await p.innerText("#mapError"), "");
          assert.ok((await p.locator("#mapView path").count()) > 15);
          await check();
          if (area === "한국") {
            const scale = (i % 3) + 1;
            await p.selectOption("#ratio", String(scale));
            await download("#mapPNG", scale);
          }
        }
      }
      await insertMap();
      await tab(7);
      for (const [i, name] of ["대한민국", "서울", "브라질"].entries()) {
        await p.selectOption("#mode", { index: i });
        await p.fill("#lookup", name);
        await click("#addPin");
        await check();
      }
      await p.fill("#lookup", "프랑스 FRA");
      await click("#addPin");
      await p.selectOption("#center", "태평양");
      await p.selectOption("#center", "대서양");
      await p.selectOption("#scheme", { index: 1 });
      const rect = await p.locator("#mapView svg").boundingBox();
      await p
        .locator("#mapView svg")
        .click({ position: { x: rect.width * 0.32, y: rect.height * 0.55 } });
      assert.equal(await p.locator("#pins .row").count(), 5);
      await p.keyboard.press("Control+z");
      assert.equal(await p.locator("#pins .row").count(), 4);
      await click("#pins .row button:nth-of-type(2)");
      assert.match(await p.locator("#pins .row").first().innerText(), /서울/);
      await p.locator("#pins .row").nth(1).locator("button").first().click();
      await click("#grid");
      await click("#equator");
      await click("#palette");
      await drag("#mapView [data-label]");
      await click("#palette");
      await capture("pins");
      await download("#mapSVG");
      await download("#mapPNG", 2);
      await insertMap();
      assert.equal(await p.inputValue("#media"), "지도");
      await tab(0);
      for (let i = 1; i < 14; i++)
        await p.locator("#cards .primary").nth(i).click();
      await tab(5);
      await p.selectOption("#paper","A4");
      await p.emulateMedia({ media: "print" });
      let prev = 0;
      for (let i = 0; i < 3; i++) {
        await p.locator("#answerSize").evaluate((el, j) => {
          el.value = j;
          el.dispatchEvent(new Event("input"));
        }, i);
        const h = await p
          .locator(".lines")
          .first()
          .evaluate((el) => el.offsetHeight);
        assert.ok(h > prev);
        prev = h;
      }
      assert.equal(
        await p
          .locator(".columns")
          .evaluate((el) => getComputedStyle(el).columnCount),
        "2",
      );
      const pdf = await p.pdf({ preferCSSPageSize: true });
      assert.ok(
        (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length >= 2,
      );
      if (width === 1280 && process.env.SHOTS)
        fs.writeFileSync(process.env.SHOTS + "/answer.pdf", pdf);
      await p.emulateMedia({ media: "screen" });
      await context.setOffline(true);
      await p.reload();
      await p.waitForSelector("#fast");
      await click("#expert");
      await tab(7);
      await check();
      assert.deepEqual(issues, []);
      console.log(width, height, "v2 PASS");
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
