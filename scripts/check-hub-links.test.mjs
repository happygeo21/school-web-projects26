import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkHub, toRepoPath } from './check-hub-links.mjs';

const script = fileURLToPath(new URL('./check-hub-links.mjs', import.meta.url));

/* 임시 폴더에 작은 허브를 만들어 검사한 뒤 지운다. 저장소 파일은 건드리지 않는다. */
function withHub(change, run) {
  const root = mkdtempSync(path.join(tmpdir(), 'hub-links-'));
  try {
    const site = {
      links: [{ 이름: '앱', 주소: 'app/' }, { 이름: '바깥', 주소: 'https://example.com/' }],
      public: ['index.html', 'hub/links.js', 'app/index.html', 'app/style.css', 'app/pic.svg'],
      files: { 'index.html': '<a href="app/">앱</a>', 'app/index.html': '<link rel="stylesheet" href="style.css"><script>const a = \'<a href="없음.html">\';</script>', 'app/style.css': 'b{background:url(pic.svg)}', 'app/pic.svg': '<svg/>' }
    };
    change(site);
    site.files['hub/links.js'] = 'window.HAPPYGEO = ' + JSON.stringify({ 자료: site.links });
    site.files['scripts/public-files.json'] = JSON.stringify({ files: site.public });
    for (const [file, text] of Object.entries(site.files)) {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), text);
    }
    return run(root);
  } finally { rmSync(root, { recursive: true, force: true }); }
}
const errorsOf = change => withHub(change, root => checkHub(root).errors);

test('문제가 없는 허브는 오류도 참고도 없다', () => withHub(() => {}, root => {
  const { errors, notes, counts } = checkHub(root);
  assert.deepEqual([errors, notes], [[], []]);
  assert.equal(counts.internal, 1);
  assert.equal(counts.external, 1);
}));

test('허브의 깨진 링크와 공개 목록 누락을 구분해 알린다', () => {
  assert.match(errorsOf(s => s.links.push({ 이름: 'x', 주소: 'gone/' }))[0].why, /파일이 없음/);
  assert.match(errorsOf(s => { s.links.push({ 이름: 'x', 주소: 'app/new.html' }); s.files['app/new.html'] = ''; })[0].why, /공개 목록에 없음/);
  assert.match(errorsOf(s => { s.links[0].더보기 = [{ 이름: '하위', 주소: 'app/gone.html#a' }]; })[0].where, /앱 > 하위/);
  assert.match(errorsOf(s => s.links.push({ 이름: 'x' }))[0].why, /비어 있음/);
  assert.match(errorsOf(s => s.links.push({ 이름: 'x', 주소: 'javascript:alert(1)' }))[0].why, /열 수 없는/);
});

test('공개 목록의 없는 파일, 중복, 대소문자 차이를 찾는다', () => {
  assert.match(errorsOf(s => s.public.push('app/none.js'))[0].why, /파일이 없음/);
  assert.match(errorsOf(s => s.public.push('index.html'))[0].why, /두 번/);
  assert.equal(errorsOf(s => s.public.push('app/PIC.svg')).length, 1);
});

test('공개 HTML과 CSS 안의 깨진 상대주소를 찾는다', () => {
  assert.match(errorsOf(s => { s.files['index.html'] += '<img src="app/none.png">'; })[0].why, /파일이 없음/);
  assert.match(errorsOf(s => { s.files['app/style.css'] += 'i{background:url("../none.png")}'; })[0].url, /none\.png/);
  assert.match(errorsOf(s => { s.files['index.html'] += '<a href="/app/">절대주소</a>'; })[0].why, /절대주소/);
});

test('연결되지 않은 화면과 공개 목록에 없는 앱은 참고로만 알린다', () => withHub(s => {
  s.public.push('old/index.html'); s.files['old/index.html'] = ''; s.files['draft/index.html'] = '';
}, root => {
  const { errors, notes } = checkHub(root);
  assert.deepEqual(errors, []);
  assert.deepEqual(notes.map(n => n.url), ['old/index.html', 'draft/index.html']);
}));

test('주소 해석', () => {
  assert.deepEqual(toRepoPath('../b/?x=1#y', 'a/index.html'), { path: 'b/index.html' });
  assert.deepEqual(toRepoPath('https://happygeo21.github.io/school-web-projects26/a/'), { path: 'a/index.html' });
  assert.deepEqual(toRepoPath('./'), { path: 'index.html' });
  assert.equal(toRepoPath('data:,'), null);
  assert.ok(toRepoPath('../../x', 'a/index.html').bad);
});

test('종료 코드: 오류 1, --warn-only 0, 모르는 옵션 2', () => withHub(s => s.links.push({ 이름: 'x', 주소: 'gone/' }), root => {
  cpSync(script, path.join(root, 'scripts/check-hub-links.mjs'));
  const run = (...args) => spawnSync(process.execPath, [path.join(root, 'scripts/check-hub-links.mjs'), ...args], { encoding: 'utf8' });
  assert.equal(run().status, 1);
  assert.match(run('--warn-only').stdout, /오류 1건/);
  assert.equal(run('--warn-only').status, 0);
  assert.equal(run('--wrong').status, 2);
}));

test('이 저장소의 허브 링크에 오류가 없다', () => {
  assert.deepEqual(checkHub(path.dirname(path.dirname(script))).errors, []);
});
