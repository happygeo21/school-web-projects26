/* renderer.js — 책갈피 앞면·뒷면을 실제 인쇄 크기 기준으로 그린다.
 * 1 mm = 20 px (508 PPI), 1 pt = 7.056 px. 글자 크기는 모두 pt로 적고, 최소 크기를 아래 MIN 으로 지킨다.
 * bleed(도련)를 주면 배경과 그림만 재단선 밖으로 더 그리고, 글의 위치는 바뀌지 않는다.
 */
(function (global) {
  'use strict';

  var A = global.BBS_ART;
  var M = global.BBS_MODEL;
  var MM = 20;
  var PT = MM * 25.4 / 72;
  var SERIF = '"BBS Batang","Gowun Batang","Noto Serif KR","Nanum Myeongjo",AppleMyungjo,Batang,serif';
  var SANS = '"BBS Dodum","Gowun Dodum","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

  var FORMATS = {
    pocket: { label: '카드형 54 × 86 mm', w: 54, h: 86 },
    bookmark: { label: '책갈피형 50 × 125 mm', w: 50, h: 125 }
  };

  // back: 손글씨를 쓸 수 있도록 뒷면은 항상 밝은 종이색
  var PALETTES = {
    ivory: { label: '한지 아이보리', dark: false, paper: '#faf5ea', panel: '#f0e5cf', ink: '#261f17', sub: '#5f5240', accent: '#80551c',
      back: { paper: '#fdfaf3', head: '#efe3cb', headInk: '#261f17', headSub: '#5c4a30', ink: '#261f17', sub: '#5f5240', accent: '#80551c', line: '#d9cbb0' } },
    sage: { label: '봄 안개 세이지', dark: false, paper: '#f0f5ed', panel: '#dce8d9', ink: '#1c2e23', sub: '#47604f', accent: '#356046',
      back: { paper: '#fafcf8', head: '#d9e6d5', headInk: '#1c2e23', headSub: '#3b5645', ink: '#1c2e23', sub: '#47604f', accent: '#356046', line: '#c4d4c1' } },
    pine: { label: '화순 솔잎', dark: true, paper: '#173831', panel: '#224c42', ink: '#f7f2e5', sub: '#c6dacd', accent: '#b5d8c2',
      back: { paper: '#fbfbf5', head: '#173831', headInk: '#f7f2e5', headSub: '#c6dacd', ink: '#1a2c26', sub: '#46605a', accent: '#1f5a4b', line: '#c5d3cb' } },
    terracotta: { label: '가을 테라코타', dark: false, paper: '#faf0e4', panel: '#f2ddc8', ink: '#2b1c15', sub: '#6a4a3c', accent: '#9b4123',
      back: { paper: '#fefaf4', head: '#a34a2a', headInk: '#fff6ea', headSub: '#fbdcc6', ink: '#2b1c15', sub: '#6a4a3c', accent: '#9b4123', line: '#e2c9b4' } },
    plum: { label: '자두 잉크', dark: true, paper: '#43202f', panel: '#59303f', ink: '#fcf2e7', sub: '#e7cad0', accent: '#eebac4',
      back: { paper: '#fefaf7', head: '#43202f', headInk: '#fcf2e7', headSub: '#e7cad0', ink: '#2f1721', sub: '#6b4553', accent: '#8a3a54', line: '#e2cbd1' } },
    navy: { label: '밤하늘 남색', dark: true, paper: '#162138', panel: '#22325a', ink: '#f5efe3', sub: '#c5d1e8', accent: '#b4c9ee',
      back: { paper: '#fafbfd', head: '#162138', headInk: '#f5efe3', headSub: '#c5d1e8', ink: '#182238', sub: '#475570', accent: '#2b4d8c', line: '#c8d1e2' } }
  };

  function paletteId(color, mode, season) {
    if (PALETTES[color]) return color;
    if (mode === 'hubble') return 'navy';
    if (mode === 'geo') return 'pine';
    if (mode === 'flower') return 'ivory';
    if (mode === 'authors') return 'plum';
    return { '봄': 'sage', '여름': 'pine', '가을': 'terracotta' }[season] || 'ivory';
  }

  // ================================================================ 글자 배치
  function setFont(ctx, b, px) {
    ctx.font = (b.w || 400) + ' ' + px + 'px ' + (b.f === 'sans' ? SANS : SERIF);
    if ('letterSpacing' in ctx) ctx.letterSpacing = ((b.track || 0) * px).toFixed(2) + 'px';
  }

  function breakWord(ctx, word, maxW, out) {
    var cur = '';
    Array.from(word).forEach(function (ch) {
      if (cur && ctx.measureText(cur + ch).width > maxW) { out.push(cur); cur = ch; } else cur += ch;
    });
    return cur;
  }

  function wrap(ctx, text, maxW) {
    var lines = [];
    String(text).split('\n').forEach(function (para) {
      var cur = '';
      para.trim().split(/\s+/).forEach(function (word) {
        var next = cur ? cur + ' ' + word : word;
        if (ctx.measureText(next).width <= maxW) { cur = next; return; }
        if (cur) lines.push(cur);
        cur = ctx.measureText(word).width <= maxW ? word : breakWord(ctx, word, maxW, lines);
      });
      lines.push(cur);
    });
    return lines;
  }

  // 줄 수는 그대로 두고 줄 길이를 고르게 맞춘다 (마지막 줄에 한 단어만 남지 않게)
  function balance(ctx, text, maxW) {
    var best = wrap(ctx, text, maxW);
    if (best.length < 2 || best.length > 6) return best;
    // 낱말이 잘리는 폭까지는 좁히지 않는다
    var longest = String(text).split(/\s+/).reduce(function (a, t) { return Math.max(a, ctx.measureText(t).width); }, 0);
    if (longest > maxW) return best;
    var lo = Math.max(maxW * 0.45, longest), hi = maxW;
    for (var i = 0; i < 8; i++) {
      var mid = (lo + hi) / 2;
      var t = wrap(ctx, text, mid);
      var fits = t.length <= best.length && t.every(function (l) { return ctx.measureText(l).width <= mid + 0.5; });
      if (fits) { hi = mid; best = t; } else lo = mid;
    }
    return best;
  }

  // k = 0 이면 가장 크게, 1 이면 정해 둔 최소 크기. 1을 넘는 값은 아주 긴 글에만 쓰는 예비 구간.
  function sizeAt(b, k) {
    var min = b.min || b.max;
    return (k <= 1 ? b.max - (b.max - min) * k : min * (1 - (k - 1) * 0.35)) * PT;
  }

  function stack(ctx, blocks, maxW, k) {
    var y = 0, items = [];
    blocks.forEach(function (b, i) {
      if (!b) return;
      if (items.length) y += (b.gap || 0) * MM * (k <= 0.5 ? 1 : Math.max(0.55, 1.35 - 0.7 * k));
      if (b.blank) { items.push({ b: b, y: y, h: b.blank * MM }); y += b.blank * MM; return; }
      if (!b.t) return;
      var px = sizeAt(b, k);
      setFont(ctx, b, px);
      // 원문의 행갈이를 지킬 수 있으면 글자를 조금 줄여서라도 지킨다
      if (b.keep) {
        var widest = b.t.split('\n').reduce(function (a, t) { return Math.max(a, ctx.measureText(t.trim()).width); }, 0);
        if (widest > maxW && px * maxW / widest >= b.keep * PT) { px *= maxW / widest * 0.995; setFont(ctx, b, px); }
      }
      var lines = b.even === false ? wrap(ctx, b.t, maxW) : balance(ctx, b.t, maxW);
      var lh = px * (b.lh || 1.5);
      items.push({ b: b, y: y, px: px, lh: lh, lines: lines, h: lh * lines.length });
      y += lh * lines.length;
    });
    return { h: y, items: items, k: k };
  }

  function fit(ctx, blocks, maxW, maxH) {
    var s;
    for (var k = 0; k <= 2.4; k += 0.1) {
      s = stack(ctx, blocks, maxW, k);
      if (s.h <= maxH) break;
    }
    return s;
  }

  function drawStack(ctx, s, x, y, w, align) {
    ctx.textBaseline = 'alphabetic';
    s.items.forEach(function (it) {
      var b = it.b, al = b.align || align || 'left';
      if (b.blank) {
        ctx.strokeStyle = b.color; ctx.lineWidth = MM * 0.12;
        var lw = Math.min(w, 34 * MM), lx = al === 'center' ? x + (w - lw) / 2 : x;
        ctx.beginPath(); ctx.moveTo(lx, y + it.y + it.h); ctx.lineTo(lx + lw, y + it.y + it.h); ctx.stroke();
        return;
      }
      setFont(ctx, b, it.px);
      ctx.fillStyle = b.color;
      ctx.textAlign = al;
      var tx = al === 'center' ? x + w / 2 : al === 'right' ? x + w : x;
      it.lines.forEach(function (ln, i) {
        ctx.fillText(ln, tx, y + it.y + it.lh * i + (it.lh - it.px) / 2 + it.px * 0.85);
      });
    });
  }

  // ================================================================ 앞면
  function isVector(id) { return id === 'world' || id === 'stars' || id === 'bloom' || id === 'quote'; }

  function paintArt(c, x, y, w, h, base) {
    var v = c.v, P = c.P, opt = { point: v.point, seed: v.month * 100 + v.day, mm: MM, P: P };
    if (c.art === 'birthflower' && c.img && !P.dark) {
      // 흰 바탕 수채화: 꽃다발 전체가 보이도록 놓고 종이색에 스미게 한다
      var cut = A.onWhite(c.img), ih = h * 1.04, iw = ih * cut.width / cut.height;
      c.ctx.save();
      c.ctx.fillStyle = base || P.panel;
      c.ctx.fillRect(x, y, w, h);
      c.ctx.beginPath(); c.ctx.rect(x, y, w, h); c.ctx.clip();
      c.ctx.globalCompositeOperation = 'multiply';
      c.ctx.drawImage(cut, x + (w - iw) / 2, y - h * 0.02, iw, ih);
      c.ctx.restore();
    } else if (c.img) {
      c.ctx.fillStyle = P.panel;
      c.ctx.fillRect(x, y, w, h);
      A.drawFitted(c.ctx, c.img, x, y, w, h, c.isPhoto && v.photoFit === 'contain', c.isPhoto ? 0.45 : A.FOCUS[c.art]);
    } else {
      A.drawVector(c.ctx, isVector(c.art) ? c.art : 'bloom', x, y, w, h, opt);
    }
  }

  // 앞면에 실을 글 묶음. 큰 글씨·작은 글씨의 순서는 주제마다 다르고 크기 범위는 한곳에서 정한다.
  function frontBlocks(c, o) {
    var v = c.v, P = c.P, big = o.big || 0;
    var label = { f: 'sans', max: 6.2, min: 5.6, lh: 1.5, color: P.accent, track: 0.02 };
    var main = { t: v.main, max: 11.5 + big, min: 8, lh: 1.62, color: P.ink, gap: 1.6, track: -0.01, keep: 9 };
    var credit = { t: v.credit, f: 'sans', max: 6, min: 5.2, lh: 1.5, color: P.sub, gap: 2.2 };
    var out = [];
    if (o.date) out.push(Object.assign({}, label, { t: v.dateKo + (o.date === true ? '' : o.date), w: 400 }));
    if (v.missingFlower) {
      out.push(Object.assign({}, label, { t: '내가 고른 꽃', gap: 0.6 }), { blank: 8.5, color: P.accent }, Object.assign(main, { gap: 3 }));
    } else if (v.flower) {
      out.push(o.date ? null : Object.assign({}, label, { t: '탄생화' }));
      out.push({ t: v.flower.name, w: 700, max: 19 + big, min: 13, lh: 1.32, color: P.ink, gap: 0.4, track: -0.02, keep: 12 });
      out.push({ t: v.flower.english, f: 'sans', max: 6.2, min: 5.4, lh: 1.4, color: P.sub, gap: 0.2, track: 0.03 });
      out.push(Object.assign(main, { max: 10.5 + big, gap: 2.4 }));
    } else if (v.hubble) {
      out.push(Object.assign({}, label, { t: '이날 허블 우주망원경이 본 하늘', gap: 0.6 }));
      out.push(Object.assign(main, { w: 700, max: 12.5 + big, min: 8, lh: 1.42, gap: 1 }));
      out.push(Object.assign(credit, { t: v.hubble.when + ' 관측', max: 6.6 }));
    } else if (v.heading) {
      out.push(credit.t ? Object.assign({}, label, { t: v.credit, gap: 0.6 }) : null);
      out.push({ t: v.heading, w: 700, max: 13 + big, min: 9.5, lh: 1.4, color: P.ink, gap: 0.8, track: -0.02, keep: 10 });
      out.push(Object.assign(main, { max: 9.6 + big / 2, min: 7.6, lh: 1.6, gap: 1.8 }));
    } else {
      out.push(main, credit);
    }
    return out.filter(Boolean);
  }

  function footer(c, w, align) {
    var v = c.v, P = c.P, ctx = c.ctx;
    if (!v.nameLine && !v.tags) return { h: 0, draw: function () {} };
    var n = { t: v.nameLine, w: 700, max: 9.5, min: 7.5, lh: 1.4, color: P.ink, keep: 7 };
    var t = { t: v.tags, f: 'sans', max: 6.4, min: 5.6, lh: 1.4, color: P.accent };
    if (align === 'left' && v.nameLine && v.tags) {
      setFont(ctx, n, n.max * PT); var nw = ctx.measureText(n.t).width;
      setFont(ctx, t, t.max * PT); var tw = ctx.measureText(t.t).width;
      if (nw + tw + 4 * MM <= w) {
        var h = n.max * PT * n.lh;
        return { h: h, draw: function (x, y) {
          drawStack(ctx, stack(ctx, [n], w, 0), x, y, w, 'left');
          drawStack(ctx, stack(ctx, [t], w, 0), x, y + h - t.max * PT * t.lh - 0.25 * MM, w, 'right');
        } };
      }
    }
    var s = fit(ctx, [n, Object.assign(t, { gap: 0.3 })], w, 12 * MM);
    return { h: s.h, draw: function (x, y) { drawStack(ctx, s, x, y, w, align); } };
  }

  var ART_SHARE = { small: 0.4, medium: 0.52, large: 0.62 };

  // 그림과 글: 위는 재단선 끝까지 찬 그림, 아래는 종이. 날짜는 그림에 끼운 종이 책갈피.
  function frontEditorial(c) {
    var ctx = c.ctx, W = c.W, H = c.H, b = c.b, P = c.P, m = 4.5 * MM, w = W - m * 2;
    var foot = footer(c, w, 'left');
    var bottom = 4.6 * MM, top = 2.6 * MM, gapF = foot.h ? 2.6 * MM : 0;
    var minArt = H * 0.3, maxArt = H * ART_SHARE[c.v.photoSize];
    var s = fit(ctx, frontBlocks(c, { big: c.v.size === 'bookmark' ? 0.5 : 0 }), w, H - minArt - top - bottom - gapF - foot.h);
    var artH = Math.max(minArt, Math.min(maxArt, H - s.h - top - bottom - gapF - foot.h));
    paintArt(c, -b, -b, W + b * 2, artH + b);

    var tabH = 8.4 * MM, d = { t: c.v.dateKo, w: 700, max: 11.5, lh: 1, color: P.ink, track: -0.01 };
    setFont(ctx, d, d.max * PT);
    var tabW = m + ctx.measureText(d.t).width + 3.6 * MM;
    ctx.fillStyle = P.paper;
    ctx.fillRect(-b, artH - tabH, tabW + b, tabH + 1);
    drawStack(ctx, stack(ctx, [d], w, 0), m, artH - tabH + (tabH - d.max * PT) / 2 + 0.7 * MM, w, 'left');

    var free = H - artH - top - bottom - gapF - foot.h - s.h;
    drawStack(ctx, s, m, artH + top + Math.max(0, free * 0.42), w, 'left');
    foot.draw(m, H - bottom - foot.h);
  }

  function flowerDate(v) { return v.flower && !v.missingFlower ? '의 탄생화' : true; }

  // 탄생화 도감: 가운데 정렬, 아치 모양 도판
  function frontBotanical(c) {
    var ctx = c.ctx, W = c.W, H = c.H, P = c.P, m = 5 * MM, w = W - m * 2;
    var foot = footer(c, w, 'center');
    var bottom = 4.6 * MM, gapF = foot.h ? 3.4 * MM : 0, topY = 5 * MM;
    var free = c.art === 'birthflower' && !P.dark;           // 흰 바탕 수채화는 종이에 그대로 스민다
    var hasArt = c.art !== 'none';
    var minArt = hasArt ? H * 0.3 : 0, gapA = hasArt ? 2.4 * MM : 0;
    var s = fit(ctx, frontBlocks(c, { date: flowerDate(c.v) }), w, H - topY - minArt - gapA - bottom - gapF - foot.h);
    var room = H - topY - gapA - bottom - gapF - foot.h - s.h;
    var artH = hasArt ? Math.max(minArt, Math.min(room, H * (ART_SHARE[c.v.photoSize] + (free ? 0.04 : 0)))) : 0;
    var spare = Math.max(0, room - artH);
    var ay = topY + spare * 0.3;
    if (hasArt) {
      ctx.save();
      if (free) {
        paintArt(c, 0, ay, W, artH, P.paper);
      } else {
        var aw = Math.min(w, artH * 0.86), ax = (W - aw) / 2, r = aw / 2;
        ctx.beginPath();
        ctx.moveTo(ax, ay + artH); ctx.lineTo(ax, ay + r);
        ctx.arc(ax + r, ay + r, r, Math.PI, 0);
        ctx.lineTo(ax + aw, ay + artH); ctx.closePath();
        ctx.clip();
        paintArt(c, ax, ay, aw, artH);
      }
      ctx.restore();
    }
    drawStack(ctx, s, m, ay + artH + gapA + spare * 0.2, w, 'center');
    foot.draw(m, H - bottom - foot.h);
  }

  function rgba(hex, a) {
    return 'rgba(' + parseInt(hex.slice(1, 3), 16) + ',' + parseInt(hex.slice(3, 5), 16) + ',' + parseInt(hex.slice(5, 7), 16) + ',' + a + ')';
  }

  // 사진 엽서: 카드 전체가 그림. 아래쪽은 종이색으로 스며들어 글이 또렷하다.
  function frontPostcard(c) {
    var ctx = c.ctx, W = c.W, H = c.H, b = c.b, P = c.P, m = 4.5 * MM, w = W - m * 2;
    var foot = footer(c, w, 'left');
    var bottom = 4.6 * MM, gapF = foot.h ? 2.6 * MM : 0;
    var s = fit(ctx, frontBlocks(c, { date: true, big: c.v.size === 'bookmark' ? 0.8 : 0.3 }), w, H * 0.66 - bottom - gapF - foot.h);
    var ty = H - bottom - foot.h - gapF - s.h;
    if (c.art !== 'none') {
      // 지도와 '사진 전체 보이기'는 글에 가리지 않는 위쪽에만 놓는다
      var above = c.art === 'world' || c.art === 'birthflower' || (c.isPhoto && c.v.photoFit === 'contain');
      paintArt(c, -b, -b, W + b * 2, (above ? ty + 3 * MM : H + b) + b, P.paper);
      var g0 = Math.max(0, ty - 17 * MM);
      var g = ctx.createLinearGradient(0, g0, 0, H);
      var edge = (ty - 1.5 * MM - g0) / (H - g0);
      g.addColorStop(0, rgba(P.paper, 0));
      g.addColorStop(edge * 0.55, rgba(P.paper, 0.5));
      g.addColorStop(Math.min(0.98, edge), rgba(P.paper, 0.93));
      g.addColorStop(1, rgba(P.paper, 0.98));
      ctx.fillStyle = g;
      ctx.fillRect(-b, g0, W + b * 2, H - g0 + b);
    }
    drawStack(ctx, s, m, ty, w, 'left');
    foot.draw(m, H - bottom - foot.h);
  }

  // 큰 날짜: 숫자가 그림을 대신한다
  function frontClassic(c) {
    var ctx = c.ctx, W = c.W, H = c.H, b = c.b, P = c.P, m = 4.5 * MM, w = W - m * 2;
    var foot = footer(c, w, 'left');
    var bottom = 4.6 * MM, gapF = foot.h ? 2.6 * MM : 0, none = c.art === 'none';
    var tall = c.v.size === 'bookmark';
    var y, blocks = frontBlocks(c, { big: 0 });
    // 글이 길면 숫자를 줄여 자리를 내준다
    var roomy = none && fit(ctx, blocks, w, H - 4.5 * MM - (tall ? 78 : 66) * PT * 1.78 - 3.4 * MM - bottom - gapF - foot.h).k < 0.35;
    // 큰 숫자 뒤에 작은 '월'·'일'을 붙여 7.5 같은 숫자로 읽히지 않게 한다. 끝 x좌표를 돌려준다.
    function bigDate(num, unit, x, base, px, color) {
      setFont(ctx, { track: -0.05 }, px);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = color; ctx.fillText(num, x - px * 0.03, base);
      var end = x + ctx.measureText(num).width - px * 0.02;
      setFont(ctx, { w: 400 }, 11 * PT);
      ctx.fillStyle = P.sub; ctx.fillText(unit, end, base);
      return end + ctx.measureText(unit).width;
    }
    if (roomy) {
      var px = (tall ? 78 : 66) * PT, base = 4.5 * MM + px * 0.76;
      bigDate(String(c.v.month), '월', m, base, px, P.accent);
      bigDate(String(c.v.day), '일', m, base + px * 0.88, px, P.ink);
      y = 4.5 * MM + px * 1.78;
    } else {
      var dp = (tall ? 36 : 38) * PT, line = 4.2 * MM + dp * 0.78;
      var next = bigDate(String(c.v.month), '월', m, line, dp, P.accent);
      bigDate(String(c.v.day), '일', next + 2 * MM, line, dp, P.ink);
      y = line + 3.8 * MM;
    }
    var minArt = none ? 0 : H * 0.2, gap = 3.4 * MM;
    var s = fit(ctx, blocks, w, H - y - minArt - gap - bottom - gapF - foot.h);
    if (!none) {
      var artH = Math.max(minArt, Math.min(H * (ART_SHARE[c.v.photoSize] - 0.14), H - y - gap - bottom - gapF - foot.h - s.h));
      paintArt(c, -b, y, W + b * 2, artH);
      y += artH + gap;
      var free = H - bottom - gapF - foot.h - s.h - y;
      drawStack(ctx, s, m, y + Math.max(0, free * 0.4), w, 'left');
    } else {
      drawStack(ctx, s, m, H - bottom - gapF - foot.h - s.h, w, 'left');
    }
    foot.draw(m, H - bottom - foot.h);
  }

  // 투명 용지: 바탕 없이 글과 선만
  function frontClear(c) {
    var ctx = c.ctx, W = c.W, H = c.H, m = 5 * MM, w = W - m * 2;
    var foot = footer(c, w, 'center');
    var gapF = foot.h ? 3 * MM : 0;
    var art = isVector(c.art), artH = art ? (c.art === 'world' ? w * 0.49 : 24 * MM) : 0, gapA = art ? 4 * MM : 0;
    var s = fit(ctx, frontBlocks(c, { date: flowerDate(c.v), big: 0.5 }), w, H - 10 * MM - artH - gapA - gapF - foot.h);
    // 가운데에 놓되 아래 이름 줄과 닿지 않게 위로 올린다
    var all = artH + gapA + s.h;
    var y = Math.max(4 * MM, Math.min((H - all) / 2 - (foot.h ? 2 * MM : 0), H - 5 * MM - foot.h - gapF - all));
    if (art) A.drawVector(ctx, c.art, m, y, w, artH, { point: c.v.point, seed: c.v.month * 100 + c.v.day, mm: MM, P: c.P, line: true });
    drawStack(ctx, s, m, y + artH + gapA, w, 'center');
    foot.draw(m, H - 5 * MM - foot.h);
  }

  // ================================================================ 뒷면
  function drawBack(c) {
    var ctx = c.ctx, W = c.W, H = c.H, b = c.b, v = c.v, B = c.pal.back, m = 4.5 * MM, w = W - m * 2;
    var clear = v.style === 'clear';
    if (!clear) {
      ctx.fillStyle = B.paper;
      ctx.fillRect(-b, -b, W + b * 2, H + b * 2);
    }
    var hi = clear ? B.ink : B.headInk, hs = clear ? B.sub : B.headSub;

    // 머리: 받는 사람과 날짜
    var head = fit(ctx, [
      { t: v.nameLine || '생일 축하해', w: 700, max: 15, min: 9.5, lh: 1.35, color: hi, track: -0.02 },
      { t: v.dateKo + (v.nameLine ? ' 생일을 축하하며' : ''), f: 'sans', max: 6.8, min: 6, lh: 1.4, color: hs, gap: 0.3 }
    ], w, 20 * MM);
    var headH = 4.2 * MM + head.h + 2.8 * MM;
    if (!clear) { ctx.fillStyle = B.head; ctx.fillRect(-b, -b, W + b * 2, headH + b); }
    drawStack(ctx, head, m, 4.2 * MM, w, 'left');

    // 아래: 기록·출처·QR
    var rows = v.rows.slice(), dropped = [];
    var qr = null, qs = 0;
    if (v.qrUrl) {
      try {
        qr = global.BBS_QR.build(v.qrUrl, 'M');
        qs = Math.max(15, Math.min(21, 0.4 * (qr.size + 8))) * MM;
      } catch (e) { qr = null; }
    }
    var labW = 8.6 * MM, bottomPad = 4 * MM, plan;
    function bottomAt(k) {
      var kk = Math.max(0, k);
      var r = rows.map(function (x) {
        return {
          lab: stack(ctx, [{ t: x.label, f: 'sans', max: 6, min: 5.6, lh: 1.55, color: B.accent }], labW, Math.min(kk, 1)),
          txt: stack(ctx, [{ t: x.text, f: 'sans', max: 6.8, min: 5.6, lh: 1.55, color: B.ink, even: false }], w - labW, kk)
        };
      });
      var cw = qr ? w - qs - 2.5 * MM : w;
      var cr = stack(ctx, (qr ? ['QR: 이 책갈피의 날짜와 디자인 열기'] : []).concat(rows.map(function (x) { return x.credit; }).filter(Boolean), v.credits).map(function (t, i) { return { t: t, f: 'sans', max: 4.4, min: 4, lh: 1.42, color: B.sub, gap: i ? 0.25 : 0, even: false }; }), cw, kk);
      var hr = r.reduce(function (a, x) { return a + x.txt.h + 1.1 * MM; }, 0);
      var hc = Math.max(cr.h, qr ? qs : 0);
      return { r: r, cr: cr, hr: hr, hc: hc, h: hr + (hc ? hc + 1.4 * MM : 0) + (rows.length || hc ? 2 * MM : 0) };
    }
    var msg = [
      v.message && { t: v.message.replace(/([.!?…]) +/g, '$1\n'), max: 11, min: 8, lh: 1.66, color: B.ink, track: -0.01, keep: 9 },
      v.signature && { t: v.signature, max: 7.4, min: 6.6, lh: 1.5, color: B.sub, gap: 1.6, align: 'right' }
    ].filter(Boolean);
    // 최소 크기로도 안 들어가면 글자를 더 줄이는 대신 기록을 하나씩 뺀다
    for (var done = false; !done;) {
      for (var k = 0; k <= (rows.length || qr ? 1 : 2.4); k += 0.1) {
        plan = { b: bottomAt(k), m: stack(ctx, msg, w, k) };
        if (headH + 3.6 * MM + plan.m.h + 2.5 * MM + plan.b.h + bottomPad <= H) { done = true; break; }
      }
      if (done) break;
      if (rows.length) dropped.push(rows.pop().label);
      else if (qr) { dropped.push('QR'); qr = null; }
      else done = true;
    }
    c.dropped = dropped;
    var by = H - bottomPad - plan.b.h;

    // 가운데: 격려 문구와 손글씨 줄
    var my = headH + 3.6 * MM;
    var room = by - my - plan.m.h;
    var gapLine = 6.6 * MM;
    var lines = v.writeLines ? Math.floor((room - 1.5 * MM) / gapLine) : 0;
    if (lines < 1) { my += Math.max(0, (room - 2.5 * MM) * 0.4); lines = 0; }
    drawStack(ctx, plan.m, m, my, w, 'left');
    ctx.strokeStyle = B.line; ctx.lineWidth = 0.13 * MM;
    for (var i = 0; i < lines; i++) {
      var ly = my + plan.m.h + gapLine * (i + 1);
      ctx.beginPath(); ctx.moveTo(m, ly); ctx.lineTo(W - m, ly); ctx.stroke();
    }

    var y = by;
    if (rows.length || plan.b.hc) {
      ctx.strokeStyle = B.accent; ctx.lineWidth = 0.16 * MM;
      ctx.beginPath(); ctx.moveTo(m, y); ctx.lineTo(W - m, y); ctx.stroke();
      y += 2 * MM;
    }
    plan.b.r.forEach(function (r) {
      drawStack(ctx, r.lab, m, y + 0.1 * MM, labW, 'left');
      drawStack(ctx, r.txt, m + labW, y, w - labW, 'left');
      y += r.txt.h + 1.1 * MM;
    });
    y += 1.4 * MM;
    drawStack(ctx, plan.b.cr, m, H - bottomPad - plan.b.cr.h, w, 'left');
    if (qr) global.BBS_QR.drawCanvas(ctx, qr, W - m - qs, H - bottomPad - qs, qs, { quiet: 4, fg: '#111111', bg: '#ffffff' });
  }

  // ================================================================ 공개 함수
  function render(job, side, opt) {
    opt = opt || {};
    var f = FORMATS[job.view.size];
    var b = (opt.bleed || 0) * MM;
    var cv = document.createElement('canvas');
    cv.width = Math.round(f.w * MM + b * 2);
    cv.height = Math.round(f.h * MM + b * 2);
    var ctx = cv.getContext('2d');
    ctx.translate(b, b);
    var pal = PALETTES[paletteId(job.view.color, job.view.mode, job.view.season)];
    var clear = job.view.style === 'clear';
    // 투명 용지는 바탕이 없으므로 어떤 색을 골라도 진한 글자를 쓴다
    var P = clear ? { ink: pal.back.ink, sub: pal.back.sub, accent: pal.back.accent, panel: '#ffffff', paper: '#ffffff', dark: false } : pal;
    var c = { ctx: ctx, W: f.w * MM, H: f.h * MM, b: b, v: job.view, P: P, pal: pal, img: job.img, isPhoto: job.isPhoto, art: job.art };
    if (side === 'back') {
      drawBack(c);
    } else {
      if (!clear) {
        ctx.fillStyle = P.paper;
        ctx.fillRect(-b, -b, c.W + b * 2, c.H + b * 2);
      }
      var fn = { editorial: frontEditorial, botanical: frontBotanical, postcard: frontPostcard, classic: frontClassic, clear: frontClear }[job.view.style];
      if (c.art === 'none' && fn === frontEditorial) fn = frontClassic;
      fn(c);
    }
    if (opt.white) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
    cv.dropped = c.dropped || [];
    return cv;
  }

  /* 글꼴과 그림을 모두 준비한 뒤에만 그릴 수 있는 작업(job)을 돌려준다.
   * 화면·PNG·담기·인쇄·PDF가 모두 이 함수를 거치므로 서로 다른 그림이 나올 수 없다. */
  function prepare(recipe, env) {
    env = env || {};
    var choice = M.pick(recipe);
    var art = M.artOf(recipe, choice);
    var notice = '';
    var own = art === 'own' ? (env.photos && env.photos[recipe.photoId]) || null : null;
    // 사진을 못 불러왔을 때는 실제 사진을 다시 고르지 않도록 추천 그림(opt.noPhoto)으로 돌린다
    var fallback = M.artOf(Object.assign({}, recipe, { art: 'auto' }), choice, { noPhoto: true });
    var want = art === 'own' ? Promise.resolve(own)
      : art === 'real-photo' ? A.loadRemote(choice.photo && choice.photo.url)
      : A.loadScene(art);
    return Promise.all([A.loadFonts(), want]).then(function (r) {
      var img = r[1], photo = (art === 'own' || art === 'real-photo') && Boolean(img);
      if ((art === 'own' || art === 'real-photo') && !img) {
        notice = art === 'own' ? '내 사진이 없어 추천 그림을 넣었습니다.' : '사진을 불러오지 못해 추천 그림을 넣었습니다. 인터넷 연결을 확인하고 다시 골라 주세요.';
        art = fallback;
        return A.loadScene(art).then(function (im) { return { img: im, photo: false }; });
      }
      return { img: img, photo: photo };
    }).then(function (r) {
      if (A.isScene(art) && !r.img) { notice = '그림 파일을 읽지 못해 꽃 문양을 넣었습니다. assets 폴더가 함께 있는지 확인해 주세요.'; art = 'bloom'; }
      var credit = r.photo && art === 'real-photo' && choice.photo ? choice.photo.credit : '';
      var view = M.resolve(recipe, { qrUrl: env.qrUrl, photoCredit: credit, art: art });
      return { view: view, art: art, img: r.img, isPhoto: r.photo, notice: notice };
    });
  }

  global.BBS_RENDER = {
    MM: MM, PT: PT, FORMATS: FORMATS, PALETTES: PALETTES, paletteId: paletteId,
    prepare: prepare, render: render
  };
})(window);
