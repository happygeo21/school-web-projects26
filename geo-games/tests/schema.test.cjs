/* 자료 형식과 폴더 경계 검사. 실행: node --test geo-games/tests/schema.test.cjs */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { check } = require('../assets/schema.js');
const root = path.join(__dirname, '..'), read = p => fs.readFileSync(path.join(root, p), 'utf8'), names = ['speed-ox', 'map-error-10', 'cards-12'];
const json = name => JSON.parse(read(`data/${name}.json`)), copy = v => JSON.parse(JSON.stringify(v));
const files = (dir = '') => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir, e.name)) : path.join(dir, e.name));

for (const name of names) test(`${name}.json은 형식에 맞는다`, () => assert.deepEqual(check(name, json(name)), []));

test('수량: O/X는 10문제 이상, 지도는 10판(8곳 중 오류 3곳), 카드는 12쌍', () => {
  const ox = json('speed-ox').items, maps = json('map-error-10').items;
  assert.ok(ox.length >= 10); assert.equal(maps.length, 10); assert.equal(json('cards-12').items.length, 12);
  for (const m of maps) { assert.equal(m.spots.length, 8, m.id); assert.equal(m.spots.filter(s => s.error).length, 3, m.id); }
  assert.equal(new Set(maps.map(m => m.spots.map(s => +s.error).join(''))).size > 5, true, '오류 자리가 판마다 비슷하면 외워서 맞힐 수 있다');
});

test('M01: 원수치 1위(B)와 비율 1위가 서로 다르고 함정 문장의 답은 X이다', () => {
  const m = json('map-error-10').items.find(x => x.id === 'M01'), rows = m.stats.rows, top = f => rows.reduce((a, b) => f(b) > f(a) ? b : a).name;
  assert.equal(top(r => r.raw), 'B'); assert.notEqual(top(r => r.raw / r.base), 'B'); assert.equal(m.trap.answer, 'X');
});

test('M01: B를 원수치와 비율 모두 1위로 바꾸면 검사기가 막는다', () => {
  const d = copy(json('map-error-10')), b = d.items[0].stats.rows.find(r => r.name === 'B'); b.base = 100; b.shown = 60; b.tone = 't4';
  assert.ok(check('map-error-10', d).some(p => p.includes('M01')));
});

test('잘못된 자료는 이유를 알려 준다', () => {
  const bad = (name, change) => { const d = copy(json(name)); change(d); assert.ok(check(name, d).length > 0, `${name}: ${change}`); };
  bad('speed-ox', d => { d.items[0].answer = '맞음'; }); bad('speed-ox', d => { d.items[1].id = d.items[0].id; }); bad('speed-ox', d => { d.items[0].why = ''; });
  bad('speed-ox', d => { delete d.items.find(q => q.virtual).virtual; });
  bad('map-error-10', d => { d.items[0].spots.pop(); }); bad('map-error-10', d => { d.items[2].spots[0].error = true; }); bad('map-error-10', d => { d.items[2].scene[0].tone = 'url(http://x)'; });
  bad('map-error-10', d => { const r = d.items[0].stats.rows.find(x => x.name === 'B'); r.shown += 1; }); bad('cards-12', d => { d.items[0].meaning = ''; });
  bad('cards-12', d => { d.items = {}; }); bad('speed-ox', d => { d.items = []; });
});

test('data/offline.js는 JSON 세 개와 내용이 같다', () => {
  const window = {}; new Function('window', read('data/offline.js'))(window);
  for (const name of names) assert.deepEqual(window.GEO_GAMES_OFFLINE[name], json(name), 'node geo-games/tools/build-offline.mjs를 다시 실행한다');
});

test('외부 주소, 그림 파일, HTML 문자열 삽입, 통신이 없다', () => {
  for (const f of files().filter(f => !f.startsWith('tests') && !f.endsWith('.md'))) {
    assert.match(f, /\.(html|css|js|mjs|json)$/, f); const text = read(f).replaceAll('http://www.w3.org/2000/svg', '');
    assert.doesNotMatch(text, /https?:\/\/|@import|@font-face|<img|innerHTML|insertAdjacentHTML|document\.write|localStorage|XMLHttpRequest|sendBeacon|WebSocket/, f);
  }
});

test('이름, 반, 번호를 받는 입력칸이 없다', () => {
  for (const f of files().filter(f => /\.(html|js)$/.test(f) && !f.startsWith('tests'))) assert.doesNotMatch(read(f), /type: 'text'|type="text"|textarea|contenteditable|학번|firebase/i, f);
});

// 2026-12-25 교사 결정으로 공개한다. 개발용 파일과 검토표는 계속 막는다.
test('게임 파일만 공개 목록에 있다', () => {
  const files = JSON.parse(fs.readFileSync(path.join(root, '../scripts/public-files.json'), 'utf8')).files.filter(f => f.startsWith('geo-games/'));
  assert.ok(files.includes('geo-games/index.html'));
  assert.deepEqual(files.filter(f => !/^geo-games\/((index|speed-ox|map-error-10|cards-12)\.html|assets\/[\w-]+\.(js|css)|data\/[\w-]+\.(js|json))$/.test(f)), []);
});
