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
      const capture = async (selector, name) => {
        if (width === 1280 && process.env.SHOTS)
          await p
            .locator(selector)
            .first()
            .screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
      };
      await p.goto(base);
      await p.waitForSelector("#fast");
      await click("#expert");
      await p.waitForSelector("#cards article");
      assert.match(await p.innerText(".privacy"), /학생 이름.*개인정보/);
      await capture("header", "privacy");
      await capture("#cards article", "question");
      await tab(3);
      const canvas = p.locator("canvas");
      async function draw(tool, x, y, u, v) {
        await click('[data-key="' + tool + '"]');
        await canvas.scrollIntoViewIfNeeded();
        const b = await canvas.boundingBox();
        await p.mouse.move(
          b.x + (x * b.width) / 800,
          b.y + (y * b.height) / 600,
        );
        await p.mouse.down();
        await p.mouse.move(
          b.x + (u * b.width) / 800,
          b.y + (v * b.height) / 600,
          { steps: 6 },
        );
        await p.mouse.up();
      }
      await draw("s", 100, 100, 350, 300);
      await draw("m", 120, 120, 220, 190);
      const white = () =>
        canvas.evaluate((c) =>
          c
            .getContext("2d")
            .getImageData(300, 280, 60, 60)
            .data.every((v) => v === 255),
        );
      assert.ok(await white());
      await p.keyboard.press("Escape");
      assert.equal(
        await p.getAttribute('[data-key="v"]', "aria-pressed"),
        "true",
      );
      await p.keyboard.press("Delete");
      const stamped = await canvas.evaluate((c) => c.toDataURL());
      await draw("v", 226, 191, 252, 200);
      await capture("canvas", "stamp");
      await click("#del");
      assert.ok(
        await p.evaluate(() => document.activeElement === document.body),
      );
      assert.notEqual(await canvas.evaluate((c) => c.toDataURL()), stamped);
      await check();
      await tab(2);
      await p.fill(
        "#data",
        "월,기온(℃),강수(mm)\n1,-0.25,15\n2,-0.1,20\n3,0.25,40\n4,0.32,65",
      );
      assert.equal(await p.innerText("#error"), "");
      await capture("canvas", "climate");
      await check();
      await tab(6);
      await p.selectOption("#kind", "도형표현도");
      for (const shape of ["원", "막대"]) {
        await p.selectOption("#shape", shape);
        const boxes = await p
          .locator("#mapView [data-label] rect")
          .evaluateAll((ns) =>
            ns.map((n) => n.getBoundingClientRect().toJSON()),
          );
        assert.equal(boxes.length, 17);
        boxes.forEach((a, i) => {
          for (const b of boxes.slice(i + 1))
            assert.ok(
              a.right < b.left ||
                a.left > b.right ||
                a.bottom < b.top ||
                a.top > b.bottom,
            );
        });
        await capture("#mapView", shape === "원" ? "circles" : "bars");
        await check();
      }
      await p.selectOption("#kind", "유선도");
      await p.fill("#data", "출발,도착,이동량\n강원,제주,100\n서울,부산,50");
      const d = await p
        .locator("#mapView [marker-end]")
        .first()
        .getAttribute("d");
      assert.ok(+d.split(" ").at(-1) + 28 < 537);
      await capture("#mapView", "jeju");
      await check();
      assert.deepEqual(issues, []);
      console.log(width, height, "P1 PASS");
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
