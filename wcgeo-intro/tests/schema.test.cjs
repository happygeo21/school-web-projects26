/* 자료 형식 검사: node --test wcgeo-intro/tests/schema.test.cjs */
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
    bad('03-02', a => { a[k] = 'x'; });
    bad('03-02', a => { a.transfer.item[k] = 'x'; });
    bad('03-02', a => { a.transfer.item.choices[0][k] = true; });
    bad('03-02', a => { a.twist.widget.data[0][k] = 1; });
  }
  bad('03-02', a => { delete a.concept; });
  bad('03-02', a => { a.code = '03-03'; });
  bad('03-02', a => { a.source.status = '추정'; });
  bad('03-02', a => { a.source.status = '실측'; });
  bad('03-02', a => { a.twist.widget.data[0].exposure = 60; });
  bad('03-01', a => { a.twist.widget.data.after.agingIndex = 250; });
  // regroup 합계형(under 생략): 합이 다르거나 없는 묶음을 더하면 거부
  bad('04-02', a => { a.twist.widget.data.after.consumption = 110; });
  bad('04-02', a => { a.twist.widget.data.before.imported = 30; });
  bad('04-02', a => { a.twist.widget.measures[1].over = ['domestic', 'none']; });
  bad('04-02', a => { a.twist.widget.measures[1].over = []; });
  bad('04-02', a => { delete a.twist.widget.measures[0].over; });
  bad('04-02', a => { a.twist.widget.measures[0].under = ['domestic']; });
  bad('04-02', a => { a.twist.widget.measures[0].under = null; });
  bad('03-01', a => { delete a.twist.widget.measures[0].under; });
  bad('02-01', a => { a.twist.widget.hookFigure.src = 'https://example.com/a.svg'; });
  bad('01-03', a => { a.twist.widget.data[0].id = 'z'; });
  const ok = json('03-02'); Object.assign(ok.source, { status: '실측', org: '기관', year: '2026' });
  assert.deepEqual(validate(ok, '03-02'), []);
});
test('지시서 수치와 일치한다', () => {
  const m = json('01-03').twist.widget.data;
  assert.deepEqual(m.map(p => [p.temp, p.elder, p.shelter]), [[41, 20, 0], [39, 620, 0], [38, 180, 1], [37, 60, 0], [36, 240, 2]]);
  const sum = b => b.parts.reduce((n, p) => n + p.value, 0), t = json('04-01').twist.widget.data;
  assert.deepEqual(t.map(x => sum(x.bars[0]) - sum(x.bars[1])), [90, -70]);
  assert.deepEqual([0, 1].map(i => t.reduce((n, x) => n + sum(x.bars[i]), 0)), [200, 180]);
  assert.deepEqual(json('03-02').twist.widget.data.map(d => d.exposure), [63, 33.25]);
  const d = json('03-01').twist.widget.data;
  assert.deepEqual([d.before.elderRatio, d.after.elderRatio, d.before.agingIndex, d.after.agingIndex], [30, 25, 300, 300]);
});
test('추가 8앱의 자료 수치가 지시서와 일치한다', () => {
  const w = code => json(code).twist.widget;
  const facts = code => w(code).data.map(c => c.facts.map(f => f.value));
  assert.deepEqual(facts('01-01'), [['항구·넓은 공장 부지', '300 → 2,400명', '대량생산 공장 마을'], ['오랜 염색 전통', '12 → 46곳', '전통 염색 특화 마을']]);
  assert.deepEqual(w('01-02').data.map(p => [p.border, p.check, p.market]), [[0, 2, 1], [1, 0, 0]]);
  const bars = code => w(code).data.map(t => t.bars.map(b => b.parts.reduce((n, p) => n + p.value, 0)));
  assert.deepEqual(bars('02-02'), [[40, 42], [30, 24], [38, 25]]);
  assert.deepEqual(facts('02-03').map(f => f[2]), ['동쪽 (대략)', '서쪽 (대략)', '남동쪽 (대략)']);
  assert.deepEqual(bars('02-04'), [[40], [6]]);
  assert.deepEqual(w('03-03').data.map(d => [d.import, d.topShare, d.exposure]), [[100, 12, 12], [100, 65, 65]]);
  assert.deepEqual([60 / 500, 130 / 200, 500 - 440, 200 - 70], [.12, .65, 60, 130]);
  const { before: b, after: a } = w('04-02').data;
  assert.deepEqual([b, a].map(d => [d.domestic, d.exported, d.imported]), [[90, 10, 20], [60, 10, 60]]);
  assert.deepEqual([b.production, a.production, b.consumption, a.consumption], [100, 70, 110, 120]);
  assert(w('04-02').measures.every(m => !('under' in m)) && w('03-01').measures.every(m => m.under.length));
  assert.deepEqual(w('04-03').data.map(p => [p.wet, p.dry, p.route]), [[8, 1, 1], [7, 6, 0]]);
  const real = apps.filter(c => json(c).source.status === '실측');
  assert.deepEqual(real.map(c => [json(c).source.org, json(c).source.year]), [['EU·영국 정부', '2021'], ['공개 건축 자료(위키미디어 공용 등)', '2026']]);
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
