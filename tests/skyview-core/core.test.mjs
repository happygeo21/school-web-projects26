/* 실행: node --test tests/skyview-core/core.test.mjs   (다른 위치의 데이터로 시험할 때만 SKYVIEW_REPO=저장소경로) */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { route, resolveWorld, resolveKorea, buildHash, addressBar, shareUrl, BASEMAPS, KNOWN_KEYS } from '../../skyview/core/url.mjs';
import { createLoader, createModeGate } from '../../skyview/core/loader.mjs';
import { worldRecord, koreaRecord, compareMetric, comparePlaces } from '../../skyview/core/normalize.mjs';

const REPO = process.env.SKYVIEW_REPO || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = f => fs.readFileSync(path.join(REPO, f), 'utf8');
function evalIn (code, expr, box = {}) {
  const c = vm.createContext({ window: {}, URLSearchParams, decodeURIComponent, ...box });
  return vm.runInContext(code + `\n;(${expr})`, c);
}
const DATA = evalIn(read('world-city-skyview/world-data.js'), 'DATA');
const KOREA = evalIn(read('korea-city-skyview/korea-data.js'), 'KOREA');
const TRANSIT = evalIn(read('korea-city-skyview/korea-transit.js'), 'KOREA_TRANSIT').points;
const STATS = evalIn(read('korea-city-skyview/korea-stats-2026.js'), 'KOREA_STATS');
const { PAIRS, LINKS } = evalIn(read('skyview-common/skyview-pairs.js'), '{PAIRS:SKYVIEW_PAIRS,LINKS:SKYVIEW_KR_LINKS}');
const KD = { sido: KOREA.sido, sgg: KOREA.sgg, pois: KOREA.pois.concat(TRANSIT) };
const world = id => DATA.items.find(c => c.id === id);

/* 지금 공개 중인 index.html 의 parseHash 를 그대로 꺼내 정답지로 쓴다 */
function cut (src, from, to) { const a = src.indexOf(from), b = src.indexOf(to, a); assert(a > 0 && b > a, from); return src.slice(a, b); }
const wHtml = read('world-city-skyview/index.html'), kHtml = read('korea-city-skyview/index.html');
const base = Object.fromEntries(BASEMAPS.map(b => [b, 1]));
const wBox = { location: { hash: '' }, BASEMAP_BY_ID: base, ITEM_BY_ID: Object.fromEntries(DATA.items.map(c => [c.id, c])) };
const oldWorld = evalIn(cut(wHtml, 'function parseHash ()', 'const START'), 'parseHash', wBox);
const items = KD.sido.map(s => ({ id: 'sido-' + s.code, name: s.name, short: s.short, level: 'sido' }))
  .concat(KD.sgg.map(u => ({ id: 'u-' + u.code, name: u.name, level: 'sgg' })));
const kBox = { location: { hash: '' }, BASEMAP_BY_ID: base, ITEMS: items, ITEM_BY_ID: Object.fromEntries(items.map(i => [i.id, i])),
  POI_BY_ID: Object.fromEntries(KD.pois.map(p => [p.id, p])), KSTAT: STATS, STAT_DEFS: { pop: 1, aged: 1, chg: 1 },
  REGION_BY_KEY: Object.fromEntries([...new Set(KD.sido.map(s => s.region))].map(r => [r, 1])) };
const oldKorea = evalIn(cut(kHtml, 'const POI_CATS', '/* ---- 통계 주제도') + cut(kHtml, 'function parseHash ()', 'const START'), 'parseHash', kBox);

let compared = 0;
function sameWorld (h) {
  wBox.location.hash = h; const o = oldWorld(), q = route(h), r = resolveWorld(q, DATA.items); compared++;
  assert.deepEqual([q.mode, r.id, r.poi, q.base, q.view, q.wb], ['world', o.city, o.poi, o.base, o.view, o.wb], h);
}
function sameKorea (h) {
  kBox.location.hash = h; const o = oldKorea(), q = route(h), r = resolveKorea(q, KD); compared++;
  assert.deepEqual([q.mode, r.id, r.poi, q.rg, q.cat, q.base, q.view, q.st, q.wb],
    ['korea', o.r.replace(/^(sido|u)-/, ''), o.poi, o.rg, o.cat, o.base, o.view, o.st, o.wb], h);
}

test('세계: 모든 도시·현장·짧은 주소가 기존 앱과 같게 읽힌다', () => {
  for (const c of DATA.items) {
    sameWorld('#city=' + c.id); sameWorld('#' + c.id);
    for (const p of c.pois) sameWorld(`#city=${c.id}&poi=${p.id}&base=terrain&view=3d`);
  }
  for (const b of BASEMAPS) sameWorld('#city=paris&base=' + b);
  for (const h of ['#city=singapore&wb=40', '#city=singapore&wb=101', '#city=none', '#city=paris&foo=1', '#city=paris&base=x&view=9', '#city=paris&poi=tokyo-1']) sameWorld(h);
});
test('한국: 모든 지역·현장·지명·필터 주소가 기존 앱과 같게 읽힌다', () => {
  for (const x of [...KD.sido, ...KD.sgg]) {
    for (const h of ['#r=' + x.code, '#' + x.code, '#' + x.name, '#' + encodeURIComponent(x.name), '#r=' + encodeURIComponent(x.name)]) sameKorea(h);
  }
  for (const s of KD.sido) sameKorea('#' + s.short);
  for (const p of KD.pois) sameKorea(`#r=${p.code}&poi=${p.id}&cat=${p.cat || 'transit'}`);
  for (const p of KD.pois) sameKorea(`#r=${p.code === '11110' ? '11140' : '11110'}&poi=${p.id}`);   /* 다른 지역의 현장은 무시 */
  for (const h of ['#rg=honam&cat=transit&st=aged', '#rg=gangwon', '#st=chg', '#st=x&r=11', '#r=36110&wb=0', '#r=99999', '#r=46790', '#전라남도', '#r=12760&cat=all', '#u-12760', '#r=sido-11']) sameKorea(h);
});
test('새 주소를 쓰고 다시 읽으면 같은 상태다', () => {
  const states = [];
  for (const c of DATA.items) states.push({ mode: 'world', id: c.id, poi: c.pois[0]?.id || '', base: 'terrain', view: '3d', wb: null });
  for (const x of [...KD.sido, ...KD.sgg]) states.push({ mode: 'korea', id: x.code, poi: '', rg: '', cat: 'tour', st: 'aged', base: 'sat', view: '2d', wb: null });
  states.push({ mode: 'korea', id: '', poi: '', rg: '', cat: '', st: '', base: 'topo', view: '2d', wb: null },
    { mode: 'korea', id: '', poi: '', rg: 'honam', cat: '', st: '', base: 'sat', view: '2d', wb: null },
    { mode: 'world', id: '', poi: '', base: 'osm', view: '3d', wb: null }, { mode: 'world', id: 'singapore', poi: '', base: 'sat', view: '2d', wb: 0 });
  for (const s of states) {
    const q = route('#' + buildHash(s)), r = s.mode === 'world' ? resolveWorld(q, DATA.items) : resolveKorea(q, KD);
    const back = { ...s, id: r.id, poi: r.poi, base: q.base || 'sat', view: q.view || '2d', wb: q.wb };
    if (s.mode === 'korea') Object.assign(back, { rg: q.rg, cat: q.cat, st: q.st });
    assert.equal(q.mode, s.mode); assert.deepEqual(back, s);
  }
});
test('우선순위: 해시 > query > 기본(세계)', () => {
  const m = (h, s) => { const q = route(h, s); return [q.mode, q.key, q.source]; };
  assert.deepEqual(m('', ''), ['world', '', 'default']);
  assert.deepEqual(m('', '?mode=korea'), ['korea', '', 'query']);
  assert.deepEqual(m('', '?mode=world&city=paris'), ['world', 'paris', 'query']);
  assert.deepEqual(m('', '?r=12760'), ['korea', '12760', 'query']);
  assert.deepEqual(m('#r=12760', '?mode=world&city=paris'), ['korea', '12760', 'hash']);
  assert.deepEqual(m('#city=paris&r=11', ''), ['world', 'paris', 'hash']);
  assert.deepEqual(m('#mode=korea&city=paris&r=11', ''), ['korea', '11', 'hash']);
  assert.deepEqual(m('#base=topo', '?mode=korea'), ['korea', '', 'query']);
  assert.equal(route('#base=topo', '?mode=korea&base=osm').base, 'topo');
});
test('깨진 주소·없는 ID·동명 지명', () => {
  assert.equal(route('#100%').mode, 'world');
  assert.equal(route('#city=%E0%A4%A').mode, 'world');
  assert.equal(resolveWorld(route('#city=none'), DATA.items).status, 'not-found');
  assert.equal(resolveWorld(route('#constructor'), DATA.items).status, 'not-found');
  const jung = resolveKorea(route('#중구'), KD);
  assert.equal(jung.status, 'ambiguous'); assert.equal(jung.candidates.length, 5);
});
test('주소창과 공유 링크', () => {
  const s = { mode: 'world', id: 'paris', base: 'sat', view: '2d', wb: null };
  const bar = addressBar('/a/skyview/', '?mode=world&city=paris&utm=x', s);
  assert.equal(bar, '/a/skyview/?utm=x#city=paris');
  assert.equal(addressBar('/a/skyview/', '?utm=x', s), bar);   /* 다시 써도 그대로 → 반복 없음 */
  assert.equal(shareUrl('https://h', '/a/skyview/index.html', s), 'https://h/a/skyview/#city=paris');
});
test('로더: 중복 요청 1회, 실패 뒤 재시도, 404 처리', async () => {
  let n = 0, bad = true; const log = [];
  const L = createLoader({ fetchImpl: async u => { n++; if (u === 'b' && bad) return { ok: false, status: 404 }; return { ok: true, json: async () => u }; }, onStatus: (k, s) => log.push(k + s) });
  assert.deepEqual(await Promise.all([L.json('a'), L.json('a')]), ['a', 'a']); assert.equal(n, 1);
  await assert.rejects(L.json('b'), /404/); bad = false;
  assert.equal(await L.json('b'), 'b'); assert.equal(n, 3);
  assert.deepEqual(log, ['aloading', 'aready', 'bloading', 'berror', 'bloading', 'bready']);
});

/* 브라우저처럼 <script>를 붙이면 응답이 온 뒤 실행하는 가짜 문서.
   떼어 낸 <script>도 이미 시작한 요청은 취소되지 않고 그대로 실행된다(실제 브라우저 동작) */
function scriptDoc (respond) {
  const ctx = vm.createContext({ window: {} }), appended = [], evals = [], errors = [];
  const fire = (s, type) => { for (const fn of [...(s.listeners[type] || [])]) fn(); if (typeof s['on' + type] === 'function') s['on' + type](); };
  const doc = {
    createElement () {
      return { src: '', async: false, removed: false, listeners: {}, onload: null, onerror: null,
        addEventListener (type, fn) { (this.listeners[type] ||= []).push(fn); },
        removeEventListener (type, fn) { this.listeners[type] = (this.listeners[type] || []).filter(f => f !== fn); },
        remove () { this.removed = true; } };
    },
    head: { appendChild (s) {
      const plan = respond(s, appended.push(s)) || {};
      setTimeout(() => {
        if (plan.fail) return fire(s, 'error');
        evals.push(s.src);
        try { vm.runInContext(plan.source, ctx); } catch (e) { errors.push(e.message); }
        fire(s, 'load');
      }, plan.delay || 0);
      return s;
    } }
  };
  return { doc, appended, evals, errors, ctx };
}
test('로더: 타임아웃 뒤 재시도해도 늦게 온 스크립트와 겹쳐 두 번 실행되지 않는다', async () => {
  const D = scriptDoc(() => ({ delay: 90, source: 'const WORLD_PHOTOS = [1, 2]; window.WORLD_PHOTOS = WORLD_PHOTOS;' }));
  const L = createLoader({});
  await assert.rejects(L.script('world-photos.js', D.doc, 30), /timeout world-photos\.js/);
  assert.equal(D.appended.length, 1); assert.equal(D.appended[0].removed, true, '타임아웃 때 문서에서 뗀다');
  assert.equal(await L.script('world-photos.js', D.doc, 500), 'world-photos.js');
  assert.equal(D.appended.length, 1, '<script>는 하나만 붙는다');
  assert.deepEqual(D.evals, ['world-photos.js']);
  assert.deepEqual(D.errors, []);   /* Identifier 'WORLD_PHOTOS' has already been declared 없음 */
  assert.equal(vm.runInContext('window.WORLD_PHOTOS.length', D.ctx), 2);
});
test('로더: 같은 스크립트를 동시에 요청하면 <script> 하나만 붙인다', async () => {
  const D = scriptDoc(() => ({ delay: 20, source: 'const A = 1; window.A = A;' }));
  const L = createLoader({});
  assert.deepEqual(await Promise.all([L.script('a.js', D.doc, 200), L.script('a.js', D.doc, 200)]), ['a.js', 'a.js']);
  assert.equal(D.appended.length, 1); assert.equal(D.evals.length, 1); assert.deepEqual(D.errors, []);
});
test('로더: 타임아웃 뒤 늦게 끝난 스크립트는 다음 요청에서 다시 받지 않는다', async () => {
  const D = scriptDoc(() => ({ delay: 60, source: 'const C = 3; window.C = C;' }));
  const L = createLoader({});
  await assert.rejects(L.script('c.js', D.doc, 20), /timeout/);
  await new Promise(r => setTimeout(r, 80));
  assert.equal(await L.script('c.js', D.doc, 100), 'c.js');
  assert.equal(D.appended.length, 1); assert.equal(D.evals.length, 1); assert.deepEqual(D.errors, []);
});
test('로더: 떼어 낸 스크립트가 실패로 끝나면 재시도가 새 <script>로 이어 받는다', async () => {
  let n = 0;
  const D = scriptDoc(() => (++n === 1 ? { delay: 80, fail: true } : { delay: 10, source: 'const B = 2; window.B = B;' }));
  const L = createLoader({});
  await assert.rejects(L.script('b.js', D.doc, 30), /timeout/);
  assert.equal(await L.script('b.js', D.doc, 300), 'b.js');
  assert.equal(D.appended.length, 2); assert.deepEqual(D.errors, []);
  assert.equal(vm.runInContext('window.B', D.ctx), 2);
});
test('모드 전환: 늦게 온 응답과 늦은 실패는 적용하지 않는다', async () => {
  const enter = createModeGate(), seen = []; let slow, fail;
  const a = enter(() => new Promise(r => { slow = r; }), v => seen.push(v));
  const f = enter(() => new Promise((_, r) => { fail = r; }), v => seen.push(v), () => seen.push('오류표시'));
  const b = enter(async () => '세계', v => seen.push(v));
  assert.equal(await b, 'applied'); slow('한국'); fail(new Error('x'));
  assert.deepEqual([await a, await f, seen], ['stale', 'stale', ['세계']]);
});
test('정규화: 전 지역 변환, 결측은 0이 아니다, 원본 불변', () => {
  const before = JSON.stringify([DATA, KOREA, STATS]);
  const W = DATA.items.map(c => worldRecord(c, DATA.countries.find(x => x.code === c.c)));
  const K = [...KD.sido, ...KD.sgg].map(u => koreaRecord(u, STATS));
  assert.equal(new Set([...W, ...K].map(r => r.uid)).size, 418 + 246);
  assert.equal(W.filter(r => r.metrics.unPop2025.value !== null).length, 313);
  for (const r of [...W, ...K]) for (const m of Object.values(r.metrics)) {
    if (m.value === null) assert.equal(m.missing, '미포함');
    else for (const k of ['unit', 'asOf', 'scope', 'definition', 'source']) assert(m[k], r.uid + k);
  }
  assert.equal(JSON.stringify([DATA, KOREA, STATS]), before);
});
test('비교: 정의가 다르면 숫자를 견주지 않는다', () => {
  const unit = c => [...KD.sido, ...KD.sgg].find(x => x.code === c);
  const inv = Object.fromEntries(Object.entries(LINKS).map(([w, k]) => [k, w]));
  const kr = c => koreaRecord(unit(c), STATS, inv[c] && world(inv[c]));
  const w = id => worldRecord(world(id));
  assert.equal(compareMetric(kr('11').metrics.resPop, w('tokyo').metrics.unPop2025).status, 'not-comparable');
  const m = { value: 1, unit: '명', asOf: '2025', scope: '행정구역', definition: '인구' };
  for (const [k, v] of [['unit', '천 명'], ['asOf', '2026'], ['scope', '시가지'], ['definition', '상주인구']]) assert.equal(compareMetric(m, { ...m, [k]: v }).status, 'not-comparable', k);
  assert.equal(compareMetric(m, { ...m, value: 0 }).status, 'ok');   /* 진짜 0 은 결측이 아니다 */
  assert(comparePlaces(kr('11'), w('tokyo')).rows.every(r => r.status === 'ok'));
  assert(comparePlaces(w('paris'), w('tokyo')).rows.every(r => r.status === 'ok'));
  assert(comparePlaces(kr('12760'), kr('12130')).rows.every(r => r.status === 'ok'));
  assert.equal(comparePlaces(kr('47130'), w('kyoto')).rows[0].status, 'missing');
  assert.equal(comparePlaces(kr('11'), kr('11110')).warnings.length, 2);
  const ok = PAIRS.filter(p => comparePlaces(kr(p.korea), w(p.world)).rows.every(r => r.status === 'ok')).map(p => p.kname + '–' + p.wname);
  console.log('숫자 비교 가능한 쌍', ok.length, '/', PAIRS.length, ok.join(', '));
  assert.equal(ok.length, 4);
});
test('검사한 기존 주소 수', () => { console.log('기존 앱과 대조한 주소', compared); assert(compared > 3000); });

test('교실 리그는 해시의 league=1만 인식한다', () => {
  assert.equal(route('#league=1').league, true);
  assert.equal(route('#mode=korea&league=1').mode, 'korea');
  for (const hash of ['#mode=world', '#league=0', '#league=abc']) assert.equal(route(hash).league, false);
});

test('지구본 주소: globe=1만 켜고 끄며 기존 주소·문제 주소와 함께 왕복한다', () => {
  assert(KNOWN_KEYS.includes('globe'));
  const base = { mode: 'world', id: 'paris', poi: '', base: 'sat', view: '2d', wb: null };
  assert.equal(buildHash(base), 'city=paris');   /* 기본(평면)은 예전과 똑같다 */
  assert.equal(route('#city=paris').globe, false);
  const gh = buildHash({ ...base, globe: true });
  assert.equal(gh, 'city=paris&globe=1');
  const g = route('#' + gh);
  assert.deepEqual([g.mode, g.key, g.globe, g.base, g.view], ['world', 'paris', true, '', '']);
  assert.equal(route('#globe=1').globe, true); assert.equal(route('#globe=1').mode, 'world');
  assert.equal(route('#globe=0').globe, false); assert.equal(route('#globe=yes').globe, false);
  assert.equal(route('#mode=korea&globe=1').mode, 'korea'); assert.equal(route('#mode=korea&globe=1').globe, true);
  const kh = buildHash({ mode: 'korea', id: '', base: 'sat', view: '2d', wb: null, globe: true });
  assert.equal(kh, 'mode=korea&globe=1');
  assert.equal(route('#' + kh).globe, true);
  /* 문제(이름 숨기기) 주소에도 지구본 상태가 남는다 */
  const qh = buildHash({ mode: 'world', id: 'paris', q: 'w1234567', base: 'terrain', view: '3d', globe: true });
  assert.equal(qh, 'q=w1234567&base=terrain&view=3d&globe=1');
  const q = route('#' + qh);
  assert.deepEqual([q.q, q.globe, q.base, q.view, q.key], ['w1234567', true, 'terrain', '3d', '']);
  assert.equal(buildHash({ q: 'k1234567', base: 'sat', view: '2d' }), 'q=k1234567');
  /* 주소창 정리에서도 지구본 키를 해시로 옮긴다 */
  assert.equal(addressBar('/a/skyview/', '?globe=1&utm=x', { ...base, globe: true }), '/a/skyview/?utm=x#city=paris&globe=1');
});
