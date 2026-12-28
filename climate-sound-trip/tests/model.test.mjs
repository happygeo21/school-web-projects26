/* 실행: node --test climate-sound-trip/tests/model.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { REGIONS, ORDER, BASE, WEATHER, seasonIds, seasonOf, now, daily, compare, signed, story, solar, weather, clock, wrap, makeQuiz } from '../core/model.mjs';
import { MEDIA } from '../data/media.mjs';
import { SCENES } from '../core/scenery.mjs';
import { soundMix, soundNames } from '../core/sound.mjs';

const all = ORDER.flatMap(id => seasonIds(id).map(k => [id, k, seasonOf(id, k)]));
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} ≈ ${b}`);

test('지역 6곳과 계절 구성이 맞다', () => {
  assert.equal(ORDER.length, 6); assert.equal(BASE, 'hwasun');
  assert.deepEqual(ORDER.map(id => REGIONS[id].code), ['Af', 'Aw', 'BWh', 'Cs', 'ET', 'Cwa']);
  assert.deepEqual(ORDER.map(id => seasonIds(id).length), [1, 2, 1, 2, 2, 2]);
  for (const id of ORDER) { assert.equal(REGIONS[id].facts.length, 2); assert.ok(REGIONS[id].ask.endsWith('?')); if (seasonIds(id).length < 2) assert.ok(REGIONS[id].noSeason); }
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
  for (const sg of seasonIds('serengeti')) for (const st of seasonIds('santorini')) for (const sv of seasonIds('svalbard')) for (const hw of seasonIds('hwasun')) for (let m = 0; m < 1440; m += 30) {
    const seasons = { manaus: 'all', sahara: 'all', serengeti: sg, santorini: st, svalbard: sv, hwasun: hw }, z = makeQuiz(m, seasons);
    assert.equal(z.length, 3);
    for (const q of z) { assert.equal(q.options.filter(o => o.ok).length, 1); assert.ok(q.options.length >= 3, `${clock(m)} 보기 ${q.options.length}개`); assert.equal(new Set(q.options.map(o => o.text)).size, q.options.length); assert.ok(q.why.length > 20); }
  }
});
test('소리: 날씨에 맞는 합성음만 나온다', () => {
  const at = (id, k, m) => soundNames(id, soundMix(id, weather(seasonOf(id, k), m)));
  assert.deepEqual(at('manaus', 'all', 930).slice(0, 2), ['스콜 빗소리', '먼 천둥']); assert.ok(at('manaus', 'all', 60).includes('풀벌레'));
  assert.equal(at('sahara', 'all', 900)[0], '사막 바람'); assert.equal(at('santorini', 'summer', 600)[0], '파도'); assert.equal(at('svalbard', 'winter', 420)[0], '칼바람'); assert.ok(at('hwasun', 'winter', 840).includes('산바람'));
});
test('현장 자료: 사진 출처와 유튜브 링크 형식', () => {
  for (const id of ORDER) {
    const m = MEDIA[id]; assert.ok(m.sky.startsWith('../skyview/#'), id); assert.ok(m.photos.length >= 1 && m.photos.length <= 2, `${id} 사진 1~2장`);
    for (const p of m.photos) {
      assert.ok(p.author && p.alt && p.caption); assert.match(p.license, /^CC (BY|BY-SA) \d\.\d$/); assert.match(p.licenseUrl, /^https:\/\/creativecommons\.org\/licenses\//); assert.match(p.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      assert.ok(statSync(new URL('../' + p.src, import.meta.url)).size > 20000);
    }
    for (const x of [m.field, m.song]) assert.match(x.url, x.kind === 'direct' ? /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/ : /^https:\/\/www\.youtube\.com\/results\?search_query=.+/);
  }
});
test('외부 음원·CDN·글꼴을 불러오지 않는다', () => {
  const root = new URL('../', import.meta.url), files = ['index.html', 'style.css', 'app.mjs', ...readdirSync(new URL('core/', root)).map(f => 'core/' + f), ...readdirSync(new URL('data/', root)).map(f => 'data/' + f)];
  for (const f of files) { const t = readFileSync(new URL(f, root), 'utf8'); assert.doesNotMatch(t, /\.(mp3|ogg|wav|m4a)\b/i, f); assert.doesNotMatch(t, /(src|import|url\()\s*[=(]?\s*["']https?:/i, f); }
});
