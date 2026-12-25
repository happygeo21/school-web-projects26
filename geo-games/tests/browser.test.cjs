/* 화면 검사: 390×844와 1280×720에서 세 게임을 끝까지 풀고, 오류·가로 넘침·외부 요청·대비·단추 크기를 잰다.
   실행: node --test geo-games/tests/browser.test.cjs (Playwright와 Chromium이 필요하다) */
const { test, describe, before, after } = require('node:test'), assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const json = name => JSON.parse(fs.readFileSync(path.join(root, `data/${name}.json`), 'utf8')), ox = json('speed-ox'), maps = require('../assets/schema.js').read('map-error-10', json('map-error-10')), cards = json('cards-12');
let browser, server, base;
before(async () => {
  server = http.createServer((q, r) => fs.readFile(path.join(root, path.normalize(new URL(q.url, 'http://x').pathname)), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(q.url)] || 'text/plain' }); r.end(b); }));
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); base = `http://127.0.0.1:${server.address().port}/`; browser = await chromium.launch();
});
after(async () => { await browser.close(); server.close(); });

/* 지금 보이는 화면을 잰다. */
const measure = () => {
  const bad = [], px = c => { const m = c.match(/[\d.]+/g).map(Number); return m.length > 3 ? m : [...m, 1]; };
  const lum = c => { const [r, g, b] = c.slice(0, 3).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const over = document.documentElement.scrollWidth - innerWidth; if (over > 0) bad.push(`가로 넘침 ${over}px`);
  for (const n of document.querySelectorAll('body *')) {
    if (!n.checkVisibility() || n.closest('noscript, script')) continue;
    const own = [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim()), inSvg = n.namespaceURI.endsWith('svg'), style = getComputedStyle(n);
    if (own && !inSvg) { let p = n, bg; while (p && !(bg = px(getComputedStyle(p).backgroundColor))[3]) p = p.parentElement; const r = ratio(px(style.color), p ? bg : [255, 255, 255]); if (r < 4.5) bad.push(`대비 ${r.toFixed(2)}: ${n.textContent.slice(0, 24)}`); }
    if (own && n.tagName === 'text') { /* SVG 글자: 글자 상자 네 귀퉁이와 가운데 아래에 놓인 면의 색과 비교한다. 테두리 색이 있으면 그 색도 배경으로 본다. */
      const b = n.getBBox(), m = n.getCTM(), svg = n.ownerSVGElement, inv = svg.getCTM ? svg.getScreenCTM() : null, ink = px(style.fill);
      const shapes = [...svg.querySelectorAll('path,rect,circle')].filter(s => !s.closest('defs') && !s.classList.contains('hit') && px(getComputedStyle(s).fill === 'none' ? 'rgba(0,0,0,0)' : getComputedStyle(s).fill)[3] && s.compareDocumentPosition(n) & 4);
      const back = style.stroke !== 'none' && style.paintOrder.startsWith('stroke') ? [px(style.stroke)] : [[.05, .5], [.5, .5], [.95, .5], [.5, .15], [.5, .85]].map(([u, v]) => {
        const at = new DOMPoint(b.x + b.width * u, b.y + b.height * v).matrixTransform(n.getScreenCTM()); let c = [255, 255, 255];
        for (const s of shapes) if (s.isPointInFill(at.matrixTransform(s.getScreenCTM().inverse()))) c = px(getComputedStyle(s).fill); return c; });
      const r = Math.min(...back.map(c => ratio(ink, c))); if (r < 4.5) bad.push(`지도 글자 대비 ${r.toFixed(2)}: ${n.textContent}`);
      const o = svg.getBoundingClientRect(), t = n.getBoundingClientRect(); if (t.left < o.left || t.right > o.right || t.top < o.top || t.bottom > o.bottom) bad.push(`지도 글자가 밖으로 나감: ${n.textContent}`);
      if (t.height < 11) bad.push(`지도 글자가 작음 ${t.height.toFixed(1)}: ${n.textContent}`);
    }
    if (n.matches('button, a, select, summary, input') || n.classList.contains('hit')) { const r = (n.matches('input') ? n.nextElementSibling : n).getBoundingClientRect(); if (r.width < 44 || r.height < 44) bad.push(`누르는 자리 ${r.width.toFixed(0)}×${r.height.toFixed(0)}: ${n.textContent.slice(0, 24) || n.className.baseVal}`); }
  }
  return bad;
};

async function open(page, size, options = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, serviceWorkers: 'block' }), p = await context.newPage(), seen = [];
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) seen.push(m.text()); }); p.on('pageerror', e => seen.push(e.message));
  p.on('request', r => { if (!r.url().startsWith(options.base || base) && !r.url().startsWith('data:')) seen.push(`외부 요청 ${r.url()}`); }); p.on('requestfailed', r => seen.push(`실패한 요청 ${r.url()}`));
  p.on('response', r => { if (r.status() >= 400) seen.push(`${r.status()} ${r.url()}`); });
  if (options.setup) await options.setup(p);
  await p.goto((options.base || base) + page);
  return { p, look: async where => assert.deepEqual(await p.evaluate(measure), [], where), close: async () => { assert.deepEqual(seen, []); await context.close(); } };
}
const question = async p => { const t = await p.textContent('.question'); return ox.items.find(q => t.endsWith(q.q)); };
const other = v => v === 'O' ? 'X' : 'O', record = (p, k) => p.evaluate(n => JSON.parse(sessionStorage.getItem(`geoGames.v1.${n}`)), k);

/* 서로 기대지 않는 검사라 네 개씩 함께 돌린다. */
describe('화면', { concurrency: 4 }, () => {
for (const size of [[390, 844], [1280, 720]]) {
  const at = size.join('×');

  test(`${at} O/X: 10문제 완주, 즉시 해설, 틀린 문제 다시`, async () => {
    const { p, look, close } = await open('speed-ox.html', size);
    await p.waitForSelector('#go'); assert.equal(await p.isChecked('input[value="10"]'), true, '기본은 10초'); await look('시작'); await p.click('#go');
    const seen = new Set();
    for (let i = 0; i < 10; i++) {
      assert.equal(await p.textContent('#count'), `${i + 1} / 10`); const q = await question(p); seen.add(q.id);
      assert.equal((await p.textContent('.question')).startsWith('[가상 자료]'), !!q.virtual); if (i < 3) await look(`문제 ${q.id}`);
      await p.click(`[data-v=${i < 3 ? other(q.answer) : q.answer}]`); assert.ok((await p.textContent('.verdict')).includes(q.why)); assert.equal(await p.isDisabled('[data-v=O]'), true);
      if (i < 4) await look(`해설 ${q.id}`); await p.click('#next');
    }
    assert.equal(seen.size, 10); assert.equal(await p.textContent('h1'), '10문제 중 7개 맞혔어요'); assert.deepEqual(await record(p, 'speed-ox'), { right: 7, total: 10 }); await look('결과');
    await p.click('#retry'); assert.equal(await p.textContent('#count'), '1 / 3');
    for (let i = 0; i < 3; i++) { await p.click(`[data-v=${(await question(p)).answer}]`); await p.click('#next'); }
    assert.equal(await p.textContent('h1'), '3문제 중 3개 맞혔어요'); await close();
  });

  test(`${at} 지도: 10판 완주, 8곳 중 3곳, 즉시 근거, 1,000점`, async () => {
    const { p, look, close } = await open('map-error-10.html', size);
    await p.waitForSelector('#go'); await look('목록'); await p.click('#go');
    for (const [n, m] of maps.items.entries()) {
      assert.equal(await p.textContent('h1'), m.title); assert.equal(await p.locator('svg .spot').count(), 8); assert.equal(await p.locator('[data-pick]').count(), 8);
      assert.ok((await p.textContent('figcaption')).startsWith(m.virtual ? '[가상 자료]' : '모식도')); await look(`${m.id} 문제`);
      const errors = m.spots.flatMap((s, i) => s.error ? [i] : []), fine = m.spots.findIndex(s => !s.error);
      /* 첫 판은 두 곳만 맞히고, 둘째 판은 지도 위 표시를 눌러 고르며, 셋째 판은 골랐다가 취소한다. */
      const picks = n === 0 ? [...errors.slice(0, 2), fine] : errors;
      if (n === 2) { await p.click(`[data-pick="${fine}"]`); await p.click(`[data-pick="${fine}"]`); assert.equal(await p.textContent('#left'), '틀린 곳 3곳을 골라요'); }
      for (const i of picks) await p.click(n === 1 ? `[data-spot="${i}"]` : `[data-pick="${i}"]`);
      assert.match(await p.textContent('#score'), n === 0 ? /^67점, 3곳 중 2곳/ : /^100점, 3곳 중 3곳/); const proof = await p.textContent('#errors'); for (const i of errors) assert.ok(proof.includes(m.spots[i].why), m.id);
      await p.click('summary'); await p.click(`[data-trap=${n % 2 ? m.trap.answer : other(m.trap.answer)}]`); assert.ok((await p.textContent('.trap')).includes(m.trap.why)); await look(`${m.id} 근거`);
      await p.click('#next');
    }
    assert.equal(await p.textContent('#total'), '1000점 만점에 967점이에요.'); await look('결과');
    await p.click('[data-board=M01]'); for (const [i, s] of maps.items[0].spots.entries()) if (s.error) await p.click(`[data-pick="${i}"]`); await p.click('#next');
    assert.equal(await p.textContent('#total'), '1000점 만점에 1000점이에요.'); await close();
  });

  test(`${at} 카드: 12쌍 완주, 오답 재도전, 판마다 섞기, 완주 요약`, async () => {
    const { p, look, close } = await open('cards-12.html', size);
    const order = () => p.locator('[data-side]').evaluateAll(l => l.map(n => n.dataset.card).join()), orders = [];
    await p.waitForSelector('#go'); await look('시작'); await p.click('#go');
    const done = new Set();
    for (let r = 0; r < 2; r++) {
      orders.push(await order()); const ids = await p.locator('[data-side=term]').evaluateAll(l => l.map(n => n.dataset.card)); assert.equal(ids.length, 6); await look(`묶음 ${r + 1}`);
      await p.click(`[data-side=term][data-card=${ids[0]}]`); await look('고름'); await p.click(`[data-side=meaning][data-card=${ids[1]}]`); assert.match(await p.textContent('.verdict.no'), /짝이 아니에요/); await look('오답');
      for (const [i, id] of ids.entries()) { const sides = i % 2 ? ['term', 'meaning'] : ['meaning', 'term']; for (const s of sides) await p.click(`[data-side=${s}][data-card=${id}]`); assert.ok((await p.textContent('.verdict')).includes(cards.items.find(c => c.id === id).tip)); done.add(id); }
      await look('묶음 끝'); await p.click('#next');
    }
    assert.equal(done.size, 12); assert.equal(await p.textContent('#summary'), '14번 시도했고, 한 번에 맞힌 짝은 10쌍이에요.'); assert.equal(await p.locator('.review > div').count(), 12); await look('요약');
    for (let i = 0; i < 3; i++) { await p.goto(base + 'cards-12.html'); await p.click('#go'); orders.push(await order()); } assert.equal(new Set(orders).size, orders.length, '판마다 순서가 달라야 한다'); await close();
  });

  test(`${at} 허브: 두 번 눌러야 다음 반 초기화`, async () => {
    const { p, look, close } = await open('index.html', size);
    await p.evaluate(() => { sessionStorage.setItem('geoGames.v1.speed-ox', '{"right":7,"total":10}'); sessionStorage.setItem('geoGames.v1.speed-ox-time', '{"limit":15}'); sessionStorage.setItem('geoGames.v1.map-error-10', '{"M01":67,"M02":100}'); sessionStorage.setItem('geoGames.v1.cards-12', '{"pairs":12,"first":10,"tries":14}'); sessionStorage.setItem('other-app', 'keep'); });
    await p.reload(); const score = () => p.locator('[data-score]').allTextContents(), full = ['최근 10문제 중 7개 맞힘', '2판 풀어 167점', '12쌍 완주, 한 번에 맞힌 짝 10쌍'];
    assert.deepEqual(await score(), full); await look('기록 있음');
    await p.click('#reset'); assert.deepEqual(await score(), full, '한 번으로는 지우지 않는다'); assert.equal(await p.textContent('#reset'), '한 번 더 누르면 지워요'); await look('한 번 누름');
    await p.waitForFunction(() => document.getElementById('reset').textContent === '다음 반 초기화', null, { timeout: 6000 }); assert.deepEqual(await score(), full, '4초가 지나면 취소된다');
    await p.click('#reset'); await p.click('#reset'); assert.deepEqual(await score(), Array(3).fill('아직 기록이 없어요')); assert.deepEqual(await p.evaluate(() => Object.keys(sessionStorage)), ['other-app'], '다른 앱의 기록은 그대로 둔다'); await look('지운 뒤');
    await p.click('a[href="speed-ox.html"]'); await p.waitForSelector('#go'); assert.equal(await p.isChecked('input[value="10"]'), true, '시간도 10초로 돌아간다'); await close();
  });
}

test('O/X 시간: 10초가 지나면 정답과 해설, 15초·무제한 전환, 단원 필터', async () => {
  const { p, close } = await open('speed-ox.html', [390, 844], { setup: p => p.clock.install() });
  await p.click('#go'); await p.clock.runFor(9000); assert.equal(await p.locator('.verdict').count(), 0); await p.clock.runFor(1500); assert.match(await p.textContent('.verdict'), /시간이 끝났어요/);
  await p.reload(); await p.check('input[value="15"]', { force: true }); await p.click('#go'); await p.clock.runFor(14000); assert.equal(await p.locator('.verdict').count(), 0); await p.clock.runFor(1500); assert.equal(await p.locator('.verdict').count(), 1);
  await p.reload(); assert.equal(await p.isChecked('input[value="15"]'), true, '고른 시간이 이어진다'); await p.check('input[value="0"]', { force: true }); await p.click('#go'); await p.clock.runFor(120000); assert.equal(await p.locator('.verdict').count(), 0); assert.equal(await p.locator('.scale.time').count(), 0);
  await p.reload(); const unit = ox.items[0].unit, own = ox.items.filter(q => q.unit === unit); await p.selectOption('#unit', `${ox.items[0].subject}|${unit}`); assert.match(await p.textContent('#size'), new RegExp(`${own.length}문제`)); await p.click('#go');
  assert.ok(own.length >= 10); for (let i = 0; i < 10; i++) { const q = await question(p); assert.equal(q.unit, unit); await p.click(`[data-v=${q.answer}]`); await p.click('#next'); } assert.match(await p.textContent('h1'), /^10문제 중 10개/); await close();
});

test('JSON 교체: 100문제 자료를 넣어도 10문제만 나오고, 검수 완료 표시와 형식 오류 안내가 바뀐다', async () => {
  const bank = { ...ox, status: 'reviewed', items: Array.from({ length: 100 }, (_, i) => ({ ...ox.items[i % 20], id: `B${i}`, answer: ox.items[i % 20].answer === 'O' })) }, swap = body => p => p.route('**/data/speed-ox.json', r => r.fulfill({ json: body }));
  const a = await open('speed-ox.html', [390, 844], { setup: swap(bank) }); await a.p.waitForSelector('#go'); assert.equal(await a.p.textContent('#size'), '100문제 가운데 10문제가 나와요.'); assert.equal(await a.p.locator('text=교사 검토 전').count(), 0); await a.p.click('#go'); assert.equal(await a.p.textContent('#count'), '1 / 10');
  const q = await question(a.p); await a.p.click(`[data-v=${q.answer}]`); assert.match(await a.p.textContent('.verdict'), /맞았어요/, 'true/false로 적은 답도 읽는다'); await a.close();
  const b = await open('speed-ox.html', [390, 844], { setup: swap({ ...ox, items: [{ ...ox.items[0], answer: '?' }] }) }); await b.p.waitForSelector('[role=alert]'); assert.match(await b.p.textContent('[role=alert]'), /자료를 열지 못했어요.*W01/s); await b.look('안내'); await b.close();
});

test('파일을 바로 열어도(file://) 네 화면이 모두 뜬다', async () => {
  const folder = pathToFileURL(root + '/').href;
  for (const [page, ready] of [['index.html', '#reset'], ['speed-ox.html', '#go'], ['map-error-10.html', '#go'], ['cards-12.html', '#go']]) { const { p, close } = await open(page, [390, 844], { base: folder }); await p.waitForSelector(ready); if (ready === '#go') { await p.click('#go'); assert.equal(await p.locator('[role=alert]').count(), 0); } await close(); }
});

test('키보드만으로 지도 한 판을 풀 수 있다', async () => {
  const { p, close } = await open('map-error-10.html', [1280, 720]); await p.focus('#go'); await p.keyboard.press('Enter');
  for (const [i, s] of maps.items[0].spots.entries()) if (s.error) { await p.focus(`[data-pick="${i}"]`); await p.keyboard.press('Space'); }
  assert.match(await p.textContent('#score'), /^100점/); assert.equal(await p.evaluate(() => document.activeElement.id), 'score'); await close();
});

test('재는 도구가 문제를 실제로 잡아낸다', async () => {
  const { p, close } = await open('map-error-10.html', [390, 844]); await p.waitForSelector('#go'); await p.click('#go'); assert.deepEqual(await p.evaluate(measure), []);
  await p.addStyleTag({ content: 'h1{color:#999} .spots li:first-child button{min-height:20px;height:20px} .map .on-dark{fill:#2f74ab} .stage{width:500px}' }); const bad = (await p.evaluate(measure)).join();
  for (const word of ['가로 넘침', '대비 2.', '지도 글자 대비 1.', '누르는 자리']) assert.ok(bad.includes(word), word); await close();
});
});
