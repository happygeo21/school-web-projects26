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
      await p.goto(base);
      await p.waitForSelector("#fast");
      await click("#expert");
      await p.waitForSelector("#cards article");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await context.setOffline(true);
      await click("#cards .card button:nth-child(2)");
      await click("#metadata summary");
      await p.selectOption("#domain", "지리");
      await p.fill("#seconds", "95");
      await p.fill("#behavior", "자료 분석");
      await p.fill("#page", "2");
      await click("#reasons summary");
      await p.fill("#basis", "근거 입력 확인");
      await p.fill("#reason1", "선지별 사유 확인");
      await p.fill("#recheck", "관점을 구별했나요?");
      await click("#put");
      await click("#csat");
      await click("#settings summary");
      await p.fill("#series", "T04");
      await click("#settings summary");
      await check();
      assert.equal(await p.inputValue("#limitMinutes"), "40");
      assert.equal(await p.inputValue("#targetPoints"), "50");
      await click("#modes button:nth-child(2)");
      const answer = await p.innerText(".paper");
      for (const s of [
        "근거 입력 확인",
        "선지별 사유 확인",
        "관점을 구별했나요?",
      ])
        assert.ok(answer.includes(s));
      await click("#modes button:nth-child(3)");
      await check();
      const cells = p.locator(".infoSheet td");
      assert.equal(await cells.count(), 10);
      assert.equal(await cells.nth(1).innerText(), "2");
      assert.equal(await cells.nth(4).innerText(), "자료 분석");
      const code = await cells.nth(9).innerText();
      assert.match(code, /^[A-Z0-9]{6}$/);
      await cells.nth(8).click();
      await p.fill(".editable textarea", "115");
      await p.press(".editable textarea", "Enter");
      const [csv] = await Promise.all([
        p.waitForEvent("download"),
        click("#csv"),
      ]);
      assert.equal(csv.suggestedFilename(), "T04-info.csv");
      assert.ok(
        fs.readFileSync(await csv.path(), "utf8").includes(`"115","${code}"`),
      );
      await click("#modes button:nth-child(4)");
      assert.equal(await p.locator(".paper tr").count(), 13);
      assert.equal(await p.locator(".paper .editable").count(), 0);
      assert.match(await p.innerText(".paper"), /풀이 115초/);
      await check();
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        click("#hwpx"),
      ]);
      assert.match(d.suggestedFilename(), /검수결과/);
      assert.ok(fs.statSync(await d.path()).size > 0);
      await p.emulateMedia({ media: "print" });
      const pdf = await p.pdf({ preferCSSPageSize: true });
      const { execFileSync } = require("node:child_process");
      const body = execFileSync("pdftotext", ["-", "-"], {
        input: pdf,
      }).toString();
      assert.match(body, /A-12/);
      assert.doesNotMatch(body, /근거 입력 확인/);
      await p.emulateMedia({ media: "screen" });
      await click("#shuffle");
      await click("#modes button:nth-child(4)");
      assert.equal(await p.locator(".paper tr").count(), 26);
      await check();
      await p.reload();
      await p.waitForSelector("#fast");
      await click("#expert");
      await tab(5);
      await click("#modes button:nth-child(3)");
      assert.equal(await cells.nth(9).innerText(), code);
      assert.equal(await cells.nth(8).innerText(), "115");
      await tab(0);
      const { samples } = await import("../data/sample-items.js");
      const { domains } = await import("../modules/review.js");
      const items = Array.from({ length: 25 }, (_, i) => ({
        ...samples[0],
        id: String(i),
        part: i < 13 ? "통합사회1" : "통합사회2",
        domain: i >= 18 ? "통합형" : domains[Math.floor(i / 3)],
        seconds: 65 + i,
        answer: String((i % 5) + 1),
        points: i < 8 ? 1.5 : i < 17 ? 2 : 2.5,
      }));
      const payload = {
        version: 1,
        items,
        set: items.map(({ id, points }) => ({ id, points })),
      };
      p.once("dialog", (d) => d.accept());
      await p.setInputFiles("#restore", {
        name: "test.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(payload)),
      });
      await p.waitForFunction(() =>
        document
          .querySelector("nav button:nth-child(6)")
          .textContent.includes("25"),
      );
      await tab(5);
      await click("#csat");
      await click("#modes button:nth-child(4)");
      assert.match(await p.innerText(".paper"), /1925초/);
      assert.match(await p.innerText(".paper"), /6회 × 5초/);
      assert.equal(
        await p.innerText(".paper tr:nth-child(2) td:nth-child(2)"),
        "통과",
      );
      await check();
      if (width === 1280 && process.env.SHOTS) {
        await p
          .locator(".paper .audit")
          .screenshot({ path: process.env.SHOTS + "/review.png" });
        await p
          .locator("#stats")
          .screenshot({ path: process.env.SHOTS + "/balance.png" });
      }
      assert.deepEqual(issues, []);
      console.log(width, height, "v4 PASS");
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
