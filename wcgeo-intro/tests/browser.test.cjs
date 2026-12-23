/* 390×844 화면 검사. 실행법은 HANDOFF.md 참고. SHOTS=<폴더>를 주면 화면을 저장한다. */
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..'), PRE = '/school-web-projects26/wcgeo-intro/', apps = require('../js/apps.js');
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
    assert.deepEqual(Object.keys(saved), ['wcgeo.intro.v1.' + code]); assert.deepEqual(Object.keys(JSON.parse(Object.values(saved)[0])).sort(), ['item', 'pick', 'reach', 'step']); checks += 2;
    ok(await p.evaluate(() => localStorage.length) === 0, code + ' localStorage에 남지 않음');
    await p.reload(); await p.waitForSelector('[data-stage]');
    ok(await stages(p) === '0001' && await p.locator('[data-item]').nth(1).getAttribute('aria-pressed') === 'true', code + ' 새로고침 복원');
    await p.locator('.progress button').nth(1).tap(); ok(await p.locator('.cover').count() === 0 && await p.locator('#next').isEnabled(), code + ' ② 다시 보기');
    await p.reload(); await p.waitForSelector('[data-stage]');
    ok(await stages(p) === '0100' && await p.locator('#next').isEnabled(), code + ' 단계 새로고침 유지');
    // 다음 반 초기화: 한 번 누르면 확인 상태, 한 번 더 누르면 지운다
    ok(await p.locator('#reset').textContent() === '다음 반 초기화', code + ' 초기화 버튼 이름');
    await p.locator('#reset').tap();
    ok(await p.locator('#reset').textContent() === '정말 지우기' && await p.evaluate(c => sessionStorage.getItem('wcgeo.intro.v1.' + c) !== null, code), code + ' 초기화 한 번 더 확인');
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
    await k.evaluate(c => sessionStorage.setItem('wcgeo.intro.v1.' + c, '{"pick":"없음","step":4,"reach":4}'), code); await k.reload(); await k.waitForSelector('[data-stage]');
    ok(await stages(k) === '1000', code + ' 잘못된 저장값은 ①부터'); await k.context().close();
    console.log('통과', code);
  }));

  // 04-03: 지도에 표시할 지점이 없는 '없음'을 고르면 범례에서 '내 선택'을 숨긴다
  const noPick = await open('app.html?id=04-03');
  await noPick.locator('[data-choice="c"]').tap(); await noPick.locator('#next').tap();
  await reveal(noPick, l => l.tap());
  ok(await noPick.locator('.legend li', { hasText: '내 선택' }).count() === 0, '04-03 없음 범례 내 선택 숨김');
  ok(await noPick.locator('.legend li').count() === 2, '04-03 없음 범례 항목 2개');
  await noPick.locator('.toggle').last().tap();
  ok(await noPick.locator('.legend li').count() === 3 && await noPick.locator('.legend li', { hasText: '내 선택' }).count() === 0, '04-03 없음 3층 범례에도 내 선택 없음');
  ok(!noPick.noise.length, '04-03 없음 오류: ' + noPick.noise); await noPick.context().close();

  // 공용 태블릿: 기록은 같은 탭에서만 이어지고, 새 탭은 ①부터 시작한다
  {
    const code = '01-01', app = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', code + '.json'), 'utf8'));
    const p = await open('app.html?id=' + code);
    // 이전 버전이 localStorage에 남긴 기록은 읽지 않는다
    await p.evaluate(c => localStorage.setItem('wcgeo.intro.v1.' + c, '{"pick":"a","step":4,"reach":4}'), code);
    await p.reload(); await p.waitForSelector('[data-stage]');
    ok(await stages(p) === '1000' && await p.locator('.pinned').textContent() === '', '옛 localStorage 기록은 읽지 않음');
    await p.locator('[data-choice]').first().tap(); await p.locator('#next').tap();
    await p.reload(); await p.waitForSelector('[data-stage]');
    ok(await stages(p) === '0100', '같은 탭 새로고침 이어 보기');
    // 창을 닫고 새로 연 것과 같은 새 탭은 기록이 비어 있다
    const fresh = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const q = await fresh.newPage(); await q.goto(BASE + 'app.html?id=' + code); await q.waitForSelector('[data-stage]');
    ok(await stages(q) === '1000' && await q.locator('.pinned').textContent() === '', '새 탭은 ①부터');
    await fresh.close();
    // ?reset=1: sessionStorage와 옛 localStorage의 wcgeo.intro.v1.* 기록을 모두 비우고 새로 시작한다
    await p.evaluate(() => {
      localStorage.setItem('wcgeo.intro.v1.02-01', '{"pick":"a","step":4,"reach":4}');
      localStorage.setItem('wcgeo.intro.v1.04-03', '{"pick":"a","step":2,"reach":2}');
      localStorage.setItem('keep.me', 'ok');
    });
    ok(await p.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith('wcgeo.intro.v1.')).length) === 1, '?reset=1 전 sessionStorage 기록');
    await p.goto(BASE + 'app.html?id=' + code + '&reset=1'); await p.waitForSelector('[data-stage]');
    ok(await stages(p) === '1000' && await p.locator('.pinned').textContent() === '', '?reset=1 ①부터 시작');
    ok(await p.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith('wcgeo.intro.v1.')).length) === 0, '?reset=1 sessionStorage 비움');
    ok(await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('wcgeo.intro.v1.')).length) === 0, '?reset=1 옛 localStorage 비움');
    ok(await p.evaluate(() => localStorage.getItem('keep.me')) === 'ok', '?reset=1 다른 저장값은 그대로');
    ok(!p.url().includes('reset=1') && p.url().includes('id=' + code), '?reset=1 주소 정리');
    await p.locator('[data-choice]').first().tap(); await p.locator('#next').tap(); await p.reload(); await p.waitForSelector('[data-stage]');
    ok(await stages(p) === '0100' && await p.locator('.pinned').textContent() === '내 예측: ' + app.hook.choices[0].label, '?reset=1 뒤에는 새 기록이 이어진다');
    // 초기화 확인 중 다른 곳을 누르면 취소되고, 두 번 누르면 지워진다
    await p.locator('#reset').tap();
    ok(await p.locator('#reset').textContent() === '정말 지우기', '초기화 확인 상태');
    await p.locator('#stage h2').tap();
    ok(await p.locator('#reset').textContent() === '다음 반 초기화' && await stages(p) === '0100', '다른 곳을 누르면 초기화 취소');
    await p.locator('#reset').tap(); await p.locator('#reset').tap();
    ok(await stages(p) === '1000' && await p.evaluate(() => sessionStorage.length) === 0 && await p.locator('#reset').textContent() === '다음 반 초기화', '초기화 뒤 ①부터');
    // 인쇄 화면에서는 초기화 버튼을 숨긴다
    await p.emulateMedia({ media: 'print' });
    ok(!(await p.locator('#reset').isVisible()), '인쇄에서 초기화 버튼 숨김');
    await p.emulateMedia({ media: 'screen' });
    ok(await p.locator('#reset').isVisible(), '화면에서 초기화 버튼 보임');
    ok(!p.noise.length, '공용 태블릿 오류: ' + p.noise); await p.context().close();
  }
  // 키보드 접근: 초기화 버튼은 Tab으로 닿고 Esc로 취소한다
  {
    const k = await open('app.html?id=01-01', { hasTouch: false, isMobile: false });
    for (let i = 0; i < 5 && !(await k.evaluate(() => document.activeElement.id === 'reset')); i++) await k.keyboard.press('Tab');
    ok(await k.evaluate(() => document.activeElement.id === 'reset'), '초기화 버튼 키보드 접근');
    await k.locator('[data-choice]').first().click();
    await k.locator('#reset').focus();
    await k.keyboard.press('Enter');
    ok(await k.locator('#reset').textContent() === '정말 지우기', '키보드로 초기화 확인 상태');
    await k.keyboard.press('Escape');
    ok(await k.locator('#reset').textContent() === '다음 반 초기화' && await k.locator('.pinned').textContent() !== '' && await k.locator('[data-choice][disabled]').count() > 0, 'Escape로 초기화 취소');
    await k.keyboard.press('Enter'); await k.keyboard.press('Enter');
    ok(await stages(k) === '1000' && await k.locator('[data-choice][disabled]').count() === 0 && await k.locator('.pinned').textContent() === '' && await k.locator('#reset').textContent() === '다음 반 초기화', '키보드로 초기화');
    ok(!k.noise.length, '키보드 초기화 오류: ' + k.noise); await k.context().close();
  }

  const home = await open('index.html');
  ok(await home.locator('#list a').count() === apps.length && await home.locator('#list .badge').count() === apps.length, '목록');
  ok(await home.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '목록 넘침'); await shot(home, 'index');
  await home.locator('#list a').first().tap(); await home.waitForSelector('[data-stage="1"]'); ok(!home.noise.length, '목록 오류 ' + home.noise);
  const none = await open('app.html?id=99-99'); ok(await none.locator('[role=alert]').isVisible(), '없는 앱 안내');
  const homeReset = await open('index.html?reset=1');
  ok(!homeReset.url().includes('reset=1') && await homeReset.locator('#list a').count() === apps.length && !homeReset.noise.length, '목록 ?reset=1');
  await homeReset.context().close();
  await browser.close(); server.close();
  console.log(`모두 통과: 앱 ${apps.length}개, 확인 ${checks}건`);
})().catch(e => { console.error(e); process.exit(1); });
