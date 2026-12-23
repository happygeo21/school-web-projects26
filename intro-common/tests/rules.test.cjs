/* 실행: node --test intro-common/tests/rules.test.cjs */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { ROOT, SUBJECTS, TAPS, read, subject, states } = require('./load.cjs');
const list = JSON.parse(read('scripts/public-files.json')).files, plain = t => t.replace(/<[^>]+>/g, '');
const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);

for (const dir of SUBJECTS) {
  const S = subject(dir), { WG } = S;
  test(`${dir}: 목록·실험·캐릭터가 하나씩 맞는다`, () => {
    const codes = WG.APPS.map(a => a.code);
    assert.equal(new Set(codes).size, codes.length);
    assert.equal(fs.readdirSync(path.join(ROOT, dir, 'labs')).sort().join(), codes.map(c => c + '.js').sort().join());
    assert.equal(new Set(WG.APPS.map(a => a.mon)).size, codes.length, '캐릭터는 앱마다 다르다');
    for (const a of WG.APPS) { assert.ok(WG.MON[a.mon]?.name && WG.MON[a.mon].about, a.code); assert.equal(a.unit, +a.code.slice(0, 2)); assert.ok(WG.SUBJECT.units[a.unit - 1]); }
  });
  test(`${dir}: 버전과 주소가 맞는다`, () => {
    for (const f of ['index.html', 'app.html']) {
      const h = read(`${dir}/${f}`), refs = [...h.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1]).filter(r => !r.startsWith('data:'));
      assert.ok(refs.length > 3);
      for (const r of refs) { assert.match(r, new RegExp(`\\?v=${WG.APP_VERSION}$`), r); assert.ok(fs.existsSync(path.join(ROOT, dir, r.split('?')[0])), r); }
    }
  });
  for (const a of WG.APPS) test(`${dir} ${a.code} ${a.title}`, () => {
    const d = S.lab(a.code), L = d.lab, id = `${dir}/${a.code}`;
    for (const [n, set] of [['예상', d.hook.choices], ['확인', d.check.choices]]) { assert.ok(set.length >= 2 && set.length <= 4, n); assert.equal(set.filter(c => c.ok).length, 1, `${n}: 알맞은 답은 하나`); }
    assert.ok(d.check.choices.every(c => c.why), '고른 뒤 까닭을 모두 알려 준다');
    d.name.match.forEach(m => assert.ok(d.name.terms[m.a] && m.why)); assert.ok(d.keep && d.next && L.hint);
    const html = [], add = s => { for (const t of [L.scene(s), L.read?.(s), L.note?.(s), typeof L.say === 'function' ? L.say(s, []) : L.say]) if (t) html.push(t); };
    if (TAPS[id] !== null) {
      const hit = L.goals.map(() => 0); let n = 0;
      assert.ok(L.goals.every(g => !g.ok(L.state)), '처음부터 이뤄진 목표가 없다');
      for (const s of states(id, d)) { const ok = L.goals.map(g => g.ok(s)); ok.forEach((v, i) => { hit[i] += v; }); if (n++ % 53 === 0 || ok.at(-1)) add(s); }
      hit.forEach((h, i) => assert.ok(h > 0, `목표 ${i + 1}에 닿을 수 있다`));
      assert.ok(Math.min(...hit) / n < .5, '아무렇게나 눌러서는 끝나지 않는다');
    } else add(L.state);
    const text = JSON.stringify(d, (k, v) => typeof v === 'function' ? undefined : v) + html.join('');
    assert.doesNotMatch(text, /NaN|undefined|Infinity|\[object/);
    assert.doesNotMatch(plain(text), /본수업|교사|시연|평가 기준|배점|채점|성취기준|(?<![가-힣])(전이|직관|반전)(?![가-힣])/, '학생 화면에 제작용 말이 없다');
    assert.doesNotMatch(plain(text), /(?<![가-힣])(가|나|다|갑|을) (나라|도시|지역|마을)/, '보기 기호와 헷갈리는 이름이 없다');
    assert.doesNotMatch(text, /https?:\/\//);
  });
  test(`${dir}: 다른 교과 이름이 섞이지 않는다`, () => {
    const other = dir === 'hjgeo-intro' ? /세계시민/ : /한국지리/;
    for (const f of walk(dir).filter(f => /\.(html|js)$/.test(f))) assert.doesNotMatch(read(f), other, f);
  });
}
test('공개 목록이 실제 파일과 같다', () => {
  const mine = f => /^(intro-common|hjgeo-intro|wcgeo-intro)\//.test(f), files = ['intro-common', ...SUBJECTS].flatMap(walk).filter(f => !/\/tests\/|HANDOFF\.md$/.test(f));
  assert.deepEqual(list.filter(mine).sort(), files.sort());
});
test('외부 주소를 부르지 않는다', () => { for (const f of list.filter(f => /^(intro-common|hjgeo-intro|wcgeo-intro)\/.*\.(html|js|css)$/.test(f))) assert.doesNotMatch(read(f).replaceAll('http://www.w3.org/2000/svg', ''), /https?:\/\/|\/\/[a-z]+\.[a-z]/i, f); });
