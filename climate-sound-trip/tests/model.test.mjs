/* 실행: node --test climate-sound-trip/tests/model.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { REGIONS, ORDER, BASE, GROUPS, ZONES, CALLS, OFTEN, WEATHER, seasonIds, seasonOf, firstSeason, now, daily, compare, signed, story, solar, weather, clock, wrap, makeQuiz, zone, position, animalsAt, pickAnimal, pause } from '../core/model.mjs';
import { MEDIA } from '../data/media.mjs';
import { SCENES } from '../core/scenery.mjs';
import { soundMix, soundNames, VOICE_NAMES } from '../core/sound.mjs';
import { worldMap, project, PARALLELS } from '../core/chart.mjs';

const all = ORDER.flatMap(id => seasonIds(id).map(k => [id, k, seasonOf(id, k)]));
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} ≈ ${b}`);

test('지역 12곳과 계절 구성이 맞다', () => {
  assert.equal(ORDER.length, 12); assert.equal(new Set(ORDER).size, 12); assert.equal(BASE, 'hwasun');
  assert.deepEqual(ORDER.map(id => REGIONS[id].code), ['Af', 'Aw', 'BWh', 'Cs', 'ET', 'Cwa', 'Cfb', 'BS', 'Dfb', 'EF', 'Cfa', 'H']);
  assert.deepEqual(ORDER.map(id => seasonIds(id).length), [1, 2, 1, 2, 2, 4, 2, 2, 2, 2, 2, 1]);
  assert.deepEqual(GROUPS.flatMap(g => g[1]).sort(), [...ORDER].sort(), '묶음 단추에 빠지거나 겹친 지역이 없다'); assert.equal(firstSeason('hwasun'), 'summer');
  for (const [id, , s] of all) assert.ok(REGIONS[BASE].seasons[s.vs], `${id} 비교할 화순 계절`);
  for (const id of ORDER) { assert.equal(REGIONS[id].facts.length, 2); assert.ok(REGIONS[id].ask.endsWith('?')); if (seasonIds(id).length < 2) assert.ok(REGIONS[id].noSeason); }
  for (const id of ORDER) assert.equal(REGIONS[id].check, undefined, `${id}에 [교사 대조 필요] 표시가 남아 있다`);
});
test('기온·습도는 24개이고 값이 물리적으로 가능하다', () => {
  for (const [id, k, s] of all) {
    assert.equal(s.temp.length, 24, id + k); assert.equal(s.hum.length, 24, id + k);
    assert.ok(s.hum.every(v => v >= 5 && v <= 100)); assert.ok(s.temp.every(v => v >= -40 && v <= 50));
    for (let h = 0; h < 24; h++) assert.ok(Math.abs(s.temp[h] - s.temp[(h + 1) % 24]) <= 4, `${id} ${k} ${h}시 기온이 한 시간에 4도 넘게 뛰지 않는다`);
    for (const w of WEATHER) for (const [h, v] of s[w] || []) { assert.ok(h >= 0 && h <= 24 && v >= 0 && v <= 1); }
    assert.ok(SCENES[id].colors[k], `${id} ${k} 풍경 색`);
  }
});
test('기후 특징이 데이터에 드러난다', () => {
  const range = (id, k) => daily(seasonOf(id, k)).range, mean = l => l.reduce((a, b) => a + b) / l.length, rainy = s => Math.max(0, ...(s.rain || []).map(r => r[1]));
  assert.ok(all.every(([id, , s]) => id === 'sahara' || daily(s).range < range('sahara')), '사하라의 일교차가 가장 크다');
  assert.ok(range('manaus') > REGIONS.manaus.annual && range('serengeti', 'dry') > REGIONS.serengeti.annual, '열대는 일교차 > 연교차');
  assert.ok(range('hwasun', 'summer') < REGIONS.hwasun.annual && range('svalbard', 'summer') < REGIONS.svalbard.annual, '중·고위도는 연교차 > 일교차');
  const squall = m => weather(seasonOf('manaus', 'all'), m).rain;
  assert.ok(squall(15 * 60 + 30) > .9 && squall(12 * 60) === 0 && squall(18 * 60) === 0, '스콜은 오후 2~5시 무렵');
  assert.equal(rainy(seasonOf('santorini', 'summer')), 0); assert.ok(rainy(seasonOf('santorini', 'winter')) > .3);
  assert.equal(rainy(seasonOf('serengeti', 'dry')), 0); assert.ok(rainy(seasonOf('serengeti', 'wet')) > .5);
  assert.ok(mean(seasonOf('santorini', 'winter').temp) > 0 && mean(seasonOf('svalbard', 'summer').temp) < 10);
  near(mean(seasonOf('hwasun', 'summer').temp) - mean(seasonOf('hwasun', 'winter').temp), REGIONS.hwasun.annual, 3, '화순의 두 계절 차이가 연교차와 어긋나지 않는다');
});
test('해의 고도: 백야·극야와 일출·일몰', () => {
  for (let m = 0; m < 1440; m += 10) {
    assert.ok(solar(REGIONS.svalbard, seasonOf('svalbard', 'summer'), m).alt > 0, '백야'); assert.ok(solar(REGIONS.svalbard, seasonOf('svalbard', 'winter'), m).alt < -6, '극야');
  }
  assert.equal(solar(REGIONS.svalbard, seasonOf('svalbard', 'summer'), 0).polar, 'day'); assert.equal(solar(REGIONS.svalbard, seasonOf('svalbard', 'winter'), 0).polar, 'night');
  near(solar(REGIONS.manaus, seasonOf('manaus', 'all'), 0).dayLength, 727, 6, '적도 부근 춘분의 낮 길이(분)');
  const w = solar(REGIONS.hwasun, seasonOf('hwasun', 'winter'), 0), s = solar(REGIONS.hwasun, seasonOf('hwasun', 'summer'), 0); assert.ok(w.dayLength < 640 && s.dayLength > 800);
});
test('이야기는 하루 동안 5번 이상 바뀌고 자정부터 빈틈이 없다', () => {
  for (const [id, k, s] of all) {
    assert.equal(s.story[0][0], 0); const seen = new Set(); for (let m = 0; m < 1440; m += 15) seen.add(story(s, m));
    assert.equal(seen.size, s.story.length, id + k); assert.ok(seen.size >= 5); for (const t of seen) assert.ok(t.length <= 48, `${t.length}자: ${t}`);
  }
});
test('화순 비교는 화면의 두 숫자를 뺀 값과 같다', () => {
  for (const [id, k] of all) for (let m = 0; m < 1440; m += 37) { const a = now(id, k, m), b = now(BASE, 'winter', m), d = compare(a, b); assert.equal(d.temp, a.temp - b.temp); assert.equal(d.hum, a.hum - b.hum); }
  assert.deepEqual([signed(3), signed(-3), signed(0)], ['+3', '−3', '±0']); assert.equal(clock(wrap(-60)), '23:00');
});
test('퀴즈는 어느 시각·계절에도 정답이 하나뿐이다', () => {
  /* 새로 더한 곳은 계절을 한꺼번에 여름·겨울로 바꿔 본다 */
  for (const rest of ['summer', 'winter']) for (const sg of seasonIds('serengeti')) for (const st of seasonIds('santorini')) for (const sv of seasonIds('svalbard')) for (const hw of seasonIds('hwasun')) for (let m = 0; m < 1440; m += 30) {
    const seasons = { manaus: 'all', sahara: 'all', quito: 'all', serengeti: sg, santorini: st, svalbard: sv, hwasun: hw, london: rest, ulaanbaatar: rest, sapporo: rest, sejong: rest, sydney: rest }, z = makeQuiz(m, seasons);
    assert.equal(z.length, 3);
    for (const q of z) { assert.equal(q.options.filter(o => o.ok).length, 1); assert.ok(q.options.length >= 3, `${clock(m)} 보기 ${q.options.length}개`); assert.equal(new Set(q.options.map(o => o.text)).size, q.options.length); assert.ok(q.why.length > 20); }
  }
});
test('소리: 날씨에 맞는 합성음만 나온다', () => {
  const at = (id, k, m) => soundNames(id, soundMix(id, weather(seasonOf(id, k), m)));
  assert.deepEqual(at('manaus', 'all', 930).slice(0, 2), ['스콜 빗소리', '먼 천둥']); assert.ok(at('manaus', 'all', 60).includes('풀벌레'));
  assert.equal(at('sejong', 'winter', 720)[0], '눈보라'); assert.equal(at('sydney', 'winter', 600)[0], '파도'); assert.ok(at('sydney', 'summer', 950).some(n => /빗소리/.test(n)));
  assert.equal(at('sahara', 'all', 900)[0], '사막 바람'); assert.equal(at('santorini', 'summer', 600)[0], '파도'); assert.equal(at('svalbard', 'winter', 420)[0], '칼바람'); assert.ok(at('hwasun', 'winter', 840).includes('산바람'));
});
test('현장 자료: 사진 출처와 유튜브 링크 형식', () => {
  for (const id of ORDER) {
    const m = MEDIA[id]; assert.ok(m.sky.startsWith('../skyview/#'), id); assert.ok(m.photos.length >= 1 && m.photos.length <= 2, `${id} 사진 1~2장`);
    for (const p of m.photos) {
      assert.ok(p.author && p.alt && p.caption); assert.match(p.license, /^CC (BY|BY-SA) \d\.\d( DE)?$/); assert.match(p.licenseUrl, /^https:\/\/creativecommons\.org\/licenses\//); assert.match(p.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      assert.ok(statSync(new URL('../' + p.src, import.meta.url)).size > 20000);
    }
    for (const x of [m.field, m.song]) { assert.equal(x.kind, 'direct', `${id} ${x.label}`); assert.match(x.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/); }
  }
});
test('남반구는 계절이 반대이고 북반구와 해의 길이도 반대다', () => {
  const mean = s => s.temp.reduce((a, b) => a + b) / 24;
  for (const [id, r] of Object.entries(REGIONS)) {
    const s = r.seasons.summer, w = r.seasons.winter; if (!s || !w) continue; const south = r.lat < 0;
    assert.ok(mean(s) > mean(w), `${id} 여름이 더 따뜻하다`); assert.ok(south ? s.month === 1 && w.month === 7 : s.month >= 7 && s.month <= 8 && [12, 1].includes(w.month), `${id} 여름은 ${south ? 1 : 7}월`);
    assert.ok(solar(r, s, 720).dayLength > solar(r, w, 720).dayLength, `${id} 여름 낮이 더 길다`); assert.equal(s.vs, south ? 'winter' : id === BASE ? 'winter' : 'summer', `${id} 여름은 같은 달의 화순과 비교`);
  }
  assert.deepEqual(['sejong', 'sydney'].map(id => REGIONS[id].seasons.summer.label), ['여름(1월)', '여름(1월)']);
  for (const id of ['london', 'ulaanbaatar', 'sapporo', 'sejong', 'sydney']) near(mean(REGIONS[id].seasons.summer) - mean(REGIONS[id].seasons.winter), REGIONS[id].annual, 3, `${id} 두 계절 차이와 연교차`);
  assert.ok(daily(seasonOf('quito', 'all')).range > REGIONS.quito.annual && Math.max(...seasonOf('quito', 'all').temp) < 22, '키토: 일교차 > 연교차, 한낮에도 서늘');
  assert.ok(REGIONS.sapporo.annual > REGIONS.london.annual && REGIONS.london.lat > REGIONS.sapporo.lat, '런던은 더 북쪽이지만 연교차가 작다');
});
test('시간대와 서머타임, 화순과의 시차', () => {
  const z = (id, k) => { const v = zone(id, k); return [v.utc, v.dst, v.late]; };
  assert.deepEqual(z('london', 'summer'), [1, true, 8]); assert.deepEqual(z('london', 'winter'), [0, false, 9]); assert.deepEqual(z('sydney', 'summer'), [11, true, -2]); assert.deepEqual(z('sydney', 'winter'), [10, false, -1]);
  assert.deepEqual(z('ulaanbaatar', 'summer'), [8, false, 1]); assert.deepEqual(z('sapporo', 'winter'), [9, false, 0]); assert.deepEqual(z('quito', 'all'), [-5, false, 14]); assert.deepEqual(z('sejong', 'summer'), [-3, false, 12]);
  assert.equal(zone('sydney', 'summer').gap, '화순보다 2시간 빠름'); assert.equal(zone('quito', 'all').label, 'UTC−5'); assert.equal(zone('hwasun', 'summer').gap, '화순과 같음');
  assert.ok(REGIONS.sejong.note.includes('현지 시각은 UTC−3으로 두었습니다.')); assert.ok(REGIONS.sejong.note.includes('EF') && REGIONS.sejong.note.includes('ET'));
});
test('동물 소리: 지역 × 계절 × 시각에 맞게 고른다', () => {
  const names = (id, k, h) => animalsAt(id, k, h * 60).map(a => a.name), has = (id, k, h, list) => assert.deepEqual(names(id, k, h).sort(), [...list].sort(), `${id} ${k} ${h}시`);
  has('manaus', 'all', 9, ['열대 새']); has('manaus', 'all', 22, ['개구리', '숲 풀벌레']); has('manaus', 'all', 15.5, []);   /* 스콜 때는 새가 숨는다 */
  has('serengeti', 'dry', 8, ['초원 새', '초원 비둘기']); has('serengeti', 'dry', 22, ['풀벌레']); has('sahara', 'all', 14, []); has('sahara', 'all', 22, ['밤 귀뚜라미']);
  has('santorini', 'summer', 11, ['갈매기']); has('svalbard', 'summer', 0, ['바닷새', '얼음 갈라지는 소리']); has('svalbard', 'winter', 12, ['얼음 갈라지는 소리']);
  has('hwasun', 'summer', 13, ['여름 매미']); has('hwasun', 'spring', 10, ['봄 새']); has('hwasun', 'autumn', 21, ['귀뚜라미']); has('hwasun', 'winter', 12, []);
  has('london', 'summer', 8, ['공원 새', '비둘기']); has('ulaanbaatar', 'summer', 12, ['초원 새', '말발굽']); has('sapporo', 'summer', 6, ['뻐꾸기', '숲 새']); has('sapporo', 'winter', 12, []);
  has('sejong', 'summer', 12, ['남극 바닷새', '얼음 갈라지는 소리']); has('sejong', 'winter', 12, ['얼음 갈라지는 소리']); has('sydney', 'summer', 11, ['여름 매미', '갈매기']); has('sydney', 'summer', 15.6, []); has('quito', 'all', 9, ['안데스 새']);
});
test('동물 소리: 모든 소리에 합성기와 그림이 있고 고르기·쉬는 시간이 범위 안이다', () => {
  assert.deepEqual(Object.keys(CALLS).sort(), [...VOICE_NAMES].sort());
  for (const [id, k, s] of all) for (const [call, when, name, weight] of s.wild) { assert.ok(CALLS[call] && ['day', 'night', 'any'].includes(when) && name && weight > 0, `${id} ${k} ${call}`); }
  const list = animalsAt('sejong', 'summer', 720); assert.equal(pickAnimal(list, () => 0).name, '남극 바닷새'); assert.equal(pickAnimal(list, () => .99).name, '얼음 갈라지는 소리'); assert.equal(pickAnimal([]), null);
  for (const [k, [, a, b]] of Object.entries(OFTEN)) { assert.equal(pause(k, () => 0), a); assert.ok(pause(k, () => .999) < b); } assert.ok(OFTEN.calm[1] > OFTEN.normal[2], '조용함은 늘 보통보다 뜸하다');
});
/* 지도 경로에서 핀까지의 거리. 음영 안이면 0 */
function gap (svg) {
  const d = /class="zone"[^>]* d="([^"]+)"/.exec(svg)[1], [X, Y] = /class="pin" transform="translate\(([\d.]+) ([\d.]+)\)/.exec(svg).slice(1).map(Number), rings = []; let c = [0, 0], cur;
  const go = (x, y) => { c = [x, y]; cur.push([x / 10, y / 10]); };
  for (const [, k, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) || []).map(Number), rel = k === k.toLowerCase(), K = k.toUpperCase();
    if (K === 'M') rings.push(cur = []);
    if (K === 'M' || K === 'L') for (let i = 0; i < n.length; i += 2) go(n[i] + (rel ? c[0] : 0), n[i + 1] + (rel ? c[1] : 0));
    else if (K === 'H') for (const v of n) go(v + (rel ? c[0] : 0), c[1]); else if (K === 'V') for (const v of n) go(c[0], v + (rel ? c[1] : 0)); else if (K === 'Z') c = [cur[0][0] * 10, cur[0][1] * 10]; else assert.fail('모르는 경로 명령 ' + k);
  }
  let inside = false, best = Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [x1, y1] = r[i], [x2, y2] = r[j], len = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1, t = Math.max(0, Math.min(1, ((X - x1) * (x2 - x1) + (Y - y1) * (y2 - y1)) / len));
    if ((y1 > Y) !== (y2 > Y) && X < (x2 - x1) * (Y - y1) / (y2 - y1) + x1) inside = !inside; best = Math.min(best, Math.hypot(X - x1 - t * (x2 - x1), Y - y1 - t * (y2 - y1)));
  }
  return inside ? 0 : best;
}
test('세계지도: 쾨펜 기호의 음영이 그 지역 핀에 닿고 위선 네 개가 제 위도에 있다', () => {
  for (const id of ORDER) {
    const r = REGIONS[id], svg = worldMap(r, r.name, '지도'); assert.equal(ZONES[r.code].length, 2); assert.ok(svg.includes(`data-zone="${r.code}"`)); assert.doesNotMatch(svg, /undefined|NaN/);
    assert.ok(gap(svg) <= 6, `${id} 핀에서 ${r.code} 분포까지 ${gap(svg).toFixed(1)}(지도 너비 360)`);
    for (const [name, lat] of PARALLELS) { assert.ok(svg.includes(name)); assert.ok(svg.includes(` ${project(lat, 150)[1].toFixed(1)}H`), `${name} 높이`); }
  }
  assert.deepEqual(PARALLELS.map(p => p[1]), [66.5, 23.5, 0, -23.5]);
  const y = lat => project(lat, 0)[1]; assert.ok(y(REGIONS.svalbard.lat) < y(66.5) && y(REGIONS.sahara.lat) < y(23.5) && y(REGIONS.sydney.lat) > y(-23.5)); near(y(REGIONS.quito.lat), y(0), .3, '키토는 적도 옆');
  assert.equal(position(REGIONS.sydney), '남위 33.9°, 동경 151.2°'); assert.equal(position(REGIONS.quito), '남위 0.2°, 서경 78.5°');
});
test('좌표가 SkyView 장소와 맞고 SkyView에 그 장소가 있다', () => {
  const text = readFileSync(new URL('../../world-city-skyview/world-data.js', import.meta.url), 'utf8');
  for (const id of ORDER) {
    const r = REGIONS[id], url = MEDIA[id].sky, city = /#city=(\w+)/.exec(url), pin = /pin=(-?[\d.]+),(-?[\d.]+)/.exec(url); let at;
    if (city) { const i = text.indexOf(`"id": "${city[1]}"`); assert.ok(i > 0, `${city[1]} 장소`); const part = text.slice(i, i + 3000), g = k => Number(new RegExp(`"${k}": (-?[\\d.]+)`).exec(part)[1]); at = [g('lat'), g('lng')]; } else if (pin) at = [+pin[1], +pin[2]]; else { assert.equal(id, BASE); continue; }
    near(r.lat, at[0], .3, `${id} 위도`); near(r.lng, at[1], .3, `${id} 경도`);
  }
});
test('외부 음원·CDN·글꼴을 불러오지 않는다', () => {
  const root = new URL('../', import.meta.url), files = ['index.html', 'style.css', 'app.mjs', ...readdirSync(new URL('core/', root)).map(f => 'core/' + f), ...readdirSync(new URL('data/', root)).map(f => 'data/' + f)];
  for (const f of files) { const t = readFileSync(new URL(f, root), 'utf8'); assert.doesNotMatch(t, /\.(mp3|ogg|wav|m4a)\b/i, f); assert.doesNotMatch(t, /(src|import|url\()\s*[=(]?\s*["']https?:/i, f); }
});
