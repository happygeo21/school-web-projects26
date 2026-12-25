/* 자료 형식 검사: node --test geo-motion-lab/tests/schema.test.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const { videos, game, checklist } = require('../assets/catalog.js');
const src = read('game-legend-detective.problems.js'), problems = JSON.parse(src.slice(src.indexOf('window.LEGEND_PROBLEMS =') + 24).trim().replace(/;$/, ''));
const text = v => typeof v === 'string' && v.trim().length > 0;
const keys = (o, list, at) => assert.deepEqual(Object.keys(o).sort(), [...list].sort(), at + ' 키');

function check(p) {
  const at = p.id, base = ['id', 'standard', 'title', 'concept', 'term', 'mapTitle', 'time', 'map', 'facts', 'legend', 'errors', 'trap'];
  keys(p, p.standardNote === undefined ? base : [...base, 'standardNote'], at);
  if (p.standardNote !== undefined) assert(text(p.standardNote), at + '.standardNote');
  for (const k of ['id', 'title', 'concept', 'term', 'mapTitle', 'map']) assert(text(p[k]), `${at}.${k}`);
  assert.match(p.id, /^[a-z0-9-]+$/); assert.match(p.standard, /^12(세지|한탐)\d{2}-\d{2}$/); assert.equal(typeof p.time, 'string');
  assert.match(p.map, /^<svg viewBox="[\d .]+"/); assert(p.map.endsWith('</svg>'));
  assert.doesNotMatch(p.map, /<script|<foreignObject|\son\w+=|href|url\(|<image|<style/i, at + ' 지도에 실행 코드·외부 참조 금지');
  keys(p.legend, ['title', 'unit', 'classes'], at + '.legend'); assert(text(p.legend.title)); assert.equal(typeof p.legend.unit, 'string'); assert(p.legend.classes.length >= 2);
  p.legend.classes.forEach(c => { keys(c, ['label', 'color'], at + '.classes'); assert(text(c.label)); assert.match(c.color, /^#[0-9a-f]{6}$/i); });
  p.facts.forEach(f => { keys(f, ['id', 'label', 'text'], at + '.facts'); assert(text(f.id) && text(f.label) && text(f.text)); });
  assert(JSON.stringify(p).includes('가상'), at + ' 가상 수치 표시');
  const parts = ['map-title', 'time', 'legend-title', 'legend-unit', ...p.legend.classes.map((_, i) => 'class-' + i), ...p.facts.map(f => 'fact-' + f.id), ...[...p.map.matchAll(/data-part="([^"]+)" data-label="[^"]+"/g)].map(m => m[1])];
  assert.equal(new Set(parts).size, parts.length, at + ' 부분 이름 중복');
  assert.equal(p.errors.length, 3, at + ' 오류 3곳'); assert.equal(new Set(p.errors.map(e => e.id)).size, 3);
  const spots = p.errors.flatMap(e => e.hotspot); assert.equal(new Set(spots).size, spots.length, at + ' 한 부분에 오류 하나');
  p.errors.forEach(e => {
    keys(e, ['id', 'type', 'hotspot', 'label', 'why', 'wrong'], at + '.errors'); for (const k of ['id', 'type', 'label', 'why']) assert(text(e[k]));
    assert(e.hotspot.length > 0); e.hotspot.forEach(id => assert(parts.includes(id), `${at}.${e.id} 없는 부분: ${id}`));
    assert.equal(e.wrong.length, 2); assert.equal(new Set([e.why, ...e.wrong]).size, 3, at + ' 선택지 중복');
  });
  keys(p.trap, ['statement', 'answer', 'why'], at + '.trap'); assert(text(p.trap.statement) && text(p.trap.why)); assert.equal(typeof p.trap.answer, 'boolean');
}
test('문제 3건 이상, id가 서로 다름', () => { assert(problems.length >= 3); assert.equal(new Set(problems.map(p => p.id)).size, problems.length); });
for (const p of problems) test(`문제 ${p.id}`, () => check(p));
test('검사기가 잘못된 문제를 걸러 낸다', () => {
  const bad = f => { const p = structuredClone(problems[0]); f(p); assert.throws(() => check(p)); };
  bad(p => delete p.trap); bad(p => p.errors.pop()); bad(p => { p.errors[0].hotspot = ['없는-곳']; }); bad(p => { p.extra = 1; }); bad(p => { p.map = p.map.replace('<g', '<g onclick="x()"'); });
});
test('부양비 문제의 값은 다시 계산해도 의도한 곳만 틀린다', () => {
  const p = problems.find(p => p.id === 'wrong-denominator');
  const wrong = [...p.map.matchAll(/data-part="([^"]+)" data-label="([^"]+)"/g)].filter(([, , l]) => {
    const n = k => Number(l.match(new RegExp(k + ' (\\d+)'))[1]), shown = Number(l.match(/지역 (\d+)/)[1]);
    assert.equal(n('유') + n('생') + n('노'), 100); return Math.round(n('노') / n('생') * 100) !== shown;
  }).map(m => m[1]);
  assert.deepEqual(wrong, ['region-na']);
});
test('지도 색은 의도한 지역만 범례와 다르다', () => {
  for (const p of problems) {
    const odd = [...p.map.matchAll(/data-part="([^"]+)" data-label="[^"]*? 지역 (\d+)[^"]*"><path d="[^"]+" fill="([^"]+)"/g)].filter(([, , v, fill]) => {
      const c = p.legend.classes.find(({ label }) => { const [a, b] = label.match(/\d+/g).map(Number); return label.includes('~') ? v >= a && v < b : label.includes('미만') ? +v < a : +v >= a; });
      return c.color !== fill;
    }).map(m => m[1]);
    assert.deepEqual(odd, p.id === 'total-as-shade' ? ['region-ra'] : [], p.id);
  }
});
test('영상 6편의 자료와 파일', () => {
  assert.deepEqual(videos.map(v => v.code), ['12세지03-01', '12세지04-02', '12세지03-03', '12한탐04-02', '12한탐03-04', '12한탐05-02']);
  for (const v of videos) {
    for (const k of ['title', 'badge', 'concept', 'term', 'termText', 'closing']) assert(text(v[k]), v.id + k);
    assert(text(v.trap.statement) && text(v.trap.why)); const s = read('videos/' + v.file); assert(s.includes(`id: '${v.id}'`));
    const sec = [...s.matchAll(/ dur: (\d+)/g)].reduce((n, m) => n + +m[1], 0); assert(sec >= 30 && sec <= 45, `${v.id} ${sec}초`);
  }
  assert.equal(checklist.length, 5); assert(fs.existsSync(path.join(ROOT, game.file)));
});
test('외부 주소·비밀값 없음', () => {
  for (const f of fs.readdirSync(ROOT, { recursive: true }).filter(f => /\.(html|js|css)$/.test(f))) {
    const s = read(f).replace('http://www.w3.org/2000/svg', '');
    assert.doesNotMatch(s, /https?:|\/\/[a-z0-9-]+\.[a-z]{2,}|@import|url\(/i, f); assert.doesNotMatch(s, /api[_-]?key|password|token|secret|AIza/i, f);
  }
});
