/* 390×844 화면 검사. 실행법은 HANDOFF.md 참고. SHOTS=<폴더>를 주면 화면을 저장한다. */
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..'), PRE = '/school-web-projects26/hjgeo-intro/', apps = require('../js/apps.js');
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, p.startsWith(PRE) ? p.slice(PRE.length) || 'index.html' : '404');
  if (!p.startsWith(PRE) || !f.startsWith(ROOT) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
const SHOTS = process.env.SHOTS;
// 화면에 나오면 안 되는 표현
const JUDGE = /정답|오답|맞았|틀렸|점수|축하|성공|순위|미션|퀘스트/;

(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const BASE = `http://127.0.0.1:${server.address().port}${PRE}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: process.getuid?.() === 0 ? ['--no-sandbox'] : [] });
  let checks = 0;
  const ok = (v, why) => { assert(v, why); checks++; };
  async function open(url, opt = {}) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOTS ? 2 : 1, ...opt });
    const p = await ctx.newPage(); p.noise = [];
    p.on('pageerror', e => p.noise.push('오류 ' + e.message));
    p.on('console', m => { if (['error', 'warning'].includes(m.type())) p.noise.push(m.text()); });
    p.on('request', r => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) p.noise.push('외부 요청 ' + r.url()); });
    await p.goto(BASE + url); await p.waitForLoadState('networkidle');
    return p;
  }
  const layout = async (p, at) => {
    const r = await p.evaluate(() => {
      const seen = e => e.getClientRects().length;
      return {
        over: document.documentElement.scrollWidth - innerWidth,
        small: [...document.querySelectorAll('button,a,summary')].filter(seen).filter(e => { const b = e.getBoundingClientRect(); return b.height < 44 || b.width < 44; }).map(e => e.textContent),
        tiny: [...document.querySelectorAll('body *')].filter(e => seen(e) && !e.closest('svg,script') && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.textContent),
        inputs: document.querySelectorAll('input,textarea,form,select').length, text: document.body.innerText,
        clipped: [...document.querySelectorAll('svg.chart')].flatMap(s => { const o = s.getBoundingClientRect(); return [...s.querySelectorAll('text')].filter(t => { const b = t.getBoundingClientRect(); return b.left < o.left - 1 || b.right > o.right + 1 || b.top < o.top - 1 || b.bottom > o.bottom + 1; }).map(t => t.textContent); })
      };
    });
    ok(r.over <= 0, `${at} 가로 넘침 ${r.over}`); ok(!r.small.length, `${at} 44px 미만: ${r.small}`); ok(!r.tiny.length, `${at} 16px 미만: ${r.tiny}`);
    ok(!r.inputs, `${at} 입력칸`); ok(!r.clipped.length, `${at} 잘린 글자: ${r.clipped}`); ok(!JUDGE.test(r.text) && !r.text.includes('DRAFT_PLACEHOLDER'), `${at} 금지 표현`);
    ok(await p.locator('[data-badge]').isVisible(), `${at} 배지`);
  };
  const stages = p => p.evaluate(() => [1, 2, 3, 4].map(n => document.querySelectorAll(`[data-stage="${n}"]`).length).join(''));
  // 고정 버튼이 가운데를 가리지 않도록 화면을 내용 높이만큼 늘려 찍는다
  const shot = async (p, name) => {
    if (!SHOTS) return;
    await p.setViewportSize({ width: 390, height: Math.max(844, await p.evaluate(() => document.documentElement.scrollHeight)) });
    await p.screenshot({ path: path.join(SHOTS, name + '.png'), animations: 'disabled' }); await p.setViewportSize({ width: 390, height: 844 });
  };
  // ②의 자료를 모두 연다
  const reveal = async (p, press) => {
    for (let i = 0; i < 6 && await p.locator('#next').isDisabled(); i++) {
      const b = p.locator('.cover, .toggle[aria-pressed=false]').first(); await press(b);
    }
  };

  await Promise.all(apps.map(async code => {
    const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', code + '.json'), 'utf8'));
    const p = await open('app.html?id=' + code), tap = l => l.tap();
    // 첫 선택 전
    ok(await stages(p) === '1000', code + ' 첫 선택 전 ②③④ DOM 0건');
    const html = await p.evaluate(() => document.getElementById('app').innerHTML);
    for (const t of [app.twist.line, app.twist.cause, app.concept.text, app.transfer.today, app.source.note]) ok(!html.includes(t), code + ' 첫 선택 전 노출: ' + t);
    ok(await p.locator('#next').isDisabled(), code + ' 선택 전 다음 버튼 잠김');
    ok(await p.locator('footer button').count() === 1, code + ' 하단 버튼 1개');
    ok(await p.locator('.progress li').count() === 4, code + ' 진행 4칸');
    ok(await p.locator('[data-badge]').textContent() === ({ 실측: `실측 | ${app.source.org}·${app.source.year}`, 모형: '단순화 모형', 가상: '가상' })[app.source.status], code + ' 배지 문구');
    await layout(p, code + ' ①');
    ok(await p.evaluate(() => document.querySelector('.choices').getBoundingClientRect().bottom <= document.querySelector('footer').getBoundingClientRect().top + 1), code + ' 선택지가 첫 화면 안'); await shot(p, code + '-1');
    // 첫 선택
    await p.locator('[data-choice]').first().tap();
    const mine = '내 예측: ' + app.hook.choices[0].label;
    ok(await p.locator('.pinned').textContent() === mine, code + ' 내 예측');
    ok(await p.locator('[data-choice]:not([disabled])').count() === 0, code + ' 선택 잠금');
    await p.locator('#next').tap(); ok(await stages(p) === '0100', code + ' 선택 후 ②');
    ok(await p.locator('#next').isDisabled(), code + ' 자료를 열기 전 잠김');
    await layout(p, code + ' ② 열기 전');
    await reveal(p, tap); ok(await p.locator('#next').isEnabled(), code + ' 자료 공개');
    ok((await p.locator('[data-source]').textContent()).includes(app.source.note), code + ' 출처 문구');
    // 위젯 B: 지도에 표시할 지점이 있는 선택지는 범례에 '내 선택'이 보인다
    if (app.twist.widget.type === 'B') ok(await p.locator('.legend li', { hasText: '내 선택' }).count() === 1, code + ' 범례 내 선택 표시');
    await layout(p, code + ' ②'); await shot(p, code + '-2');
    await p.locator('#next').tap(); ok(await stages(p) === '0010', code + ' ③'); await layout(p, code + ' ③'); await shot(p, code + '-3');
    ok((await p.locator('#stage').innerText()).includes(app.twist.cause), code + ' 원인 설명');
    await p.locator('#next').tap(); ok(await stages(p) === '0001', code + ' ④');
    await layout(p, code + ' ④'); await shot(p, code + '-4'); // 고르기 전에 찍는다
    await p.locator('[data-item]').nth(1).tap(); await layout(p, code + ' ④ 고른 뒤');
    ok(await p.locator('.pinned').textContent() === mine, code + ' 예측 유지');
    // 저장·복원·초기화 — 기록은 이 탭(sessionStorage)에만 남는다
    const saved = await p.evaluate(() => Object.fromEntries(Object.entries(sessionStorage)));
    assert.deepEqual(Object.keys(saved), ['hjgeo.intro.v1.' + code]); assert.deepEqual(Object.keys(JSON.parse(Object.values(saved)[0])).sort(), ['item', 'pick', 'reach', 'step']); checks += 2;
    ok(await p.evaluate(() => localStorage.length) === 0, code + ' localStorage에 남지 않음');
    await p.reload(); await p.waitForSelector('[data-stage]');
    ok(await stages(p) === '0001' && await p.locator('[data-item]').nth(1).getAttribute('aria-pressed') === 'true', code + ' 새로고침 복원');
    await p.locator('.progress button').nth(1).tap(); ok(await p.locator('.cover').count() === 0 && await p.locator('#next').isEnabled(), code + ' ② 다시 보기');
    await p.reload(); await p.waitForSelector('[data-stage]');
    ok(await stages(p) === '0100' && await p.locator('#next').isEnabled(), code + ' 단계 새로고침 유지');
    // 다음 반 초기화: 한 번 누르면 확인 상태, 한 번 더 누르면 지운다
    ok(await p.locator('#reset').textContent() === '다음 반 초기화' && await p.locator('.bar .reset').count() === 1, code + ' 초기화 버튼 1개·이름');
    await p.locator('#reset').tap();
    ok(await p.locator('#reset').textContent() === '정말 지우기' && await p.locator('#reset').evaluate(e => e.classList.contains('armed') && (e.getAttribute('aria-label') || '').includes('한 번 더 누르면')) && await p.evaluate(c => sessionStorage.getItem('hjgeo.intro.v1.' + c) !== null, code), code + ' 초기화 한 번 더 확인');
    await p.locator('#reset').tap();
    ok(await stages(p) === '1000' && await p.evaluate(() => sessionStorage.length) === 0 && await p.locator('[data-choice][disabled]').count() === 0 && await p.locator('#reset').textContent() === '다음 반 초기화', code + ' 다음 반 초기화');
    // 인쇄: 첫 선택 전에 눌러도 4박자가 한 장, 끝나면 ②③이 남지 않는다
    const pdf = (await p.pdf({ preferCSSPageSize: true })).toString('latin1');
    ok((pdf.match(/\/Type\s*\/Page\b/g) || []).length === 1, code + ' A4 1장');
    ok(await p.locator('#print-sheet').count() === 0 && !(await p.evaluate(() => document.body.classList.contains('printing'))), code + ' 인쇄 후 정리');
    await p.emulateMedia({ media: 'print' }); await p.evaluate(() => dispatchEvent(new Event('beforeprint')));
    ok(await p.evaluate(() => document.body.classList.contains('printing') && getComputedStyle(document.getElementById('app')).display === 'none'), code + ' 인쇄 중 본문 숨김');
    const sheet = await p.locator('#print-sheet').innerText();
    ok(await p.locator('#print-sheet .part').count() === 4 && [app.twist.cause, app.transfer.item.prompt, app.concept.text].every(t => sheet.includes(t)), code + ' 인쇄 내용'); ok(!JUDGE.test(sheet), code + ' 인쇄 금지 표현');
    if (SHOTS) { await p.setViewportSize({ width: 718, height: 1047 }); await p.screenshot({ path: path.join(SHOTS, code + '-print.png'), fullPage: true }); }
    ok(!p.noise.length, code + ' 오류·외부 요청: ' + p.noise); await p.context().close();

    // 키보드만으로 완주
    const k = await open('app.html?id=' + code, { hasTouch: false, isMobile: false, reducedMotion: 'reduce' });
    const focusTo = async sel => { for (let i = 0; i < 40; i++) { if (await k.evaluate(s => document.activeElement.matches(s), sel)) return; await k.keyboard.press('Tab'); } throw Error(code + ' 키보드로 닿지 않음: ' + sel); };
    await focusTo('[data-choice]'); await k.keyboard.press('Enter');
    await focusTo('#next'); await k.keyboard.press('Enter');
    await reveal(k, async () => { await focusTo('.cover, .toggle[aria-pressed=false]'); await k.keyboard.press('Space'); });
    await focusTo('#next'); await k.keyboard.press('Enter'); await focusTo('#next'); await k.keyboard.press('Enter');
    await focusTo('[data-item]'); await k.keyboard.press('Space');
    ok(await stages(k) === '0001' && await k.locator('[data-item][aria-pressed=true]').count() === 1 && !k.noise.length, code + ' 키보드 완주 ' + k.noise);
    // 좁은 화면
    await k.setViewportSize({ width: 320, height: 640 }); ok(await k.evaluate(() => document.documentElement.scrollWidth <= innerWidth), code + ' 320px 넘침');
    // 망가진 저장값
    await k.evaluate(c => sessionStorage.setItem('hjgeo.intro.v1.' + c, '{"pick":"없음","step":4,"reach":4}'), code); await k.reload(); await k.waitForSelector('[data-stage]');
    ok(await stages(k) === '1000', code + ' 잘못된 저장값은 ①부터'); await k.context().close();
    console.log('통과', code);
  }));

  // 태블릿 가로
  for (const code of apps) {
    const t = await open('app.html?id=' + code, { viewport: { width: 1024, height: 600 } });
    await layout(t, code + ' 태블릿 ①');
    if (SHOTS) await t.screenshot({ path: path.join(SHOTS, code + '-tablet.png') });
    await t.locator('[data-choice]').first().tap(); await t.locator('#next').tap(); await reveal(t, l => l.tap());
    ok(await stages(t) === '0100' && await t.locator('#next').isEnabled(), code + ' 태블릿 ②');
    await layout(t, code + ' 태블릿 ②');
    ok(!t.noise.length, code + ' 태블릿 오류: ' + t.noise); await t.context().close();
  }

  // 01-01: 버스 1위와 편의점 1위가 어긋난다. 01-02: 두 지역을 하나씩 열어 견준다
  const text = async (code, sel) => {
    const t = await open('app.html?id=' + code); const first = await t.locator('#stage').innerHTML();
    await t.locator('[data-choice]').first().tap(); await t.locator('#next').tap();
    const before = await t.locator(sel).count(); await reveal(t, l => l.tap());
    const after = await t.locator(sel).allInnerTexts(); await t.context().close(); return { first, before, after };
  };
  const m = await text('01-01', '.result p');
  ok(m.before === 0 && /버스 이용객 1위 가 900명/.test(m.after[0]) && /편의점 1위 다 7곳/.test(m.after[1]), '01-01 반전 ' + m.after);
  const r = await text('01-02', '.result p');
  ok(r.first.includes('class="blank">?') && r.before === 0, '01-02 을 지역은 가려짐');
  assert.deepEqual(r.after, ['갑 지역 전체 인구 10만 명(고령 인구 2 + 그 밖의 인구 8)', '을 지역 전체 인구 4만 명(고령 인구 1.6 + 그 밖의 인구 2.4)']); checks++;
  const s3 = await text('02-03', '.result p');
  ok(s3.before === 1 && s3.after.length === 3 && s3.after[1].includes('25분(걷고 찾기 17 + 자전거 타기 8)'), '02-03 세 시점 ' + s3.after);

  // 03-01: 전체 가구 수가 먼저 보이고, 지표를 바꾸면 1인 가구 비율이 나온다
  const d1 = await open('app.html?id=03-01');
  ok((await d1.locator('#stage svg.chart').getAttribute('aria-label')) === '10년 전 1인 가구 100가구, 2인 이상 가구 300가구', '03-01 ①은 10년 전만');
  await d1.locator('[data-choice]').first().tap(); await d1.locator('#next').tap();
  const big = () => d1.locator('.result .big').innerText();
  ok(await big() === '전체 가구 수 400가구 → 450가구' && await d1.locator('#next').isDisabled(), '03-01 전체 가구 수 먼저');
  // 총량 증가가 막대 전체 길이에 그대로 나온다(400 : 450)
  const wide = await d1.locator('#stage svg.chart').evaluate(s => { const w = [...s.children].filter(e => e.tagName === 'rect').map(e => Number(e.getAttribute('width')) + 2); return [w[0] + w[1], w[2] + w[3]]; });
  ok(Math.abs(wide[0] / wide[1] - 400 / 450) < .001, '03-01 막대 길이 ' + wide);
  await d1.locator('.toggle', { hasText: '1인 가구 비율' }).tap();
  ok(await big() === '1인 가구 비율 25% → 40%' && await d1.locator('#next').isEnabled(), '03-01 비율로 바꿈');
  await d1.locator('.toggle', { hasText: '전체 가구 수' }).tap();
  ok(await big() === '전체 가구 수 400가구 → 450가구', '03-01 되돌리기'); await d1.context().close();
  // 03-02: 뒤의 두 시점은 가려져 시작한다
  const f2 = await text('03-02', '.result p');
  ok((f2.first.match(/class="blank">\?/g) || []).length === 2 && f2.before === 1 && f2.after.length === 3, '03-02 가려진 두 시점');
  ok(/^10년 전 .*36백만 원\(/.test(f2.after[0]) && /^5년 전 .*36백만 원\(/.test(f2.after[1]) && /^올해 .*40백만 원\(쌀 24 \+ 다른 작물 7 \+ 가공·체험 9\)$/.test(f2.after[2]), '03-02 세 시점 단위 ' + f2.after);
  // 04-03: 강수량 1위와 침수된 집 1위가 어긋난다
  const w3 = await text('04-03', '.result p');
  ok(!w3.first.includes('140채') && w3.before === 0 && w3.after[0] === '강수량 1위 가 130mm · 침수된 집 3채' && w3.after[1] === '침수된 집 1위 다 140채 · 강수량 90mm', '04-03 반전 ' + w3.after);

  // 공용 태블릿: 다음 반 초기화(2탭)와 ?reset=1은 sessionStorage와 이전 버전의 localStorage에 남은 hjgeo.intro.v1.* 기록을 모두 지운다
  const size = p => p.evaluate(() => sessionStorage.length);
  const choose = async p => { await p.locator('[data-choice]').first().tap(); await p.locator('#next').tap(); };
  const to = async (p, url) => { await p.goto(BASE + url); await p.waitForLoadState('networkidle'); };
  const next = await open('app.html?id=02-01'); await choose(next);
  await to(next, 'app.html?id=01-01'); await choose(next);
  await next.evaluate(() => {
    sessionStorage.setItem('other', '1');
    localStorage.setItem('hjgeo.intro.v1.02-01', '{"pick":"a","step":4,"reach":4}');
    localStorage.setItem('hjgeo.intro.v1.04-02', '{"pick":"a","step":2,"reach":2}');
    localStorage.setItem('keep.me', 'ok');
  });
  ok(await stages(next) === '0100' && await size(next) === 3, '초기화 전 기록 두 앱');
  // 한 번 누르면 확인 상태만 되고 기록은 남는다
  await next.locator('#reset').tap();
  ok(await next.locator('#reset').textContent() === '정말 지우기' && await size(next) === 3 && await stages(next) === '0100', '초기화 1탭은 확인만');
  await next.locator('#stage h2').tap();
  ok(await next.locator('#reset').textContent() === '다음 반 초기화' && await size(next) === 3, '다른 곳을 누르면 초기화 취소');
  await next.locator('#reset').tap(); await next.locator('#reset').tap();
  ok(await stages(next) === '1000' && await next.locator('[data-choice][disabled]').count() === 0 && await next.locator('.pinned').textContent() === '', '다음 반 초기화 → ①');
  ok(await next.evaluate(() => Object.keys(sessionStorage).join()) === 'other', '다음 반 초기화는 이 앱들의 sessionStorage 기록만 모두 지움');
  ok(await next.evaluate(() => Object.keys(localStorage).join()) === 'keep.me', '다음 반 초기화는 옛 localStorage 기록도 모두 지움');
  await next.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('keep.me'); });
  await to(next, 'app.html?id=02-01'); ok(await stages(next) === '1000', '다른 앱도 ①부터');
  await choose(next); ok(await size(next) === 1, 'reset 전 기록');
  await next.evaluate(() => {
    localStorage.setItem('hjgeo.intro.v1.02-01', '{"pick":"a","step":4,"reach":4}');
    localStorage.setItem('keep.me', 'ok');
  });
  await to(next, 'app.html?id=02-01&reset=1');
  ok(await stages(next) === '1000' && await size(next) === 0, '?reset=1');
  ok(await next.evaluate(() => Object.keys(localStorage).join()) === 'keep.me', '?reset=1 옛 localStorage 기록 비움');
  ok(next.url() === BASE + 'app.html?id=02-01', '주소에서 reset만 제거 ' + next.url());
  await choose(next); await next.reload(); await next.waitForSelector('[data-stage]');
  ok(await stages(next) === '0100', 'reset 뒤 새로고침은 기록 유지');
  // 인쇄 화면에서는 초기화 버튼을 숨긴다
  await next.emulateMedia({ media: 'print' });
  ok(!(await next.locator('#reset').isVisible()), '인쇄에서 초기화 버튼 숨김');
  await next.emulateMedia({ media: 'screen' });
  ok(await next.locator('#reset').isVisible(), '화면에서 초기화 버튼 보임');
  await to(next, 'index.html?reset=1'); ok(await size(next) === 0 && next.url() === BASE + 'index.html', '목록 ?reset=1');
  ok(!next.noise.length, '초기화 오류: ' + next.noise); await next.context().close();
  // 키보드 접근: 초기화 버튼은 Tab으로 닿고 Esc로 취소한다
  {
    const k = await open('app.html?id=01-01', { hasTouch: false, isMobile: false });
    for (let i = 0; i < 5 && !(await k.evaluate(() => document.activeElement.id === 'reset')); i++) await k.keyboard.press('Tab');
    ok(await k.evaluate(() => document.activeElement.id === 'reset'), '초기화 버튼 키보드 접근');
    await k.locator('[data-choice]').first().click();
    await k.locator('#reset').focus();
    await k.keyboard.press('Enter');
    ok(await k.locator('#reset').textContent() === '정말 지우기' && (await k.locator('#reset').getAttribute('aria-label') || '').includes('한 번 더 누르면'), '키보드로 초기화 확인 상태');
    await k.keyboard.press('Escape');
    ok(await k.locator('#reset').textContent() === '다음 반 초기화' && await k.locator('.pinned').textContent() !== '' && await k.locator('[data-choice][disabled]').count() > 0, 'Escape로 초기화 취소');
    await k.keyboard.press('Enter'); await k.keyboard.press('Enter');
    ok(await stages(k) === '1000' && await k.locator('[data-choice][disabled]').count() === 0 && await k.locator('.pinned').textContent() === '' && await k.locator('#reset').textContent() === '다음 반 초기화', '키보드로 초기화');
    ok(!k.noise.length, '키보드 초기화 오류: ' + k.noise); await k.context().close();
  }
  // 상단 바(목록·초기화 버튼)는 좁은 화면에서도 한 줄
  for (const width of [390, 320]) {
    const b = await open('app.html?id=02-03', { viewport: { width, height: 844 } });
    const top = await b.evaluate(() => [...document.querySelectorAll('.bar a, .bar button')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top + r.height / 2), Math.round(r.height)]; }));
    ok(top.length === 2 && top.every(t => Math.abs(t[0] - top[0][0]) <= 2 && t[1] < 60), width + 'px 상단 한 줄 ' + JSON.stringify(top)); await b.context().close();
  }

  const home = await open('index.html');
  ok(await home.locator('#list a').count() === apps.length && await home.locator('#list .badge').count() === apps.length, '목록');
  ok(await home.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '목록 넘침');
  ok(await home.locator('#list a[href*="04-04"] .badge').textContent() === '단순화 모형', '목록 04-04 배지'); await shot(home, 'index');
  await home.locator('#list a').first().tap(); await home.waitForSelector('[data-stage="1"]'); ok(!home.noise.length, '목록 오류 ' + home.noise);
  const none = await open('app.html?id=99-99'); ok(await none.locator('[role=alert]').isVisible(), '없는 앱 안내');
  await browser.close(); server.close();
  console.log(`모두 통과: 앱 ${apps.length}개, 확인 ${checks}건`);
})().catch(e => { console.error(e); process.exit(1); });
