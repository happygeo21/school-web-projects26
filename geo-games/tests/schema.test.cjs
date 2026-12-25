/* 자료 형식과 폴더 경계 검사. 실행: node --test geo-games/tests/schema.test.cjs */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { check, read: convert, course } = require('../assets/schema.js');
const root = path.join(__dirname, '..'), read = p => fs.readFileSync(path.join(root, p), 'utf8'), names = ['speed-ox', 'map-error-10', 'cards-12'];
const json = name => JSON.parse(read(`data/${name}.json`)), copy = v => JSON.parse(JSON.stringify(v));
const files = (dir = '') => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir, e.name)) : path.join(dir, e.name));

for (const name of names) test(`${name}.json은 형식에 맞는다`, () => assert.deepEqual(check(name, json(name)), []));

test('수량: O/X는 100문항, 지도는 10판(8곳 중 오류 3곳), 카드는 12쌍', () => {
  const ox = json('speed-ox').items, maps = convert('map-error-10', json('map-error-10')).items;
  assert.equal(ox.length, 100); assert.equal(maps.length, 10); assert.equal(json('cards-12').items.length, 12);
  for (const m of maps) { assert.equal(m.spots.length, 8, m.id); assert.equal(m.spots.filter(s => s.error).length, 3, m.id); }
  assert.equal(new Set(maps.map(m => m.spots.map(s => +s.error).join(''))).size > 5, true, '오류 자리가 판마다 비슷하면 외워서 맞힐 수 있다');
});

test('O/X 100문항: 단원마다 10문항 이상이고 O와 X가 반반이며 같은 문장이 없다', () => {
  const { items, perRun } = json('speed-ox'), units = Map.groupBy ? Map.groupBy(items, q => q.unit) : items.reduce((m, q) => m.set(q.unit, [...(m.get(q.unit) || []), q]), new Map());
  assert.equal(units.size, 9); assert.equal(new Set(items.map(q => q.q)).size, items.length);
  for (const [unit, list] of units) { assert.ok(list.length >= perRun, unit); assert.equal(list.filter(q => q.answer === 'O').length * 2, list.length, unit); }
  for (const q of items) { assert.ok(q.q.length <= 55, `${q.id}: 10초 안에 읽기에 길다`); assert.match(q.lesson, /^\d\d$/, q.id); }
  /* 말투만 보고 답을 고를 수 있으면 안 된다. */
  const share = v => items.filter(q => q.answer === v && q.q.includes('수 있다')).length; assert.ok(Math.abs(share('O') - share('X')) <= 3, `"수 있다": O ${share('O')}, X ${share('X')}`);
});

test('성취기준 번호와 과목·단원이 서로 맞는다', () => {
  for (const name of names) for (const i of convert(name, json(name)).items) if (i.standard) assert.deepEqual({ subject: i.subject, unit: i.unit, standard: i.standard }, course(i.standard), i.id);
});

test('M01: B가 고령 인구와 비율 모두 1위라도 함정 문장의 답 X가 성립한다', () => {
  const m = json('map-error-10').items[0], ratio = k => m.source[k][0] / m.source[k][1], ks = ['A', 'B', 'C', 'D'];
  assert.equal(m.id, 'M01'); for (const f of [k => m.source[k][0], ratio]) assert.equal(ks.reduce((a, b) => f(b) > f(a) ? b : a), 'B');
  assert.equal(m.trap.answer, 'X'); assert.match(m.trap.question, /많은 곳일수록/); assert.ok(m.source.A[0] > m.source.C[0] && ratio('A') < ratio('C'), '반례: A는 C보다 많지만 비율은 낮다');
  assert.ok(m.trap.why.includes('A') && m.trap.why.includes('C'));
});

test('원본 map10 문항은 보이는 값과 고친 값을 다시 계산해 확인한다', () => {
  const src = json('map-error-10').items.filter(m => m.shown); assert.deepEqual(src.map(m => m.id), ['M01', 'M04']);
  const bad = (n, change) => { const d = { items: [copy(src[n])] }; change(d.items[0]); assert.ok(check('map-error-10', d).length > 0, String(change)); };
  bad(0, m => { m.shown.A = 2; }); bad(0, m => { m.errors[2].fix = 3; }); bad(0, m => { m.errors.pop(); }); bad(0, m => { m.errors[1].key = 'field'; }); bad(0, m => { m.source.C = [60, 0]; }); bad(0, m => { m.code = ''; });
  bad(0, m => { m.shown.denominator = '총면적'; }); bad(0, m => { m.shown.bands[1] = '[10,16)'; }); bad(1, m => { m.errors[2].fix[0] = '[0,9)'; }); bad(1, m => { m.shown.unit = ''; }); bad(1, m => { m.errors[1].fix = m.shown.denominator; }); bad(1, m => { delete m.trap.why; });
  /* shapes와 과목 이름이 없는 원본 파일을 통째로 넣어도 읽는다. */
  const whole = { game: '지도 범례 탐정', layout: [['A', 'B'], ['C', 'D']], palette: [], items: src }; assert.deepEqual(check('map-error-10', whole), []);
  const [m] = convert('map-error-10', whole).items; assert.equal(m.spots.find(s => s.id === 'bands').label, '범례: 0 이상 10 미만, 10 이상 15 미만, 15 이상 20 미만, 20 이상 100 이하');
  for (const [i, a] of m.spots.entries()) for (const b of m.spots.slice(i + 1)) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) >= 46);
  for (const e of src[0].errors) assert.ok(m.spots.find(s => s.id === e.key).why.startsWith(e.why), '원본의 해설을 그대로 쓴다');
});

test('원수치 1위와 비율 1위를 묻는 선지는 수치와 어긋나면 막는다', () => {
  const d = json('map-error-10'), m = d.items.find(x => x.trap.compare === 'max'); assert.equal(m.id, 'M10'); const b = m.stats.rows.find(r => r.name === 'B'); b.base = 30; b.shown = 30; b.tone = 't4';
  assert.ok(check('map-error-10', d).some(p => p.includes('모순')));
});

test('통계 지도의 색은 진하기로 부르고, 이름이 실제 색과 맞는다', () => {
  /* M10은 범례 순서를 일부러 섞는다. "두 번째 색"이라고 쓰면 범례의 두 번째 칸으로 읽혀 맞는 곳이 틀려 보인다. */
  const tone = { t1: '가장 연한 색', t2: '두 번째로 연한 색', t3: '두 번째로 진한 색', t4: '가장 진한 색' }, maps = json('map-error-10').items.filter(m => m.stats); assert.ok(maps.length >= 2);
  for (const m of maps) for (const r of m.stats.rows) assert.ok(m.spots.find(s => s.id === r.spot).label.endsWith(tone[r.tone]), `${m.id} ${r.name}`);
  assert.doesNotMatch(JSON.stringify(maps), /[한두세네] 번째 색/);
});

test('M02와 M03의 그림은 적힌 수와 비율이 맞는다', () => {
  const [, two, three] = json('map-error-10').items, minutes = { A: 30, B: 20, C: 45 }, km = { s1: 6, s3: 20, s4: 4 };
  for (const [id, n] of Object.entries(km)) { const { at } = two.spots.find(s => s.id === id); assert.ok(Math.abs(Math.hypot(at[0] - 60, at[1] - 112) / 12 - n) < 0.1, id); }
  const bars = two.scene.filter(p => p.type === 'area' && p.tone === 't2').map(p => +/h(\d+)/.exec(p.d)[1] / 24); assert.deepEqual(bars, [6, 4, 7]);
  assert.deepEqual(Object.values(minutes).map((n, i) => bars[i] === n / 5), [true, true, false]); assert.deepEqual(two.spots.slice(5).map(s => s.error), [false, false, true]);
  assert.equal(three.scene.filter(p => p.type === 'area' && p.tone === 't3').length * 5, 30 + 5, '파란 집 하나는 5채');
});

/* 아래 세 검사는 새로 쓴 초안에만 적용한다. 검수를 마친("reviewed") 자료로 바꾸면 건너뛴다. */
const drafts = name => json(name).status === 'reviewed' ? [] : json(name).items;

test('O/X 초안: 단정하는 말만 보고 X를 고를 수 없다', () => {
  const sure = drafts('speed-ox').filter(q => /항상|언제나|반드시|모든/.test(q.q)); assert.ok(sure.length <= 1, sure.map(q => q.id + q.answer).join(' '));
  /* 같은 말투가 O에도 X에도 나와야 말투만 보고 고를 수 없다. */
  for (const cue of [/만으로|에서만|에만|만 알면/, /기 쉽다/, /대체로/]) { const got = new Set(drafts('speed-ox').filter(q => cue.test(q.q)).map(q => q.answer)); assert.notEqual(got.size, 1, String(cue)); }
});

test('개념 카드: 뜻에 용어의 낱말이 들어 있지 않고, 관련 차시가 있다', () => {
  for (const c of drafts('cards-12')) { assert.match(c.lesson, /^\d\d$/, c.id); const leak = c.term.replace(/\(.*?\)/g, '').split(/\s+/).filter(w => w.length > 1 && c.meaning.includes(w)); assert.deepEqual(leak, [], c.id); }
});

test('개념 카드의 단원은 관련 차시의 단원과 같다', () => {
  const unit = Object.fromEntries(json('speed-ox').items.map(q => [q.subject + q.lesson, q.unit]));
  for (const c of drafts('cards-12')) if (unit[c.subject + c.lesson]) assert.equal(c.unit, unit[c.subject + c.lesson], c.id);
});

test('용어의 띄어쓰기는 교과서에 맞추고, 교과서에서 못 찾은 말은 수업 슬라이드에 맞춘다(원본 문항인 M01·M04는 예외)', () => {
  const spaced = /자연유산|고령인구|영구동토|군사분계선|멸종위기|생물다양성|자연현상|경제수역|고속철도|대한해협|세계 유산|기후 변화|상품 사슬|생활 인구|주민 등록|계약 재배|호출 버스|사회 집단|접속 수역/;
  for (const name of names) for (const i of drafts(name)) if (!i.shown) assert.doesNotMatch(JSON.stringify({ ...i, check: '' }), spaced, i.id);
});

test('잘못된 자료는 이유를 알려 준다', () => {
  const bad = (name, change) => { const d = copy(json(name)); change(d); assert.ok(check(name, d).length > 0, `${name}: ${change}`); };
  bad('speed-ox', d => { d.items[0].answer = '맞음'; }); bad('speed-ox', d => { d.items[1].id = d.items[0].id; }); bad('speed-ox', d => { d.items[0].why = ''; });
  bad('speed-ox', d => { delete d.items.find(q => q.virtual).virtual; });
  bad('map-error-10', d => { d.items[1].spots.pop(); }); bad('map-error-10', d => { d.items[2].spots[0].error = true; }); bad('map-error-10', d => { d.items[2].scene[0].tone = 'url(http://x)'; });
  bad('map-error-10', d => { const r = d.items[8].stats.rows.find(x => x.name === 'A'); r.shown += 1; }); bad('cards-12', d => { d.items[0].meaning = ''; });
  bad('cards-12', d => { d.items = {}; }); bad('speed-ox', d => { d.items = []; });
});

test('data/offline.js는 JSON 세 개와 내용이 같다', () => {
  const window = {}; new Function('window', read('data/offline.js'))(window);
  for (const name of names) assert.deepEqual(window.GEO_GAMES_OFFLINE[name], json(name), 'node geo-games/tools/build-offline.mjs를 다시 실행한다');
});

test('REVIEW.md는 자료와 같은 내용이다', () => {
  const file = path.join(root, 'REVIEW.md'), now = fs.readFileSync(file, 'utf8'), run = require('node:child_process').spawnSync(process.execPath, [path.join(root, 'tools/build-review.mjs')]);
  const made = fs.readFileSync(file, 'utf8'); fs.writeFileSync(file, now); assert.equal(run.status, 0); assert.equal(now, made, 'node geo-games/tools/build-review.mjs를 다시 실행한다');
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
