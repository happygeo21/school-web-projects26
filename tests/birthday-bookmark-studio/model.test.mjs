// 실행: node --test tests/birthday-bookmark-studio/model.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../../birthday-bookmark-studio/', import.meta.url);
const window = {};
const context = vm.createContext({ window, URL, URLSearchParams });
for (const f of ['flowers', 'flower-photos', 'hubble', 'history', 'content', 'catalog-quotes', 'curation']) {
  vm.runInContext(readFileSync(new URL(`data/${f}.js`, root), 'utf8'), context);
}
vm.runInContext(readFileSync(new URL('js/model.js', root), 'utf8'), context);
const M = window.BBS_MODEL;
const recipe = (mode, month, day) => ({ ...M.DEFAULTS, mode, month, day });
const eachDay = fn => M.DAYS.forEach((n, m) => { for (let d = 1; d <= n; d++) fn(m + 1, d); });

function assign(mode, dates) {
  const used = {};
  return dates.map(([m, d]) => {
    const c = M.pickFresh(recipe(mode, m, d), used);
    used[c.main] = (used[c.main] || 0) + 1;
    return c;
  });
}

test('「청포도」는 7월 생일에만 첫 문장이 된다', () => {
  eachDay((m, d) => {
    if (m !== 7) assert.ok(!M.pick(recipe('authors', m, d)).main.includes('칠월은'), `${m}/${d}`);
  });
  assert.ok(M.buildChoices(recipe('authors', 1, 6)).some(c => c.main.includes('칠월은')), '목록에서 고를 수는 있다');
});

test('「청포도」는 문학 문장(lit) 모드에서도 7월 외 생일에 추천·자동 선택되지 않는다', () => {
  eachDay((m, d) => {
    if (m === 7) return;
    assert.ok(!M.pick(recipe('lit', m, d)).main.includes('칠월은'), `첫 추천 ${m}/${d}`);
    assert.ok(!M.pickFresh(recipe('lit', m, d), {}).main.includes('칠월은'), `자동 선택 ${m}/${d}`);
  });
  assert.ok(M.buildChoices(recipe('lit', 6, 15)).some(c => c.main.includes('칠월은')), '목록에서 고를 수는 있다');
});

test('같은 날 생일이어도 문학 문장이 겹치지 않는다', () => {
  const lines = assign('lit', [[10, 2], [10, 2], [10, 2], [9, 22]]).map(c => c.main);
  assert.equal(new Set(lines).size, lines.length);
});

test('문장이 적은 주제는 고르게 나눈다', () => {
  const count = {};
  const dates = Array.from({ length: 28 }, (_, i) => [(i % 12) + 1, i + 1]);
  assign('authors', dates).forEach(c => { count[c.main] = (count[c.main] || 0) + 1; });
  assert.ok(Math.max(...Object.values(count)) <= 5);
});

test('자동으로 고를 때 조심스러운 문장·직접 쓰기 칸은 쓰지 않는다', () => {
  for (const mode of ['lit', 'authors', 'geo', 'daily']) {
    eachDay((m, d) => assign(mode, Array(4).fill([m, d])).forEach(c => assert.ok(!c.caution && !c.custom && c.main, `${mode} ${m}/${d}`)));
  }
});
