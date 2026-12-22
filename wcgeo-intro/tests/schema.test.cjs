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
test('학생 화면 파일에 교사용 정보·외부 주소·입력칸이 없다', () => {
  for (const f of ['index.html', 'app.html', ...walk('js'), ...walk('css'), ...walk('data'), ...walk('assets')]) {
    const text = read(f).replaceAll('http://www.w3.org/2000/svg', '');
    assert(!BANNED.test(text), '금지 낱말: ' + f);
    assert(!/https?:|(?:src|href)=["']\/|url\(["']?\/|@import|@font-face/i.test(text), '외부·절대 주소: ' + f);
    assert(!/<(?:input|textarea|form)|h\('(?:input|textarea|form)'/.test(text), '입력칸: ' + f);
  }
});
test('버전 표기가 한 값으로 맞는다', () => {
  const v = read('js/version.js').match(/APP_VERSION = '([^']+)'/)[1];
  for (const f of ['index.html', 'app.html']) {
    const tags = read(f).match(/(?:src|href)="(?:js|css)\/[^"]+"/g);
    assert(tags.length > 5 && tags.every(t => t.endsWith(`?v=${v}"`)), f);
  }
});
