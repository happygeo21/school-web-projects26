/* 실제 화면 검사. 실행: node intro-common/tests/browser.test.cjs [hjgeo-intro | wcgeo-intro | hjgeo-intro/01-01 …] (두 과목을 따로, 동시에 돌리면 빠르다)
   학생이 누르는 것과 똑같이 눌러 28개를 끝까지 풀고, 화면마다 넘침·작은 글자·작은 단추·그림 속 글자 겹침을 잰다. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { ROOT, SUBJECTS, TAPS, subject, states } = require('./load.cjs');
const only = process.argv.slice(2), SHOTS = process.env.SHOTS, MAP = { 'hjgeo-intro/01-01': { time: 1, at: ['office', 'school', 'room'] } };
let pass = 0; const fails = [], ok = (v, t) => { if (v) pass++; else { fails.push(t); console.log('  ✕', t); } };
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(q.url.split('?')[0])] || 'text/plain' }); s.end(e ? '' : b); }));

/* 화면 재기 */
const measure = () => {
  const out = [], seen = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden'; };
  if (document.documentElement.scrollWidth > innerWidth) out.push(`가로 넘침 ${document.documentElement.scrollWidth}`);
  document.querySelectorAll('button,a,input,.hot').forEach(e => { if (!seen(e)) return; const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 43.5) out.push(`작은 단추 ${e.textContent.trim().slice(0, 12)} ${Math.round(r.width)}×${Math.round(r.height)}`); if (r.right > innerWidth + 1 || r.left < -1) out.push('화면 밖 단추 ' + e.textContent.trim()); });
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.data.trim() || !seen(e) || e.closest('svg,script,noscript')) continue; if (parseFloat(getComputedStyle(e).fontSize) < 16) out.push('작은 글자 ' + w.currentNode.data.trim().slice(0, 14)); }
  document.querySelectorAll('button,td,th,.nums b,.bar b,output').forEach(e => { if (seen(e) && e.scrollWidth > e.clientWidth + 2) out.push('글자 넘침 ' + e.textContent.trim().slice(0, 16)); });
  return out;
};
/* 그림 속 글자: 테두리 밖으로 잘리거나 서로 겹치는지 */
const drawn = html => {
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;width:360px;visibility:hidden'; box.innerHTML = html; document.body.append(box); const out = [];
  box.querySelectorAll('svg.scene').forEach(v => {
    const f = v.getBoundingClientRect(), t = [...v.querySelectorAll('text')].filter(e => e.textContent.trim()).map(e => ({ s: e.textContent.trim(), r: e.getBoundingClientRect() }));
    t.forEach(({ s, r }, i) => {
      if (r.left < f.left - 1 || r.right > f.right + 1 || r.top < f.top - 3 || r.bottom > f.bottom + 4) out.push('잘림 ' + s);
      if (r.height / 1.2 < 13) out.push('그림 속 작은 글자 ' + s);
      for (const o of t.slice(i + 1)) { const w = Math.min(r.right, o.r.right) - Math.max(r.left, o.r.left), h = Math.min(r.bottom, o.r.bottom) - Math.max(r.top, o.r.top); if (w > 3 && h > 6) out.push(`겹침 ${s}/${o.s}`); }
    });
  });
  box.remove(); return out;
};
async function drive(p, d, want) {
  for (let turn = 0; turn < 40; turn++) {
    const now = await p.evaluate(() => JSON.parse(sessionStorage[Object.keys(sessionStorage).find(k => /v2\.\d\d-\d\d/.test(k))]).lab); let moved = false;
    const differs = c => want[c.k] !== undefined && JSON.stringify(now[c.k]) !== JSON.stringify(want[c.k]), hidden = c => c.when && !c.when(now);
    /* 다른 단추를 눌러야 나타나는 조작이 남았으면 그 단추부터 누른다 */
    const door = d.lab.controls.filter(c => differs(c) && hidden(c)).map(c => d.lab.controls.filter(o => o.type === 'one' && !hidden(o)).flatMap(o => o.options.map(([v]) => [o.k, v])).find(([k, v]) => c.when({ ...now, [k]: v }))).find(Boolean);
    const opens = c => c.type === 'one' && d.lab.controls.some(o => o.when && c.options.some(([v]) => !!o.when({ ...now, [c.k]: v }) !== !!o.when(now)));
    const list = d.lab.controls.filter(c => differs(c) && !hidden(c)).sort((x, y) => opens(x) - opens(y)), gate = door && list.every(c => c.k === door[0]);
    if (gate) { await p.click(`[data-do="one:${door[0]}:${door[1]}"]`); continue; }
    for (const c of list) {
      if (door && c.k === door[0]) continue; const a = now[c.k], b = want[c.k];
      if (c.type === 'range') { await p.locator(`input[data-k="${c.k}"]`).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, b); moved = true; }
      else if (c.type === 'one') { await p.click(`[data-do="one:${c.k}:${b}"]`); moved = true; }
      else if (c.type === 'many') { const off = a.find(x => !b.includes(x)), v = off || b.find(x => !a.includes(x)); if (v) { await p.click(`[data-do="many:${c.k}:${v}"]`); moved = true; } }
      else if (c.type === 'step') { const e = p.locator(`[data-do="add:${c.k}:${b > a ? 1 : -1}"]`); if (await e.isEnabled()) { await e.click(); moved = true; } }
      else { await p.click(`[data-do="act:${c.k}"]`); moved = true; }
      break;
    }
    if (!moved) return;
  }
}
(async () => {
  await new Promise(r => server.listen(0, r)); const HOME = `http://127.0.0.1:${server.address().port}/`, b = await chromium.launch();
  const open = async (w, h, more = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: w < 1100, ...more }), p = await c.newPage(); p.bad = []; p.on('pageerror', e => p.bad.push(e.message)); p.on('console', m => m.type() === 'error' && p.bad.push(m.text())); p.on('request', r => { if (!r.url().startsWith(HOME) && !r.url().startsWith('data:')) p.bad.push('외부 요청 ' + r.url()); }); p.on('response', r => r.status() >= 400 && p.bad.push(r.status() + ' ' + r.url())); return p; };
  const look = async (p, name) => { for (const x of await p.evaluate(measure)) ok(false, `${name}: ${x}`); pass++; };
  for (const dir of SUBJECTS) {
    const S = subject(dir), key = S.WG.SUBJECT.key + '.intro.v2.';
    for (const a of S.WG.APPS) {
      const id = `${dir}/${a.code}`; if (only.length && !only.some(o => id.startsWith(o))) continue;
      const d = S.lab(a.code), url = `${HOME}${dir}/app.html?id=${a.code}`, goals = d.lab.goals;
      const bests = []; if (MAP[id]) bests.push(MAP[id]); else { const all = [...states(id, d)], every = all.find(s => goals.every(g => g.ok(s))); if (every && !goals.some(g => g.after)) bests.push(every); else goals.forEach(g => bests.push(all.find(s => g.ok(s)))); }
      for (const w of [390, 320]) {
        const p = await open(w, w === 390 ? 844 : 568), at = `${id} ${w}px`; await p.goto(url); await p.waitForSelector('.choice');
        ok(await p.locator('.goals,.terms,.card').count() === 0 && await p.locator('.steps button:disabled').count() === 3, `${at}: 고르기 전에 뒤 단계가 보인다`); await look(p, at + ' 예상');
        await p.click(`[data-do="pick:${w === 390 ? d.hook.choices.findIndex(c => !c.ok) : d.hook.choices.findIndex(c => c.ok)}"]`); ok(await p.locator('.say').count() === 1, `${at}: 예상에 반응이 없다`); await look(p, at + ' 예상 뒤'); await p.click('#next');
        ok(await p.locator('.goals .won').count() === 0 && !await p.locator('#next').count(), `${at}: 해 보기 전에 목표가 이뤄져 있다`); await look(p, at + ' 실험'); await p.click('[data-do=hint]'); await look(p, at + ' 힌트');
        for (const s of bests) { if (MAP[id]) for (let i = 0; i < s.at.length; i++) { await p.click(`[data-do="act:time:${i}"]`); await p.locator(`.hot[data-do$=":${s.at[i]}"]`).dispatchEvent('click'); } else { await drive(p, d, s); for (const k of Object.keys(TAPS[id] || {})) if (typeof s[k] === 'string' && s[k]) await p.locator(`.hot[data-do$=":${s[k]}"]`).dispatchEvent('click'); } }
        ok(await p.locator('#next').count() === 1, `${at}: 눌러서 목표에 닿지 못했다`); if (!await p.locator('#next').count()) { await p.context().close(); continue; }
        await look(p, at + ' 실험 뒤');
        if (w === 390) { const y = await p.evaluate(() => { const c = document.querySelector('.hands'); scrollTo(0, scrollY + c.getBoundingClientRect().bottom - innerHeight + 80); return new Promise(r => requestAnimationFrame(() => { const s = document.querySelector('.scene').getBoundingClientRect(); r([Math.round(s.top), Math.round(s.bottom)]); })); }); ok(y[0] >= 50 && y[1] <= 844 - 60, `${at}: 조작하는 동안 그림이 화면에 없다 ${y}`); }
        await p.click('#next'); await look(p, at + ' 이름');
        for (let i = 0; i < d.name.match.length; i++) { if (w === 390) await p.click(`[data-do="name:${i}:${(d.name.match[i].a + 1) % d.name.terms.length}"]`); await p.click(`[data-do="name:${i}:${d.name.match[i].a}"]`); }
        await look(p, at + ' 이름 뒤'); await p.click('#next'); await look(p, at + ' 확인');
        for (const [i, c] of [...d.check.choices.entries()].sort((x, y) => (x[1].ok ? 1 : 0) - (y[1].ok ? 1 : 0))) { await p.click(`[data-do="item:${i}"]`); ok((await p.locator('.say p').last().innerText()).length > 5, `${at}: 까닭이 없다`); if (!c.ok) ok(!await p.locator('.card').count(), `${at}: 틀린 답에 도감이 열렸다`); }
        ok(await p.locator('.card').count() === 1, `${at}: 도감에 등록되지 않았다`); await look(p, at + ' 도감'); await p.reload(); await p.waitForSelector('.card'); ok(true); await p.goto(HOME + dir + '/index.html'); ok(await p.locator('.met').count() === 1, `${at}: 도감 목록에 없다`);
        ok(!p.bad.length, `${at}: ${p.bad.join(' | ')}`); await p.context().close();
      }
      { /* 그림: 여러 상태에서 글자가 겹치거나 잘리는지 */
        const p = await open(390, 844); await p.goto(url); await p.waitForSelector('.choice'); await p.evaluate(() => document.fonts.load('20px Jua', '가나다 123')); const all = MAP[id] ? [MAP[id]] : [...states(id, d)], some = all.filter((_, i) => i % Math.ceil(all.length / 160) === 0), bad = new Map();
        for (const s of some) for (const x of await p.evaluate(`(${drawn})(${JSON.stringify(d.lab.scene({ ...structuredClone(d.lab.state), ...s }))})`)) if (!bad.has(x)) bad.set(x, JSON.stringify(s));
        for (const [x, s] of bad) ok(false, `${id} 그림: ${x} ${s}`); pass++;
        await p.goto(url); await p.waitForSelector('.choice'); /* 인쇄 활동지 */ const n = (await p.pdf({ format: 'A4', printBackground: true })).toString('latin1').match(/\/Type\s*\/Page\b/g).length; ok(n === 1, `${id}: 인쇄가 ${n}쪽`); await p.context().close();
      }
      { /* 태블릿 가로 */ const p = await open(1024, 600); await p.goto(url); await p.waitForSelector('.choice'); await look(p, id + ' 태블릿'); await p.click('.choice'); await p.click('#next'); await look(p, id + ' 태블릿 실험'); ok(await p.evaluate(() => { const s = document.querySelector('.scene').getBoundingClientRect(), h = document.querySelector('.hands').getBoundingClientRect(); return h.left >= s.right; }), `${id}: 태블릿에서 그림과 조작이 나란하지 않다`); await p.context().close(); }
      console.log(`${id} ${a.title}`);
    }
    if (only.length && !only.includes(dir)) continue;
    { /* 도감 · 초기화 · 고장 난 저장값 · 키보드 */
      const p = await open(390, 844), first = S.WG.APPS[0], d = S.lab(first.code), url = `${HOME}${dir}/app.html?id=${first.code}`, has = () => p.evaluate(k => [...Object.keys(sessionStorage), ...Object.keys(localStorage)].filter(x => x.startsWith(k)).length, S.WG.SUBJECT.key);
      for (const w of [390, 320, 1024]) { await p.setViewportSize({ width: w, height: 800 }); await p.goto(`${HOME}${dir}/index.html`); await look(p, `${dir} 도감 ${w}px`); ok(await p.locator('li a').count() === S.WG.APPS.length, dir + ' 도감 수'); }
      await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(k => { localStorage[k + '.intro.v1.01-01'] = '{}'; localStorage[k + '.intro.v2.dex'] = '"x"'; sessionStorage[k + '.intro.v2.01-01'] = '{"step":4,"reach":9'; }, S.WG.SUBJECT.key); await p.goto(url); await p.waitForSelector('.choice'); ok(await p.locator('[aria-current]').innerText() === '예상', dir + ': 고장 난 저장값'); ok(!await p.evaluate(k => localStorage[k + '.intro.v1.01-01'], S.WG.SUBJECT.key), dir + ': 옛 저장값');
      await p.evaluate(k => { sessionStorage[k] = JSON.stringify({ step: 4, reach: 4, pick: 0, lab: {}, won: [], names: {}, item: null }); }, key + first.code); await p.reload(); await p.waitForSelector('.choice'); ok(await p.locator('[aria-current]').innerText() === '예상', dir + ': 건너뛴 저장값');
      await p.click('.choice'); await p.click('.reset'); ok(await p.locator('.reset.armed').innerText() === '정말 지우기', dir + ': 두 번 확인'); await p.keyboard.press('Escape'); ok(!await p.locator('.reset.armed').count() && await p.locator('.say').count(), dir + ': Esc 취소'); await p.click('.reset'); await p.click('.reset'); ok(!await p.locator('.say').count(), dir + ': 초기화');
      await p.click('.choice'); await p.evaluate(k => { localStorage[k + 'dex'] = '["01-01"]'; }, key); await p.goto(url + '&reset=1'); await p.waitForSelector('.choice'); ok(!await p.locator('.say').count() && !/reset/.test(p.url()) && !await p.evaluate(k => localStorage[k + 'dex'], key), dir + ': 주소로 초기화');
      await p.goto(`${HOME}${dir}/app.html?id=99-99`); ok(await p.locator('.lost').count() === 1, dir + ': 없는 번호');
      await p.goto(url); await p.waitForSelector('.choice'); const go = async sel => { for (let i = 0; i < 60; i++) { await p.keyboard.press('Tab'); if (await p.evaluate(s => document.activeElement.matches(s), sel)) return true; } return false; }; ok(await go('.choice'), dir + ': 키보드로 고르기'); await p.keyboard.press('Enter'); ok(await go('#next'), dir + ': 키보드로 다음'); await p.keyboard.press('Enter'); ok(await p.locator('.goals').count() === 1, dir + ': 키보드로 실험'); ok(!p.bad.filter(x => !/99-99/.test(x)).length, dir + ': ' + p.bad.join()); await p.context().close();
    }
  }
  await b.close(); server.close(); console.log(`\n통과 ${pass} · 실패 ${fails.length}`); process.exit(fails.length ? 1 : 0);
})();
