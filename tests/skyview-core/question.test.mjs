/* 이름 숨기기와 통합 화면 구성 시험. 실행: node --test tests/skyview-core/*.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { veil, nameTerms, redact, placeCode, idFromCode, SAFE_BASEMAPS, MASK } from '../../skyview/core/question.mjs';
import { route, buildHash } from '../../skyview/core/url.mjs';
import { ASSETS } from '../../skyview/core/assets.mjs';
import { BASEMAPS, CREDIT_TEXT } from '../../skyview/core/basemap.mjs';
import { worldCard } from '../../skyview/modes/world.mjs';
import { koreaCard, STAT_DEFS } from '../../skyview/modes/korea.mjs';
import { SEARCH_EXTRA } from '../../skyview/modes/world-search.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const data = (f, expr) => vm.runInContext(read(f) + `\n;(${expr})`, vm.createContext({ window: {} }));
const DATA = data('world-city-skyview/world-data.js', 'DATA'), KOREA = data('korea-city-skyview/korea-data.js', 'KOREA');
const STATS = data('korea-city-skyview/korea-stats-2026.js', 'KOREA_STATS'), PAIRS = data('skyview-common/skyview-pairs.js', 'SKYVIEW_PAIRS');
const WP = data('world-city-skyview/world-photos.js', 'WORLD_PHOTOS'), KP = data('korea-city-skyview/korea-photos.js', 'KOREA_PHOTOS');
const TR = data('korea-city-skyview/korea-transit.js', 'KOREA_TRANSIT').points.map(p => ({ ...p, cat: 'transit' }));
const pois = [...KOREA.pois, ...TR];

const cards = [
  ...DATA.items.map(c => {
    const country = DATA.countries.find(x => x.code === c.c);
    return worldCard(c, { country, continent: DATA.continents.find(x => x.k === country.continent).name, photo: WP.find(p => p.id === c.id) || null,
      links: [{ href: '#city=' + c.id, text: c.name }], questions: PAIRS.filter(p => p.world === c.id).map(p => p.question) });
  }),
  ...[...KOREA.sido, ...KOREA.sgg].map(u => {
    const kids = u.code.length === 2 ? KOREA.sgg.filter(x => x.si === u.code) : [];
    return koreaCard(u, { stats: STATS, photo: KP.find(p => p.id === u.code) || null, links: [{ href: '#r=' + u.code, text: u.name }], children: kids,
      pois: pois.filter(p => p.code === u.code || kids.some(k => k.code === p.code)), questions: PAIRS.filter(p => p.korea === u.code).map(p => p.question) });
  })
];
const texts = v => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(texts) : []);
/* 이름이 드러났는지 보는 규칙은 redact()와 같다: 한글 이름은 어절 시작에 있을 때만 노출로 본다
   ('광명시'의 '광명'이 일반 명사 '관광명소' 가운데에 있는 것은 정답 노출이 아니다) */
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const shows = (v, t) => texts(v).some(s => (/[가-힣]/.test(t) ? new RegExp('(?<![가-힣])' + escRe(t.replace(/\s+/g, ''))).test(s.replace(/\s+/g, '')) : new RegExp('(?<![a-z])' + t.replace(/[^a-z0-9 ]/gi, '.') + '(?![a-z])', 'i').test(s)));

test('이름 공개 전에는 어느 지역에서도 이름이 카드에 남지 않는다 (664곳 × 3단계)', () => {
  assert.equal(cards.length, 664);
  for (const c of cards) for (const step of [0, 1, 2]) {
    const v = veil(c, step);
    for (const t of nameTerms(c)) assert(!shows(v, t), `${c.name} ${step}단계에 '${t}' 노출`);
    assert.deepEqual([v.pois, v.photo, v.links, v.gmap, v.en, v.wayback], [[], null, [], null, '', '']);
  }
});
test('공개 순서: 국가 → 설명 → 이름', () => {
  for (const c of cards) {
    const [a, b, d, e] = [0, 1, 2, 3].map(s => veil(c, s));
    assert.deepEqual([a.country, a.flag, a.badge, a.note, a.facts, a.questions, a.sources, a.extra], ['', '', '', '', [], [], [], ''], c.name);
    assert(b.country, c.name); assert.deepEqual([b.badge, b.note, b.facts, b.questions, b.sources, b.extra], ['', '', [], [], [], ''], c.name);
    assert(d.country === b.country && (d.note || d.facts.length), c.name);
    assert.equal(e, c);
  }
});
test('하위 지명(일반구·소속 시·군·구)은 이름을 공개할 때만 나온다', () => {
  assert(!veil(cards.find(c => c.name === '경기도'), 2).facts.some(f => f.value.includes('수원')));
  assert(!veil(cards.find(c => c.name === '수원특례시'), 2).facts.some(f => f.value.includes('팔달')));
  assert(cards.find(c => c.name === '수원특례시').facts.some(f => f.value.includes('팔달')));
});
test('도시국가: 나라 이름이 답이면 나라 이름과 국기도 가린다', () => {
  const sg = veil(cards.find(c => c.name === '싱가포르'), 1);
  assert(sg.country.includes(MASK)); assert.equal(sg.flag, '');
  assert.equal(veil(cards.find(c => c.name === '파리'), 1).country, '프랑스 · 유럽');
});
test('줄여 부르는 이름도 가리고 다른 낱말은 건드리지 않는다', () => {
  assert.equal(redact('리우의 해변', nameTerms({ name: '리우데자네이루' })), MASK + '의 해변');
  assert.equal(redact('우수한 항구', nameTerms({ name: '우수아이아' })), '우수한 항구');
  assert.equal(redact('화순 고인돌, 화순군청', nameTerms({ name: '화순군' })), `${MASK} 고인돌, ${MASK}청`);
  assert.equal(redact('현장: 관광명소 1', nameTerms({ name: '광명시' })), '현장: 관광명소 1');   /* 낱말 가운데는 건드리지 않는다 */
});
test('한국 광명시 2단계에 고정 분류명 관광명소가 그대로 보인다', () => {
  const v = veil(cards.find(c => c.name === '광명시'), 2);
  const facts = v.facts.map(f => f.value).join(' ');
  assert(facts.includes('관광명소'), facts); assert(!facts.includes('관' + MASK + '소'), facts);
});
test('1단계 국가·권역 문구는 부분 마스킹 없이 토큰 전체를 가린다 (6곳)', () => {
  const want = [['world', '포르투', '○○ · 유럽'], ['world', '알제', '○○ · 아프리카'], ['korea', '세종시', '대한민국 · ○○ · 충청권'],
    ['korea', '제주특별자치도', '대한민국 · 호남권'], ['korea', '제주시', '대한민국 · ○○ · 호남권'], ['korea', '강원특별자치도', '대한민국 · ○○']];
  for (const [mode, name, country] of want) {
    const c = cards.find(x => x.mode === mode && x.name === name);
    assert.equal(veil(c, 1).country, country, name);
  }
  /* 포르투 2단계 본문도 '○○갈'처럼 남지 않는다 */
  assert(!texts(veil(cards.find(c => c.name === '포르투'), 2)).join(' ').includes('○○갈'));
  for (const c of cards) for (const step of [1, 2]) {
    const v = veil(c, step);
    assert(!v.country.includes('(제주 포함)'), `${c.name} ${step}단계에 (제주 포함) 노출`);
    assert(!/[가-힣]○|○[가-힣]/.test(v.country), `${c.name} ${step}단계 국가 문구 부분 마스킹: ${v.country}`);
  }
});
test('설명문에 적힌 새 이름·옛 이름도 가리고, 강·산 같은 추론 단서는 남긴다', () => {
  for (const [n, hide, keep] of [['포트엘리자베스', '그케베라', '알고아만'], ['룩소르', '테베', '나일강'], ['뉴델리', '델리', '야무나강'], ['부다페스트', '페스트', '다뉴브강'], ['광저우', '캔톤', '주강'], ['후쿠오카', '하카타', '규슈'], ['여수', '여천', '석유화학']]) {
    const c = cards.find(x => x.name === n), t = texts(veil(c, 2)).join(' ');
    assert(texts(c).join(' ').includes(hide), n + ' 원문'); assert(!t.includes(hide), `${n} 2단계에 '${hide}' 노출`); assert(t.includes(keep), n + ' 단서');
  }
});
test('문제 코드: 겹치지 않고 되돌릴 수 있으며 이름이 드러나지 않는다', () => {
  const W = DATA.items.map(c => c.id), K = [...KOREA.sido, ...KOREA.sgg].map(u => u.code), seen = new Set();
  for (const [mode, ids] of [['world', W], ['korea', K]]) for (const id of ids) {
    const q = placeCode(mode, id), h = buildHash({ mode, id, q, base: 'terrain', view: '3d', poi: 'x', st: 'pop' }), r = route('#' + h);
    assert(!seen.has(q)); seen.add(q);
    assert.equal(h, `q=${q}&base=terrain&view=3d`);
    assert.deepEqual([r.mode, r.q, r.key, r.base, r.view], [mode, q, '', 'terrain', '3d']);
    assert.equal(idFromCode(q, mode, ids), id);
  }
  assert.equal(route('#q=k').mode, 'korea'); assert.equal(route('#q=k').badQ, undefined);
  /* 깨진 코드는 이름을 드러내지 않고 '도시 없는 숨기기'로 연다 */
  for (const [h, q] of [['#q=엉터리', 'w'], ['#q=w123', 'w'], ['#q=k12', 'k'], ['#q=', 'w']]) { const r = route(h); assert.deepEqual([r.q, r.badQ, r.key], [q, true, ''], h); }
  assert.equal(route('#city=paris&q=' + placeCode('korea', '11')).key, '');
});
test('숨기는 동안 쓰는 배경지도에는 지명 레이어가 없다', () => {
  assert.deepEqual(SAFE_BASEMAPS, ['sat', 'terrain']);
  for (const id of SAFE_BASEMAPS) assert(BASEMAPS.find(b => b.id === id).layers.every(l => ['satellite', 'terrainPhys', 'terrainRelief', 'terrainHill'].includes(l)));
});
test('기존 앱에서 옮긴 정의가 그대로다: 배경지도·출처·검색어·통계 단계', () => {
  const grab = (f, name, end) => { const s = read(f), a = s.indexOf(`const ${name} = `); return vm.runInNewContext('(' + s.slice(a + `const ${name} = `.length, s.indexOf(end, a) + end.length - 1) + ')'); };
  const J = x => JSON.parse(JSON.stringify(x)), w = 'world-city-skyview/index.html', k = 'korea-city-skyview/index.html';
  assert.deepEqual(J(BASEMAPS), J(grab(w, 'BASEMAPS', '];')));
  assert.deepEqual(BASEMAPS.map(b => b.id), J(grab(k, 'BASEMAPS', '];')).map(b => b.id));
  assert.deepEqual(J(CREDIT_TEXT), J(grab(w, 'CREDIT_TEXT', '};')));
  assert.deepEqual(J(SEARCH_EXTRA), J(grab(w, 'SEARCH_EXTRA', '};')));
  assert.deepEqual(J(STAT_DEFS), J(grab(k, 'STAT_DEFS', '\n};')));
});
test('화면이 읽는 파일은 모두 공개 목록에 있다', () => {
  const files = new Set(JSON.parse(read('scripts/public-files.json')).files);
  for (const f of Object.values(ASSETS)) assert(files.has(f.split('?')[0]), f);
  const seen = new Set();
  (function walk (f) {
    if (seen.has(f)) return; seen.add(f); assert(files.has(f), f);
    if (f.endsWith('.mjs')) for (const m of read(f).matchAll(/from '(\.[^']+)'/g)) walk(path.posix.join(path.posix.dirname(f), m[1]));
  })('skyview/app.mjs');
  assert(files.has('skyview/index.html') && files.has('skyview/app.css'));
});
