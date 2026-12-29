/* 실제 브라우저 실측. 실행: node climate-sound-trip/tests/browser.cjs  (Playwright 필요, 저장소 루트를 임시 서버로 연다) */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), TYPE = { html: 'text/html', css: 'text/css', mjs: 'text/javascript', js: 'text/javascript', json: 'application/json', woff2: 'font/woff2', jpg: 'image/jpeg', svg: 'image/svg+xml', png: 'image/png' };
const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])); if (!f.startsWith(ROOT)) return r.writeHead(403).end();
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const NAMES = ['마나우스', '세렝게티', '사하라', '산토리니', '스발바르', '화순', '런던', '울란바토르', '삿포로', '세종과학기지', '시드니', '키토'], IDS = ['manaus', 'serengeti', 'sahara', 'santorini', 'svalbard', 'hwasun', 'london', 'ulaanbaatar', 'sapporo', 'sejong', 'sydney', 'quito'];
const KEYS = [...'1234567890-='], CODES = ['Af', 'Aw', 'BWh', 'Cs', 'ET', 'Cwa', 'Cfb', 'BS', 'Dfb', 'EF', 'Cfa', 'H'], SINGLE = ['manaus', 'sahara', 'quito'];
let bad = 0, count = 0;
const ok = (who, name, pass, extra = '') => { count++; if (!pass) bad++; if (!pass || process.argv.includes('-v')) console.log(`${pass ? 'ok  ' : 'FAIL'} [${who}] ${name}${extra === '' ? '' : ' — ' + extra}`); };

async function open (browser, base, w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...opts }), p = await ctx.newPage(), errors = [], outside = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
  p.on('request', q => { if (!q.url().startsWith(base) && !/^(data|blob):/.test(q.url())) outside.push(q.url()); });
  await p.addInitScript(() => { const A = window.AudioContext; window.made = 0; window.AudioContext = class extends A { constructor (...a) { super(...a); window.made++; window.ctx = this; } createOscillator () { window.osc = (window.osc || 0) + 1; return super.createOscillator(); } }; });
  await p.goto(base + '/climate-sound-trip/'); await p.waitForFunction(() => document.getElementById('temp').textContent); await p.evaluate(() => document.fonts.ready);
  return { p, ctx, errors, outside };
}
const at = (p, m) => p.locator('#scrub').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, m);
const read = p => p.evaluate(() => { const t = id => document.getElementById(id).textContent, c = document.getElementById('back'), g = (window.probe ||= new OffscreenCanvas(8, 8).getContext('2d', { willReadFrequently: true })); g.drawImage(c, 0, 0, 8, 8); const px = [...g.getImageData(4, 0, 1, 3).data]; return { name: t('name'), clock: t('clock'), temp: t('temp'), hum: t('hum'), story: t('story'), diff: t('diff'), sky: px.join() }; });
const expected = (p, id, season, m) => p.evaluate(async ([id, season, m]) => { const M = await import('./core/model.mjs'), v = M.now(id, season, m); return { temp: M.degrees(v.temp) + '°C', hum: `습도 ${v.hum}%`, story: M.story(M.seasonOf(id, season), m), clock: M.clock(m) }; }, [id, season, m]);
/* 떠 있는 동물 말풍선을 기다려 내용과 자리를 잰다. 글자는 상자가 아니라 실제로 글이 있는 자리와 견준다 */
const measure = p => p.evaluate(() => {
  const e = document.getElementById('cue'), r = e.getBoundingClientRect(), texts = ['name', 'clock', 'temp', 'story', 'extra'], t = q => e.querySelector(q)?.textContent ?? '';
  const hits = [...texts, 'dock', 'panel', 'seasons', 'presentBar', 'top'].filter(id => { const x = document.getElementById(id), g = document.createRange(); g.selectNodeContents(x); const q = (texts.includes(id) ? g : x).getBoundingClientRect(); return x.checkVisibility() && q.width && r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom; });
  const hint = e.querySelector('p'), mid = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return { key: e.dataset.key, name: t('i') + ' ' + t('b'), chips: [...e.querySelectorAll('em')].map(x => x.textContent), hint: hint.checkVisibility() ? hint.textContent : '', hits: hits.join(), inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && [...e.querySelectorAll('b, em, p')].every(x => !x.checkVisibility() || x.getBoundingClientRect().right <= r.right + .5), tap: !!mid && e.contains(mid) };
});
const bubble = (p, ms = 4500) => p.waitForSelector('#cue:not([hidden])', { timeout: ms }).then(() => measure(p), () => null);
/* 옆으로 미는 지역 줄은 줄 자체만 잰다 */
const overflow = p => p.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('#top *, #hero > *, #dock *, #panel, #presentBar *')].filter(e => !(e.closest('#regions') && e.id !== 'regions' && document.getElementById('regions').scrollWidth > document.getElementById('regions').clientWidth)).filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => { const r = e.getBoundingClientRect(); return r.width ? Math.max(r.right - innerWidth, -r.left) : 0; }), document.getElementById('body').scrollWidth - document.getElementById('body').clientWidth));
/* 앱은 30ms 넘게 지난 뒤의 화면 갱신에서만 하늘을 그린다. 컴퓨터가 바쁠 때 옛 하늘을 읽지 않도록 갱신이 실제로 일어날 때까지 기다린다 */
const settle = async p => { await p.waitForTimeout(140); await p.evaluate(() => new Promise(done => { const from = performance.now(); let n = 0; const step = ts => (ts - from > 45 && ++n > 1 ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); })); };

async function main (browser, base, w, h) {
  const who = `${w}×${h}`, small = w < 900, { p, ctx, errors, outside } = await open(browser, base, w, h), check = (...a) => ok(who, ...a);
  /* 첫 화면 */
  const seen = await p.evaluate(() => ['scene', 'regions', 'scrub', 'sound', 'play', 'wild', 'often', 'panelBtn', 'presentBtn', 'note'].map(id => { const e = document.getElementById(id), r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [id, r.width > 0 && r.top >= 0 && r.bottom <= innerHeight + 3 && r.left >= 0 && r.right <= innerWidth && (id === 'scene' || e === hit || e.contains(hit))]; }));
  for (const [id, v] of seen) check(`첫 화면에 #${id} 보임·가려지지 않음`, v);
  check('첫 화면에서 하늘·풍경이 화면의 40% 이상', await p.evaluate(() => (innerHeight - document.getElementById('dock').offsetHeight) / innerHeight) >= .4);
  check('소리 켜기 전 AudioContext 0개', await p.evaluate(() => window.made) === 0); check('첫 화면 가로 넘침 0px', await overflow(p) <= 0, await overflow(p));
  check('교육용 예시값 각주', (await p.locator('#note').innerText()).includes('교육용 예시값')); check('화면에 AI 제작 표시 없음', !/AI|인공지능/.test(await p.evaluate(() => document.body.textContent)));

  /* 지역 고르기: 좁은 화면은 기후대 묶음과 옆으로 미는 줄, 넓은 화면은 열두 곳이 한 줄 */
  const chips = () => p.evaluate(() => [...document.querySelectorAll('#regions button')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return [b.dataset.id, r.left, r.right, r.height, b.scrollWidth > b.clientWidth + 1]; }));
  if (w >= 1180) { const c = await chips(); check('열두 곳이 한 줄에 모두 보이고 이름이 잘리지 않음', c.length === 12 && c.every(r => r[1] >= 0 && r[2] <= w && !r[4])); }
  else {
    await p.click('#groups [data-group="온대"]'); check('온대 묶음은 4곳', (await chips()).map(c => c[0]).join() === 'santorini,london,sydney,hwasun'); await p.click('#groups [data-group="고산"]'); check('고산 묶음은 1곳', (await chips()).map(c => c[0]).join() === 'quito');
    await p.keyboard.press('='); check('묶음 안의 지역이면 묶음 유지', (await chips()).length === 1); await p.keyboard.press('5'); check('묶음 밖의 지역을 고르면 전체로 돌아감', (await chips()).length === 12);
    await p.waitForFunction(() => { const r = document.querySelector('#regions [aria-pressed="true"]').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }, null, { timeout: 3000 }).then(() => check('고른 지역이 보이는 자리로 밀려 옴', true), () => check('고른 지역이 보이는 자리로 밀려 옴', false));
    check('지역·묶음 단추 높이 40px 이상', await p.evaluate(() => [...document.querySelectorAll('#regions button, #groups button')].every(b => b.offsetHeight >= 40)));
  }

  /* 동물 말풍선: 소리를 켜지 않은 상태에서도 뜬다 */
  const cue = ms => bubble(p, ms);
  for (const [k, m, want] of [['6', 780, '🦗 여름 매미'], ['4', 780, /갈매기|칼새|지중해 매미/], ['9', 1320, '🦗 풀벌레']]) { await p.keyboard.press(k); await at(p, m); const c = await cue(); check(`말풍선 ${want}`, !!c && (want.test ? want.test(c.name) : c.name === want) && c.inside && c.chips.join() === '이 지역 실제 서식', JSON.stringify(c)); check('말풍선이 글자·조작부·알맹이를 가리지 않음', !!c && !c.hits, c?.hits); }
  await p.click('#often'); check('빈도: 보통 → 조용함', await p.locator('#often').innerText() === '조용함'); await p.click('#often'); check('빈도: 조용함 → 보통', await p.locator('#often').innerText() === '보통');
  await p.click('#wild'); check('동물 소리 끄기', await p.locator('#wild').getAttribute('aria-pressed') === 'false' && await p.locator('#often').isDisabled() && !await p.locator('#cue').isVisible()); check('끄면 말풍선이 뜨지 않음', await cue(2800) === null);
  await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press('a'); check('A로 다시 켜기', await p.locator('#wild').getAttribute('aria-pressed') === 'true');

  /* 자판과 스크러버 */
  await p.keyboard.press('1'); await p.keyboard.press('s'); check('계절이 없는 지역에서 S는 이유를 알림', (await p.locator('#toast').innerText()).includes('마나우스'));

  await at(p, 23 * 60); await p.keyboard.press('ArrowRight'); check('→ 1시간, 자정을 넘어감', (await read(p)).clock === '00:00'); await p.keyboard.press('ArrowLeft'); check('← 1시간', (await read(p)).clock === '23:00');
  await p.focus('#scrub'); await p.keyboard.press('ArrowLeft'); check('막대에 초점이 있어도 1시간씩', (await read(p)).clock === '22:00');
  const box = await p.locator('#scrub').boundingBox(); await p.mouse.move(box.x + box.width * .2, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(box.x + box.width * .5, box.y + box.height / 2, { steps: 5 }); await p.mouse.up();
  check('막대를 끌어 한낮으로 이동', /^1[12]:/.test((await read(p)).clock), (await read(p)).clock);
  await at(p, 0); await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press('Space'); const t0 = Date.now(); await p.waitForTimeout(2500); const gone = await p.evaluate(() => +document.getElementById('scrub').value), want = (Date.now() - t0) * 1440 / 60000; await p.keyboard.press('Space');
  check('Space 자동 재생: 60초에 하루 속도', Math.abs(gone - want) < 14, `${gone}분 / 기대 ${want.toFixed(0)}분`); const stop = (await read(p)).clock; await p.waitForTimeout(250); check('Space로 멈춤', (await read(p)).clock === stop);

  /* 화순 비교 */
  if (small) { await p.click('#panelBtn'); } await p.click('#tab-data'); await p.keyboard.press('3'); await at(p, 840); await p.click('[data-do="compare"]');
  let tr = await p.locator('#versus tbody tr').first().innerText(); check('화순과 지금 비교: 기온 차·습도 차', /\+6°C/.test(tr) && /−53%p/.test(tr), tr.replace(/\s+/g, ' ')); check('비교 문구가 큰 화면에도 나옴', (await read(p)).diff === '화순(여름)보다 +6°C, 습도 −53%p', (await read(p)).diff);
  await p.click('[data-ref="winter"]'); tr = await p.locator('#versus tbody tr').first().innerText(); check('화순 겨울과 비교', /\+32°C/.test(tr), tr.replace(/\s+/g, ' ')); check('비교선 2개(기온·습도)', await p.locator('.chart .ref').count() === 2);
  await p.keyboard.press('6'); check('화순에서는 열한 곳을 나란히 비교', await p.locator('#versus tbody tr').count() === 12); check('비교 중 가로 넘침 0px', await overflow(p) <= 0, await overflow(p));
  await p.click('[data-do="compare"]'); check('비교 끄기', await p.locator('#versus').count() === 0 && (await read(p)).diff === '');
  await p.keyboard.press('3'); check('일교차 배지·막대', (await p.locator('#range').textContent()) === '일교차 21°C' && (await p.locator('#ranges').innerText()).includes('21°C'));
  const cur = () => p.locator('.chart .cursor').getAttribute('d'); await at(p, 300); const c1 = await cur(); await at(p, 900); check('그래프 커서가 시각을 따라감', c1 !== await cur());
  const svg = await p.locator('.chart svg').boundingBox(); await p.mouse.click(svg.x + svg.width * .5, svg.y + 40); check('그래프를 눌러 시각 고르기', /^1[01]:/.test((await read(p)).clock), (await read(p)).clock);

  /* 퀴즈: 다 맞히기, 다 틀리기 */
  await p.click('#tab-quiz');
  for (const right of [true, false]) {
    for (let q = 0; q < 3; q++) {
      const n = await p.evaluate(async right => { const M = await import('./core/model.mjs'), t = document.querySelector('.quiz .ask').textContent, opts = [...document.querySelectorAll('[data-pick]')].map(b => b.textContent.trim()); const on = Object.fromEntries(M.ORDER.map(id => [id, M.seasonIds(id)[0]])); return { t, opts }; }, right);
      const m = /현지 (\d+):(\d+)/.exec(n.t), answer = /기온이 가장 높은/.test(n.t) ? '사하라' : /일교차가 가장 큰/.test(n.t) ? '사하라' : '하루 안의 기온 차(일교차)'; if (m && q === 0) check('퀴즈 문항이 지금 시각을 씀', m[1] + ':' + m[2] === (await read(p)).clock);
      let k = n.opts.indexOf(answer); if (!right) k = (k + 1) % n.opts.length; await p.click(`[data-pick="${k}"]`);
      check(`퀴즈 ${q + 1}번 ${right ? '정답' : '오답'} 채점·해설`, (await p.locator('.verdict').innerText()) === (right ? '맞았습니다.' : '다시 볼까요?') && await p.locator('.options .right').count() === 1 && (await p.locator('[role="status"] p').nth(1).innerText()).length > 20); await p.click('[data-do="next"]');
    }
    check(`퀴즈 결과 ${right ? 3 : 0}점`, (await p.locator('#score').innerText()) === `3문항 중 ${right ? 3 : 0}문항을 맞혔습니다.`); await p.click('[data-do="again"]');
  }
  if (small) { await p.click('#panelClose'); check('알맹이 접기', !await p.locator('#panel').isVisible()); }

  /* 소리 */
  check('소리 켜기 전 오류 0건', errors.length === 0, errors.join(' | ')); await p.click('#sound'); await p.waitForFunction(() => window.ctx?.state === 'running');
  check('소리 켜기 후 재생 중', await p.evaluate(() => window.made) === 1); let quiet = [];
  for (const [k, m] of [['1', 930], ['2', 1020], ['3', 900], ['4', 600], ['5', 720], ['6', 960], ['7', 1020], ['8', 900], ['9', 900], ['0', 720], ['-', 940], ['=', 900]]) { await p.keyboard.press(k); await at(p, m); let top = 0; for (let i = 0; i < 9 && !top; i++) { await p.waitForTimeout(180); top = Math.max(top, +await p.locator('#meter').getAttribute('data-level')); } if (!top) quiet.push(k); }
  check('12곳 모두 소리 레벨 막대가 움직임', !quiet.length, quiet.join());
  /* 말풍선이 뜰 때 합성음도 실제로 만들어지고, 음소거하면 말풍선만 뜬다 */
  const osc = () => p.evaluate(() => window.osc || 0); await p.keyboard.press('1'); await at(p, 780); let o0 = await osc(); check('동물 소리 합성음이 말풍선과 함께 남', !!await cue() && await osc() > o0, `${o0} → ${await osc()}`);
  await p.keyboard.press('m'); await p.keyboard.press('6'); await at(p, 1320); o0 = await osc(); check('음소거 중에는 말풍선만 뜸', !!await cue() && await osc() === o0, `${o0} → ${await osc()}`); await p.keyboard.press('m'); await p.waitForTimeout(150); await p.keyboard.press('m'); await p.waitForTimeout(150); check('M 음소거', await p.locator('#sound').getAttribute('aria-label') === '음소거 풀기' && await p.locator('#meter').getAttribute('data-level') === '0'); await p.keyboard.press('m'); await p.locator('#volume').fill('30'); check('소리를 켠 뒤 가로 넘침 0px', await overflow(p) <= 0, await overflow(p));

  /* 발표 모드·블랙아웃 */
  await p.keyboard.press('1'); await at(p, 930); await p.click('#presentBtn'); await p.waitForTimeout(200);
  const vis = await p.evaluate(() => ['name', 'clock', 'temp', 'story', 'top', 'dock', 'panel', 'where', 'hum', 'seasons'].filter(id => document.getElementById(id).checkVisibility())); check('발표 모드: 이름·시각·기온·이야기만', vis.join() === 'name,clock,temp,story', vis.join()); check('발표 모드 가로 넘침 0px', await overflow(p) <= 0);
  const size = await p.evaluate(() => [parseFloat(getComputedStyle(document.getElementById('clock')).fontSize) / innerHeight, document.getElementById('story').getBoundingClientRect().bottom <= innerHeight - 60]); check('발표 모드 시각이 큼직하고 글이 화면 안', size[0] > .09 && size[1], size.join());
  for (const [k, m] of [['-', 660], ['5', 300], ['0', 60]]) { await p.keyboard.press(k); if (k === '5') await p.keyboard.press('s'); await at(p, m); const c = await cue(); check(`발표 모드 말풍선(${c?.name})이 화면 안에 있고 글자를 가리지 않음`, !!c && c.inside && !c.hits, JSON.stringify(c)); }
  await p.keyboard.press('b'); check('B 블랙아웃', await p.evaluate(() => { const r = document.getElementById('black').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight && getComputedStyle(document.getElementById('black')).backgroundColor === 'rgb(0, 0, 0)'; })); await p.keyboard.press('b'); check('B로 돌아오기', !await p.locator('#black').isVisible() && await p.evaluate(() => document.body.classList.contains('present')));
  await p.click('#presentEnd'); check('발표 마치기', await p.locator('#dock').isVisible());
  check('전체 과정 콘솔·페이지 오류 0건', errors.length === 0, errors.join(' | ')); check('바깥 서버 요청 0건', outside.length === 0, outside.join()); await ctx.close();
}

/* 지역마다: 계절과 시각에 따른 값, 세계지도, 현지 자료 */
async function places (browser, base, w, h, from, to) {
  const who = `${w}×${h}`, { p, ctx, errors, outside } = await open(browser, base, w, h), check = (...a) => ok(who, ...a);
  /* 지역 12곳 × 계절 × 시각 */
  const season = { manaus: ['all'], sahara: ['all'], quito: ['all'], serengeti: ['wet', 'dry'], santorini: ['summer', 'winter'], svalbard: ['summer', 'winter'], hwasun: ['summer', 'autumn', 'winter', 'spring'] }; for (const id of IDS) season[id] ||= ['summer', 'winter'];
  let worst = 0;
  for (let i = from; i < to; i++) {
    const id = IDS[i]; if (i % 2) await p.keyboard.press(KEYS[i]); else await p.click(`#regions [data-id="${id}"]`);
    check(`${NAMES[i]} 전환`, (await read(p)).name === NAMES[i] && await p.locator(`#regions [data-id="${id}"]`).getAttribute('aria-pressed') === 'true');
    const looks = [];
    for (let k = 0; k < season[id].length; k++) {
      if (k) { if (i % 2) await p.click(`#seasons [data-season="${season[id][k]}"]`); else await p.keyboard.press('s'); }
      const got = [];
      for (const m of [60, 420, 840, 1170]) { await at(p, m); await settle(p); const a = await read(p), e = await expected(p, id, season[id][k], m); got.push(a); if (['temp', 'hum', 'story', 'clock'].some(x => a[x] !== e[x])) check(`${id}/${season[id][k]} ${e.clock} 값 일치`, false, JSON.stringify([a, e])); worst = Math.max(worst, await overflow(p)); }
      const differ = f => new Set(got.map(x => x[f])).size;
      check(`${id}/${season[id][k]} 시각을 옮기면 하늘·문구·기온이 바뀜`, differ('sky') >= 3 && differ('story') >= 3 && (differ('temp') >= 3 || season[id][k] === 'winter' && differ('temp') >= 2), `하늘 ${differ('sky')} 문구 ${differ('story')} 기온 ${differ('temp')} 습도 ${differ('hum')}`);
      looks.push(got.map(x => x.temp + x.hum + x.story).join());
    }
    if (season[id].length > 1) check(`${id} 계절 토글로 값·문구가 모두 바뀜`, new Set(looks).size === looks.length);
  }
  check('지역·계절·시각 전체에서 가로 넘침 0px', worst <= 0, worst);
  if (w < 900) await p.click('#panelBtn');
  /* 기후·위치(미니 세계지도), 현지 자료 */
  for (let i = from; i < to; i++) {
    await p.keyboard.press(KEYS[i]); await p.click('#tab-climate'); const t = await p.locator('#body').innerText();
    const g = await p.evaluate(() => { const q = s => document.querySelector(s), box = q('.map').getBoundingClientRect(), pin = q('.map .pin .dot').getBoundingClientRect(), z = q('.map .zone').getBoundingClientRect(), txt = [...document.querySelectorAll('.map text')].map(x => x.getBoundingClientRect()), a = q('#mapLink'), b = q('#mapSky'), view = q('#body').getBoundingClientRect();
      return { box: box.width, lines: [...document.querySelectorAll('.map .parallel')].map(x => x.dataset.lat).join(), dash: getComputedStyle(q('.map .parallel')).strokeDasharray, pin: pin.left >= box.left && pin.right <= box.right && pin.top >= box.top && pin.bottom <= box.bottom, zone: q('.map .zone').dataset.zone, area: z.width * z.height, text: txt.every(r => r.left >= view.left && r.right <= view.right), ping: getComputedStyle(q('.map .ping')).animationName, same: a.href === b.href && [a, b].every(x => x.target === '_blank' && x.rel === 'noopener noreferrer'), href: a.href, label: b.textContent, note: q('#mapNote').textContent, top: box.top >= view.top && box.bottom <= view.bottom }; });
    check(`${NAMES[i]} 세계지도: 위선 4개(점선)·반짝이는 핀·${CODES[i]} 음영`, g.box > 200 && g.lines === '66.5,23.5,0,-23.5' && g.dash !== 'none' && g.pin && g.zone === CODES[i] && g.area > 4 && g.text && g.ping === 'ping' && g.top, JSON.stringify(g));
    check(`${NAMES[i]} 지도와 단추가 SkyView로, 개략 분포 주석, 위도·경도`, g.same && g.href.includes('/skyview/#') && g.label.startsWith('하늘에서 이 곳 보기 ↗') && g.note.includes('교육용 개략 분포') && /[남북]위 [\d.]+°, [동서]경 [\d.]+°/.test(t));
    check(`${NAMES[i]} [교사 대조 필요] 표기 없음`, !t.includes('[교사 대조 필요]')); check(`${NAMES[i]} 기후·위치 탭 가로 넘침 0px`, await overflow(p) <= 0, await overflow(p));
    check(`${NAMES[i]} 쾨펜 기호·특징 2줄·도입 질문`, t.startsWith(CODES[i]) && await p.locator('#body > ul li').count() === 2 && /\?/.test(await p.locator('.ask').innerText()));
    await p.click('#tab-field'); await p.waitForFunction(() => [...document.querySelectorAll('#body img')].every(x => x.complete)); await p.evaluate(() => Promise.all([...document.querySelectorAll('#body img')].map(x => x.decode())));
    const f = await p.evaluate(() => ({ img: [...document.querySelectorAll('#body img')].map(x => x.naturalWidth), cap: [...document.querySelectorAll('figcaption')].map(x => x.querySelectorAll('a').length), links: [...document.querySelectorAll('#body a')].map(a => [a.id, a.href, a.target, a.rel]), hit: [...document.querySelectorAll('.links a')].map(a => a.getBoundingClientRect()).map(r => [r.top, r.bottom, r.height]) }));
    check(`${NAMES[i]} 사진 ${f.img.length}장 표시(naturalWidth > 0)`, f.img.length >= 1 && f.img.every(x => x > 0), f.img.join()); check(`${NAMES[i]} 사진마다 라이선스·원본 링크`, f.cap.every(x => x === 2));
    check(`${NAMES[i]} 바깥 링크 모두 새 탭 + noopener noreferrer`, f.links.length >= 5 && f.links.every(x => x[2] === '_blank' && x[3] === 'noopener noreferrer'));
    check(`${NAMES[i]} 유튜브 두 영상 바로 열기(직접 주소)`, ['fieldLink', 'songLink'].every(k => /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(f.links.find(x => x[0] === k)?.[1] || '')), f.links.filter(x => ['fieldLink', 'songLink'].includes(x[0])).map(x => x[1]).join(' '));
    check(`${NAMES[i]} 단추 겹침 0, 높이 44px 이상`, f.hit.every((r, k) => r[2] >= 44 && (!k || r[0] >= f.hit[k - 1][1])));
    const sky = f.links.find(x => x[0] === 'skyLink')[1], res = await p.request.get(sky.split('#')[0]); check(`${NAMES[i]} SkyView 주소 HTTP 200`, res.status() === 200 && sky.includes('/skyview/#'), sky.split('/').pop().slice(0, 60)); check(`${NAMES[i]} 자료 탭 가로 넘침 0px`, await overflow(p) <= 0, await overflow(p));
  }
  check(`${NAMES[from]}~${NAMES[to - 1]} 콘솔·페이지 오류 0건`, errors.length === 0, errors.join(' | ')); check(`${NAMES[from]}~${NAMES[to - 1]} 바깥 서버 요청 0건`, outside.length === 0, outside.join()); await ctx.close();
}

/* 동물: 12곳에서 말풍선이 그 지역 동물이고, 누르면 힌트가 열리고, 소리 없는 동물은 소리를 내지 않는지 */
async function animals (browser, base, w, h) {
  const who = `${w}×${h}`, { p, ctx, errors } = await open(browser, base, w, h), check = (...a) => ok(who, ...a);
  if (await p.evaluate(() => document.body.classList.contains('panel-open')) && w < 900) await p.click('#panelBtn');
  await p.click('#sound'); await p.evaluate(() => { const real = Math.random; window.fix = v => { Math.random = v === null ? real : () => v; }; });
  /* 자판, 계절 단추, 시각, 고르는 값 → 나와야 할 동물. 마지막이 참이면 소리 없는 동물 */
  const list = [['1', '', 370, .9, 'howler', true], ['2', 'dry', 1320, .7, 'lion', true], ['3', '', 780, .9, 'camel', true], ['4', 'summer', 660, .5, 'swift'], ['5', 'winter', 720, .6, 'polarBear', true], ['6', 'winter', 510, .9, 'magpie'], ['7', 'summer', 1230, .1, 'blackbird'], ['8', 'summer', 720, .8, 'takhi', true], ['9', 'winter', 1320, .5, 'owl'], ['0', 'summer', 720, .5, 'gentoo', true], ['-', 'summer', 480, .1, 'kookaburra'], ['=', '', 600, .1, 'hummingbird']];
  for (const [k, season, m, v, key, silent] of list) {
    await p.keyboard.press(k); if (season) await p.click(`#seasons [data-season="${season}"]`); await at(p, m); await p.evaluate(v => window.fix(v), v); const before = await p.evaluate(() => window.osc || 0), c = await bubble(p), made = await p.evaluate(() => window.osc || 0) - before; await p.evaluate(() => window.fix(null));
    const name = NAMES[KEYS.indexOf(k)], want = await p.evaluate(async k => { const { ANIMALS } = await import('./core/model.mjs'), a = ANIMALS[k]; return { hint: a.hint, name: a.icon + ' ' + a.name, farm: a.kind === 'farm' }; }, key), chips = [...(silent ? ['소리 없음'] : []), want.farm ? '이 지역에서 기르는 가축' : '이 지역 실제 서식'].join();
    check(`${name}: ${want.name} 말풍선과 서식 표시`, c?.key === key && c.name === want.name && c.chips.join() === chips, JSON.stringify(c)); if (!c) continue;
    check(`${name}: ${silent ? '소리 없는 동물은 합성음을 만들지 않음' : '합성음이 함께 남'}`, silent ? made === 0 : made > 0, String(made));
    check(`${name}: ${silent ? '힌트를 처음부터 보여 줌' : '누르기 전에는 힌트가 접혀 있음'}`, silent ? c.hint === want.hint : !c.hint, c.hint);
    let d = c; if (!silent) { await (w < 900 ? p.locator('#cue').click() : p.mouse.click(...await p.evaluate(() => { const r = document.getElementById('cue').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }))); d = await measure(p); check(`${name}: 누르면 한 줄 힌트가 열림`, d.hint === want.hint, d.hint); }
    check(`${name}: 펼친 말풍선이 화면 안이고 글자·조작부·알맹이를 가리지 않음`, d.inside && !d.hits && d.tap, JSON.stringify(d)); if (await overflow(p) > 0) check(`${name}: 가로 넘침 0px`, false, await overflow(p));
  }
  /* 힌트는 저절로 닫히고, 알맹이의 목록이 데이터와 같다 */
  check('말풍선이 저절로 사라짐', await p.waitForSelector('#cue', { state: 'hidden', timeout: 8000 }).then(() => true, () => false)); await p.click('#wild');
  if (!await p.locator('#panel').isVisible()) await p.click('#panelBtn'); await p.click('#tab-climate'); let wrong = [];
  for (const k of KEYS) for (let n = 0; n < 4; n++) { const r = await p.evaluate(async () => { const M = await import('./core/model.mjs'), id = document.querySelector('#regions [aria-pressed="true"]').dataset.id, all = [...document.querySelectorAll('#seasons button')], s = all.find(b => b.ariaPressed === 'true')?.dataset.season || 'all', want = M.wildlife(id, s), got = [...document.querySelectorAll('#fauna li')]; return { id, s, n: all.length, ok: got.length === want.length && want.every((a, i) => got[i].dataset.key === a.key && got[i].textContent.includes(a.name) && got[i].textContent.includes(a.hint) && got[i].textContent.includes('소리 없음') === a.silent) }; }); if (!n) { await p.keyboard.press(k); continue; } if (!r.ok) wrong.push(r.id + '/' + r.s); if (r.n > 1) await p.keyboard.press('s'); }
  check('알맹이의 동물 목록이 12곳 모두 데이터와 같음', !wrong.length, wrong.join()); check('목록을 펼쳐도 가로 넘침 0px', await overflow(p) <= 0, await overflow(p)); check('오류 0건', !errors.length, errors.join(' | ')); await ctx.close();
}

/* 글자 대비: 글자를 숨긴 화면의 실제 픽셀과 글자색을 견준다 */
async function contrast (browser, base, w, h, ids, board = false) {
  const { p, ctx } = await open(browser, base, w, h), low = []; await p.addStyleTag({ content: '*{transition:none!important} #cue{display:none!important} .ghost #hero *{color:transparent!important;border-color:transparent!important}.ghost #hero .glass{visibility:hidden}' }); let min = 99, where = ''; if (board) await p.click('#presentBtn');
  for (const id of ids) for (let k = 0; k < (SINGLE.includes(id) ? 1 : 2); k++) {
    await p.keyboard.press(KEYS[IDS.indexOf(id)]); if (k) await p.keyboard.press('s');
    for (let m = board ? 30 : 0; m < 1440; m += board ? 180 : 60) {
      await at(p, m); await p.evaluate(() => document.body.classList.add('ghost')); await p.waitForTimeout(50); const png = (await p.screenshot({ type: 'jpeg', quality: 90 })).toString('base64');
      const r = await p.evaluate(async src => { document.body.classList.remove('ghost'); const im = new Image(); im.src = 'data:image/jpeg;base64,' + src; await im.decode(); const c = new OffscreenCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, L = (a, i = 0) => .2126 * lin(a[i]) + .7152 * lin(a[i + 1]) + .0722 * lin(a[i + 2]), out = {};
        for (const id of ['name', 'where', 'clock', 'temp', 'hum', 'story']) { const e = document.getElementById(id), b = e.getBoundingClientRect(); if (!b.width) continue; const d = g.getImageData(b.x, b.y, b.width, b.height).data, t = L(getComputedStyle(e).color.match(/[\d.]+/g).map(Number)), v = []; for (let i = 0; i < d.length; i += 4 * 23) { const q = L(d, i); v.push((Math.max(q, t) + .05) / (Math.min(q, t) + .05)); } v.sort((a, b) => a - b); out[id] = v[Math.floor(v.length * .05)]; } return out; }, png);
      for (const [n, v] of Object.entries(r)) { if (v < min) { min = v; where = `${id}/${k} ${m / 60}시 ${n}`; } if (v < (['name', 'clock', 'temp'].includes(n) ? 3 : 4.5)) low.push(`${id}/${k} ${m / 60}시 ${n} ${v.toFixed(2)}`); }
    }
  }
  ok(`${w}×${h}`, `글자 대비 ${ids.join('·')} ${board ? '발표 모드' : '24시간'}`, !low.length, low.length ? `${low.length}건: ${low.slice(0, 8).join(' / ')}` : `가장 낮은 값 ${min.toFixed(2)}:1 (${where})`); await ctx.close();
}

/* 사진 실패 대체, 움직임 줄이기, SkyView가 그 장소로 열리는지, 다른 화면 크기 */
async function extra (browser, base) {
  { const { p, ctx } = await open(browser, base, 390, 844); await p.route('**/assets/photos/**', r => r.abort()); await p.click('#panelBtn'); await p.click('#tab-field'); await p.waitForSelector('.shot.drawn svg'); ok('대체', '사진 실패 시 지형 실루엣과 안내', (await p.locator('#body').innerText()).includes('그림으로 대신') && await p.locator('.shot img').count() === 0); await ctx.close(); }
  { const { p, ctx, errors } = await open(browser, base, 1280, 800, { reducedMotion: 'reduce' }); await at(p, 930); const shot = () => p.evaluate(() => document.getElementById('front').toDataURL().length + document.getElementById('back').toDataURL()); const a = await shot(); await p.waitForTimeout(700); ok('움직임 줄이기', '정지 화면에서 비·구름이 멈춤', a === await shot()); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(60); ok('움직임 줄이기', '시각을 옮기면 하늘은 바뀜', a !== await shot()); ok('움직임 줄이기', '오류 0건', !errors.length); await ctx.close(); }
  for (const [w, h] of [[320, 568], [375, 667], [360, 740], [844, 390], [768, 1024], [1024, 768], [2560, 1440]]) { const { p, ctx } = await open(browser, base, w, h); let o = 0, hidden = []; for (const k of ['1', '5', '6', '7', '0', '-', '=']) { await p.keyboard.press(k); await p.keyboard.press('s'); o = Math.max(o, await overflow(p)); const s = await p.evaluate(() => document.getElementById('dock').getBoundingClientRect().top - document.getElementById('story').getBoundingClientRect().bottom); if (s < 0 && await p.locator('#story').isVisible()) hidden.push(k + ':' + s.toFixed(0)); } ok(`${w}×${h}`, '가로 넘침 0px, 글이 조작부에 가리지 않음', o <= 0 && !hidden.length, `${o}px ${hidden}`); await ctx.close(); }
}
async function skyview (browser, base) {
  const { p, ctx } = await open(browser, base, 1280, 800); const links = []; for (const k of KEYS) { await p.keyboard.press(k); await p.click('#tab-field'); links.push(await p.locator('#skyLink').getAttribute('href')); }
  const want = [/마나우스/, /세렝게티/, /두즈/, /산토리니/, /롱이어비엔|롱위에아르|롱이어/, /화순/, /런던/, /울란바토르/, /삿포로/, /세종과학기지/, /시드니/, /키토/];
  await Promise.all(links.map(async (href, i) => { const q = await ctx.newPage(); await q.goto(new URL(href, base + '/climate-sound-trip/').href, { waitUntil: 'domcontentloaded' }); const found = await q.waitForFunction(s => new RegExp(s).test(document.body.innerText + [...document.querySelectorAll('input')].map(x => x.value).join(' ') + document.title), want[i].source, { timeout: 15000 }).then(() => true, () => false); ok('SkyView', `${NAMES[i]} 링크가 그 장소로 열림`, found, found ? '' : (await q.evaluate(() => document.title + ' ' + document.body.innerText.slice(0, 200))).replace(/\s+/g, ' ')); })); await ctx.close();
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch(), began = Date.now(), only = process.argv.find(a => a.startsWith('--only='))?.slice(7);
  const sizes = [[390, 844], [1280, 800], [1920, 1080]];
  const jobs = { main: () => Promise.all(sizes.map(([w, h]) => main(browser, base, w, h))), animals: () => Promise.all(sizes.map(([w, h]) => animals(browser, base, w, h))), animals2: () => Promise.all([[844, 390], [360, 740], [2560, 1440]].map(([w, h]) => animals(browser, base, w, h))), places: () => Promise.all(sizes.map(([w, h]) => places(browser, base, w, h, 0, 6))), places2: () => Promise.all(sizes.map(([w, h]) => places(browser, base, w, h, 6, 12))), contrast: () => Promise.all([[390, 844], [1280, 800]].flatMap(([w, h]) => [IDS.slice(0, 3), IDS.slice(3, 6)].map(ids => contrast(browser, base, w, h, ids)))), contrast2: () => Promise.all([[390, 844], [1280, 800]].flatMap(([w, h]) => [IDS.slice(6, 9), IDS.slice(9)].map(ids => contrast(browser, base, w, h, ids)))), board: () => Promise.all([IDS.slice(0, 6), IDS.slice(6)].map(ids => contrast(browser, base, 1280, 800, ids, true))), extra: () => extra(browser, base), skyview: () => skyview(browser, base) };
  for (const [k, job] of Object.entries(jobs)) if (!only || only === k) await job().catch(e => ok(k, '도중에 멈춤', false, e.message.split('\n').slice(0, 3).join(' ')));
  await browser.close(); server.close(); console.log(`${count - bad}/${count} 통과, ${((Date.now() - began) / 1000).toFixed(0)}초`); process.exit(bad ? 1 : 0);
});
