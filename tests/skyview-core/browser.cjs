/* 통합 화면 브라우저 시험. 공개 목록에 있는 파일만 내주는 서버로 열어 누락도 함께 잡는다.
   지도 엔진은 설치본, 타일은 빈 그림으로 바꿔 외부 서버 상태와 상관없이 같은 결과가 나온다. */
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..'), PRE = '/school-web-projects26/';
const allowed = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/public-files.json'), 'utf8')).files);
const TYPE = { '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.geojson': 'application/geo+json' };
const server = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]);
  if (!f.startsWith(PRE)) { r.writeHead(404).end(); return; }
  f = f.slice(PRE.length); if (!f || f.endsWith('/')) f += 'index.html';
  if (!allowed.has(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(path.join(ROOT, f)));
});
const lib = f => fs.readFileSync(path.join(__dirname, 'node_modules/maplibre-gl/dist', f));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
/* 지형(DEM) 타일은 terrarium RGB 인코딩이라 일반 그림 PNG로 바꾸면 -32513m가 되어 v5 지형 검사가 지형을 끈다. 해발 0m(128,0,0)로 돌려준다 */
const DEM_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR42mNoYGAAAAGEAIHHA7YkAAAAAElFTkSuQmCC', 'base64');
const SHOTS = process.env.SKYVIEW_SHOTS;
/* 로컬에서 일부 시험만 돌려 볼 때만 쓴다(CI는 전체 실행) */
const ONLY = process.env.SKYVIEW_ONLY ? new RegExp(process.env.SKYVIEW_ONLY) : null;
/* CI는 '1/2'·'2/2'로 서버 두 대가 번갈아 나눠 맡는다. 정하지 않으면 전체를 돌린다 */
const [PART, PARTS] = (process.env.SKYVIEW_PART || '1/1').split('/').map(Number); assert(PART >= 1 && PART <= PARTS, 'SKYVIEW_PART는 1/2처럼 쓴다');

(async () => {
  await new Promise(ok => server.listen(0, ok));
  const BASE = `http://localhost:${server.address().port}${PRE}`, APP = 'skyview/';
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
  let failed = 0, passed = 0, order = 0;
  async function open (url, { size = [1280, 800], touch = false, route, expectNoise = false, still = false } = {}) {
    const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, reducedMotion: still ? 'reduce' : 'no-preference', permissions: ['clipboard-read', 'clipboard-write'] });
    const p = await ctx.newPage(); p.noise = []; p.reqs = [];
    p.on('pageerror', e => p.noise.push('오류 ' + e.message));
    p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message|WebGL|performance warning:/.test(m.text())) p.noise.push(m.type() + ' ' + m.text()); });
    p.on('request', r => p.reqs.push(r.url()));
    await p.route(u => u.hostname !== 'localhost', r => {
      const u = r.request().url();
      if (u.endsWith('maplibre-gl.js')) return r.fulfill({ contentType: 'text/javascript', body: lib('maplibre-gl.js') });
      if (u.endsWith('maplibre-gl.css')) return r.fulfill({ contentType: 'text/css', body: lib('maplibre-gl.css') });
      if (u.includes('elevation-tiles-prod')) return r.fulfill({ contentType: 'image/png', body: DEM_PNG, headers: { 'access-control-allow-origin': '*' } });
      return r.fulfill({ contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': '*' } });
    });
    if (route) await route(p);
    await p.goto(BASE + url); p.quiet = !expectNoise;
    return p;
  }
  const ready = async (p, mode) => { await p.waitForFunction(m => window.__skyview?.ready && (!m || window.__skyview.mode === m), mode, { timeout: 30000 }); await p.waitForTimeout(250); };
  const bounds = p => p.waitForFunction(() => window.__skyview.map?.getLayer('sgg-fill'), null, { timeout: 30000 });
  const hash = p => p.evaluate(() => decodeURIComponent(location.hash)), name = p => p.textContent('#cardName');
  const korea = p => p.reqs.filter(u => u.includes('/korea-city-skyview/'));
  const shot = (p, n) => SHOTS && p.screenshot({ path: path.join(SHOTS, n + '.png') });
  async function check (title, f) {
    if ((ONLY && !ONLY.test(title)) || order++ % PARTS !== PART - 1) return;
    const pages = []; const o = async (...a) => { const p = await open(...a); pages.push(p); return p; };
    try { await f(o); for (const p of pages) if (p.quiet) assert.deepEqual(p.noise, [], '콘솔'); passed++; console.log('통과', title); }
    catch (e) { failed++; console.log('실패', title, '\n   ', String(e.message).slice(0, 900), pages.flatMap(p => p.noise || []).slice(0, 4).join(' | ')); }
    for (const p of pages) await p.context().close();
  }

  /* 기준표는 위도, 경도 순서다.
     코드 안의 값이 아니라 실제로 놓인 지도 타일에서 화면 한가운데 좌표를 되짚어 읽는다 */
  const starts = fs.readFileSync(path.join(__dirname, 'compare-starts.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','));
  const seen = p => p.evaluate(() => [...document.querySelectorAll('#maps article')].map((card, i) => {
    const el = card.querySelector('.map'), im = el.querySelector('img'), [z, y, x] = im.src.match(/tile\/(\d+)\/(\d+)\/(\d+)/).slice(1).map(Number);
    const name = card.querySelector('h2').textContent.split(' · ')[1], n = 2 ** z, lat0 = views[i].at?.[1] ?? cities[name][1];
    const size = 40075016.7 * Math.cos(lat0 * Math.PI / 180) / n / mpp;
    const X = x + (el.clientWidth / 2 - parseFloat(im.style.left)) / size, Y = y + (el.clientHeight / 2 - parseFloat(im.style.top)) / size;
    return { name, z, lng: X / n * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * Y / n))) * 180 / Math.PI,
      scale: el.querySelector('.scale').textContent, city: cities[name].slice(0, 2), link: card.querySelector('a').getAttribute('href') };
  }));
  const off = (v, lat, lng, m) => Math.hypot((v.lat - lat) * 110950, (v.lng - lng) * 111320 * Math.cos(lat * Math.PI / 180)) / m;
  const bar = m => m >= 20 ? m / 20 + ' km' : m * 50 + ' m';
  const topics = [...new Set(starts.map(r => r[0]))];
  const goTopic = (p, id) => p.evaluate(id => { location.hash = id; return new Promise(ok => setTimeout(ok, 30)); }, id);

  for (const size of [[390, 844], [1440, 900]]) await check(size[0] + 'px 두 도시 탐구: 40개 주제가 위치표의 자리와 축척으로 열린다', async o => {
    assert.equal(starts.length, 80); assert.equal(topics.length, 40);
    assert(starts.every(r => r[2] && r[3]), '좌표가 빈 줄');
    const p = await o(APP + 'compare.html', { size, touch: size[0] <= 900 }), wrong = [];
    for (const id of topics) {
      await goTopic(p, id);
      const got = await seen(p), want = starts.filter(r => r[0] === id);
      want.forEach(([, city, lat, lng, m], i) => {
        const v = got[i], d = off(v, +lat, +lng, +m);
        if (v.name !== city || v.scale !== bar(+m) || d > 3) wrong.push([id, city, v.name, v.scale, Math.round(d) + 'px'].join(' '));
      });
    }
    assert.deepEqual(wrong, [], '위치표와 다른 곳');
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '가로 넘침');
  });
  await check('두 도시 탐구: 옮기고 확대한 뒤 [중심 복귀]를 누르면 그 주제의 첫 화면으로 돌아온다', async o => {
    const p = await o(APP + 'compare.html#1-02-04', { size: [1440, 900] }), want = starts.filter(r => r[0] === '1-02-04');
    await p.focus('#maps .map'); await p.keyboard.press('ArrowRight'); await p.click('#minus');
    assert.equal((await seen(p))[0].scale, bar(10));
    await p.click('#reset');
    (await seen(p)).forEach((v, i) => { assert.equal(v.scale, bar(5)); assert(off(v, +want[i][2], +want[i][3], 5) <= 3, v.name); });
  });
  await check('두 도시 탐구: 같은 도시도 주제마다 자리가 다르고, [크게 보기]와 도시 좌표는 그대로다', async o => {
    const p = await o(APP + 'compare.html#1-02-04', { size: [1440, 900] }), a = (await seen(p))[0];
    await goTopic(p, '3-02-01'); const b = (await seen(p))[1];
    assert.equal(a.name, '전주시'); assert.equal(b.name, '전주시');
    assert(off(a, b.lat, b.lng, 5) > 50, '두 주제가 같은 자리로 열림');
    assert.deepEqual(a.city, b.city); assert.equal(a.link, b.link);
  });
  await check('두 도시 탐구: 국내 지형도는 가까이 열려도 빈 타일을 부르지 않는다', async o => {
    const p = await o(APP + 'compare.html#1-02-04', { size: [1440, 900] });
    await p.click('#topo'); const [jeonju, rio] = await seen(p);
    assert(jeonju.z <= 13, '전주 지형도 z' + jeonju.z); assert(rio.z > 13, '리우 지형도 z' + rio.z);
    assert(off(jeonju, 35.815657, 127.149796, 5) <= 3);
    await p.click('#sat'); assert((await seen(p))[0].z > 13, '위성은 원래 해상도');
  });

  for (const size of [[390, 844], [820, 1180], [1366, 850]]) await check(size[0] + 'px 허브 검색 → 두 도시 탐구 → 숨김 링크 재열기', async o => {
    const p = await o('#subject', { size, touch: size[0] <= 900,
      route: page => page.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' })) });
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await p.fill('#q', '스카이뷰');
    assert.equal(await p.locator('a[href="skyview/#mode=korea"]').count(), 1);
    assert(await fits(), '허브 가로 넘침');
    await p.click('#tabs a[href="#subject"]');
    assert.equal(await p.inputValue('#q'), '');
    await p.fill('#q', 'SkyView 두 도시');
    await p.click('a[href="skyview/compare.html"]');
    await p.fill('#search', '없는검색어');
    assert(await p.isDisabled('#mobile'));
    await p.fill('#search', '로테르담');
    assert.match(await p.textContent('#mobile'), /로테르담/);
    if (size[0] <= 900) await p.selectOption('#mobile', { index: 1 });
    else await p.locator('#list button').first().click();
    await p.click('#hide');
    await p.click('#picture');
    await p.click('#next');
    await p.click('#share');
    await p.waitForFunction(() => document.querySelector('#warn').textContent.includes('복사'));
    const copied = await p.evaluate(() => navigator.clipboard.readText());
    assert.match(copied, /&blind=1&view=diagram$/);
    await p.goto('about:blank');
    await p.goto(copied);
    assert.deepEqual(await p.locator('#maps h2').allTextContents(), ['A', 'B']);
    assert.equal(await p.locator('.paper svg').count(), 2);
    assert(await fits(), '비교 화면 가로 넘침');
    await p.click('#picture');
    assert(await p.isDisabled('#topo'));
    await p.click('#hide');
    assert.match(await p.locator('#maps h2').first().textContent(), /A · /);
    await p.click('#hubLink');
    assert.equal(await hash(p), '#subject');
  });

  for (const [mode, width] of [['world', 390], ['korea', 1280]]) await check(mode + ' 위도·경도 확인 및 격자', async o => {
    const p = await o(APP + '#mode=' + mode, { size: [width, 844], touch: width === 390 });
    await ready(p, mode);
    await p.click('#toolsBtn'); await p.click('#tab-measure');
    await p.check('#latGrid'); await p.check('#lngGrid');
    assert(await p.evaluate(() => !!__skyview.map.getLayer('coordinate-grid')));
    await p.click('#coordPick');
    const box = await p.locator('#map').boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (width === 390) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
    const popup = p.locator('.maplibregl-popup-content');
    await popup.waitFor({ timeout: 5000 });
    assert.match(await popup.textContent(), /위도 .*° · 경도 .*°/);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.evaluate(() => document.getElementById('hideBtn').click());
    assert.equal(await popup.count(), 0);
    assert(await p.isDisabled('#coordPick'));
    assert(await p.evaluate(() => !__skyview.map.getLayer('coordinate-grid')));
  });
  await check('교실 리그 직행 링크는 패널을 자동으로 연다', async o => {
    for (const hash of ['#league=1', '#mode=world&league=1', '#league=0', '#league=abc']) {
      const p = await o(APP + hash); await ready(p, 'world');
      assert.equal(await p.isVisible('#leagueBar'), hash.endsWith('league=1'), hash);
    }
  });
  await check('교실 리그: 시간이 끝나도 라운드는 한 번만 오르고, 보던 도시는 첫 문제로 나오지 않는다', async o => {
    const p = await o(APP + '#city=paris'); await ready(p, 'world');
    const seen = await hash(p), league = () => p.evaluate(() => __skyview.get().league);
    await p.evaluate(() => document.getElementById('hideBtn').click()); const paris = await hash(p);
    await p.evaluate(() => document.getElementById('hideBtn').click()); assert.equal(await hash(p), seen);
    await p.click('#presetLeagueBtn'); await p.click('.lgSegBtn[data-limit="30"]'); await p.click('.lgStartQuiz');
    const first = await hash(p); assert.match(first, /^#q=w\w{7}/); assert.notEqual(first, paris, '보던 도시가 첫 문제');
    /* 30초를 기다리지 않고 시계만 앞으로 돌린다 */
    await p.click('.lgTimerBtn'); await p.evaluate(() => { const now = Date.now; Date.now = () => now() + 31000; });
    await p.waitForFunction(() => !__skyview.get().league.running);
    assert.equal(await p.textContent('.lgRound'), '라운드 1', '시간 종료'); assert.equal(await p.textContent('.lgTime'), '00:00');
    await p.click('.lgReveal'); assert.equal(await p.textContent('.lgRound'), '라운드 1', '채점');
    await p.click('.lgNextRound'); assert.equal(await p.textContent('.lgRound'), '라운드 2', '다음 라운드');
    assert.notEqual(await hash(p), first); assert.equal(await p.textContent('.lgTime'), '00:30');
    assert((await league()).open);
  });
  await check('교실 리그: 숨기기 전 [다음 도시 문제]도 보던 도시를 건너뛴다', async o => {
    const p = await o(APP + '#city=paris'); await ready(p, 'world');
    await p.evaluate(() => document.getElementById('hideBtn').click()); const paris = await hash(p);
    await p.evaluate(() => document.getElementById('hideBtn').click());
    await p.click('#presetLeagueBtn'); await p.click('.lgStep[data-step="2"]'); await p.click('.lgNextQ');
    assert.match(await hash(p), /^#q=w\w{7}/); assert.notEqual(await hash(p), paris);
  });
  /* 수에즈·바이칼은 현장 지점이 멀리 흩어져 축척 하한(9)에 걸리고, 싱가포르는 카드에 2014년 비교 단추가 더 있다. 도시 표시의 반지름이 15px쯤이라 24px 넘게 떨어져야 다 보인다 */
  for (const size of [[1280, 800], [390, 844]]) await check(size.join('×') + ' 교실 리그: 문제와 채점에서 문제 지점이 리그 바나 카드에 가려지지 않는다', async o => {
    const src = fs.readFileSync(path.join(ROOT, 'world-city-skyview/world-data.js'), 'utf8'), ids = new Function(src.slice(src.indexOf('const DATA')) + ';return DATA')().items.map(c => c.id);
    const opened = id => o(APP + '#city=' + ids[ids.indexOf(id) - 1], { size, touch: size[0] <= 900 });
    for (const target of ['marseille', 'suez', 'baikal', 'singapore']) {
      const p = await opened(target); await p.emulateMedia({ reducedMotion: 'reduce' }); await ready(p, 'world');
      const look = async step => {
        await p.waitForFunction(() => !__skyview.map.isMoving()); await p.waitForTimeout(150);
        const v = await p.evaluate(async () => {
          const { idFromCode } = await import(location.pathname + 'core/question.mjs'), items = (0, eval)('DATA').items;
          const id = idFromCode(new URLSearchParams(location.hash.slice(1)).get('q'), 'world', items.map(c => c.id)), c = items.find(x => x.id === id);
          return { id, y: Math.round(__skyview.map.project([c.lng, c.lat]).y + document.getElementById('map').getBoundingClientRect().top), folded: document.body.classList.contains('folded'),
            top: Math.round(document.getElementById('leagueBar').getBoundingClientRect().bottom), bottom: Math.round(document.getElementById('cityCard').getBoundingClientRect().top) };
        });
        assert(v.y - v.top >= 24 && v.bottom - v.y >= 24, step + ' 가려진 지점 ' + JSON.stringify(v));
        return v;
      };
      await p.click('#presetLeagueBtn'); await p.click('.lgStep[data-step="2"]'); await p.click('.lgNextQ');
      assert.equal((await look('문제')).id, target);
      await p.click('.lgReveal');
      assert((await look('채점')).folded, '채점에서는 카드를 접는다');
      assert.equal(await p.textContent('.lgAnsName'), await name(p));
      /* 넓은 화면에서도 접힌 카드를 다시 펼 수 있어야 한다 */
      await p.click('#fold'); assert.equal(await p.evaluate(() => document.body.classList.contains('folded')), false, '자세히');
      await p.click('.lgNextRound'); assert.equal((await look('다음 문제')).folded, false, '다음 문제는 펼친 카드로');
    }
  });
  await check('지도를 누르는 도구는 한 번에 하나만 켜진다', async o => {
    const p = await o(APP + '#city=paris'); await ready(p, 'world');
    const tool = async (tab, id) => { await p.click('#toolsBtn'); await p.click('#tab-' + tab); if (tab === 'pin') await p.fill('#pinMemo', '강가의 시가지'); await p.click(id); };
    const box = await p.locator('#map').boundingBox(), tap = () => p.mouse.click(box.x + box.width / 2 + 60, box.y + box.height / 2);
    const on = () => p.evaluate(() => ({ measure: document.body.classList.contains('measuring'), pin: __skyview.get().pinMode }));
    await tool('measure', '#measureLineBtn'); await tool('pin', '#pinAtPick');
    assert.deepEqual(await on(), { measure: false, pin: true }, '측정 → 핀');
    await tap(); assert(await p.evaluate(() => __skyview.get().pin), '핀이 찍힌다');
    await tool('pin', '#pinAtPick'); await tool('measure', '#measurePolyBtn');
    assert.deepEqual(await on(), { measure: true, pin: false }, '핀 → 측정');
    await tool('measure', '#coordPick'); await tool('measure', '#measureLineBtn'); await tap();
    assert.equal(await p.locator('.maplibregl-popup-content').count(), 0, '좌표 → 측정');
    assert.equal(await p.evaluate(() => __skyview.get().measure?.count), 1);
  });
  await check('세계 첫 화면: 한국 자료 요청 0건', async o => {
    const p = await o(APP); await ready(p, 'world'); await p.waitForTimeout(600);
    assert.deepEqual(korea(p), []); assert.equal(await hash(p), '');
    assert(await p.evaluate(() => __skyview.labels) > 0); await shot(p, 'world');
  });
  await check('새로고침 없이 오가고 보던 곳을 기억한다', async o => {
    const p = await o(APP + '#city=paris'); await ready(p, 'world'); await p.evaluate(() => { window.same = 1; });
    await p.click('#tabKorea'); await ready(p, 'korea'); await bounds(p);
    assert.equal(await hash(p), '#mode=korea');
    assert.equal(p.reqs.filter(u => u.includes('rail-lines')).length, 0, '철도는 켤 때만');
    await p.fill('#search', '화순'); await p.press('#search', 'Enter'); assert.equal(await name(p), '화순군'); await p.waitForTimeout(1100); await shot(p, 'korea');
    await p.click('#tabWorld'); await ready(p, 'world'); assert.equal(await name(p), '파리');
    await p.click('#tabKorea'); await ready(p, 'korea'); assert.equal(await name(p), '화순군'); assert.equal(await hash(p), '#r=12760');
    assert.equal(await p.evaluate(() => window.same), 1);
    for (const f of ['korea-data.js', 'korea-sgg.geojson', 'world-data.js']) assert.equal(p.reqs.filter(u => u.includes(f)).length, 1, f + ' 한 번만');
    assert.equal(await p.evaluate(() => !!__skyview.map.getSource('cities')), false, '세계 레이어 정리');
  });
  await check('기존·새 주소를 읽고 정리한다', async o => {
    const T = [['#city=paris', '파리', '#city=paris'], ['#paris', '파리', '#city=paris'], ['index.html#city=paris&poi=paris-1&base=terrain&view=3d', '파리', '#city=paris&poi=paris-1&base=terrain&view=3d'],
      ['?mode=world&city=paris&utm=x', '파리', '#city=paris'], ['#r=12760', '화순군', '#r=12760'], ['#12760', '화순군', '#r=12760'], ['#' + encodeURIComponent('화순군'), '화순군', '#r=12760'], ['?r=12760', '화순군', '#r=12760'],
      ['#rg=honam&cat=tour&st=aged', '호남권(제주 포함)', '#rg=honam&cat=tour&st=aged'], ['#city=none', '🌍 세계 지도', ''], ['#r=99999', '🇰🇷 대한민국', '#mode=korea'], ['#100%', '🌍 세계 지도', ''],
      ['#city=singapore&wb=40', '싱가포르', '#city=singapore&wb=40'], ['#r=36110&wb=0', '세종시', '#r=36110&wb=0']];
    for (const [u, n, h] of T) {
      const p = await o(APP + u); await ready(p); await p.waitForTimeout(150);
      assert.equal(await name(p), n, u); assert.equal(await hash(p), h, u);
      if (u.includes('utm')) assert.equal(await p.evaluate(() => location.search), '?utm=x');
      if (u.includes('none')) assert.match(await p.textContent('#notice'), /찾지 못해/);
      await p.reload(); await ready(p); await p.waitForTimeout(150); assert.equal(await name(p), n, '새로고침 ' + u); assert.equal(await hash(p), h);
    }
  });
  await check('동명 지명은 고르게 한다', async o => {
    const p = await o(APP + '#' + encodeURIComponent('중구')); await ready(p, 'korea');
    assert.equal(await p.locator('#notice button').count(), 6); await p.click('#notice button >> nth=1'); assert.equal(await hash(p), '#r=26110');
  });
  await check('뒤로·앞으로 가기', async o => {
    const p = await o(APP + '#city=paris'); await ready(p); await p.click('#nextBtn'); const h = await hash(p); assert.notEqual(h, '#city=paris');
    await p.click('#tabKorea'); await ready(p, 'korea'); await p.goBack(); await ready(p, 'world'); assert.equal(await hash(p), h);
    await p.goBack(); await p.waitForTimeout(400); assert.equal(await name(p), '파리'); await p.goForward(); await p.waitForTimeout(400); assert.equal(await hash(p), h);
  });
  await check('이름 숨기기: 문서·주소 어디에도 이름이 없고 국가 → 설명 → 이름 순서', async o => {
    const T = [['#city=paris&base=osm', ['파리', 'Paris', 'paris'], '프랑스', '○○ 분지'], ['#city=singapore', ['싱가포르', 'singapore', '투아스'], '○○', '항'], ['#r=12760', ['화순', '12760'], '전남광주통합특별시', '787.6'], ['#r=26', ['부산', '"26"'], '영남권', '㎢']];
    for (const [u, words, country, note] of T) {
      const p = await o(APP + u); await ready(p); if (u.includes('r=')) await bounds(p); await p.waitForTimeout(400);
      await p.click('#hideBtn'); await p.waitForTimeout(200);
      const dom = () => p.evaluate(() => { const d = document.documentElement.cloneNode(true); d.querySelectorAll('#help,script,style,head').forEach(x => x.remove()); return d.outerHTML + location.href; });
      const clean = async s => { const t = await dom(); for (const w of words) assert(!t.includes(w), `${u} ${s}단계 '${w}' 노출: ${t.slice(Math.max(0, t.indexOf(w) - 120), t.indexOf(w) + 60)}`); };
      await clean(0); assert.equal(await name(p), '어디일까요?'); assert.equal(await p.textContent('#cardCountry'), ''); assert.equal(await p.textContent('#cardNote') + await p.textContent('#cardFacts'), '');
      assert.match(await hash(p), /^#q=[wk][0-9a-z]{7}$/); assert.equal(await p.inputValue('#baseSelect'), 'sat'); assert(await p.locator('#baseSelect option[value=osm]').isDisabled());
      if (u.includes('paris')) await shot(p, 'hide0');
      assert.match(await p.textContent('#revealNext'), /국가 공개/); await p.click('#revealNext'); await clean(1);
      assert((await p.textContent('#cardCountry')).includes(country)); assert.equal(await p.textContent('#cardNote') + await p.textContent('#cardFacts'), '');
      assert.match(await p.textContent('#revealNext'), /설명 공개/); await p.click('#revealNext'); await clean(2);
      assert((await p.textContent('#cardNote') + await p.textContent('#cardFacts')).includes(note)); if (u.includes('paris')) await shot(p, 'hide2');
      assert.match(await p.textContent('#revealNext'), /이름 공개/); await p.click('#revealNext'); assert.notEqual(await name(p), '어디일까요?', u + ' 3/3 공개 후');
      await p.click('#nextBtn'); assert.equal(await name(p), '어디일까요?', '다음 문제는 다시 숨김'); await p.click('#prevBtn'); await clean(0);
      await p.click('#shareBtn'); const link = await p.evaluate(() => navigator.clipboard.readText()); assert.match(link, /\/skyview\/#q=[wk]\w{7}$/);
      const q = await o(APP + link.split('/skyview/')[1]); await ready(q); assert.equal(await name(q), '어디일까요?'); assert(!(await q.evaluate(() => document.querySelector('#stage').outerHTML)).includes(words[0]), '공유 링크');
      await p.click('#hideBtn'); assert.notEqual(await name(p), '어디일까요?', u + ' 숨기기 끝낸 뒤'); if (u.includes('osm')) assert.equal(await p.inputValue('#baseSelect'), 'osm', '배경지도 복원');
    }
  });
  await check('잘리거나 깨진 문제 링크는 이름을 숨긴 채 알린다', async o => {
    for (const [u, mode] of [['#q=w123', 'world'], ['#q=k12', 'korea'], ['#q=', 'world'], ['#q=w123&city=paris', 'world']]) {
      const p = await o(APP + u); await ready(p, mode); assert(await p.evaluate(() => document.body.classList.contains('veiled')), u);
      assert.match(await p.textContent('#notice'), /문제 링크가 잘렸거나/); assert.equal(await p.inputValue('#baseSelect'), 'sat'); assert.equal(await p.evaluate(() => __skyview.labels), 0, u);
      await p.click('#nextBtn'); assert.equal(await name(p), '어디일까요?'); assert.match(await hash(p), /^#q=[wk][0-9a-z]{7}$/);
    }
  });
  await check('숨긴 채 모드를 바꾸면 새 지도에서도 숨긴다', async o => {
    const p = await o(APP + '#q=w'); await ready(p, 'world'); assert(await p.locator('#list .row').count() === 0);
    await p.click('#tabKorea'); await ready(p, 'korea'); await bounds(p); assert.equal(await p.evaluate(() => document.querySelectorAll('#labels button').length), 0);
    await p.click('#nextBtn'); assert.equal(await name(p), '어디일까요?'); assert.match(await hash(p), /^#q=k/); await p.waitForTimeout(1100); await shot(p, 'hideK');
  });
  await check('늦게 온 한국 자료는 세계 화면에 적용되지 않는다', async o => {
    const p = await o(APP, { route: p => p.route('**/korea-*', async r => { await new Promise(k => setTimeout(k, 900)); await r.continue(); }) }); await ready(p, 'world');
    await p.click('#tabKorea'); await p.waitForTimeout(200); await p.evaluate(() => { location.hash = 'city=tokyo'; }); await p.waitForTimeout(2600);
    assert.equal(await p.evaluate(() => __skyview.mode), 'world'); assert.equal(await name(p), '도쿄'); assert.equal(await p.evaluate(() => !!__skyview.map.getSource('sgg')), false);
    await p.click('#tabKorea'); await ready(p, 'korea'); await p.waitForTimeout(100); await p.click('#tabWorld'); await ready(p, 'world'); await p.waitForTimeout(1500); assert.equal(await p.evaluate(() => !!__skyview.map.getSource('sgg')), false);
  });
  await check('받는 동안 원래 지도 단추를 다시 누르면 그 지도에 남는다', async o => {
    const p = await o(APP + '#city=paris', { route: p => p.route('**/korea-data.js', async r => { await new Promise(k => setTimeout(k, 900)); await r.continue(); }) }); await ready(p, 'world');
    await p.click('#tabKorea'); await p.waitForTimeout(150); await p.click('#tabWorld'); await p.waitForTimeout(2000);
    assert.equal(await p.evaluate(() => __skyview.mode), 'world'); assert.equal(await name(p), '파리'); assert.equal(await p.isVisible('#notice'), false);
    await p.click('#tabKorea'); await ready(p, 'korea');
  });
  await check('검색해서 고른 뒤 숨겨도 ▼로 다른 곳에 간다', async o => {
    for (const [u, q] of [['', '에펠탑'], ['#mode=korea', '운주사']]) {
      const p = await o(APP + u); await ready(p); await p.fill('#search', q); await p.press('#search', 'Enter'); await p.click('#hideBtn'); const h = await hash(p);
      await p.click('#nextBtn'); assert.notEqual(await hash(p), h, q); assert.equal(await name(p), '어디일까요?');
      await p.click('#hideBtn'); assert.equal(await p.inputValue('#search'), '');
    }
  });
  await check('이름을 그대로 치고 Enter를 누르면 그곳이 열린다', async o => {
    for (const [u, q] of [['', '파리'], ['', '빈'], ['', '싱가포르'], ['#mode=korea', '춘천시'], ['#mode=korea', '양주시']]) {
      const p = await o(APP + u); await ready(p); await p.fill('#search', q); await p.press('#search', 'Enter'); assert.equal(await name(p), q);
    }
  });
  await check('접미사를 빼고 친 지명도 Enter로 그곳이 열린다 (한국·세계)', async o => {
    for (const [q, n] of [['제주', '제주특별자치도'], ['세종', '세종특별자치시'], ['춘천', '춘천시'], ['양주', '양주시'], ['포항', '포항시'], ['성남', '성남시'], ['화성시', '화성특례시']]) {
      const p = await o(APP + '#mode=korea'); await ready(p, 'korea');
      await p.fill('#search', q); await p.press('#search', 'Enter'); await p.waitForTimeout(120); assert.equal(await name(p), n, '한국 검색 ' + q);
    }
    for (const [q, n] of [['Nice', '니스'], ['Ur', '우르']]) {
      const p = await o(APP); await ready(p, 'world');
      await p.fill('#search', q); await p.press('#search', 'Enter'); await p.waitForTimeout(120); assert.equal(await name(p), n, '세계 검색 ' + q);
    }
  });
  await check('3/3 이름을 공개해도 숨기기 끝내기 전까지 목록·지명·배경지도 잠금을 유지한다', async o => {
    for (const u of ['#city=paris', '#r=12760']) {
      const p = await o(APP + u); await ready(p); await p.waitForTimeout(300);
      await p.click('#hideBtn'); for (let i = 0; i < 3; i++) await p.click('#revealNext'); await p.waitForTimeout(400);
      assert.notEqual(await name(p), '어디일까요?', u);
      assert(await p.evaluate(() => document.body.classList.contains('veiled')), u + ' body.veiled 유지');
      assert.equal(await p.locator('#list .row').count(), 0, u + ' 목록 잠금');
      assert.equal(await p.evaluate(() => document.querySelectorAll('#labels button').length), 0, u + ' 지명 라벨 잠금');
      assert(await p.locator('#baseSelect option[value=osm]').isDisabled(), u + ' 배경지도 잠금');
      await p.click('#nextBtn'); assert.equal(await name(p), '어디일까요?', u + ' 다음 문제는 다시 숨김');
      await p.click('#hideBtn'); assert(await p.locator('#list .row').count() > 0, u + ' 숨기기 끝내면 목록 복귀');
    }
  });
  await check('광명시 2단계는 관광명소 그대로, 1단계 국가·권역은 토큰 전체를 가린다', async o => {
    const gm = await o(APP + '#r=41210'); await ready(gm, 'korea'); await gm.click('#hideBtn'); await gm.click('#revealNext'); await gm.click('#revealNext'); await gm.waitForTimeout(200);
    const facts = await gm.textContent('#cardFacts'); assert(facts.includes('관광명소'), facts); assert(!/관\s*○+소/.test(facts), facts);
    const country = async p => (await p.textContent('#cardCountry')).replace(/^🇰🇷\s*/, '').trim();
    const T = [['#city=porto', '○○ · 유럽'], ['#city=algiers', '○○ · 아프리카'], ['#r=36110', '대한민국 · ○○ · 충청권'], ['#r=50', '대한민국 · 호남권'], ['#r=50110', '대한민국 · ○○ · 호남권'], ['#r=51', '대한민국 · ○○']];
    for (const [u, want] of T) {
      const p = await o(APP + u); await ready(p); await p.click('#hideBtn'); await p.click('#revealNext'); await p.waitForTimeout(200);
      assert.equal(await country(p), want, u); assert(!(await p.textContent('#cardCountry')).includes('(제주 포함)'), u);
      if (u === '#city=porto') { await p.click('#revealNext'); assert((await p.textContent('#cardNote')).includes('○○ 제2의 도시'), await p.textContent('#cardNote')); assert(!(await p.textContent('#cardNote')).includes('○○갈')); }
    }
  });
  await check('투아스·세종특별자치시에서 2014년 위성 비교가 열리고, 모바일 접힘 카드에도 버튼이 보인다', async o => {
    for (const [u, mode, label] of [['#city=tuas', 'world', '투아스 항만 매립지'], ['#r=36', 'korea', '세종 행정중심복합도시']]) {
      const p = await o(APP + u); await ready(p, mode); await p.waitForTimeout(200);
      assert.equal(await p.locator('.wb-open').count(), 1, u + ' 비교 버튼'); assert((await p.textContent('.wb-open')).includes(label), u);
      await p.click('.wb-open'); assert.match(await hash(p), /wb=0/, u + ' 비교 열기'); await p.click('#wbClose');
    }
    const m = await o(APP + '#city=singapore', { size: [390, 844], touch: true }); await ready(m, 'world'); await m.waitForTimeout(300);
    assert(await m.evaluate(() => document.body.classList.contains('folded')), '모바일 접힘 카드');
    assert(await m.locator('.wb-open').isVisible(), '접힘 카드에서도 비교 버튼 노출');
    await m.click('.wb-open'); assert(await m.locator('#wbPanel').isVisible(), '모바일 비교창');
  });
  await check('이름을 공개한 뒤 다음 문제로 가면 앞 문제의 비교창·말풍선이 남지 않는다', async o => {
    const p = await o(APP + '#city=singapore'); await ready(p); await p.click('#hideBtn'); for (let i = 0; i < 3; i++) await p.click('#revealNext');
    await p.click('.wb-open'); await p.evaluate(() => new maplibregl.Popup().setLngLat([103, 1]).setText('경부선').addTo(__skyview.map)); await p.click('#nextBtn');
    assert.equal(await p.locator('.maplibregl-popup').count(), 0); assert.doesNotMatch(await p.textContent('#wbPanel'), /싱가포르|투아스/);
  });
  await check('배경지도가 막히면 알리고 다시 시도로 복구한다', async o => {
    let bad = true; const p = await o(APP + '#q=w', { expectNoise: true, route: p => p.route('**/World_Imagery/**', r => (bad ? r.abort() : r.fallback())) }); await ready(p);
    await p.waitForSelector('#notice button', { timeout: 8000 }); assert.match(await p.textContent('#notice'), /배경지도/);
    bad = false; await p.click('#notice button:has-text("다시 시도")'); await p.waitForTimeout(3500); assert.equal(await p.isVisible('#notice'), false);
  });
  await check('경계를 받는 동안 알리고, 다 받으면 알림을 거둔다', async o => {
    const p = await o(APP + '#r=12760', { route: p => p.route('**/korea-sgg*', async r => { await new Promise(k => setTimeout(k, 1500)); await r.continue(); }) }); await ready(p, 'korea');
    assert.match(await p.textContent('#notice'), /경계/); assert(await p.isVisible('#notice')); await bounds(p); await p.waitForTimeout(200); assert.equal(await p.isVisible('#notice'), false);
  });
  await check('자료를 못 받으면 알리고 다시 시도로 복구한다', async o => {
    let bad = true; const p = await o(APP, { expectNoise: true, route: p => p.route('**/korea-data.js', r => (bad ? r.abort() : r.continue())) }); await ready(p, 'world');
    await p.click('#tabKorea'); await p.waitForSelector('#notice button'); assert.match(await p.textContent('#notice'), /받지 못했어요/); assert.equal(await p.evaluate(() => __skyview.mode), 'world');
    bad = false; await p.click('#notice button'); await ready(p, 'korea'); await bounds(p); assert.equal(await name(p), '🇰🇷 대한민국');
  });
  await check('지도 엔진이 막혀도 목록·설명·숨기기는 된다', async o => {
    const p = await o(APP + '#city=paris', { expectNoise: true, route: p => p.route('**/maplibre-gl.js', r => r.abort()) }); await ready(p);
    assert.equal(await name(p), '파리'); assert(await p.locator('#list .row').count() > 20); await p.click('#hideBtn'); assert.equal(await name(p), '어디일까요?'); await p.click('#tabKorea'); await ready(p, 'korea');
  });
  await check('한국 기능: 교통·통계·경계·색·3D', async o => {
    const p = await o(APP + '#r=12760'); await ready(p, 'korea'); await bounds(p);
    await p.click('#filters button:has-text("교통")'); await p.waitForFunction(() => __skyview.map.getLayer('rail-hsr')); assert.match(await p.textContent('#legend'), /고속철도/); assert.match(await hash(p), /cat=transit/);
    await p.click('#filters button:has-text("현장 전체")'); await p.click('#settingsBtn'); await p.click('[data-stat=aged]'); assert.match(await p.textContent('#legend'), /65세 이상/); assert.match(await hash(p), /st=aged/);
    assert.equal(await p.evaluate(() => __skyview.map.getPaintProperty('sgg-sel', 'fill-opacity')), 0); await p.click('[data-stat=off]'); assert.equal(await p.evaluate(() => __skyview.map.getPaintProperty('sgg-sel', 'fill-opacity')), 0.1);
    await p.click('[data-sel=off]'); assert.equal(await p.evaluate(() => __skyview.map.getPaintProperty('sgg-sel', 'fill-opacity')), 0); await p.click('#fillToggle'); assert.equal(await p.evaluate(() => __skyview.map.getPaintProperty('sgg-fill', 'fill-opacity')), 0);
    await p.click('[data-view="3d"]'); await p.waitForTimeout(1100); assert(await p.evaluate(() => __skyview.map.getPitch()) > 40); assert.match(await hash(p), /view=3d/);
  });
  await check('세계 기능: 필터·3D 지형·비교 링크·위성 비교', async o => {
    const p = await o(APP); await ready(p); await p.click('#filters button:has-text("수도")'); assert.match(await p.textContent('#count'), /83곳/); await p.click('#reset'); assert.match(await p.textContent('#count'), /418곳/);
    await p.evaluate(() => { location.hash = 'city=kyoto'; }); await p.waitForTimeout(400); await p.click('#cardLinks a:has-text("대구")'); await ready(p, 'korea'); assert.equal(await name(p), '대구광역시');
    await p.evaluate(() => { location.hash = 'city=singapore&view=3d'; }); await ready(p, 'world'); assert(await p.evaluate(() => !!__skyview.map.getTerrain())); await p.click('.wb-open'); assert.match(await hash(p), /wb=0/); await p.click('#wbClose'); assert.doesNotMatch(await hash(p), /wb/);
  });
  /* ===== SkyView 3D 지구본 뷰 ===== */
  const globeOn = p => p.waitForFunction(() => __skyview.map?.getProjection().type === 'globe', null, { timeout: 10000 });
  const globeOff = p => p.waitForFunction(() => __skyview.map?.getProjection().type === 'mercator', null, { timeout: 10000 });

  await check('지구본: 평면 ↔ 지구본 단추(키보드)·우주 배경·하늘 복원·주소 공유·뒤로가기', async o => {
    const p = await o(APP + '#city=paris'); await ready(p, 'world'); await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => __skyview.map.getProjection().type), 'mercator', '기본은 평면');
    assert.equal(await p.getAttribute('#globeBtn', 'aria-pressed'), 'false');
    assert(await p.evaluate(() => !document.body.classList.contains('globe-on')));
    await p.focus('#globeBtn'); await p.keyboard.press('Enter'); await globeOn(p); await p.waitForTimeout(250);
    const g = await p.evaluate(() => ({ sky: __skyview.map.getSky(), bg: __skyview.map.getPaintProperty('bg', 'background-color'), cls: document.body.classList.contains('globe-on'), gr: __skyview.map.getLayoutProperty('graticule', 'visibility'), hash: decodeURIComponent(location.hash) }));
    assert.equal(g.sky['sky-color'], '#030712'); assert(g.sky['atmosphere-blend'] >= 0.5, '대기 광채'); assert.equal(g.bg, '#030712');
    assert(g.cls); assert.equal(g.gr, 'visible', '지구본에서 격자 기본 켜짐'); assert.match(g.hash, /globe=1/); assert.match(g.hash, /city=paris/);
    assert.equal(await p.getAttribute('#globeBtn', 'aria-pressed'), 'true');
    await p.click('#shareBtn'); const link = await p.evaluate(() => navigator.clipboard.readText());
    assert.match(link, /#city=paris&globe=1$/); assert.match(await p.getAttribute('#globeBtn', 'aria-label'), /지구본/);
    const q = await o(APP + link.split('/skyview/')[1]); await ready(q, 'world'); await globeOn(q);
    assert.equal(await q.evaluate(() => __skyview.get().globe), true);
    await p.click('#nextBtn'); await p.waitForTimeout(400); assert.match(await hash(p), /globe=1/);
    await p.goBack(); await ready(p, 'world'); await globeOn(p); await p.waitForFunction(() => document.getElementById('cardName').textContent === '파리', null, { timeout: 5000 }); assert.match(await hash(p), /globe=1/);
    await p.click('#globeBtn'); await globeOff(p); await p.waitForTimeout(250);
    const f = await p.evaluate(() => ({ sky: __skyview.map.getSky(), bg: __skyview.map.getPaintProperty('bg', 'background-color'), cls: document.body.classList.contains('globe-on'), gr: __skyview.map.getLayoutProperty('graticule', 'visibility'), hash: decodeURIComponent(location.hash) }));
    assert.equal(f.sky['sky-color'], '#6ea8dd'); assert.equal(f.sky['atmosphere-blend'], 0.8); assert.equal(f.bg, '#08121a');
    assert(!f.cls); assert.equal(f.gr, 'none'); assert.doesNotMatch(f.hash, /globe=1/); assert.match(f.hash, /city=paris/);
    const l = await o(APP + '#globe=1&league=1'); await ready(l, 'world'); await globeOn(l);
    assert(await l.isVisible('#leagueBar'), '리그 바'); assert(!(await l.evaluate(() => document.documentElement.scrollWidth > innerWidth)));
    const m = await o(APP, { size: [390, 844], touch: true }); await ready(m, 'world');
    const mb = await m.evaluate(() => { const b = document.getElementById('globeBtn'), r = b.getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, r: r.right, top: r.top, bottom: r.bottom, aria: b.getAttribute('aria-label') }; });
    assert(mb.h >= 44 && mb.w >= 44 && mb.l >= 0 && mb.r <= 390 && mb.top >= 0 && mb.bottom <= 844, JSON.stringify(mb));
    assert.match(mb.aria, /지구본/);
  });

  await check('지구본: 위선·경선 격자 켜고 끄기와 배경지도 전환', async o => {
    const p = await o(APP + '#globe=1', { size: [1280, 800] }); await ready(p, 'world'); await globeOn(p); await p.waitForTimeout(300);
    const gr = () => p.evaluate(() => ({ vis: __skyview.map.getLayoutProperty('graticule', 'visibility'), color: __skyview.map.getPaintProperty('graticule', 'line-color'), feats: __skyview.map.getSource('graticule').serialize().data.features.length }));
    let g = await gr(); assert.equal(g.vis, 'visible'); assert(g.feats >= 30, '격자 선 ' + g.feats); assert.equal(g.color, '#eaf6ff');
    await p.click('#settingsBtn'); assert(await p.isVisible('#graticuleBtn'));
    await p.click('#graticuleBtn'); await p.waitForTimeout(150);
    g = await gr(); assert.equal(g.vis, 'none'); assert.equal(await p.getAttribute('#graticuleBtn', 'aria-pressed'), 'false');
    await p.click('#graticuleBtn'); await p.waitForTimeout(150);
    g = await gr(); assert.equal(g.vis, 'visible'); assert.equal(await p.getAttribute('#graticuleBtn', 'aria-pressed'), 'true');
    await p.selectOption('#baseSelect', 'osm'); await p.waitForTimeout(250);
    g = await gr(); assert.equal(g.vis, 'visible', '배경지도 전환에도 격자 유지'); assert.equal(g.color, '#1d4d63', '밝은 지도에서는 어두운 격자');
    assert.equal(await p.evaluate(() => __skyview.map.getProjection().type), 'globe');
    await p.selectOption('#baseSelect', 'terrain'); await p.waitForTimeout(250);
    g = await gr(); assert.equal(g.vis, 'visible'); assert.equal(g.color, '#1d4d63', '라벨 없는 지형도도 밝은 지도');
    await p.selectOption('#baseSelect', 'sat'); await p.waitForTimeout(250);
    g = await gr(); assert.equal(g.color, '#eaf6ff');
  });

  await check('지구본: 멀리서 지역·나라 개수 배지, 누르면 부드럽게 확대', async o => {
    const p = await o(APP); await ready(p, 'world'); await p.waitForTimeout(300);
    await p.click('#globeBtn'); await globeOn(p); await p.waitForTimeout(500);
    const before = await p.evaluate(() => ({ c: __skyview.get().clusters, labels: __skyview.labels, texts: [...document.querySelectorAll('#clusters .cl:not([hidden])')].map(b => b.textContent), aria: [...document.querySelectorAll('#clusters .cl')].map(b => b.getAttribute('aria-label')), imgs: document.querySelectorAll('#clusters img').length, z: __skyview.map.getZoom(), center: __skyview.map.getCenter() }));
    assert(before.c >= 2, '배지 ' + before.c); assert.equal(before.imgs, 0, '사진 없음');
    assert(before.texts.some(t => /유럽|아시아|아프리카|북아메리카|남아메리카|오세아니아/.test(t) && /\d+곳/.test(t)), before.texts.join(','));
    assert(before.aria.every(a => /곳/.test(a)));
    assert.equal(before.labels, 0, '배지가 있을 때 도시 이름은 대신 숨김');
    const first = p.locator('#clusters .cl:not([hidden])').first(); assert(/\d+곳/.test(await first.textContent()));
    await first.click(); await p.waitForFunction(() => !__skyview.map.isMoving() && __skyview.map.getZoom() > 3.3, null, { timeout: 12000 }); await p.waitForTimeout(400);
    const after = await p.evaluate(() => ({ z: __skyview.map.getZoom(), c: __skyview.get().clusters, labels: __skyview.labels, center: __skyview.map.getCenter() }));
    assert(after.z > before.z + 1.5, 'flyTo 확대 ' + before.z + '→' + after.z);
    assert.equal(after.c, 0, '확대하면 배지가 사라지고'); assert(after.labels > 0, '도시 이름');
    assert(Math.abs(after.center.lng - before.center.lng) > 0.5 || Math.abs(after.center.lat - before.center.lat) > 0.5, '그 지역으로 이동');
    await p.evaluate(() => __skyview.map.jumpTo({ center: [-10, 52], zoom: 3.1 })); await p.waitForFunction(() => !__skyview.map.isMoving(), null, { timeout: 8000 }); await p.waitForTimeout(300);
    const mid = await p.evaluate(() => ({ c: __skyview.get().clusters, texts: [...document.querySelectorAll('#clusters .cl:not([hidden])')].map(b => b.textContent), kinds: [...document.querySelectorAll('#clusters .cl:not([hidden])')].map(b => b.className) }));
    assert(mid.c > 0, '중간 확대 배지'); assert(mid.kinds.some(k => /cl-country|cl-region/.test(k)), mid.kinds.join(','));
  });

  await check('지구본: 이름 숨기기 중에는 배지·지도에 정답 단서가 없다', async o => {
    const p = await o(APP + '#city=paris'); await ready(p, 'world'); await p.waitForTimeout(200);
    await p.click('#globeBtn'); await globeOn(p);
    await p.click('#hideBtn'); await p.waitForTimeout(200);
    await p.click('#homeBtn'); await p.waitForFunction(() => !__skyview.map.isMoving(), null, { timeout: 10000 }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const box = document.getElementById('clusters'), btns = [...box.querySelectorAll('.cl')];
      const d = document.documentElement.cloneNode(true); d.querySelectorAll('#help,script,style,head').forEach(x => x.remove());
      return { n: btns.length, texts: btns.map(b => b.textContent), aria: btns.map(b => b.getAttribute('aria-label')), cls: btns.map(b => b.className), imgs: box.querySelectorAll('img').length,
        clusterHtml: box.innerHTML, labels: __skyview.labels, html: d.outerHTML + decodeURIComponent(location.href), hash: decodeURIComponent(location.hash), q: __skyview.get().q, globe: __skyview.get().globe };
    });
    assert(r.q && r.globe); assert.match(r.hash, /globe=1/); assert(r.n >= 1, '배지');
    assert(r.texts.every(t => /^\d+곳$/.test(t)), '개수만: ' + r.texts.join(','));
    assert(r.aria.every(a => /^도시 \d+곳 묶음 — 눌러서 확대$/.test(a)), r.aria.join(','));
    assert(r.cls.every(c => /cl-neutral/.test(c)), '중립 배지');
    assert.equal(r.imgs, 0); assert.equal(r.labels, 0);
    for (const w of ['파리', 'Paris', '프랑스', '서울', '도쿄', '일본', '유럽', '아시아', '아프리카', '대한민국']) assert(!r.html.includes(w), '숨김 중 노출: ' + w);
    assert(!/KR|JP|US|FR|CN/.test(r.clusterHtml), '배지에 국가 코드 없음: ' + r.clusterHtml);
    await p.locator('#clusters .cl').first().click(); await p.waitForFunction(() => !__skyview.map.isMoving(), null, { timeout: 10000 }); await p.waitForTimeout(400);
    assert(!(await p.evaluate(() => document.getElementById('clusters').innerHTML + document.getElementById('cardName').textContent + document.getElementById('cardCountry').textContent)).includes('파리'));
    assert.equal(await name(p), '🌍 세계 지도', '도시 없이 숨김 상태 유지');
  });

  /* 안내 문구(#toast)는 가려져 있어도 문서에 남으면 정답 단서가 된다. 글자까지 비었는지 본다 */
  await check('지구본: 지역 배지 안내 문구는 저절로 닫힐 때도, 이름 숨기기로 들어갈 때도 글자까지 지운다', async o => {
    const toast = p => p.evaluate(() => { const t = document.getElementById('toast'); return { text: t.textContent, hidden: t.hidden }; });
    const p = await o(APP, { still: true }); await ready(p, 'world');
    const badge = async () => { await p.locator('#clusters .cl:not([hidden])').first().click(); assert.match((await toast(p)).text, /(유럽|아시아|아프리카|아메리카|오세아니아).* 도시 \d+곳 쪽으로 확대/); };
    await p.click('#globeBtn'); await globeOn(p); await badge();
    await p.waitForFunction(() => document.getElementById('toast').hidden, null, { timeout: 10000 });
    assert.equal((await toast(p)).text, '', '시간이 지나 닫힌 뒤');
    await p.click('#homeBtn'); await badge(); await p.click('#hideBtn');
    assert.deepEqual(await toast(p), { text: '', hidden: true }, '이름 숨기기 단추로 들어간 직후');
    /* 문제를 풀다 끝낸 뒤 배지를 누르고 뒤로 가면 단추 없이도 숨기기로 들어간다 */
    await p.click('#nextBtn'); await p.click('#homeBtn'); await p.click('#hideBtn'); await badge(); await p.goBack();
    await p.waitForFunction(() => __skyview.get().q, null, { timeout: 5000 });
    assert.deepEqual(await toast(p), { text: '', hidden: true }, '뒤로 가기로 들어간 직후');
  });

  await check('지구본: 측정 중 뒤로 가기로 지구본 주소에 돌아와도 측정과 지구본이 함께 켜지지 않는다', async o => {
    for (const btn of ['#measureLineBtn', '#measurePolyBtn']) {
      const p = await o(APP + '#city=paris', { still: true }); await ready(p, 'world');
      await p.click('#globeBtn'); await globeOn(p); assert.match(await hash(p), /city=paris.*globe=1/);
      await p.click('#nextBtn'); await p.waitForFunction(() => document.getElementById('cardName').textContent !== '파리', null, { timeout: 5000 });
      await p.click('#toolsBtn'); await p.click('#tab-measure'); await p.click(btn); await globeOff(p);
      await p.goBack(); await p.waitForFunction(() => document.getElementById('cardName').textContent === '파리', null, { timeout: 5000 }); await p.waitForTimeout(300);
      const s = await p.evaluate(() => ({ measuring: document.body.classList.contains('measuring') && !document.getElementById('measureBar').hidden, globe: __skyview.get().globe, cls: document.body.classList.contains('globe-on'), proj: __skyview.map.getProjection().type, pressed: document.getElementById('globeBtn').getAttribute('aria-pressed') }));
      assert.deepEqual(s, { measuring: true, globe: false, cls: false, proj: 'mercator', pressed: 'false' }, btn); assert.doesNotMatch(await hash(p), /globe=1/);
      await p.click('#measureStop'); await p.click('#globeBtn'); await globeOn(p);   /* 측정을 끝내면 지구본을 다시 쓸 수 있다 */
    }
  });

  await check('지구본: 거리·면적 측정과 2014년 위성 비교·두 도시 탐구를 시작하면 평면으로 돌아간다', async o => {
    const p = await o(APP); await ready(p, 'world'); await p.waitForTimeout(250);
    await p.click('#globeBtn'); await globeOn(p); assert.equal(await p.evaluate(() => __skyview.get().globe), true);
    await p.click('#toolsBtn'); await p.click('#tab-measure'); await p.click('#measureLineBtn'); await globeOff(p); await p.waitForTimeout(250);
    const s = await p.evaluate(() => ({ globe: __skyview.get().globe, cls: document.body.classList.contains('globe-on'), measuring: document.body.classList.contains('measuring'), bar: !document.getElementById('measureBar').hidden, hash: decodeURIComponent(location.hash), sky: __skyview.map.getSky()['sky-color'], bg: __skyview.map.getPaintProperty('bg', 'background-color') }));
    assert.equal(s.globe, false); assert(!s.cls); assert(s.measuring && s.bar, '측정 시작'); assert.doesNotMatch(s.hash, /globe=1/); assert.equal(s.sky, '#6ea8dd'); assert.equal(s.bg, '#08121a');
    assert.equal(await p.getAttribute('#globeBtn', 'aria-pressed'), 'false');
    await p.click('#globeBtn'); await p.waitForTimeout(150);
    assert.equal(await p.evaluate(() => __skyview.map.getProjection().type), 'mercator'); assert.match(await p.textContent('#toast'), /측정 중에는 평면/);
    await p.click('#measureStop');
    const q = await o(APP + '#city=singapore'); await ready(q, 'world'); await q.waitForTimeout(300);
    await q.click('#globeBtn'); await globeOn(q);
    await q.click('.wb-open'); await globeOff(q); await q.waitForTimeout(400);
    const w = await q.evaluate(() => ({ globe: __skyview.get().globe, wb: !document.getElementById('wbPanel').hidden, hash: decodeURIComponent(location.hash), cls: document.body.classList.contains('globe-on') }));
    assert.equal(w.globe, false); assert(w.wb, '비교창 열림'); assert.doesNotMatch(w.hash, /globe=1/); assert.match(w.hash, /wb=0/); assert(!w.cls);
    await q.click('#globeBtn'); await q.waitForTimeout(150);
    assert.equal(await q.evaluate(() => __skyview.map.getProjection().type), 'mercator'); assert.match(await q.textContent('#toast'), /위성 비교 중에는 평면/);
    await q.click('#wbClose'); await globeOff(q);
    const wbUrl = await o(APP + '#city=singapore&wb=0&globe=1'); await ready(wbUrl, 'world'); await wbUrl.waitForTimeout(300);
    assert.equal(await wbUrl.evaluate(() => __skyview.map.getProjection().type), 'mercator'); assert.equal(await wbUrl.evaluate(() => __skyview.get().globe), false);
    const c = await o(APP + '#globe=1'); await ready(c, 'world'); await globeOn(c);
    await c.click('#settingsBtn'); await Promise.all([c.waitForURL(/compare\.html/, { timeout: 15000 }), c.click('#settings a[href="compare.html"]')]);
    assert.match(c.url(), /compare\.html/);
    await c.goBack(); await ready(c, 'world'); await globeOff(c);
    assert.equal(await c.evaluate(() => __skyview.get().globe), false); assert.doesNotMatch(await hash(c), /globe=1/);
  });

  /* 화면에 그려진 지구본을 앱의 계산과 따로 잰다: 가운데 경선을 따라 보이는 점이 위아래로 어디까지 가는지 */
  const disc = p => p.evaluate(() => {
    const m = __skyview.map, cv = m.getCanvas(), c = m.getCenter(), o = m.project(c); let r = 0;
    for (let a = 0; a < 90; a += 0.1) { let lat = c.lat - Math.sign(c.lat || 1) * a; const at = new maplibregl.LngLat(c.lng, lat); if (m.transform.isLocationOccluded(at)) break; r = Math.abs(m.project(at).y - o.y); }
    return { r, x: o.x, y: o.y, share: 2 * r / Math.min(cv.clientWidth, cv.clientHeight) };
  });
  const cam = p => p.evaluate(() => { const m = __skyview.map, c = m.getCenter(); return [c.lng, c.lat, m.getZoom(), m.getPitch(), m.getBearing()]; });
  const near = (a, b, msg) => a.forEach((v, i) => assert(Math.abs(v - b[i]) < 0.001, `${msg}: ${a} ≠ ${b}`));
  const settle = async p => { await p.waitForFunction(() => !__skyview.map.isMoving(), null, { timeout: 12000 }); await p.waitForTimeout(200); };

  const badges = p => p.locator('#clusters .cl:not([hidden])');
  const enter = async (p, w, u) => {
    await p.click('#globeBtn'); await globeOn(p); await settle(p);
    const d = await disc(p); assert(d.share >= 0.6 && d.share <= 0.75, `${u} 화면 비중 ${d.share.toFixed(2)}`);
    assert.match(await p.textContent('#toast'), /지구본으로 바꿨어요/); await shot(p, `globe-${w}-${u.replace(/\W/g, '')}`);
  };
  /* 여러 중심·축척으로 돌려 보며 배지끼리, 배지와 조작부가 겹치는 곳을 모은다 */
  const sweep = (p, views) => p.evaluate(views => {
    const rect = e => { const r = e && e.getBoundingClientRect(); return r && r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
    const hit = (a, b) => a.l < b.r - 0.5 && a.r > b.l + 0.5 && a.t < b.b - 0.5 && a.b > b.t + 0.5, bad = [], far = []; let seen = 0;
    for (const v of views) {
      __skyview.map.jumpTo(v); const at = JSON.stringify(v) + ' ';
      const list = [...document.querySelectorAll('#clusters .cl:not([hidden])')].map(b => ({ s: b.innerText.replace(/\s+/g, ' ').trim(), aria: b.getAttribute('aria-label'), ...rect(b) })); seen += list.length;
      const tab = rect(document.querySelector('happygeo-menu').shadowRoot.querySelector('.open')); if (tab && innerWidth < 760) tab.r += 16;   /* 탭의 보이지 않는 터치 여백 */
      const ui = { tab, card: rect(document.getElementById('cityCard')), btns: rect(document.getElementById('mapBtns')), dock: rect(document.getElementById('topDock')), head: rect(document.getElementById('head')) }, stage = rect(document.getElementById('stage'));
      list.forEach((a, i) => { list.slice(i + 1).forEach(b => { if (hit(a, b)) bad.push(at + a.s + '×' + b.s); });
        for (const k in ui) if (ui[k] && hit(a, ui[k])) bad.push(at + a.s + '×' + k);
        if (a.l < stage.l || a.r > stage.r) bad.push(at + a.s + ' 화면 밖'); });
      if (v.zoom === 0) far.push(...list.map(b => [b.s, b.aria]));
    }
    return { seen, bad: bad.slice(0, 6), n: bad.length, far };
  }, views);
  const noOverlap = async (p, w) => {
    const big = ['유럽', '아프리카', '아시아'], first = (await badges(p).allTextContents()).join(); for (const n of big) assert(first.includes(n), `처음 지구본에 ${n} / ${first}`);
    const views = [{}]; for (const zoom of [0, 0.6, 1.2, 1.9, 2.6]) for (let lng = -180; lng < 180; lng += 30) for (const lat of [18, -20]) views.push({ center: [lng, lat], zoom });
    const r = await sweep(p, views); assert(r.seen > 100, '배지 ' + r.seen); assert.deepEqual(r.bad, [], '겹침 ' + r.n + '건');
    for (const [t, aria] of r.far) { assert.match(t, /^\S+ ?\d+$/, '멀리서는 짧은 표시: ' + t); assert.match(aria, /\d+곳/); }
    await p.evaluate(() => __skyview.map.jumpTo({ center: [22, 18], zoom: 0 })); await p.waitForTimeout(300);
    const far = (await sweep(p, [{ center: [22, 18], zoom: 0 }])).far.map(b => b[0]); for (const n of big) assert(far.some(t => t.startsWith(n)), n + ' / ' + far); await shot(p, `globe-far-${w}`);
  };
  const dragBadge = async (p, touch) => {
    const b = await badges(p).first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, before = await cam(p);
    assert(await p.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('#clusters .cl'), [x, y]), '배지 위에서 시작');
    if (touch) {
      const c = await p.context().newCDPSession(p), send = (type, dx) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y }] });
      await send('touchStart', 0); for (let i = 1; i <= 8; i++) { await send('touchMove', -10 * i); await p.waitForTimeout(30); } await p.waitForTimeout(150); await send('touchEnd');
    } else { await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(x - 10 * i, y); await p.waitForTimeout(30); } await p.waitForTimeout(150); await p.mouse.up(); }
    await p.waitForTimeout(500); await settle(p); const after = await cam(p);
    assert(Math.abs(after[0] - before[0]) > 8, `${touch ? '터치' : '마우스'} 끌기로 회전 ${before[0]} → ${after[0]}`);
    assert((await disc(p)).share < 0.8, '끌기가 배지 확대로 이어지지 않음');
  };
  /* 배지를 눌러 들어간 곳은 평면으로 바꿔도 그대로 본다 */
  const intoBadge = async (p, touch) => {
    const tap = badges(p).first(); if (touch) await tap.tap(); else await tap.click();
    await p.waitForFunction(() => __skyview.map.getZoom() > 3.4, null, { timeout: 12000 }); await settle(p);
    assert.equal(await name(p), '🌍 세계 지도', '배지를 눌러도 아래 도시가 골라지지 않는다');
    const there = await cam(p); await p.click('#globeBtn'); await globeOff(p); await settle(p); near(await cam(p), there, '확대한 곳 유지');
  };

  /* 평면 ↔ 지구본 전환은 그리는 비용이 커서 화면 크기마다 한 페이지에서 이어서 본다. 1920·390은 움직임이 있는 채로, 나머지는 '움직임 줄이기'(still)로 연다 */
  for (const [w, h] of [[1280, 720], [1920, 1080], [390, 844], [844, 390]]) await check(`지구본 ${w}×${h}: 들어가면 화면의 60~75%를 채우고, 배지가 겹치지 않고, 평면으로 돌아오면 보던 중심·축척 그대로`, async o => {
    const touch = w <= 900, p = await o(APP, { size: [w, h], touch, still: w === 1280 || w === 844 }); await ready(p, 'world'); await settle(p);
    let flat = await cam(p); await enter(p, w, 'mode=world'); const whole = await cam(p);
    await noOverlap(p, w);
    if (w === 1280 || w === 390) { await p.evaluate(([lng, lat, zoom]) => __skyview.map.jumpTo({ center: [lng, lat], zoom }), whole); await settle(p); await dragBadge(p, touch); }
    await p.evaluate(() => __skyview.map.jumpTo({ center: [-60, -10] })); await settle(p);   /* 돌려 보다가 */
    await p.click('#globeBtn'); await globeOff(p); await settle(p); near(await cam(p), flat, '평면 복귀');
    assert.match(await p.textContent('#toast'), /평면 지도로 돌아왔어요/);
    if (w === 390) { await p.click('#globeBtn'); await globeOn(p); await settle(p); await intoBadge(p, touch); }
    if (w !== 1280) return;
    /* 입체 지형에서: 단추로 돌아오면 지형도 되살아난다 */
    await p.evaluate(() => { location.hash = 'city=paris&view=3d'; }); await ready(p, 'world'); await p.waitForTimeout(300); await settle(p);
    flat = await cam(p); await enter(p, w, 'city=paris&view=3d'); await p.evaluate(() => __skyview.map.jumpTo({ center: [-60, -10] })); await settle(p);
    await p.click('#globeBtn'); await globeOff(p); await settle(p); near(await cam(p), flat, '3D 평면 복귀');
    assert(await p.evaluate(() => !!__skyview.map.getTerrain()), '입체 지형도 되살아난다');
    /* 한국 지도에서: 측정을 시작해 돌아와도 보던 중심·축척 */
    await p.evaluate(() => { location.hash = 'r=12760'; }); await ready(p, 'korea'); await bounds(p); await p.waitForTimeout(300); await settle(p);
    flat = await cam(p); await enter(p, w, 'r=12760'); await p.evaluate(() => __skyview.map.jumpTo({ center: [-60, -10] })); await settle(p);
    await p.click('#toolsBtn'); await p.click('#tab-measure'); await p.click('#measureLineBtn'); await globeOff(p); await settle(p); near(await cam(p), flat, '측정 시작 뒤에도 보던 중심·축척');
  });

  await check('지구본: 주소로 열거나 [전체]를 눌러도 같은 크기이고, 다른 곳으로 들어간 뒤 평면으로 바꾸면 그곳에 머문다', async o => {
    const p = await o(APP + '#mode=world&globe=1', { size: [1280, 720], still: true }); await ready(p, 'world'); await globeOn(p); await settle(p);
    let s = (await disc(p)).share; assert(s >= 0.6 && s <= 0.75, '주소로 열기 ' + s);
    await p.evaluate(() => __skyview.map.jumpTo({ zoom: 0 })); await p.click('#homeBtn'); await settle(p);
    s = (await disc(p)).share; assert(s >= 0.6 && s <= 0.75, '전체 ' + s);
    await intoBadge(p, false);
  });

  await check('지구본: 테두리에 걸친 점·이름·핀은 숨기고 평면에서는 모두 되살린다', async o => {
    const p = await o(APP + '#pin=37.5665,126.978,4&memo=' + encodeURIComponent('서울'), { size: [1280, 720], still: true }); await ready(p, 'world'); await p.click('#globeBtn'); await globeOn(p); await settle(p);
    const dots = () => p.evaluate(() => { const m = __skyview.map; return DATA.items.map(c => { const q = m.project([c.lng, c.lat]); return { id: c.id, x: q.x, y: q.y, off: !!m.getFeatureState({ source: 'cities', id: c.id }).edge, behind: m.transform.isLocationOccluded(new maplibregl.LngLat(c.lng, c.lat)) }; }); });
    let cut = 0;
    for (const [lng, lat] of [[0, 10], [100, 20], [-90, 0], [10, 60]]) {
      await p.evaluate(at => __skyview.map.jumpTo({ center: at }), [lng, lat]); await p.waitForTimeout(120);
      const d = await disc(p);
      for (const c of await dots()) {
        const inside = d.r - Math.hypot(c.x - d.x, c.y - d.y);
        if (c.behind || inside < 6) { assert(c.off, `${c.id} 테두리까지 ${inside.toFixed(1)}px인데 보임`); if (!c.behind) cut++; }
        else if (inside > 11) assert(!c.off, `${c.id} 테두리까지 ${inside.toFixed(1)}px인데 숨김`);
      }
    }
    assert(cut > 5, '테두리에 걸친 점 표본 ' + cut);
    assert.equal(await p.evaluate(() => JSON.stringify(__skyview.map.getPaintProperty('city-r1', 'circle-opacity')).includes('edge')), true, '숨김 상태가 점 그리기에 쓰인다');
    /* 뒤편 핀은 비치지 않고, 앞으로 돌리면 다시 보인다 */
    const pin = () => p.evaluate(() => getComputedStyle(document.getElementById('pinMarker')).visibility);
    await p.evaluate(() => __skyview.map.jumpTo({ center: [-53, -37] })); await p.waitForTimeout(150); assert.equal(await pin(), 'hidden', '뒤편 핀');
    await p.evaluate(() => __skyview.map.jumpTo({ center: [127, 37] })); await p.waitForTimeout(150); assert.equal(await pin(), 'visible', '앞면 핀');
    /* 도시 이름은 배지가 사라지는 축척에서 확인한다 */
    let names = 0;
    for (const [lng, lat] of [[-10, 0], [60, 10]]) {
      await p.evaluate(at => __skyview.map.jumpTo({ center: at, zoom: 3.42 }), [lng, lat]); await p.waitForTimeout(250);
      const d = await disc(p), box = await p.evaluate(() => { const s = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('#labels button:not([hidden])')].map(b => { const c = DATA.items.find(x => x.id === b.dataset.id), q = __skyview.map.project([c.lng, c.lat]); return [b.textContent, q.x, q.y]; }); });
      for (const [t, x, y] of box) { names++; assert(d.r - Math.hypot(x - d.x, y - d.y) > 12, t + ' 이름이 테두리에 걸침'); }
    }
    assert(names > 10, '이름 표본 ' + names);
    await p.click('#globeBtn'); await globeOff(p); await settle(p); assert.equal((await dots()).filter(c => c.off).length, 0, '평면에서는 숨긴 점 0');
    assert.equal(await pin(), 'visible');
  });

  for (const [w, h] of [[390, 844], [1280, 800], [1920, 1080]]) await check(`지구본 ${w}×${h}: 가로 넘침 0, 콘솔·페이지 오류 0`, async o => {
    const p = await o(APP, { size: [w, h], touch: w <= 900 }); await ready(p, 'world'); await p.waitForTimeout(250);
    await p.click('#globeBtn'); await globeOn(p); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ over: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth, proj: __skyview.map.getProjection().type, clusters: __skyview.get().clusters }));
    assert.equal(r.over, 0); assert.equal(r.proj, 'globe');
    await p.click('#settingsBtn'); await p.click('#graticuleBtn'); await p.click('#settingsBtn'); await p.waitForTimeout(200);
    assert.equal(await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth), 0);
  });

  for (const [w, h] of [[390, 844], [320, 568], [360, 740], [844, 390], [820, 1180], [1180, 820]]) await check(`${w}×${h}: 가로 넘침 0, 단추 44px·화면 안`, async o => {
    for (const u of ['#city=paris', '#r=12760', '#q=w', '#rg=honam&st=pop']) {
      const p = await o(APP + u, { size: [w, h], touch: true }); await ready(p); if (/r=|rg=/.test(u)) await bounds(p); await p.waitForTimeout(300);
      const audit = async where => {
        await p.waitForTimeout(150);   /* 카드 높이에 맞춰 단추가 옮겨질 시간 */
        const r = await p.evaluate(() => {
          const W = innerWidth, H = innerHeight, bad = [];
          for (const b of document.querySelectorAll('#head button,#head input,#topbar button,#topbar select,#mapBtns button,#cityCard .nav>*,#reveal button,#fold')) {
            const r = b.getBoundingClientRect(); if (!r.width || getComputedStyle(b).visibility === 'hidden') continue;
            if (r.left < -0.5 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > H + 0.5 || r.height < 43.5) bad.push((b.id || b.textContent) + JSON.stringify([r.left, r.top, r.right, r.bottom].map(Math.round)));
            else { const t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (!b.contains(t) && !document.body.matches('.list-open,.filters-open')) bad.push((b.id || b.textContent) + ' 가려짐:' + (t?.id || t?.className)); }
          }
          /* 왼쪽 '다른 자료' 탭이 조작부·카드·목록을 덮지 않는지 */
          const tab = document.querySelector('happygeo-menu')?.shadowRoot.querySelector('.open')?.getBoundingClientRect();
          if (!tab) bad.push('다른 자료 탭 없음');
          else if (tab.width) {
            if (tab.left < 0 || tab.right > W || tab.top < 0 || tab.bottom > H) bad.push('다른 자료 탭 화면 밖');
            for (const q of ['#head', '#topbar', '#cityCard', '#mapBtns', '#listHead', '#list', '#filters']) { const r = document.querySelector(q).getBoundingClientRect(); if (r.width && tab.left < r.right - 1 && tab.right > r.left + 1 && tab.top < r.bottom - 1 && tab.bottom > r.top + 1) bad.push('다른 자료 탭이 덮음:' + q); }
          }
          return { over: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - W, bad };
        });
        assert(r.over <= 0, `${u} ${where} 가로 넘침 ${r.over}px`); assert.deepEqual(r.bad, [], `${u} ${where}`);
      };
      await audit('처음'); await shot(p, `m${w}-${u.replace(/\W/g, '')}`);
      if (await p.locator('#fold').isVisible()) { await p.click('#fold'); await audit('펼침'); }
      if (!u.includes('q=')) { await p.click('#filterBtn'); await audit('필터'); await p.click('#filterBtn'); await p.click('#listBtn'); await audit('목록'); await p.click('#listClose'); await p.click('#hideBtn'); await audit('숨김'); if (u !== '#rg=honam&st=pop') { await p.click('#revealNext'); await p.click('#revealNext'); await p.waitForTimeout(1100); await audit('설명 공개');
          const v = await p.evaluate(at => { const q = __skyview.map.project(at), c = document.querySelector('#cityCard').getBoundingClientRect(), n = document.querySelector(document.querySelector('#cardNote').textContent ? '#cardNote' : '#cardFacts').getBoundingClientRect(), b = document.querySelector('#cardBody').getBoundingClientRect();
            return { dot: q.x > 0 && q.x < innerWidth && q.y > 0 && !(q.y > c.top && q.x < c.right), read: Math.min(n.bottom, b.bottom) - n.top }; }, u.includes('paris') ? [2.351377, 48.857548] : [127.030301, 35.019258]);
          assert(v.dot, u + ' 고른 지점이 카드에 가려짐'); assert(v.read >= 19, u + ' 설명이 보이는 높이 ' + v.read); if (u === '#city=paris') await shot(p, `m${w}-hide2`); } }
    }
  });
  await check('기존 두 주소는 그대로 열린다', async o => {
    for (const [u, n] of [['world-city-skyview/#city=paris', '파리'], ['world-city-skyview/index.html', '🌍 세계 지도'], ['korea-city-skyview/#r=12760', '화순군'], ['korea-city-skyview/#rg=honam&st=aged', '호남권(제주 포함)']]) {
      const p = await o(u); await p.waitForFunction(() => window.__mapState?.ready, null, { timeout: 30000 }); await p.waitForTimeout(300);
      assert.equal(await name(p), n); assert.equal(await p.evaluate(() => location.pathname.includes('/skyview/')), false);
    }
  });
  await browser.close(); server.close();
  console.log(`브라우저 시험 ${PART}/${PARTS}: 전체 ${order}개 중 통과 ${passed}, 실패 ${failed}`); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
