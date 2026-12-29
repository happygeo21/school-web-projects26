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
      const { execFileSync } = require("node:child_process");
      const path = require("node:path"),
        dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "geo-v3-"));
      async function file(id, n, paper) {
        const [d] = await Promise.all([p.waitForEvent("download"), click(id)]);
        const dest = path.join(dir, paper + "-" + d.suggestedFilename());
        await d.saveAs(dest);
        assert.ok(fs.statSync(dest).size > 0);
        execFileSync("python3", [
          "-c",
          `
import sys,io,zipfile,xml.etree.ElementTree as ET
z=zipfile.ZipFile(sys.argv[1])
assert not z.testzip()
docs=[zipfile.ZipFile(io.BytesIO(z.read(name))) for name in z.namelist()] if sys.argv[1].endswith('.zip') else [z]
assert len(docs)==int(sys.argv[2])
for doc in docs:
 assert not doc.testzip()
 root=ET.fromstring(doc.read('Contents/section0.xml'))
 assert root.find('.//{*}pagePr').get('width')==sys.argv[3]
 assert root.find('.//{*}colPr').get('colCount')=='2'
`,
          dest,
          String(n),
          paper === "A4" ? "59528" : "72852",
        ]);
        return dest;
      }
      async function edit(key, value) {
        await click('[data-edit="' + key + '"]');
        await p.fill(".editable textarea", value);
        await p.keyboard.press("Enter");
      }
      await p.goto(base);
      await p.waitForSelector("#fast");
      await click("#expert");
      await p.waitForSelector("#cards article");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await context.setOffline(true);
      await tab(4);
      for (let i = 0; i < 2; i++) {
        await p.locator("#examples button").nth(i).click();
        assert.equal(await p.locator("#result tr").count(), i ? 11 : 18);
        await check();
      }
      await tab(7);
      await p.selectOption("#mode", { index: 2 });
      for (const name of ["대한민국", "서울"]) {
        await p.fill("#lookup", name);
        await click("#addPin");
      }
      const [a, bp] = await p
        .locator("[data-marker]")
        .evaluateAll((ns) =>
          ns.map((n) => n.dataset.marker.split(",").map(Number)),
        );
      assert.ok(Math.hypot(a[0] - bp[0], a[1] - bp[1]) >= 20);
      for (const area of ["동아시아", "유럽", "한국"]) {
        await p.selectOption("#area", area);
        await check();
      }
      await click("#mapInsert");
      await p.fill("#prompt", "지도에 표시된 지역에 대해 설명하시오.");
      await p.selectOption("#type", "서술형");
      await p.fill("#answer", "서술형 예시");
      await click("#put");
      await tab(0);
      for (const i of [1, 2, 3, 5])
        await p.locator("#cards .primary").nth(i).click();
      await tab(5);
      await click("#settings summary");
      await p.fill("#year", "2027");
      await p.fill("#term", "1");
      await p.fill("#round", "2");
      await p.fill("#grade", "2");
      await p.fill("#code", "17");
      await click("#savePreset");
      assert.equal(await p.inputValue("#paper"), "B4");
      await check();
      if (width === 1280 && process.env.SHOTS) {
        await p.waitForFunction(
          () => !document.querySelector("output").textContent,
        );
        await p.evaluate(() => window.scrollTo(0, 0));
        await shot("exam");
      }
      await click("#settings summary");
      await edit("title", "지도 해석");
      await edit("prompt", "두 지점을 비교하시오.");
      await edit("points", "6");
      await edit("c0", "변경 선지");
      assert.match(await p.innerText(".paper"), /변경 선지/);
      await p.keyboard.press("Control+z");
      assert.doesNotMatch(await p.innerText(".paper"), /변경 선지/);
      await click("#modes button:nth-child(2)");
      await edit("answer", "새 모범 답안");
      assert.match(await p.innerText(".paper"), /새 모범 답안/);
      await click("#modes button:first-child");
      await p
        .locator("#order .grip")
        .first()
        .dragTo(p.locator("#order .row").nth(1));
      assert.match(
        await p.locator("#order .row").nth(1).innerText(),
        /지도 해석/,
      );
      await click("#undoSet");
      await click("#help");
      assert.ok(await p.isVisible("#office"));
      await check();
      if (width === 1280) await shot("office");
      await context.grantPermissions(["clipboard-write", "clipboard-read"]);
      await click("#copyHTML");
      await p.waitForFunction(() =>
        document.querySelector("#clipStatus").textContent.includes("복사"),
      );
      const rtfDownload = (await p.evaluate(() =>
        ClipboardItem.supports("text/rtf"),
      ))
        ? null
        : p.waitForEvent("download");
      await click("#copyRTF");
      if (rtfDownload) {
        const rtf = await rtfDownload;
        assert.match(fs.readFileSync(await rtf.path(), "utf8"), /rtf1/);
      }
      await click("#closeOffice");
      const b4 = await file("#hwpx", 1, "B4");
      await p.selectOption("#paper", "A4");
      await file("#hwpx", 1, "A4");
      await click("#settings summary");
      await p.setInputFiles("#formUpload", b4);
      await p.waitForFunction(() =>
        document.querySelector("#formStatus").textContent.includes("복잡한"),
      );
      await file("#hwpx", 1, "B4");
      const custom = path.join(dir, "template.hwpx");
      execFileSync("python3", [
        "-c",
        `
from zipfile import ZipFile,ZIP_DEFLATED
import sys,xml.etree.ElementTree as E
s=E.fromstring(ZipFile(sys.argv[1]).read('Contents/section0.xml'))
for p in list(s)[2:]:s.remove(p)
with ZipFile(sys.argv[2],'w',compression=ZIP_DEFLATED) as out:out.writestr('Contents/section0.xml',E.tostring(s,encoding='utf-8'))
`,
        b4,
        custom,
      ]);
      await p.setInputFiles("#formUpload", custom);
      await p.waitForFunction(() =>
        document.querySelector("#formStatus").textContent.includes("단순 양식"),
      );
      await file("#hwpx", 1, "B4");
      await click("#clearForm");
      await click("#settings summary");
      await file("#bundle", 3, "A4");
      await click("#shuffle");
      assert.equal(await p.locator(".booklet").count(), 2);
      await check();
      if (width === 1280 && process.env.SHOTS) {
        await p.waitForFunction(
          () => !document.querySelector("output").textContent,
        );
        await p.locator(".paper").scrollIntoViewIfNeeded();
        await p
          .locator(".booklet")
          .first()
          .screenshot({ path: process.env.SHOTS + "/student.png" });
      }
      await file("#hwpx", 2, "A4");
      await file("#bundle", 6, "A4");
      await click("#modes button:nth-child(2)");
      assert.equal(await p.locator(".booklet table").count(), 2);
      await p.emulateMedia({ media: "print" });
      assert.ok((await p.pdf({ preferCSSPageSize: true })).length > 1000);
      await p.emulateMedia({ media: "screen" });
      await p.reload();
      await p.waitForSelector("#fast");
      await click("#expert");
      await tab(5);
      assert.equal(await p.locator(".booklet").count(), 2);
      assert.equal(await p.inputValue("#year"), "2027");
      assert.deepEqual(issues, []);
      console.log(width, "PASS", dir);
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
