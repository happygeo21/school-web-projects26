/* 자료 형식 검사: node --test hjgeo-intro/tests/schema.test.cjs */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const validate = require('../js/validate.js'), apps = require('../js/apps.js');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const json = code => JSON.parse(read(`data/${code}.json`));
const walk = (dir, out = []) => { for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) { const f = path.posix.join(dir, e.name); if (e.isDirectory()) walk(f, out); else out.push(f); } return out; };
// 공개 저장소에 둘 수 없는 교사용 정보의 이름. 학생 화면 파일 전체에서 찾는다.
const BANNED = /answer|correct|rubric|teacher_?script|explanation|solution|정답|해설|채점|DRAFT_PLACEHOLDER/i;

test('목록과 자료 파일이 일치한다', () => {
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'data')).sort(), apps.map(c => c + '.json').sort());
});
for (const code of apps) test(`${code} 스키마 v1 통과`, () => {
  const app = json(code);
  assert.deepEqual(validate(app, code), []);
  (function figs(o) { if (o && typeof o === 'object') { if (o.src) assert(fs.existsSync(path.join(ROOT, o.src)), o.src); Object.values(o).forEach(figs); } })(app);
});
test('검사기가 잘못된 자료를 걸러낸다', () => {
  const bad = (code, change) => { const a = json(code); change(a); assert(validate(a, code).length > 0, change.toString()); };
  for (const k of ['answer', 'answerId', 'isCorrect', '정답', 'memo']) {
    bad('02-01', a => { a[k] = 'x'; });
    bad('02-01', a => { a.transfer.item[k] = 'x'; });
    bad('02-01', a => { a.transfer.item.choices[0][k] = true; });
    bad('02-01', a => { a.twist.widget.data[0][k] = 1; });
    bad('02-03', a => { a.twist.widget.data[0].bars[0][k] = 1; });
  }
  bad('02-01', a => { delete a.concept; });
  bad('02-01', a => { a.code = '02-02'; });
  bad('02-02', a => { a.source.status = '추정'; });
  bad('02-02', a => { a.source.status = '실측'; });
  bad('01-01', a => { a.twist.widget.data[0].id = 'z'; });
  bad('01-01', a => { delete a.twist.widget.data[0].room; });
  bad('01-02', a => { a.twist.widget.data[0].bars[0].parts[1].value = 11; });
  bad('01-02', a => { delete a.twist.widget.axisMax; });
  bad('02-03', a => { a.twist.widget.axisMax = 20; });
  bad('02-01', a => { a.twist.widget.hookFigure.src = 'https://example.com/a.svg'; });
  bad('03-01', a => { a.twist.widget.data.after.total = 460; });
  bad('03-01', a => { a.twist.widget.data.after.singleRatio = 45; });
  bad('04-03', a => { a.twist.widget.layers.pop(); });
  bad('04-04', a => { a.source.status = '실측'; });
  const ok = json('02-02'); Object.assign(ok.source, { status: '실측', org: '기관', year: '2026' });
  assert.deepEqual(validate(ok, '02-02'), []);
});
test('11앱의 구성과 수치가 지시서와 일치한다', () => {
  assert.deepEqual(apps, ['01-01', '01-02', '02-01', '02-02', '02-03', '03-01', '03-02', '03-03', '04-02', '04-03', '04-04']);
  assert.deepEqual(apps.map(c => json(c).twist.widget.type), ['B', 'C', 'A', 'A', 'C', 'D', 'C', 'A', 'A', 'B', 'A']);
  assert.deepEqual(apps.filter(c => json(c).source.status !== '가상'), ['04-04']);
  assert.equal(json('04-04').source.status, '모형');
  const w = code => json(code).twist.widget;
  const facts = code => w(code).data.map(c => c.facts.map(f => f.value));
  const parts = code => w(code).data.map(t => t.bars.map(b => b.parts.map(p => p.value)));
  const bars = code => parts(code).map(t => t.map(b => b.reduce((n, v) => n + v, 0)));
  const map = w('01-01');
  assert.deepEqual(map.layers.map(l => l.key), ['bus', 'store', 'room']);
  assert.deepEqual(map.data.map(p => [p.bus, p.store, p.room]), [[900, 2, 0], [600, 3, 1], [300, 7, 6], [200, 1, 0], [450, 3, 2]]);
  assert.deepEqual(map.data.map(p => p.id), json('01-01').hook.choices.map(c => c.id));
  assert.deepEqual(w('01-02').data.map(t => t.name), ['갑 지역', '을 지역']);
  assert.deepEqual(bars('01-02'), [[10], [4]]);
  assert.deepEqual(parts('01-02'), [[[2, 8]], [[1.6, 2.4]]]);
  assert.deepEqual([w('01-02').axisMax, w('02-03').axisMax], [12, 30]);
  for (const c of ['01-02', '02-03']) assert(bars(c).flat().every(n => n <= w(c).axisMax), c);
  assert.deepEqual(facts('02-01'), [['산지 → 도매 → 소매 → 학교', '1,000원', '400원', '0원'], ['농가 → 학교', '950원', '600원', '150원']]);
  assert.deepEqual(facts('02-02'), [['40% 증가', '40% 증가'], ['20곳 → 12곳', '30% 증가'], ['5곳 → 18곳', '2곳']]);
  assert.deepEqual(bars('02-03'), [[10], [25], [12]]);
  assert.deepEqual(parts('02-03'), [[[2, 8]], [[17, 8]], [[4, 8]]]);
  // 2차 6앱
  const d = w('03-01'), keys = d.groups.map(g => g.key), [total, ratio] = d.measures;
  assert.equal(d.mode, 'regroup');
  assert.deepEqual(keys, ['single', 'multi']);
  assert.deepEqual(['before', 'after'].map(s => keys.map(k => d.data[s][k])), [[100, 300], [180, 270]]);
  assert.deepEqual(d.measures.map(m => m.key), ['total', 'singleRatio']);
  assert.deepEqual([d.data.before.total, d.data.after.total, 'under' in total], [400, 450, false]);
  assert.deepEqual([d.data.before.singleRatio, d.data.after.singleRatio, 'under' in ratio], [25, 40, true]);
  assert.deepEqual(w('03-02').data.map(t => t.name), ['10년 전', '5년 전', '올해']);
  assert.deepEqual(bars('03-02'), [[36], [36], [40]]);
  assert.deepEqual(parts('03-02'), [[[30, 5, 1]], [[27, 6, 3]], [[24, 7, 9]]]);
  assert.equal(w('03-02').axisMax, 50);
  assert.deepEqual(facts('03-03'), [['30% 증가', '12% 증가', '40% → 60%', '조립 라인'], ['30% 증가', '8% 감소', '40% → 25%', '자동화 로봇']]);
  assert.deepEqual(w('01-02').data.map(t => t.bars.map(b => b.label)), [['전체 인구'], ['전체 인구']], '01-02 막대 이름');
  assert.equal(w('03-02').unit, '백만 원', '03-02 단위');
  // 04-02: ② 하천(100→400→500명)과 ④ 모래언덕(60→280→180명)은 다른 장소라 방문객 수치가 겹치지 않는다
  const t402 = json('04-02').transfer.item.data;
  assert(t402.includes('하루 방문객 60명 → 280명 → 180명') && !/400명|300명|500명/.test(t402), '04-02 새 자료 방문객');
  // 04-02 ④ 선택지 검산: 4.5/5=90%, 180>60, 6/12=50%, 280−180=100 — 모두 사실이고 예산 확대 근거는 ③ 하나
  assert.deepEqual(Object.fromEntries(json('04-02').transfer.item.choices.map(c => [c.id, c.label])), {
    a: '모래언덕 높이가 개발 전의 90%까지 돌아왔다', b: '복원 뒤에도 방문객이 개발 전보다 많다',
    c: '자생 식물이 개발 전의 절반 수준이다', d: '복원 뒤 방문객이 100명 줄었다'
  });
  assert.deepEqual([Math.round(4.5 / 5 * 100), 180 > 60, 6 / 12, 280 - 180], [90, true, 0.5, 100]);
  assert.deepEqual(facts('04-02'), [['2 mg/L', '15종', '100명'], ['6 mg/L', '6종', '400명'], ['2 mg/L', '10종', '500명']]);
  const flood = w('04-03');
  assert.deepEqual(flood.layers.map(l => l.key), ['rain', 'flood', 'pump']);
  assert.deepEqual(flood.data.map(p => [p.rain, p.flood, p.pump]), [[130, 3, 0], [110, 12, 2], [90, 140, 0], [70, 20, 1]]);
  assert.deepEqual(flood.data.map(p => p.id), json('04-03').hook.choices.map(c => c.id));
  assert.deepEqual(facts('04-04'), [['300MWh', '80MWh', '220MWh 남음'], ['40MWh', '260MWh', '220MWh 모자람'], ['150MWh', '12곳', '주민과 협의 중']]);
});
test('SVG가 자체 그림 규칙을 지킨다', () => {
  const svgs = walk('assets');
  assert.equal(svgs.length, 20);
  assert.deepEqual(svgs.filter(f => f.endsWith('-map.svg')).sort(), ['assets/01-01-map.svg', 'assets/04-03-map.svg']);
  for (const f of svgs) {
    const text = read(f);
    assert(text.startsWith('<svg'), f);
    assert(!/\s(?:id|class)\s*=/.test(text), 'id·class: ' + f);
    assert.equal(text.match(/http/g).length, 1, '외부 주소: ' + f);
    assert(text.includes('xmlns="http://www.w3.org/2000/svg"'), f);
    assert(!/<image|@import|href=["']http/i.test(text), '외부 그림: ' + f);
    const height = f.endsWith('-map.svg') ? 296 : f.endsWith('-hook.svg') ? 140 : 110;
    assert(text.includes(`viewBox="0 0 340 ${height}"`), 'viewBox: ' + f);
    // 바탕 사각형이 viewBox를 꼭 채워야 실제 그림 높이와 맞는다
    assert(text.includes(`<rect x="0" y="0" width="340" height="${height}"`), '바탕 높이: ' + f);
    for (const m of text.matchAll(/font-size="([\d.]+)"/g)) assert(Number(m[1]) >= 12, '작은 글자: ' + f);
  }
});
// 학생이 여는 파일. 이 폴더의 나머지는 공개 목록에 넣지 않는다.
const INTERNAL = /^(?:tests|docs)\/|^HANDOFF\.md$/;
const open = walk('.').filter(f => !INTERNAL.test(f));
test('공개 목록이 학생용 파일과 정확히 같다', () => {
  const { files } = JSON.parse(fs.readFileSync(path.join(ROOT, '../scripts/public-files.json'), 'utf8'));
  const listed = files.filter(f => f.startsWith('hjgeo-intro/')).map(f => f.slice('hjgeo-intro/'.length));
  assert.equal(listed.length, 45);
  assert.deepEqual([...listed].sort(), [...open].sort());
  assert(!listed.some(f => INTERNAL.test(f)));
});
test('다른 교과 표기가 남아 있지 않다', () => {
  for (const f of open) assert(!/세계시민|wcgeo/i.test(read(f)), f);
});
test('학생 화면 파일에 교사용 정보·외부 주소·입력칸이 없다', () => {
  for (const f of ['index.html', 'app.html', ...walk('js'), ...walk('css'), ...walk('data'), ...walk('assets')]) {
    const text = read(f).replaceAll('http://www.w3.org/2000/svg', '');
    assert(!BANNED.test(text), '금지 낱말: ' + f);
    assert(!/https?:|(?:src|href)=["']\/|url\(["']?\/|@import|@font-face/i.test(text), '외부·절대 주소: ' + f);
    assert(!/<(?:input|textarea|form)|h\('(?:input|textarea|form)'/.test(text), '입력칸: ' + f);
  }
});
test('학생용 자료에 교사용 메모가 없다', () => {
  // 학생 화면 ②~④와 인쇄물에 그대로 나오는 문구다. 교사용 메모는 공개 저장소 밖의 비공개 기록에만 둔다.
  const TEACHER = /교사|본수업|시연|수업 전|재확인|워치포인트|지시서|학생에게 .*묻지|단정 금지|교체|실물 사진/;
  const strings = (o, out = []) => { if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(v => strings(v, out)); return out; };
  // 검사기가 교사용 메모를 실제로 잡는지 먼저 확인한다
  assert(TEACHER.test('본수업에서 이어짐') && TEACHER.test('교사 시연') && TEACHER.test('수업 전 재확인'));
  for (const code of apps) {
    const app = json(code), note = app.source.note;
    assert(!TEACHER.test(note), code + ' 교사용 메모: ' + note);
    for (const t of strings(app)) assert(!TEACHER.test(t), code + ' 교사용 표현: ' + t);
  }
});
test('버전 표기가 한 값으로 맞는다', () => {
  const v = read('js/version.js').match(/APP_VERSION = '([^']+)'/)[1];
  for (const f of ['index.html', 'app.html']) {
    const tags = read(f).match(/(?:src|href)="(?:js|css)\/[^"]+"/g);
    assert(tags.length > 5 && tags.every(t => t.endsWith(`?v=${v}"`)), f);
  }
});
