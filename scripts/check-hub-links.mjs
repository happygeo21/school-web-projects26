#!/usr/bin/env node
/*
  허브 링크 점검 (읽기 전용). 파일을 쓰지 않고, 인터넷에도 접속하지 않습니다.

    node scripts/check-hub-links.mjs              문제가 있으면 exit 1
    node scripts/check-hub-links.mjs --warn-only  문제가 있어도 exit 0
    node scripts/check-hub-links.mjs --help

  오류(P0): 배포하면 404가 나거나 배포가 멈추는 것
    - hub/links.js가 가리키는 파일이 없거나 공개 목록(scripts/public-files.json)에 없음
    - 공개 목록에 적힌 파일이 저장소에 없음, 같은 항목이 두 번 있음
    - 공개 HTML·CSS 안의 상대주소가 없는 파일이나 공개되지 않는 파일을 가리킴
  참고(P2): 배포는 되지만 사람이 확인할 것
    - 허브에서 닿지 않는 공개 화면, 공개 목록에 없는 앱 폴더, http:// 주소, 찾지 못한 #위치

  바깥 사이트가 실제로 열리는지, 자바스크립트가 실행 중에 만드는 주소는 검사하지 않습니다.
  사용법과 해석: docs/HANDOVER-2027.md
*/
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const SITE = 'https://happygeo21.github.io/school-web-projects26/';
const isExternal = url => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url);

/* 주소를 저장소 기준 파일 경로로 바꾼다. 바깥 주소와 같은 화면 안의 #위치는 null. */
export function toRepoPath(url, from = '') {
  let u = url.trim().replace(/&amp;/g, '&');
  if (u.startsWith(SITE)) u = '/' + u.slice(SITE.length);
  else if (u.startsWith('/school-web-projects26/')) u = u.slice('/school-web-projects26'.length);
  else if (isExternal(u) || u === '' || u.startsWith('#') || u.startsWith('?')) return null;
  else if (u.startsWith('/')) return { bad: '사이트 폴더 밖을 가리키는 절대주소' };
  let p = u.split(/[?#]/)[0];
  try { p = decodeURIComponent(p); } catch { return { bad: '해석할 수 없는 주소' }; }
  if (p.includes('\\')) return { bad: '역슬래시(\\)가 든 주소' };
  p = path.posix.normalize(p.startsWith('/') ? '.' + p : path.posix.join(path.posix.dirname(from || 'x'), p));
  if (p === '..' || p.startsWith('../')) return { bad: '저장소 밖을 가리키는 주소' };
  if (p === '.' || p === './') p = 'index.html';
  else if (p.endsWith('/')) p += 'index.html';
  return { path: p.replace(/^\.\//, '') };
}

export function checkHub(root) {
  const errors = [], notes = [];
  const error = (where, url, why) => errors.push({ where, url, why });
  const note = (where, url, why) => notes.push({ where, url, why });
  const read = file => readFileSync(path.join(root, file), 'utf8');

  // Windows는 대소문자가 달라도 열리지만 GitHub Pages는 404이므로 실제 파일 이름과 글자까지 비교한다.
  const listing = new Map();
  const exists = file => {
    let dir = root;
    const parts = file.split('/');
    for (const [i, part] of parts.entries()) {
      if (!listing.has(dir)) {
        try { listing.set(dir, new Map(readdirSync(dir, { withFileTypes: true }).map(d => [d.name, d.isDirectory()]))); }
        catch { listing.set(dir, new Map()); }
      }
      const isDir = listing.get(dir).get(part);
      if (isDir === undefined || isDir === (i === parts.length - 1)) return false;
      dir = path.join(dir, part);
    }
    return true;
  };

  const files = JSON.parse(read('scripts/public-files.json')).files;
  const allowed = new Set(files);
  const context = { window: {} };
  vm.runInNewContext(read('hub/links.js'), context, { timeout: 1000 });
  const items = context.window.HAPPYGEO?.['자료'];
  if (!Array.isArray(items) || !items.length) throw new Error('hub/links.js에서 자료 목록을 읽지 못했습니다.');

  // 1. 공개 목록 자체
  const seen = new Set();
  for (const file of files) {
    if (seen.has(file)) error('scripts/public-files.json', file, '같은 항목이 두 번 있음');
    seen.add(file);
    if (!exists(file)) error('scripts/public-files.json', file, '공개 목록에 있으나 파일이 없음 (대소문자 포함)');
  }

  const judge = (where, url, target) => {
    if (target.bad) return error(where, url, target.bad);
    if (allowed.has(target.path) && exists(target.path)) return true;
    // "폴더"처럼 끝의 /가 빠진 주소는 GitHub Pages가 폴더/로 넘겨 준다.
    if (allowed.has(target.path + '/index.html')) return true;
    if (allowed.has(target.path)) return; // 1번에서 이미 알렸다.
    error(where, url, exists(target.path) || exists(target.path + '/index.html') ? '파일은 있으나 공개 목록에 없음 → 배포 후 404' : '파일이 없음');
  };

  // 2. 허브 링크
  const links = [];
  for (const item of items) {
    links.push({ name: item['이름'], url: item['주소'] });
    for (const sub of item['더보기'] || []) links.push({ name: `${item['이름']} > ${sub['이름']}`, url: sub['주소'] });
  }
  const queue = ['index.html', 'archive/index.html'].filter(f => allowed.has(f));
  let internal = 0;
  for (const { name, url } of links) {
    const where = `허브: ${name || '(이름 없음)'}`;
    if (typeof url !== 'string' || !url.trim()) { error(where, String(url), '주소가 비어 있음'); continue; }
    const target = toRepoPath(url);
    if (!target) {
      if (url.startsWith('http://')) note(where, url, 'https가 아닌 주소');
      else if (!url.startsWith('https://')) error(where, url, '열 수 없는 주소 형식');
      continue;
    }
    internal++;
    if (!judge(where, url, target)) continue;
    const file = allowed.has(target.path) ? target.path : target.path + '/index.html';
    queue.push(file);
    const hash = url.split('#')[1];
    if (hash && !new RegExp(`(?:id|name)=["']${hash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`).test(read(file))) note(where, url, '#위치를 HTML에서 찾지 못함 (앱이 직접 처리하면 정상)');
  }

  // 3. 공개 HTML·CSS 안의 주소
  const edges = new Map();
  let checked = 0;
  for (const file of allowed) {
    if (!/\.(?:html|css)$/i.test(file) || !exists(file)) continue;
    const text = read(file), urls = new Set(), out = [];
    if (file.endsWith('.html')) {
      // 스크립트 안의 문자열은 실행 중에 조립되므로 여는 태그만 남기고 뺀다.
      const markup = text.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1');
      for (const m of markup.matchAll(/\s(?:src|href|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) urls.add(m[1] ?? m[2]);
    } else for (const m of text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')\s]+))\s*\)/gi)) urls.add(m[1] ?? m[2] ?? m[3]);
    for (const url of urls) {
      const target = toRepoPath(url, file);
      if (!target) continue;
      checked++;
      if (judge(file, url, target)) out.push(allowed.has(target.path) ? target.path : target.path + '/index.html');
    }
    // 허브 연결 여부를 볼 때만 스크립트에 문자열로 적힌 화면 주소도 연결로 친다.
    if (file.endsWith('.html')) for (const m of text.matchAll(/["'`]((?:https:\/\/happygeo21\.github\.io\/)?[\w./-]+(?:\.html|\/))(?:[?#][^"'`]*)?["'`]/g)) {
      const target = toRepoPath(m[1], file);
      if (target?.path && allowed.has(target.path)) out.push(target.path);
    }
    edges.set(file, out);
  }

  // 4. 참고: 허브에서 닿지 않는 공개 화면, 공개 목록에 없는 앱 폴더
  const reached = new Set(queue);
  while (queue.length) for (const next of edges.get(queue.pop()) || []) if (!reached.has(next)) { reached.add(next); queue.push(next); }
  for (const file of allowed) if (file.endsWith('.html') && exists(file) && !reached.has(file)) note('허브 연결', file, '공개되지만 허브·보관함에서 닿지 않음');
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    if (!dir.isDirectory() || /^[._]|^(?:node_modules|docs|tests|scripts)$/.test(dir.name)) continue;
    const page = dir.name + '/index.html';
    if (exists(page) && !allowed.has(page)) note('공개 목록', page, '앱은 있으나 공개 목록에 없음 (주소를 열면 404)');
  }

  return { errors, notes, counts: { items: items.length, links: links.length, internal, external: links.length - internal, files: files.length, checked } };
}

/* 한글은 화면에서 두 칸이므로 폭을 맞춰 표를 그린다. */
const width = s => [...s].reduce((n, c) => n + (c.codePointAt(0) > 0x10ff ? 2 : 1), 0);
export function table(head, rows) {
  const all = [head, ...rows], size = head.map((_, i) => Math.max(...all.map(r => width(r[i]))));
  const line = r => ('| ' + r.map((c, i) => c + ' '.repeat(size[i] - width(c))).join(' | ') + ' |');
  return [line(head), '|' + size.map(n => '-'.repeat(n + 2)).join('|') + '|', ...rows.map(line)].join('\n');
}

export function report({ errors, notes, counts: c }) {
  const rows = list => list.map(x => [x.where, x.url, x.why]);
  const out = ['허브 링크 점검', '', table(['항목', '개수'], [
    ['허브 카드', String(c.items)],
    ['허브 링크 (안쪽 / 바깥)', `${c.links} (${c.internal} / ${c.external})`],
    ['공개 목록 파일', String(c.files)],
    ['공개 HTML·CSS 안의 주소', String(c.checked)],
    ['오류 (P0)', String(errors.length)],
    ['참고 (P2)', String(notes.length)]
  ])];
  if (errors.length) out.push('', '[오류] 병합·배포 전에 고칠 것', table(['위치', '주소', '문제'], rows(errors)));
  if (notes.length) out.push('', '[참고] 배포는 되지만 확인할 것', table(['위치', '주소', '내용'], rows(notes)));
  out.push('', errors.length ? `결과: 오류 ${errors.length}건` : '결과: 오류 없음', '바깥 사이트가 열리는지는 검사하지 않았습니다.');
  return out.join('\n');
}

function main(args) {
  if (args.includes('--help')) { console.log('사용법: node scripts/check-hub-links.mjs [--warn-only]\n  --warn-only  오류가 있어도 exit 0'); return 0; }
  const unknown = args.filter(a => a !== '--warn-only');
  if (unknown.length) { console.error('모르는 옵션: ' + unknown.join(' ')); return 2; }
  const result = checkHub(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
  console.log(report(result));
  return result.errors.length && !args.includes('--warn-only') ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main(process.argv.slice(2));
