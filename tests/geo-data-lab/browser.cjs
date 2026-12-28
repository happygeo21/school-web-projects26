const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const errors = [];
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const [width, height] of [
      [390, 844],
      [1280, 800],
      [1920, 1080],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        hasTouch: true,
      });
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("request", (r) => {
        if (!r.url().startsWith("http://127.0.0.1:8123/")) errors.push(r.url());
      });
      await page.goto("http://127.0.0.1:8123/geo-data-lab/");
      const click = (id) => page.locator('[data-act="' + id + '"]').tap();
      const read = (sel) => page.locator(sel).innerText();
      const check = async () => {
        const problems = await page.evaluate(() => {
          let list = [];
          if (document.documentElement.scrollWidth > innerWidth)
            list.push("overflow");
          const rects = [];
          const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
          );
          while (walker.nextNode()) {
            const n = walker.currentNode;
            if (
              !n.textContent.trim() ||
              n.parentElement.closest("title,script,style")
            )
              continue;
            const range = document.createRange();
            range.selectNodeContents(n);
            for (const r of range.getClientRects()) {
              if (!r.width || !r.height) continue;
              for (const [s, t] of rects)
                if (
                  Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1 &&
                  Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2
                )
                  list.push(t + " / " + n.textContent);
              rects.push([r, n.textContent]);
            }
          }
          return list;
        });
        if (problems.length) console.log(width, problems.slice(0, 3));
        if (problems.length)
          errors.push([
            width,
            await read(".heading h2"),
            ...problems.slice(0, 6),
          ]);
      };
      const cdp = await page.context().newCDPSession(page);
      async function drag(sel, touch) {
        const el = page.locator(sel);
        await el.scrollIntoViewIfNeeded();
        const rect = await el.boundingBox();
        const point = (f) => ({
          x: rect.x + f * rect.width,
          y: rect.y + (touch ? 0.25 : 0.68) * rect.height,
        });
        const before = await read("#readout");
        if (touch) {
          for (const [type, f] of [
            ["touchStart", 0.24],
            ["touchMove", 0.65],
            ["touchMove", 0.76],
            ["touchEnd", 0],
          ])
            await cdp.send("Input.dispatchTouchEvent", {
              type,
              touchPoints: f ? [point(f)] : [],
            });
        } else {
          let p = point(0.21);
          await page.mouse.move(p.x, p.y);
          await page.mouse.down();
          p = point(0.43);
          await page.mouse.move(p.x, p.y, { steps: 6 });
          await page.mouse.up();
        }
        await page.waitForTimeout(100);
        assert.notEqual(await read("#readout"), before);
      }
      for (let i = 0; i < 5; i++) {
        await page.locator('[data-tab="' + i + '"]').tap();
        await page.waitForTimeout(400);
        await check();
        await page.screenshot({
          path: __dirname + "/" + width + "-" + (i + 1) + ".jpg",
          quality: 88,
          fullPage: true,
        });
        if (i === 0) {
          if (width === 390) {
            await page.locator("summary").tap();
            await check();
          }
          await click("hide");
          assert.equal(await page.locator("details").count(), 0);
          await click("hem1");
          await click("hide");
          await check();
          await page.locator("#temp").press("ArrowLeft");
          assert.match(await read("#tempOut"), /-5°C/);
        }
        if (i === 1) {
          await click("shape4");
          await page.locator("#life").press("ArrowRight");
          await check();
        }
        if (i === 2 || i === 3) {
          await drag(".drag", false);
          await drag(".drag", true);
          await click(i === 2 ? "trap" : "water");
          await check();
        }
        if (i === 4) {
          for (const [j, n] of [1, 0, 2, 0, 1].entries()) {
            await click("hint");
            await check();
            await click("answer" + n);
            await check();
            if (j < 4) await click("next");
          }
          assert.match(await read("aside"), /5개 정답/);
          await click("retry");
          assert.match(await read("aside"), /01 \/ 05/);
        }
      }
      console.log(width, "complete");
      await page.locator("#mode").tap();
      await check();
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
