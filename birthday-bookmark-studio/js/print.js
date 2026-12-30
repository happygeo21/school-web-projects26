/* print.js — A4 배치 계산과 인쇄 시트. 단위는 모두 mm, 원점은 종이 왼쪽 위.
 * 뒷면 위치는 "앞면 위치를 종이째 뒤집은 자리"로 계산한다. 격자를 어디에 놓든 앞뒤가 맞는다.
 *   긴 쪽 넘김: x' = 210 − x − w        짧은 쪽 넘김: y' = 297 − y − h, 카드 180° 회전
 * 넓게(wide): 코팅·재단용. 카드 크기는 그대로 두고 간격과 도련만 넓힌다. 카드형은 눕혀서 2×4로 놓는다.
 */
(function (global) {
  'use strict';

  var A4 = { w: 210, h: 297 };
  var GAP = 5;        // 카드 사이
  var BLEED = 1.5;    // 재단선 밖으로 더 그리는 폭
  var WIDE = { gap: 15, bleed: 3 };
  var TICK = 3.5;     // 재단 표시 길이
  var CARD = { pocket: { w: 54, h: 86 }, bookmark: { w: 50, h: 125 } };

  var MODES = {
    'duplex-long': '양면 · 긴 쪽 넘김',
    'duplex-short': '양면 · 짧은 쪽 넘김',
    fold: '한 면 인쇄 후 반으로 접기',
    front: '앞면만',
    back: '뒷면만'
  };

  function maxPerPage(size, mode, wide) {
    if (mode === 'fold') return size === 'pocket' ? 4 : 2;
    return size === 'pocket' ? (wide ? 8 : 9) : 6;
  }

  function grid(size, mode, want, wide) {
    var c = CARD[size], n = Math.min(want, maxPerPage(size, mode, wide));
    var cw = c.w, ch = c.h, cols, rows, rot = 0, gap = wide ? WIDE.gap : GAP;
    if (mode === 'fold') {
      if (size === 'pocket' && n > 2) { cw = c.h; ch = c.w * 2; cols = 2; rows = 2; rot = 90; }
      else { cw = c.w * 2; ch = c.h; cols = 1; rows = n; }
    } else if (wide && size === 'pocket') {
      cw = c.h; ch = c.w; cols = Math.min(n, 2); rows = Math.ceil(n / cols); rot = -90;   // 카드 머리가 왼쪽
    } else {
      cols = n >= 5 ? 3 : n === 4 ? 2 : n;
      rows = Math.ceil(n / cols);
    }
    return {
      n: n, cols: cols, rows: rows, cw: cw, ch: ch, rot: rot, gap: gap, bleed: wide ? WIDE.bleed : BLEED,
      x0: (A4.w - cols * cw - (cols - 1) * gap) / 2,
      y0: (A4.h - rows * ch - (rows - 1) * gap) / 2
    };
  }

  // 자를 선은 카드 끝선과 일직선. 앞면에만, 격자 바깥에만 둔다.
  function cutMarks(g, used) {
    var out = [], xs = {}, ys = {};
    used.forEach(function (i) {
      var col = i % g.cols, row = Math.floor(i / g.cols);
      var x = g.x0 + col * (g.cw + GAP), y = g.y0 + row * (g.ch + GAP);
      [x, x + g.cw].forEach(function (v) { xs[v] = Math.max(xs[v] || 0, y + g.ch); });
      [y, y + g.ch].forEach(function (v) { ys[v] = Math.max(ys[v] || 0, x + g.cw); });
    });
    var off = BLEED + 1;
    Object.keys(xs).forEach(function (k) {
      var x = +k;
      out.push([x, g.y0 - off - TICK, x, g.y0 - off], [x, xs[k] + off, x, xs[k] + off + TICK]);
    });
    Object.keys(ys).forEach(function (k) {
      var y = +k;
      out.push([g.x0 - off - TICK, y, g.x0 - off, y], [ys[k] + off, y, ys[k] + off + TICK, y]);
    });
    return out;
  }

  // 넓게: 카드 사이에 자리가 있으므로 카드마다 네 모서리에 표시한다. 이웃한 표시끼리는 1mm 떨어진다.
  function cornerMarks(g, slots) {
    var a = g.bleed + 0.7, b = g.gap / 2 - 0.5, out = [];
    slots.forEach(function (p) {
      var r = p.x + g.cw, d = p.y + g.ch;
      [p.x, r].forEach(function (x) { out.push([x, p.y - b, x, p.y - a], [x, d + a, x, d + b]); });
      [p.y, d].forEach(function (y) { out.push([p.x - b, y, p.x - a, y], [r + a, y, r + b, y]); });
    });
    return out;
  }

  /* cards: [{ size }] → pages: [{ size, face, bleed, items, marks, folds }]
   * item: { card, side, x, y, w, h, rot, bleed:[위,오른쪽,아래,왼쪽] }  (x,y,w,h 는 종이에 놓인 모습 기준 재단 크기) */
  function layout(cards, o) {
    var pages = [];
    ['pocket', 'bookmark'].forEach(function (size) {
      var ids = cards.map(function (c, i) { return c.size === size ? i : -1; }).filter(function (i) { return i >= 0; });
      if (!ids.length) return;
      var g = grid(size, o.mode, o.count, o.wide), B = g.bleed;
      var full = [B, B, B, B];
      for (var s = 0; s < ids.length; s += g.n) {
        var part = ids.slice(s, s + g.n);
        var slots = part.map(function (id, i) {
          return { id: id, x: g.x0 + (i % g.cols) * (g.cw + g.gap), y: g.y0 + Math.floor(i / g.cols) * (g.ch + g.gap) };
        });
        var marks = !o.marks ? [] : o.wide ? cornerMarks(g, slots) : cutMarks(g, part.map(function (_, i) { return i; }));
        if (o.mode === 'fold') {
          var items = [], folds = [];
          slots.forEach(function (p) {
            if (g.rot) {
              // 카드 머리가 오른쪽을 향하도록 돌린다: 뒷면이 위, 앞면이 아래
              items.push({ card: p.id, side: 'back', x: p.x, y: p.y, w: g.cw, h: g.ch / 2, rot: 90, bleed: [B, B, 0, B] });
              items.push({ card: p.id, side: 'front', x: p.x, y: p.y + g.ch / 2, w: g.cw, h: g.ch / 2, rot: 90, bleed: [0, B, B, B] });
              folds.push([p.x - B - 2.2, p.y + g.ch / 2, p.x - B - 0.4, p.y + g.ch / 2], [p.x + g.cw + B + 0.4, p.y + g.ch / 2, p.x + g.cw + B + 2.2, p.y + g.ch / 2]);
            } else {
              items.push({ card: p.id, side: 'back', x: p.x, y: p.y, w: g.cw / 2, h: g.ch, rot: 0, bleed: [B, 0, B, B] });
              items.push({ card: p.id, side: 'front', x: p.x + g.cw / 2, y: p.y, w: g.cw / 2, h: g.ch, rot: 0, bleed: [B, B, B, 0] });
              folds.push([p.x + g.cw / 2, p.y - B - 2.2, p.x + g.cw / 2, p.y - B - 0.4], [p.x + g.cw / 2, p.y + g.ch + B + 0.4, p.x + g.cw / 2, p.y + g.ch + B + 2.2]);
            }
          });
          pages.push({ size: size, face: 'fold', bleed: B, items: items, marks: marks, folds: folds });
          continue;
        }
        var face = function (side, rot) {
          return slots.map(function (p) { return { card: p.id, side: side, x: p.x, y: p.y, w: g.cw, h: g.ch, rot: rot, bleed: full }; });
        };
        if (o.mode === 'back') { pages.push({ size: size, face: 'back', bleed: B, items: face('back', -g.rot || 0), marks: marks, folds: [] }); continue; }
        pages.push({ size: size, face: 'front', bleed: B, items: face('front', g.rot), marks: marks, folds: [] });
        if (o.mode === 'duplex-long' || o.mode === 'duplex-short') {
          pages.push({ size: size, face: 'back', bleed: B, items: face('back', g.rot).map(function (it) { return flip(it, o); }), marks: [], folds: [] });
        }
      }
    });
    return pages;
  }

  // 종이를 뒤집은 자리 + 프린터 밀림 보정(뒷면 인쇄물을 정면에서 볼 때 오른쪽·아래가 +)
  function flip(it, o) {
    var dx = o.dx || 0, dy = o.dy || 0;
    if (o.mode === 'duplex-short') return Object.assign({}, it, { x: it.x + dx, y: A4.h - it.y - it.h + dy, rot: 180 - it.rot });
    return Object.assign({}, it, { x: A4.w - it.x - it.w + dx, y: it.y + dy, rot: -it.rot || 0 });
  }

  function mm(v) { return v.toFixed(3) + 'mm'; }

  function lines(list, cls) {
    return list.map(function (l) {
      return '<line class="' + cls + '" x1="' + l[0].toFixed(3) + '" y1="' + l[1].toFixed(3) + '" x2="' + l[2].toFixed(3) + '" y2="' + l[3].toFixed(3) + '"/>';
    }).join('');
  }
  function svg(inner) {
    return '<svg class="p-marks" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>';
  }

  // urls[card][side] : 도련이 포함된 그림 주소
  function html(pages, urls) {
    return pages.map(function (pg) {
      var c = CARD[pg.size], iw = c.w + pg.bleed * 2, ih = c.h + pg.bleed * 2;
      var cells = pg.items.map(function (it) {
        var b = it.bleed, L = it.x - b[3], T = it.y - b[0];
        var cx = it.x + it.w / 2 - L, cy = it.y + it.h / 2 - T;
        return '<div class="p-cell" data-side="' + it.side + '" style="left:' + mm(L) + ';top:' + mm(T) + ';width:' + mm(it.w + b[1] + b[3]) + ';height:' + mm(it.h + b[0] + b[2]) + '">' +
          '<img alt="" src="' + urls[it.card][it.side] + '" style="width:' + mm(iw) + ';height:' + mm(ih) + ';left:' + mm(cx - iw / 2) + ';top:' + mm(cy - ih / 2) + ';transform:rotate(' + it.rot + 'deg)"></div>';
      }).join('');
      return '<div class="p-page" data-face="' + pg.face + '">' + cells + svg(lines(pg.marks, 'cut') + lines(pg.folds, 'fold')) + '</div>';
    }).join('');
  }

  // 앞뒤가 얼마나 밀리는지 재는 시험지. 비침으로 보거나 바늘로 찔러 두 십자의 차이를 잰다.
  function testHtml(mode) {
    var g = grid('pocket', 'front', 9);
    function cross(x, y, r) {
      var s = '<line class="cut" x1="' + (x - r) + '" y1="' + y + '" x2="' + (x + r) + '" y2="' + y + '"/><line class="cut" x1="' + x + '" y1="' + (y - r) + '" x2="' + x + '" y2="' + (y + r) + '"/>';
      for (var i = -5; i <= 5; i++) if (i) s += '<line class="cut" x1="' + (x + i) + '" y1="' + (y - (i === 5 || i === -5 ? 1.6 : 0.9)) + '" x2="' + (x + i) + '" y2="' + y + '"/><line class="cut" x1="' + x + '" y1="' + (y + i) + '" x2="' + (x + (i === 5 || i === -5 ? 1.6 : 0.9)) + '" y2="' + (y + i) + '"/>';
      return s;
    }
    function page(title, note, extra) {
      var s = '';
      for (var r = 0; r < 3; r += 2) for (var c = 0; c < 3; c++) s += '<rect class="box" x="' + (g.x0 + c * 59) + '" y="' + (g.y0 + r * 91) + '" width="54" height="86"/>';
      s += cross(105, 148.5, 9) + cross(46, 57.5, 6) + cross(164, 57.5, 6) + cross(46, 239.5, 6) + cross(164, 239.5, 6);
      s += '<text x="105" y="120" class="t1">' + title + '</text><text x="105" y="126.5" class="t2">' + note + '</text>' + extra;
      return '<div class="p-page">' + svg(s) + '</div>';
    }
    var ruler = '<line class="cut" x1="55" y1="178" x2="155" y2="178"/>';
    for (var i = 0; i <= 10; i++) ruler += '<line class="cut" x1="' + (55 + i * 10) + '" y1="' + (i % 5 ? 175.8 : 174.5) + '" x2="' + (55 + i * 10) + '" y2="178"/>';
    ruler += '<text x="105" y="184" class="t2">자로 재어 정확히 10 cm이면 배율 100%입니다</text>';
    var how = mode === 'duplex-short' ? '짧은 쪽 넘김' : '긴 쪽 넘김';
    return page('앞면 시험지', '양면 · ' + how, ruler) +
      page('뒷면 시험지', '앞면 십자와 겹치는지 불빛에 비춰 보세요', '<text x="105" y="178" class="t2">눈금 한 칸이 1 mm입니다. 밀린 만큼 보정값에 넣으세요</text>');
  }

  global.BBS_PRINT = {
    A4: A4, GAP: GAP, BLEED: BLEED, WIDE: WIDE, CARD: CARD, MODES: MODES,
    maxPerPage: maxPerPage, layout: layout, html: html, testHtml: testHtml
  };
})(window);
