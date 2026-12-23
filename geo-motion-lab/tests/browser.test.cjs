/* 390×844·1280×720 화면 검사. 실행법은 README.md 참고. SHOTS=<폴더>를 주면 화면을 저장한다. */
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..'), PRE = '/geo-motion-lab/', SHOTS = process.env.SHOTS;
const { videos } = require('../assets/catalog.js');
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, p.startsWith(PRE) ? p.slice(PRE.length) || 'index.html' : '404');
  if (!p.startsWith(PRE) || !f.startsWith(ROOT + path.sep) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
const VIEWS = [{ name: '390', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { name: '1280', viewport: { width: 1280, height: 720 } }];

(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const BASE = `http://127.0.0.1:${server.address().port}${PRE}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: process.getuid?.() === 0 ? ['--no-sandbox'] : [] });
  let checks = 0; const ok = (v, why) => { assert(v, why); checks++; };
  async function open(view, url, opt = {}) {
    const { name, ...rest } = view, ctx = await browser.newContext({ ...rest, ...opt }), p = await ctx.newPage(); p.noise = []; p.view = name;
    p.on('pageerror', e => p.noise.push('오류 ' + e.message));
    p.on('console', m => { if (['error', 'warning'].includes(m.type())) p.noise.push(m.text()); });
    p.on('request', r => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) p.noise.push('외부 요청 ' + r.url()); });
    p.on('response', r => { if (r.status() >= 400) p.noise.push(r.status() + ' ' + r.url()); });
    if (opt.clock) await p.clock.install({ time: 0 });
    await p.goto(BASE + url); if (opt.clock) await p.clock.pauseAt(60000); return p; // 시계를 멈추고 runFor로만 진행
  }
  const layout = async (p, at) => {
    const r = await p.evaluate(() => {
      const seen = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
      return {
        over: document.documentElement.scrollWidth - innerWidth,
        small: [...document.querySelectorAll('button,a')].filter(seen).filter(e => { const b = e.getBoundingClientRect(); return b.height < 43.9 || b.width < 43.9; }).map(e => e.textContent),
        clipped: [...document.querySelectorAll('main svg')].filter(seen).flatMap(s => { const o = s.getBoundingClientRect(); return [...s.querySelectorAll('text')].filter(t => t.getAttribute('opacity') !== '0.000' && !t.closest('[visibility=hidden]') && t.textContent).filter(t => { const b = t.getBoundingClientRect(), k = 1.5; return b.left < o.left - k || b.right > o.right + k || b.top < o.top - k || b.bottom > o.bottom + k; }).map(t => t.textContent); })
      };
    });
    ok(r.over <= 0, `${at} 가로 넘침 ${r.over}`); ok(!r.small.length, `${at} 44px 미만: ${r.small}`); ok(!r.clipped.length, `${at} 잘린 글자: ${r.clipped}`);
  };
  const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${p.view}-${name}.png`), fullPage: true }); };
  const done = async (p, at) => { ok(!p.noise.length, `${at} 콘솔·네트워크: ${p.noise}`); await p.context().close(); };

  async function video(view, v) {
    const at = `${view.name} ${v.id}`, p = await open(view, 'videos/' + v.file, { clock: true });
    const st = () => p.evaluate(() => { const d = document.getElementById('app').dataset; return { time: +d.time, step: +d.step, state: d.state, svg: document.querySelector('.stage svg').innerHTML }; });
    const chips = p.locator('.chips button'), n = await chips.count();
    ok((await st()).state === 'paused', at + ' 처음은 멈춤');
    ok(await p.evaluate(() => document.querySelector('.controls').getBoundingClientRect().bottom <= innerHeight), at + ' 조작 버튼이 첫 화면 안');
    await p.click('#play'); await p.clock.runFor(3000); const a = await st(); ok(a.state === 'playing' && Math.abs(a.time - 3) < .1, `${at} 재생 3초: ${a.time}`);
    await p.click('#play'); const b = await st(); await p.clock.runFor(2000); const c = await st();
    ok(b.state === 'paused' && c.time === b.time && c.svg === b.svg, at + ' 일시정지 중 화면 고정');
    await p.click('#play'); await p.clock.runFor(1000); ok(Math.abs((await st()).time - b.time - 1) < .1, at + ' 이어서 재생'); await p.click('#play');
    const starts = [];
    for (let i = 0; i < n; i++) { await chips.nth(i).click(); const s = await st(); starts.push(s.time); ok(s.step === i && s.state === 'paused', `${at} 단계 ${i + 1} 점프`); }
    ok(starts[0] === 0 && starts.every((t, i) => !i || t > starts[i - 1]), at + ' 단계 시작 시각');
    // 거꾸로 점프해도 같은 그림
    await chips.nth(1).click(); const back = (await st()).svg; await chips.nth(0).click(); await chips.nth(1).click(); ok((await st()).svg === back, at + ' 점프 결과 동일');
    const label = await p.textContent('.caption'); ok(label.length > 0, at + ' 자막'); await p.click('#captions'); ok(!await p.locator('.caption').isVisible(), at + ' 자막 끄기'); await p.click('#captions'); ok(await p.locator('.caption').isVisible(), at + ' 자막 켜기');
    await p.click('#replay'); ok((await st()).state === 'playing' && (await st()).time < .1, at + ' 다시보기');
    // 끝까지 가며 1초마다 글자 잘림을 본다
    for (let i = 0; i < 46 && (await st()).state !== 'ended'; i++) { await p.clock.runFor(1000); if (i % 2) await layout(p, `${at} ${i}초`); if (i === 20) await shot(p, v.id); }
    const e = await st(); ok(e.state === 'ended' && e.time >= 30 && e.time <= 45, `${at} 끝 ${e.time}초`);
    ok(!await p.locator('.caption').isVisible(), at + ' 결과에서 자막 숨김'); const txt = await p.innerText('main'); ok([v.concept, v.term, v.trap.statement, v.closing].every(x => txt.includes(x)), at + ' 결과 카드');
    ok(!txt.includes(v.trap.why) && !txt.includes('정답 X'), at + ' 정답은 누르기 전 숨김'); await layout(p, at + ' 결과');
    await p.click('#answer'); ok((await p.textContent('.result')).includes(v.trap.why), at + ' 정답 보기'); await layout(p, at + ' 정답'); await shot(p, v.id + '-result');
    ok(await p.locator('.links a').nth(1).getAttribute('href') === '../index.html', at + ' 허브로');
    await p.click('.links button'); ok((await st()).state === 'playing' && !await p.locator('.result').isVisible(), at + ' 결과에서 다시보기');
    await chips.nth(n - 1).click(); await p.locator('.controls').isVisible(); await p.clock.runFor(16000); await p.locator('.links a').first().click(); await p.waitForURL(u => videos.some(x => u.href.endsWith(x.file) && x !== v)); ok(true);
    await done(p, at);
  }
  async function game(view) {
    const at = view.name + ' 게임', p = await open(view, 'game-legend-detective.html');
    const P = await p.evaluate(() => window.LEGEND_PROBLEMS), max = P.reduce((n, q) => n + q.errors.length * 2, 0);
    await layout(p, at); await shot(p, 'game');
    for (const [i, q] of P.entries()) {
      const body = await p.textContent('main'); ok(q.errors.every(e => !body.includes(e.why)) && !body.includes(q.trap.why), `${at} ${q.id} 답 숨김`);
      const good = q.errors.flatMap(e => e.hotspot), all = await p.locator('.board [data-part]').evaluateAll(a => a.map(n => n.dataset.part));
      const area = await p.locator('.board svg [data-part]').evaluateAll(a => a.map(n => n.getBoundingClientRect()).filter(b => b.width < 44 || b.height < 44).length); ok(area === 0, at + ' 지역 터치 크기');
      for (const id of all.filter(x => !good.includes(x))) { await p.click(`[data-part="${id}"]`); ok((await p.textContent('.status')).includes('잘못되지 않았다'), `${at} ${q.id} ${id} 오탐`); ok(await p.evaluate(() => { const b = document.querySelector('.status [role=status]').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }), `${at} ${q.id} ${id} 판정 문구가 화면 안`); }
      await p.getByRole('button', { name: '힌트 보기' }).click(); ok((await p.textContent('.status')).includes(q.errors[0].type), at + ' 힌트');
      for (const [j, e] of q.errors.entries()) {
        await p.click(`[data-part="${e.hotspot.at(-1)}"]`); await layout(p, `${at} ${q.id} ${e.id}`);
        if (j === 0) { await p.getByRole('button', { name: e.wrong[0], exact: true }).click(); ok((await p.textContent('.panel')).includes('다시 골라'), at + ' 틀린 이유'); if (i === 0) await shot(p, 'game-ask'); }
        await p.getByRole('button', { name: e.why, exact: true }).click();
      }
      ok((await p.textContent('.panel')).includes('· 5점'), `${at} ${q.id} 점수(한 번 틀려 5점)`); ok(!(await p.textContent('main')).includes(q.trap.why), at + ' 선지 답 숨김');
      await p.locator('.ox button').nth(q.trap.answer ? 0 : 1).click(); const t = await p.textContent('.panel'); ok(t.includes('맞다. 정답') && t.includes(q.trap.why) && t.includes(`[${q.standard}]`), at + ' 해설'); await layout(p, `${at} ${q.id} 끝`); if (i === 2) await shot(p, 'game-done');
      await p.click('#next');
    }
    const s = await p.textContent('#summary'); ok(['제목', '범례', '단위', '시점', '분모'].every(k => s.includes(k)) && s.includes(`15/${max}`), at + ' 체크리스트·합계'); await layout(p, at + ' 요약'); await shot(p, 'game-summary');
    ok(await p.evaluate(() => Object.keys(localStorage).join()) === 'geoMotionLab.legendDetective.v1', at + ' 저장 키');
    await p.evaluate(() => localStorage.setItem('다른앱', '1')); await p.reload(); ok((await p.textContent('#saved')).includes(`15/${max}`), at + ' 다시 열어도 점수 유지');
    await p.click('#reset'); ok((await p.textContent('#saved')).includes('15/'), at + ' 한 번은 초기화 안 됨'); await layout(p, at + ' 초기화 확인'); await p.click('#reset'); ok((await p.textContent('#saved')).includes(' 0/'), at + ' 두 번 눌러 초기화');
    ok(await p.evaluate(() => Object.keys(localStorage).join()) === '다른앱', at + ' 다른 앱 저장값 보존');
    // 키보드
    await p.locator('[data-part="region-ra"]').focus(); await p.keyboard.press('Enter'); ok((await p.textContent('.side')).includes('무엇이 왜'), at + ' 키보드');
    await p.evaluate(() => localStorage.setItem('geoMotionLab.legendDetective.v1', '{망가짐')); await p.reload(); ok((await p.textContent('#saved')).includes(' 0/'), at + ' 깨진 저장값');
    await done(p, at);
  }
  async function hub(view) {
    const p = await open(view, 'index.html'), at = view.name + ' 허브'; await layout(p, at); await shot(p, 'hub');
    ok(await p.locator('.card').count() === 7, at + ' 카드 7장'); const t = await p.textContent('#cards'); ok(videos.every(v => t.includes(v.code) && !t.includes(v.trap.why)), at + ' 코드·정답 숨김');
    for (const href of await p.locator('a').evaluateAll(a => a.map(x => x.href))) ok((await p.request.get(href)).status() === 200, href);
    await p.evaluate(() => { window.print = () => { window.printed = true; }; }); await p.click('[data-print]'); ok(await p.evaluate(() => window.printed), at + ' 인쇄 버튼'); await done(p, at);
  }
  async function print(view, url) {
    const p = await open(view, url), at = `${view.name} 인쇄 ${url}`; if (url !== 'index.html') { await layout(p, at); await shot(p, 'sheet'); }
    const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true, path: SHOTS ? path.join(SHOTS, `${view.name}-${url}.pdf`) : undefined });
    const count = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length, box = pdf.toString('latin1').match(/\/MediaBox\s*\[([^\]]+)\]/)[1].trim().split(/\s+/).map(Number);
    ok(count === 1, `${at} ${count}쪽`); ok(Math.abs(box[2] - 595) < 2 && Math.abs(box[3] - 842) < 2, `${at} A4 ${box}`);
    await p.setViewportSize({ width: 718, height: 1047 }); await p.emulateMedia({ media: 'print' }); // A4에서 여백 10mm를 뺀 크기
    const r = await p.evaluate(() => ({ h: document.getElementById('sheet').getBoundingClientRect().bottom, w: document.documentElement.scrollWidth, buttons: [...document.querySelectorAll('button,a')].filter(e => e.getClientRects().length).length, cut: [...document.querySelectorAll('#sheet td,#sheet th,#sheet li')].filter(e => e.scrollWidth > e.clientWidth + 1).length }));
    ok(r.h <= 1047, `${at} 높이 ${r.h}`); ok(r.w <= 718 && !r.cut, `${at} 폭`); ok(r.buttons === 0, at + ' 버튼 숨김'); console.log(`${at}: 1쪽, 높이 ${Math.round(r.h)}/1047px`); await done(p, at);
  }
  async function reduced(v) {
    const at = '동작 줄이기 ' + v.id, p = await open(VIEWS[0], 'videos/' + v.file, { clock: true, reducedMotion: 'reduce' }), svg = () => p.locator('.stage svg').innerHTML();
    await p.click('#play'); await p.clock.runFor(1000); const a = await svg(); await p.clock.runFor(3000); ok(a === await svg(), at + ' 단계 안 움직임 없음'); await p.clock.runFor(9000); ok(a !== await svg(), at + ' 단계는 진행'); await done(p, at);
  }
  await Promise.all([...VIEWS.flatMap(w => [hub(w), game(w), print(w, 'index.html'), print(w, 'print-sheet.html'), ...videos.map(v => video(w, v))]), ...videos.map(reduced)]);
  console.log(`통과 ${checks}건`); await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
