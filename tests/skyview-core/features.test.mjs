/* 5대 기능의 순수 로직 시험: 거리·면적, 핀 주소, 단원 프리셋, 비교 지점 목록, P1 이름 누출 수정 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { haversine, pathLength, polygonArea, polygonPerimeter, formatDistance, formatArea, measureResult } from '../../skyview/core/measure.mjs';
import { route, buildHash, parsePin, KNOWN_KEYS } from '../../skyview/core/url.mjs';
import { veil, MASK } from '../../skyview/core/question.mjs';
import { worldCard, worldClusters, globeZoom, limbGap, spreadBadges } from '../../skyview/modes/world.mjs';
import { koreaCard } from '../../skyview/modes/korea.mjs';
import { PRESETS, presetById } from '../../skyview/features/presets.mjs';
import { listChangeSpots, PRESET_SPOTS } from '../../skyview/features/compare-spots.mjs';
import { drawCaptureCard } from '../../skyview/features/capture.mjs';
import { createMeasureTool } from '../../skyview/features/measure-tool.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const data = (f, expr) => vm.runInContext(read(f) + `\n;(${expr})`, vm.createContext({ window: {} }));
const DATA = data('world-city-skyview/world-data.js', 'DATA'), KOREA = data('korea-city-skyview/korea-data.js', 'KOREA');
const STATS = data('korea-city-skyview/korea-stats-2026.js', 'KOREA_STATS');

test('측정: 하버사인 거리·다중 점 거리·다각형 면적/둘레', () => {
  const seoul = [126.978, 37.5665], busan = [129.0756, 35.1796];
  const d = haversine(seoul, busan);
  assert(d > 320e3 && d < 332e3, '서울–부산 ' + d);
  assert.equal(formatDistance(850), '850 m');
  assert.equal(formatDistance(12345), '12.3 km');
  // 적도 부근 0.01°×0.01° 정사각형 ≈ 1.23 km²
  const sq = [[0, 0], [0.01, 0], [0.01, 0.01], [0, 0.01]];
  const a = polygonArea(sq);
  assert(a > 1.20e6 && a < 1.26e6, '면적 ' + a);
  assert.match(formatArea(a), /^1\.2\d km²$/);
  assert(polygonPerimeter(sq) > 4400 && polygonPerimeter(sq) < 4460, '둘레');
  assert.equal(polygonArea([[0, 0], [1, 0]]), 0);
  const r = measureResult('line', [seoul, busan]);
  assert.match(r.text, /거리 3\d\d\.\d km · 2개 지점/);
  assert.match(measureResult('polygon', sq).text, /면적 1\.2\d km² · 둘레 4\.4\d km · 4개 지점/);
  assert.equal(pathLength([]), 0);
});

test('학생 핀 주소: 좌표·줌·레이어·메모·별명을 왕복하고 특수문자에도 끊기지 않는다', () => {
  for (const k of ['pin', 'memo', 'tag']) assert(KNOWN_KEYS.includes(k));
  const state = { mode: 'world', id: 'paris', poi: '', base: 'satlabel', view: '3d', wb: null, pin: { lat: 48.85712, lng: 2.35138, zoom: 12.34, memo: 'A&B=C #1 100% 질문?', tag: 'A팀' } };
  const h = buildHash(state), q = route('#' + h);
  assert.equal(q.mode, 'world'); assert.equal(q.key, 'paris');
  assert.deepEqual(q.pin, { lat: 48.85712, lng: 2.35138, zoom: 12.34 });
  assert.equal(q.memo, 'A&B=C #1 100% 질문?'); assert.equal(q.tag, 'A팀');
  assert.equal(q.base, 'satlabel'); assert.equal(q.view, '3d');
  // 한국: 도시 없이 핀만 있어도 mode를 잃지 않는다
  const kh = buildHash({ mode: 'korea', id: '', base: 'sat', view: '2d', wb: null, pin: { lat: 35.97, lng: 126.71, zoom: 11, memo: '새만금', tag: '' } });
  assert.match(kh, /^mode=korea&pin=/);
  const kq = route('#' + kh); assert.equal(kq.mode, 'korea'); assert.equal(kq.memo, '새만금'); assert.equal(kq.tag, '');
  // 숨기기 주소에는 핀·메모를 싣지 않는다
  const qh = buildHash({ mode: 'world', id: 'paris', q: 'w1234567', base: 'sat', view: '2d', pin: state.pin });
  assert.doesNotMatch(qh, /pin=|memo=|tag=/);
  assert.equal(route('#' + qh).pin, null); assert.equal(route('#' + qh).memo, '');
  // 깨진 핀은 무시
  for (const bad of ['pin=1,2', 'pin=95,10,12', 'pin=37,200,12', 'pin=a,b,c', 'pin=37,127,99']) { const r = route('#' + bad); assert.equal(r.pin, null, bad); }
  assert.equal(parsePin('37.5665,126.978,10.5').zoom, 10.5);
  // 메모는 한 줄·길이 제한
  const long = route('#' + buildHash({ mode: 'world', id: '', base: 'sat', view: '2d', pin: { lat: 1, lng: 1, zoom: 5, memo: '가\n나'.repeat(80), tag: '가'.repeat(40) } }));
  assert(long.memo.length >= 78 && long.memo.length <= 80, 'memo 길이 ' + long.memo.length); assert.equal(long.tag.length, 16); assert(!long.memo.includes('\n')); assert(!long.memo.includes('\r'));
});

test('단원 프리셋: 5개, 필터 값이 각 모드의 실제 값과 맞고 질문이 한 줄로 끝난다', () => {
  assert.equal(PRESETS.length, 5);
  assert.equal(new Set(PRESETS.map(p => p.id)).size, 5);
  const types = new Set(['cap', 'met', 'city', 'third', 'ind', 'tour']), groups = new Set(['cap', 'met', 'city', 'ind', 'tour']);
  const growths = new Set(['up', 'flat', 'down']), cats = new Set(['tour', 'food', 'film', 'ind', 'transit']);
  const stats = new Set(['pop', 'aged', 'chg']), bases = new Set(['sat', 'satlabel', 'topo', 'terrain', 'osm', 'dark']);
  for (const p of PRESETS) {
    for (const k of ['id', 'icon', 'label', 'subject', 'effect', 'question']) assert(p[k], p.id + ' ' + k);
    assert(!/[\r\n]/.test(p.question) && p.question.length <= 90, p.id + ' 질문 한 줄');
    if (p.world.filters.type) assert(types.has(p.world.filters.type), p.id);
    if (p.world.filters.growth) assert(growths.has(p.world.filters.growth), p.id);
    if (p.world.view) assert(['2d', '3d'].includes(p.world.view));
    if (p.world.base) assert(bases.has(p.world.base));
    if (p.korea.filters.cat) assert(cats.has(p.korea.filters.cat), p.id);
    if (p.korea.stat && p.korea.stat !== 'off') assert(stats.has(p.korea.stat), p.id);
    if (p.korea.base) assert(bases.has(p.korea.base));
    // 프리셋이 실제로 결과를 좁히는지 (데이터로 확인)
    if (p.world.filters.type) assert(DATA.items.some(c => groups.has(c.type) && c.type === p.world.filters.type), p.id);
    if (p.world.filters.growth) assert(DATA.items.filter(c => c.un && ((c.un.p50 / c.un.p25 - 1) * 100) < -5).length > 0, p.id);
    if (p.korea.filters.cat) assert(p.korea.filters.cat === 'transit' || KOREA.pois.some(x => x.cat === p.korea.filters.cat), p.id);
  }
  assert.equal(presetById('society').korea.stat, 'chg'); assert.equal(presetById('nope'), null);
});

test('위성 비교 지점: 검증(보관 영상) 3곳 + 현재 관찰 프리셋 4곳, 가짜 과거 없음', () => {
  const fake = { sites: [
    { page: 'world', key: 'singapore', name: '투아스 항만 매립지', lat: 1.24, lng: 103.61, zoom: 14.2, src: 'OSM way/1', note: 'n', q: 'q' },
    { page: 'korea', key: '36110', name: '세종', lat: 36.5, lng: 127.26, zoom: 14, src: 'OSM node/2', note: 'n', q: 'q' },
    { page: 'korea', key: '28185', name: '송도', lat: 37.39, lng: 126.64, zoom: 14, src: 'OSM relation/3', note: 'n', q: 'q' }
  ] };
  const list = listChangeSpots(fake);
  assert.equal(list.length, 7);
  assert.equal(list.filter(s => s.verified).length, 3);
  assert.equal(list.filter(s => !s.verified).length, 4);
  assert.equal(new Set(list.map(s => s.id)).size, 7);
  assert.equal(listChangeSpots(null).length, 4);
  for (const s of list) {
    for (const k of ['id', 'page', 'key', 'title', 'place', 'lat', 'lng', 'zoom', 'src', 'note', 'q']) assert(s[k] !== undefined && s[k] !== '', s.id + ' ' + k);
    assert(/OSM (node|way|relation)\/\d+/.test(s.src), s.id + ' 출처');
    assert(['world', 'korea'].includes(s.page));
    assert(s.note.includes('2014년 2월') || s.verified, s.id + ' 보관본 한계 안내');
    if (!s.verified) { assert.equal(s.verified, false); assert.match(s.note, /볼 수 없|모습이 없|안내/); assert(['dubai', 'shenzhen', '52', '41590'].includes(s.key), s.key); }
  }
  // 검증 지점은 기존 wayback 대상 키와 같아야 한다
  assert.deepEqual(PRESET_SPOTS.map(s => s.id), ['palm-jumeirah', 'shenzhen', 'saemangeum', 'dongtan']);
  assert(!PRESET_SPOTS.some(s => s.verified));
});

test('P1 이름 누출 수정: 옛 이름·이형태·유일 배지·단일 국가·부산진구', () => {
  const cards = DATA.items.map(c => worldCard(c, { country: DATA.countries.find(x => x.code === c.c), continent: '' }));
  const byName = n => cards.find(c => c.name === n);
  const text = c => JSON.stringify(veil(c, 2));
  for (const [n, word] of [['포르투', '포트와인'], ['플젠', '필스너'], ['브루게', '제브뤼헤항'], ['모술', '니네베'], ['튀니스', '카르타고'], ['오스트라바', '오스트라비체']]) {
    assert(!text(byName(n)).includes(word), n + ' 2단계 ' + word);
  }
  // 유일 배지: 2단계에 드러나지 않는다
  assert.notEqual(veil(byName('누산타라'), 2).badge, '신수도 건설지');
  assert.notEqual(veil(byName('세종과학기지'), 2).badge, '극지 연구기지');
  assert.equal(veil(byName('세종과학기지'), 1).country, MASK);
  assert.equal(veil(byName('세종과학기지'), 1).flag, '');
  // 한국 행정단위 배지는 광역/기초로 뭉뚱그린다
  const kcard = (code) => { const u = KOREA.sgg.find(x => x.code === code) || KOREA.sido.find(x => x.code === code); return koreaCard(u, { stats: STATS, children: [], pois: [] }); };
  assert.equal(veil(kcard('11'), 2).badge, '광역자치단체');
  assert.equal(veil(kcard('12'), 2).badge, '광역자치단체');
  assert.equal(veil(kcard('36'), 2).badge, '광역자치단체');
  assert.equal(veil(kcard('26230'), 2).badge, '기초자치단체');
  assert.equal(veil(kcard('12760'), 2).badge, '기초자치단체');
  // 부산진구 1단계 국가 문구에서 상위 '부산'을 가린다
  assert(!veil(kcard('26230'), 1).country.includes('부산'));
  // 3단계에는 실제 배지가 그대로 보인다
  assert.equal(veil(kcard('11'), 3).badge, '특별시');
  assert.equal(veil(byName('누산타라'), 3).badge, '신수도 건설지');
});

/* 글자와 위치만 받아 적는 가짜 그림판 */
function cardTexts (info) {
  const out = [];
  const ctx = new Proxy({ fillText: (t, x, y) => out.push({ t: String(t), x, y }), measureText: t => ({ width: String(t).length * 10 }), createLinearGradient: () => ({ addColorStop () {} }) },
    { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  drawCaptureCard({ title: '이름을 숨긴 곳', subtitle: '수도 · 유럽', hidden: false, step: 0, coords: { lat: 48.8566, lng: 2.3522 }, zoom: 11,
    modeLabel: '세계 도시', baseLabel: '위성', viewLabel: '수직뷰(2D)', measure: null, measurePoints: [], pin: null, spot: [2.3522, 48.8566], credit: 'Esri', ...info }, { getContext: () => ctx });
  return out;
}
test('캡처 카드: 이름 숨기기 중에는 좌표를 적지 않고 글자가 겹치지 않는다', () => {
  const open = cardTexts({}), hidden = cardTexts({ hidden: true, step: 1 });
  assert(open.some(o => o.t.includes('48.8566') && o.t.includes('2.3522')), '평소에는 좌표가 있다');
  assert(!hidden.some(o => /48\.85|2\.35/.test(o.t)), '숨기기 중 좌표 노출');
  assert(hidden.some(o => o.t.includes('이름 숨기기 진행 중')));
  for (const list of [open, hidden]) {
    const left = list.filter(o => o.x === 52), seen = new Set(left.map(o => o.y));
    assert.equal(seen.size, left.length, '같은 자리에 겹친 글자: ' + JSON.stringify(left));
  }
});

test('측정: 거리에서 면적으로 바꾸면 다음 점을 찍지 않아도 면적이 바로 그려진다', () => {
  const src = {}, node = () => ({ hidden: false, textContent: '', disabled: false, addEventListener () {} });
  const map = { style: {}, isStyleLoaded: () => true, getSource: id => src[id], addSource: id => { src[id] = { data: null, setData (d) { this.data = d; } }; }, getLayer: () => true, addLayer () {}, moveLayer () {} };
  const tool = createMeasureTool({ bar: node(), modeEl: node(), valueEl: node(), undoBtn: node(), clearBtn: node(), stopBtn: node(), getMap: () => map });
  tool.start('line');
  for (const [lng, lat] of [[127, 37], [127.1, 37], [127.1, 37.1]]) tool.click({ lng, lat });
  assert.equal(src['measure-area'].data.features.length, 0);
  tool.start('polygon');
  assert.equal(src['measure-area'].data.features.length, 1, '면적');
  assert.equal(src['measure-line'].data.features[0].geometry.coordinates.length, 4, '닫힌 테두리');
  tool.start('line');
  assert.equal(src['measure-area'].data.features.length, 0, '거리로 돌아오면 면적이 사라진다');
});

test('측정 시작 알림: beforeStart가 지구본을 평면으로 되돌리고, 오류가 나도 측정은 시작된다', () => {
  const src = {}, node = () => ({ hidden: false, textContent: '', disabled: false, addEventListener () {} });
  const map = { style: {}, isStyleLoaded: () => true, getSource: id => src[id], addSource: id => { src[id] = { data: null, setData (d) { this.data = d; } }; }, getLayer: () => true, addLayer () {}, moveLayer () {} };
  let calls = 0;
  const tool = createMeasureTool({ bar: node(), modeEl: node(), valueEl: node(), undoBtn: node(), clearBtn: node(), stopBtn: node(), getMap: () => map, beforeStart: () => { calls++; } });
  assert.equal(calls, 0);
  tool.start('line'); assert.equal(calls, 1); assert.equal(tool.isActive(), true);
  tool.start('polygon'); assert.equal(calls, 2);
  tool.stop(); assert.equal(tool.isActive(), false);
  const broken = createMeasureTool({ bar: node(), modeEl: node(), valueEl: node(), undoBtn: node(), clearBtn: node(), stopBtn: node(), getMap: () => map, beforeStart: () => { throw new Error('boom'); } });
  broken.start('line'); assert.equal(broken.isActive(), true, '알림이 실패해도 측정은 켜진다');
});

test('세계 배지: 멀리서는 대륙별 개수, 가까이서는 나라·지역별 개수, 숨기면 개수만', () => {
  const coMap = new Map(DATA.countries.map(c => [c.code, c]));
  const contName = Object.fromEntries(DATA.continents.map(c => [c.k, c.name]));
  const proj = scale => ([lng, lat]) => ({ x: (lng + 180) * scale, y: (90 - lat) * scale });
  /* 1. 멀리서(zoom 1.2): 대륙 배지 6개, 남극(1곳)은 빠진다 */
  const far = worldClusters(DATA.items, { countries: coMap, continentName: contName, project: proj(2), zoom: 1.2 });
  assert.equal(far.length, 6);
  assert.equal(far.reduce((s, c) => s + c.count, 0), 417);
  assert(far.every(c => c.kind === 'region' && c.label && c.count >= 2));
  assert(far.some(c => c.label === '아시아') && far.some(c => c.label === '유럽'));
  for (const c of far) {
    assert(c.bounds[0] <= c.lng && c.lng <= c.bounds[2] + 0.001, c.label + ' 경도');
    assert(c.bounds[1] <= c.lat && c.lat <= c.bounds[3], c.label + ' 위도');
  }
  /* 이름 숨기기: 나라·도시·대륙 이름과 코드가 하나도 없다 */
  const hiddenFar = worldClusters(DATA.items, { countries: coMap, continentName: contName, project: proj(2), zoom: 1.2, veiled: true });
  assert.deepEqual(hiddenFar.map(c => c.count), far.map(c => c.count));
  assert(hiddenFar.every(c => c.label === '' && c.kind === 'mixed' && c.veiled === true));
  assert(!/아시아|유럽|아프리카|미국|중국|서울|파리|KR|US|JP/.test(JSON.stringify(hiddenFar)));
  /* 2. 가까이서(zoom 3): 화면에서 가까운 같은 대륙 점끼리 묶고, 한 나라만 모이면 나라 배지 */
  const mk = (id, code, lat, lng, type = 'met') => ({ id, c: code, lat, lng, type });
  const countries = new Map([['AA', { code: 'AA', name: '가라국', continent: 'asia' }], ['BB', { code: 'BB', name: '나라국', continent: 'asia' }], ['CC', { code: 'CC', name: '다라국', continent: 'europe' }]]);
  const names = { asia: '아시아', europe: '유럽' };
  const screen = ([lng, lat]) => ({ x: lng * 10, y: -lat * 10 });
  const near = [mk('a1', 'AA', 10, 10), mk('a2', 'AA', 10.5, 10.5), mk('b1', 'BB', 10.2, 10.4), mk('c1', 'CC', 40, 40), mk('c2', 'CC', 40.3, 40.3), mk('d1', 'AA', 70, 70)];
  const mid = worldClusters(near, { countries, continentName: names, project: screen, zoom: 3, threshold: 20 });
  const aa = mid.find(c => c.count === 3);
  assert(aa && aa.kind === 'region' && aa.label === '아시아', '같은 대륙 여러 나라 → 대륙 배지');
  const cc = mid.find(c => c.label === '다라국');
  assert(cc && cc.kind === 'country' && cc.count === 2, '한 나라만 → 나라 배지');
  assert(!mid.some(c => c.count === 1), '혼자인 도시는 배지가 아니다');
  const hiddenMid = worldClusters(near, { countries, continentName: names, project: screen, zoom: 3, threshold: 20, veiled: true });
  assert(hiddenMid.every(c => c.label === '' && c.kind === 'mixed' && c.veiled));
  assert(!/가라국|나라국|다라국|아시아|유럽|AA|BB|CC/.test(JSON.stringify(hiddenMid)));
  /* 3. 지구 반대편·화면 밖(project null)은 빠진다 */
  const half = worldClusters(near, { countries, continentName: names, project: ([lng, lat]) => (lng > 30 ? null : { x: lng * 10, y: -lat * 10 }), zoom: 3, threshold: 20 });
  assert.equal(half.length, 1); assert.equal(half[0].count, 3);
  assert.deepEqual(worldClusters([], { countries, continentName: names, project: screen, zoom: 3 }), []);
  assert.deepEqual(worldClusters(near.slice(0, 1), { countries, continentName: names, project: screen, zoom: 3 }), []);
});

test('지구본 크기: 정한 지름이 되는 축척을 화면 높이·위도와 상관없이 되짚는다', () => {
  /* 축척 → 화면 지름을 거꾸로 셈해 확인한다(시야각 36.87°라 눈높이는 화면 높이의 1.5배) */
  const shown = (zoom, height, lat) => { const R = 512 * 2 ** zoom / (2 * Math.PI) / Math.cos(lat * Math.PI / 180), D = height * 1.5; return 2 * D * R / Math.sqrt(D * D + 2 * D * R); };
  for (const [diameter, height] of [[461, 720], [691, 1080], [281, 844], [160, 390]]) for (const lat of [0, 11, -33, 48.9, 64])
    assert(Math.abs(shown(globeZoom({ diameter, height, lat }), height, lat) - diameter) < 0.01, [diameter, height, lat].join());
});

test('지평선 여백: 한가운데는 반지름만큼, 테두리는 0, 뒤편은 음수', () => {
  const horizon = Math.cos(70 * Math.PI / 180), focal = 1080, at = deg => limbGap(Math.cos(deg * Math.PI / 180), horizon, focal);
  assert(Math.abs(at(0) - focal * Math.tan(20 * Math.PI / 180)) < 1e-6, '가운데 = 화면 반지름');
  assert(Math.abs(at(70)) < 1e-6, '테두리');
  assert(at(71) < 0 && at(120) < 0 && at(180) < 0, '뒤편');
  for (let d = 5; d <= 70; d += 5) assert(at(d) < at(d - 5), '테두리로 갈수록 줄어든다 ' + d);
});

test('배지 자리: 겹치지 않게 밀고, 안전 여백 안에 두고, 떨어져 있으면 그대로 둔다', () => {
  const clash = (list, at, gap) => { for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++)
    if (Math.abs(at[i].x - at[j].x) < (list[i].w + list[j].w) / 2 + gap - 0.5 && Math.abs(at[i].y - at[j].y) < (list[i].h + list[j].h) / 2 + gap - 0.5) return [i, j]; return null; };
  const far = [{ x: 100, y: 100, w: 110, h: 38 }, { x: 300, y: 260, w: 110, h: 38 }], wide = { left: 0, top: 0, right: 800, bottom: 600 };
  assert.deepEqual(spreadBadges(far, wide), [{ x: 100, y: 100 }, { x: 300, y: 260 }], '겹치지 않으면 제자리');
  /* 똑같은 자리에 겹쳐도 갈라지고, 위아래 순서는 바뀌지 않는다 */
  const same = spreadBadges([{ x: 200, y: 200, w: 110, h: 38 }, { x: 200, y: 200, w: 110, h: 38 }], wide);
  assert.equal(clash([{ w: 110, h: 38 }, { w: 110, h: 38 }], same, 6), null);
  const pair = spreadBadges([{ x: 200, y: 210, w: 110, h: 38 }, { x: 210, y: 190, w: 110, h: 38 }], wide); assert(pair[1].y < pair[0].y);
  /* 휴대폰(왼쪽 '다른 자료' 탭·오른쪽 지도 단추)과 넓은 화면에서, 뭉친 대륙 6개를 여러 배치로 */
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const block = { left: 324, top: 418, right: 390, bottom: 624 };
  for (let n = 0; n < 400; n++) {
    const phone = n % 2 === 0, area = phone ? { left: 46, top: 219, right: 384, bottom: 651, blocks: [block] } : { left: 8, top: 112, right: 890, bottom: 496 };
    const cx = phone ? 195 : 462, cy = phone ? 422 : 360, list = Array.from({ length: 6 }, () => ({ x: cx + (rnd() - 0.5) * 170, y: cy + (rnd() - 0.5) * 170, w: 74 + rnd() * 60, h: 38 }));
    const at = spreadBadges(list, area);
    assert.equal(clash(list, at, 6), null, `배치 ${n} 겹침`);
    at.forEach((p, i) => { const b = list[i], L = p.x - b.w / 2, R = p.x + b.w / 2, T = p.y - b.h / 2, B = p.y + b.h / 2;
      assert(L >= area.left - 0.5 && R <= area.right + 0.5 && T >= area.top - 0.5 && B <= area.bottom + 0.5, `배치 ${n} 안전 여백 밖`);
      if (phone) assert(!(L < block.right - 0.5 && R > block.left + 0.5 && T < block.bottom - 0.5 && B > block.top + 0.5), `배치 ${n} 지도 단추와 겹침`); });
  }
});
