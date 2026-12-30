// 실행: node --test tests/birthday-bookmark-studio/print.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInContext(readFileSync(new URL('../../birthday-bookmark-studio/js/print.js', import.meta.url), 'utf8'), vm.createContext({ window }));
const P = window.BBS_PRINT;
const cards = (n, size = 'pocket') => Array.from({ length: n }, () => ({ size }));
const layout = (list, o) => P.layout(list, { mode: 'duplex-long', count: 9, marks: true, ...o });
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} ≠ ${b}`);
const FULL = { pocket: 8, bookmark: 6 };

// 종이에 놓인 카드의 머리가 향하는 쪽 (오른쪽 +x, 아래 +y)
const head = it => { const t = it.rot * Math.PI / 180; return [Math.round(Math.sin(t)), Math.round(-Math.cos(t))]; };

test('넓게를 끄면 이전과 같은 배치다 (9개, 간격 5mm, 도련 1.5mm)', () => {
  const [f] = layout(cards(9), {});
  assert.equal(f.items.length, 9);
  assert.equal(f.bleed, 1.5);
  near(f.items[1].x - f.items[0].x, 59, '가로 간격');
  near(f.items[3].y - f.items[0].y, 91, '세로 간격');
  assert.ok(f.items.every(it => it.rot === 0 && it.w === 54 && it.h === 86));
});

test('넓게: 모든 방식·크기에서 카드 크기는 그대로, 간격은 15mm, 종이 밖으로 나가지 않는다', () => {
  for (const mode of Object.keys(P.MODES)) for (const size of ['pocket', 'bookmark']) for (const count of [1, 2, 3, 4, 6, 8, 9]) {
    const max = P.maxPerPage(size, mode, true), n = Math.min(count, max), tag = `${mode} ${size} ${count}`;
    const pages = layout(cards(n, size), { mode, count, wide: true });
    const c = P.CARD[size], want = [c.w, c.h].sort((a, b) => a - b);
    for (const pg of pages) {
      assert.equal(pg.bleed, 3, tag);
      for (const it of pg.items) {
        assert.deepEqual([it.w, it.h].sort((a, b) => a - b), want, tag + ' 크기');
        assert.ok(it.x - it.bleed[3] >= 5 && it.y - it.bleed[0] >= 5 && it.x + it.w + it.bleed[1] <= 205 && it.y + it.h + it.bleed[2] <= 292, tag + ' 종이 가장자리 5mm');
      }
      pg.items.forEach((a, i) => pg.items.slice(i + 1).forEach(b => {
        if (mode === 'fold' && a.card === b.card) return;   // 접는 카드의 앞뒤는 붙어 있다
        const gx = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w), gy = Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h);
        assert.ok(Math.max(gx, gy) >= 15 - 1e-9, `${tag} 간격 ${gx}, ${gy}`);
      }));
      for (const l of pg.marks) {
        assert.ok(l.every((v, i) => v >= 4 && v <= (i % 2 ? 293 : 206)), tag + ' 표시가 종이 가장자리에 너무 가까움');
        for (const it of pg.items) {
          const x = (l[0] + l[2]) / 2, y = (l[1] + l[3]) / 2;
          assert.ok(x < it.x - it.bleed[3] || x > it.x + it.w + it.bleed[1] || y < it.y - it.bleed[0] || y > it.y + it.h + it.bleed[2], tag + ' 표시가 그림 위에 있음');
        }
      }
    }
  }
});

test('넓게: 한 장에 카드형 8개, 책갈피형 6개', () => {
  for (const size of ['pocket', 'bookmark']) {
    assert.equal(P.maxPerPage(size, 'duplex-long', true), FULL[size]);
    assert.equal(layout(cards(FULL[size], size), { wide: true }).length, 2);
    assert.equal(layout(cards(FULL[size] + 1, size), { wide: true }).length, 4);
  }
});

test('넓게: 종이를 뒤집으면 뒷면이 같은 자리, 머리도 같은 모서리에 온다', () => {
  for (const wide of [false, true]) for (const size of ['pocket', 'bookmark']) for (const mode of ['duplex-long', 'duplex-short']) {
    const pages = layout(cards(11, size), { mode, wide });
    for (let i = 0; i < pages.length; i += 2) pages[i].items.forEach((f, k) => {
      const b = pages[i + 1].items[k], long = mode === 'duplex-long', tag = `${wide} ${size} ${mode} ${k}`;
      assert.equal(b.card, f.card, tag);
      near(long ? 210 - b.x - b.w : b.x, f.x, tag + ' x');
      near(long ? b.y : 297 - b.y - b.h, f.y, tag + ' y');
      const h = head(b), seen = long ? [-h[0], h[1]] : [h[0], -h[1]];
      assert.deepEqual(seen.map(v => v + 0), head(f).map(v => v + 0), tag + ' 머리');
    });
  }
});

test('넓게: 자를 자리는 카드마다 네 모서리에 두 줄씩, 앞면에만', () => {
  const [f, b] = layout(cards(8), { wide: true });
  assert.equal(f.marks.length, 64);
  assert.equal(b.marks.length, 0);
  assert.equal(layout(cards(8), { wide: true, marks: false })[0].marks.length, 0);
});

test('뒷면 보정값은 넓게에서도 그대로 더해진다', () => {
  const a = layout(cards(8), { wide: true })[1], b = layout(cards(8), { wide: true, dx: 1, dy: -0.5 })[1];
  a.items.forEach((it, i) => { near(b.items[i].x - it.x, 1, 'dx'); near(b.items[i].y - it.y, -0.5, 'dy'); });
});

test('인쇄 시트의 그림 크기는 도련까지 맞는다', () => {
  const list = cards(1), html = wide => P.html(layout(list, { wide }), [{ front: 'f', back: 'b' }]);
  assert.match(html(false), /width:57\.000mm;height:89\.000mm/);
  assert.match(html(true), /width:60\.000mm;height:92\.000mm/);
});
