/* draw.js — 54×86mm 비율(1080×1720px) 책갈피를 canvas에 그린다. */
(function (global) {
  'use strict';

  var W = 1080, H = 1720;
  var SERIF = '"Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo",Batang,"바탕","Apple SD Gothic Neo",serif';
  var SANS = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

  var PAPER = '#f7f1e2';
  var INK = '#2f2a23';
  var SUB = '#7a6647';
  var LINE = '#d9c9a8';

  var IMAGES = {
    'library-fox': 'assets/scene-library-fox.webp',
    'autumn-window': 'assets/scene-autumn-window.webp',
    'snow-village': 'assets/scene-snow-village.webp',
    'summer-lighthouse': 'assets/scene-summer-lighthouse.webp',
    'spring-blossom': 'assets/scene-spring-blossom.webp',
    'rainy-bookshop': 'assets/scene-rainy-bookshop.webp',
    'nebula': 'assets/scene-nebula.webp',
    'earth-night': 'assets/scene-earth-night.webp',
    'moon-earth': 'assets/scene-moon-earth.webp',
    'birthflower': 'assets/scene-birthflower.webp',
    'spiral-galaxy': 'assets/scene-spiral-galaxy.webp',
    'ringed-planet': 'assets/scene-ringed-planet.webp',
    'solar-eclipse': 'assets/scene-solar-eclipse.webp',
    'milky-way': 'assets/scene-milky-way.webp',
    'jade-nebula': 'assets/scene-jade-nebula.webp',
    'red-planet': 'assets/scene-red-planet.webp',
    'seven-stars': 'assets/scene-seven-stars.webp',
    'comet': 'assets/scene-comet.webp',
    'rose-nebula': 'assets/scene-rose-nebula.webp',
    'edge-galaxy': 'assets/scene-edge-galaxy.webp',
    'storm-planet': 'assets/scene-storm-planet.webp',
    'ring-nebula': 'assets/scene-ring-nebula.webp',
    'black-hole': 'assets/scene-black-hole.webp',
    'dust-pillars': 'assets/scene-dust-pillars.webp',
    'star-globe': 'assets/scene-star-globe.webp',
    'blue-planet': 'assets/scene-blue-planet.webp',
    'supernova-remnant': 'assets/scene-supernova-remnant.webp',
    'twin-galaxies': 'assets/scene-twin-galaxies.webp',
    'butterfly-nebula': 'assets/scene-butterfly-nebula.webp',
    'dark-cloud': 'assets/scene-dark-cloud.webp',
    'blue-mist': 'assets/scene-blue-mist.webp'
  };

  var cache = {};

  function img(key) {
    if (!cache[key]) {
      cache[key] = new Promise(function (resolve) {
        var im = new Image();
        im.onload = function () { resolve(im); };
        im.onerror = function () { resolve(null); };
        im.src = IMAGES[key];
      });
    }
    return cache[key];
  }

  function preload(keys) {
    return Promise.all(keys.map(img));
  }

  function cover(ctx, im, x, y, w, h, radius) {
    ctx.save();
    if (radius) {
      roundRect(ctx, x, y, w, h, radius);
      ctx.clip();
    }
    var s = Math.max(w / im.width, h / im.height);
    var dw = im.width * s, dh = im.height * s;
    ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function setFont(ctx, size, weight, family, spacing) {
    ctx.font = (weight ? weight + ' ' : '') + size + 'px ' + family;
    if ('letterSpacing' in ctx) ctx.letterSpacing = (spacing || 0) + 'px';
  }

  // 줄 수는 그대로 두고 폭을 좁혀, 마지막 줄에 한 단어만 남지 않게 한다
  function wrap(ctx, text, maxWidth) {
    var out = [];
    text.split('\n').forEach(function (para) {
      var lines = wrapGreedy(ctx, para, maxWidth);
      if (lines.length > 1) {
        // 가장 긴 낱말보다 좁히지 않는다 (낱말이 글자 단위로 끊기지 않게)
        var widest = Math.max.apply(null, para.split(' ').map(function (w) { return ctx.measureText(w).width; }));
        var lo = Math.min(maxWidth, Math.max(maxWidth * 0.5, widest + 1)), hi = maxWidth;
        for (var i = 0; i < 8; i++) {
          var mid = (lo + hi) / 2;
          if (wrapGreedy(ctx, para, mid).length <= lines.length) hi = mid; else lo = mid;
        }
        lines = wrapGreedy(ctx, para, hi);
      }
      out = out.concat(lines);
    });
    return out;
  }

  function wrapGreedy(ctx, text, maxWidth) {
    var out = [];
    text.split('\n').forEach(function (para) {
      if (!para.trim()) { out.push(''); return; }
      var words = para.split(' ');
      var line = '';
      for (var i = 0; i < words.length; i++) {
        var test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width <= maxWidth || !line) {
          line = test;
        } else {
          out.push(line);
          line = words[i];
        }
        // 한 단어가 너무 길면 글자 단위로 자른다
        while (ctx.measureText(line).width > maxWidth && line.length > 1) {
          var cut = line.length - 1;
          while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut--;
          out.push(line.slice(0, cut));
          line = line.slice(cut);
        }
      }
      out.push(line);
    });
    return out;
  }

  function fitQuote(ctx, text, maxWidth, maxHeight, sizes, family) {
    for (var i = 0; i < sizes.length; i++) {
      var size = sizes[i];
      setFont(ctx, size, '400', family || SERIF, 0);
      var lh = Math.round(size * 1.55);
      var lines = wrap(ctx, text, maxWidth);
      if (lines.length * lh <= maxHeight) return { size: size, lh: lh, lines: lines };
    }
    var s = sizes[sizes.length - 1];
    setFont(ctx, s, '400', family || SERIF, 0);
    return { size: s, lh: Math.round(s * 1.5), lines: wrap(ctx, text, maxWidth) };
  }

  function drawLines(ctx, lines, x, y, lh) {
    lines.forEach(function (line, i) {
      ctx.fillText(line, x, y + i * lh);
    });
  }

  function tagsText(st) {
    var t = [];
    if (st.tag1) t.push('#' + st.tag1.replace(/^#/, ''));
    if (st.tag2) t.push('#' + st.tag2.replace(/^#/, ''));
    return t.join('   ');
  }

  function paperGrain(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#8a6f4a';
    var seed = 7;
    for (var i = 0; i < 900; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      var x = (seed / 233280) * W;
      seed = (seed * 9301 + 49297) % 233280;
      var y = (seed / 233280) * H;
      ctx.fillRect(x, y, 1.6, 1.6);
    }
    ctx.restore();
  }

  function dayLabel(st) {
    return st.date.m + '월 ' + st.date.d + '일';
  }

  function metaLine(st) {
    var q = st.quote;
    var bits = [];
    if (q.year) bits.push(q.year);
    if (q.author) bits.push(q.author);
    if (q.work) bits.push('『' + q.work + '』');
    return bits.join(' · ');
  }

  // ---------------------------------------------------------------- 원조
  function drawOriginal(ctx, st) {
    var color = st.style === 'color';
    ctx.clearRect(0, 0, W, H);

    if (!color) {
      // 투명 책갈피: 글자와 얇은 테두리만
      ctx.strokeStyle = '#3b3630';
      ctx.lineWidth = 2.5;
      roundRect(ctx, 46, 46, W - 92, H - 92, 6);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(59,54,48,.45)';
      roundRect(ctx, 62, 62, W - 124, H - 124, 4);
      ctx.stroke();

      setFont(ctx, 22, '500', SANS, 6);
      ctx.fillStyle = '#6b6255';
      ctx.textAlign = 'center';
      ctx.fillText('B I R T H D A Y   B O O K M A R K', W / 2, 168);

      ctx.fillStyle = INK;
      var body = fitQuote(ctx, st.quote.text, 830, 760, [56, 50, 46, 42, 38]);
      var startY = 350;
      ctx.textAlign = 'left';
      drawLines(ctx, body.lines, 128, startY, body.lh);

      var afterY = startY + (body.lines.length - 1) * body.lh + 86;
      ctx.strokeStyle = '#8a7a5f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 34, afterY - 36);
      ctx.lineTo(W / 2 + 34, afterY - 36);
      ctx.stroke();

      ctx.textAlign = 'center';
      setFont(ctx, 27, '400', SERIF, 0);
      ctx.fillStyle = '#4a4136';
      var note = metaLine(st);
      var nl = wrap(ctx, note, 780);
      drawLines(ctx, nl, W / 2, afterY, 42);

      if (st.name) {
        setFont(ctx, 30, '500', SERIF, 1);
        ctx.fillStyle = INK;
        ctx.fillText(st.name + ' 님의 책갈피', W / 2, 1420);
      }

      setFont(ctx, 26, '400', SANS, 2);
      ctx.fillStyle = '#6b6255';
      ctx.fillText(tagsText(st), W / 2, 1520);

      setFont(ctx, 20, '400', SERIF, 3);
      ctx.fillStyle = '#8b8272';
      ctx.fillText(dayLabel(st) + ' · 생일 책갈피', W / 2, 1606);
      return;
    }

    // 컬러 삽화 책갈피
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    paperGrain(ctx);

    var art = st.images[st.art];
    var ax = 42, ay = 42, aw = W - 84, ah = 1010;
    ctx.fillStyle = '#e9dcc0';
    roundRect(ctx, ax, ay, aw, ah, 4);
    ctx.fill();
    if (art) cover(ctx, art, ax, ay, aw, ah, 4);
    // 삽화 위 얇은 테두리
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 2;
    roundRect(ctx, ax + 12, ay + 12, aw - 24, ah - 24, 2);
    ctx.stroke();

    // 삽화 아래 구분 장식
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 150, 1092);
    ctx.lineTo(W / 2 - 18, 1092);
    ctx.moveTo(W / 2 + 18, 1092);
    ctx.lineTo(W / 2 + 150, 1092);
    ctx.stroke();
    ctx.fillStyle = '#b99a6b';
    ctx.beginPath();
    ctx.moveTo(W / 2, 1085);
    ctx.lineTo(W / 2 + 8, 1092);
    ctx.lineTo(W / 2, 1099);
    ctx.lineTo(W / 2 - 8, 1092);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    setFont(ctx, 24, '500', SANS, 5);
    ctx.fillStyle = '#a08356';
    ctx.fillText(dayLabel(st) + ' · ' + st.season, W / 2, 1148);

    var q = st.quote;
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    // 문장 + 출처가 이름(1516) 위에서 끝나도록 쓸 수 있는 높이를 정한다
    var body = fitQuote(ctx, q.text, 812, st.name ? 200 : 290, [50, 46, 42, 38, 34, 30]);
    var boxTop = 1200;
    drawLines(ctx, body.lines, 134, boxTop + body.size, body.lh);

    var afterY = boxTop + body.size + (body.lines.length - 1) * body.lh + 60;
    setFont(ctx, sizeForMeta(body.size), '400', SERIF, 0);
    ctx.fillStyle = SUB;
    var ml = wrap(ctx, metaLine(st), 812);
    drawLines(ctx, ml, 134, afterY, sizeForMeta(body.size) * 1.5);

    // 하단
    if (st.name) {
      setFont(ctx, 28, '500', SERIF, 1);
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText(st.name + ' 님의 책갈피', W / 2, 1516);
    }
    setFont(ctx, 25, '400', SANS, 3);
    ctx.fillStyle = '#8a6c47';
    ctx.textAlign = 'center';
    ctx.fillText(tagsText(st), W / 2, 1592);

    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 30, 1630);
    ctx.lineTo(W / 2 + 30, 1630);
    ctx.stroke();
    setFont(ctx, 20, '400', SERIF, 4);
    ctx.fillStyle = '#9a8360';
    ctx.fillText('생 일 책 갈 피', W / 2, 1668);
  }

  function sizeForMeta(size) {
    return Math.max(24, Math.round(size * 0.58));
  }

  // ---------------------------------------------------------------- 맞춤형
  function drawCustom(ctx, st) {
    var style = st.style; // space | flower | clear
    ctx.clearRect(0, 0, W, H);
    var flower = st.flower;

    if (style === 'clear') {
      ctx.strokeStyle = '#2a3448';
      ctx.lineWidth = 2.5;
      roundRect(ctx, 46, 46, W - 92, H - 92, 6);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(42,52,72,.4)';
      roundRect(ctx, 62, 62, W - 124, H - 124, 4);
      ctx.stroke();

      ctx.textAlign = 'center';
      setFont(ctx, 22, '500', SANS, 6);
      ctx.fillStyle = '#5d6b85';
      ctx.fillText('B I R T H D A Y   B O O K M A R K', W / 2, 168);

      ctx.fillStyle = '#1e2839';
      var body = fitQuote(ctx, st.quote.text, 830, 700, [54, 48, 44, 40, 36]);
      var startY = 380;
      ctx.textAlign = 'left';
      drawLines(ctx, body.lines, 128, startY, body.lh);

      var afterY = startY + (body.lines.length - 1) * body.lh + 92;
      ctx.strokeStyle = '#8a95aa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 34, afterY - 40);
      ctx.lineTo(W / 2 + 34, afterY - 40);
      ctx.stroke();

      ctx.textAlign = 'center';
      setFont(ctx, 30, '500', SERIF, 1);
      ctx.fillStyle = '#1e2839';
      ctx.fillText(flower.name, W / 2, afterY + 6);
      setFont(ctx, 25, '400', SERIF, 1);
      ctx.fillStyle = '#5d6b85';
      ctx.fillText('꽃말 · ' + flower.meaning, W / 2, afterY + 52);

      if (st.name) {
        setFont(ctx, 30, '500', SERIF, 1);
        ctx.fillStyle = '#1e2839';
        ctx.fillText(st.name + ' 님의 책갈피', W / 2, 1420);
      }
      setFont(ctx, 26, '400', SANS, 2);
      ctx.fillStyle = '#5d6b85';
      ctx.fillText(tagsText(st), W / 2, 1520);
      setFont(ctx, 20, '400', SERIF, 3);
      ctx.fillStyle = '#7b879c';
      ctx.fillText(dayLabel(st) + ' · 탄생화 책갈피', W / 2, 1606);
      return;
    }

    if (style === 'flower') {
      ctx.fillStyle = '#fbf7ec';
      ctx.fillRect(0, 0, W, H);
      paperGrain(ctx);
      var im = st.images.birthflower;
      var ix = 120, iy = 70, iw = W - 240, ih = 760;
      ctx.fillStyle = '#f2ebda';
      roundRect(ctx, ix, iy, iw, ih, 6);
      ctx.fill();
      if (im) cover(ctx, im, ix, iy, iw, ih, 6);
      ctx.strokeStyle = '#dccfb4';
      ctx.lineWidth = 1.5;
      roundRect(ctx, ix + 10, iy + 10, iw - 20, ih - 20, 3);
      ctx.stroke();

      ctx.textAlign = 'center';
      setFont(ctx, 23, '500', SANS, 4);
      ctx.fillStyle = '#a08760';
      ctx.fillText(dayLabel(st) + '의 탄생화', W / 2, 910);

      setFont(ctx, 62, '500', SERIF, 2);
      ctx.fillStyle = INK;
      ctx.fillText(flower.name, W / 2, 990);

      setFont(ctx, 27, '400', SERIF, 1);
      ctx.fillStyle = SUB;
      ctx.fillText('꽃말 · ' + flower.meaning, W / 2, 1042);

      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 60, 1082);
      ctx.lineTo(W / 2 + 60, 1082);
      ctx.stroke();

      ctx.fillStyle = INK;
      var body = fitQuote(ctx, st.quote.text, 800, 330, [44, 40, 36, 32]);
      var top = 1130;
      ctx.textAlign = 'left';
      drawLines(ctx, body.lines, 140, top + body.size, body.lh);

      ctx.textAlign = 'center';
      var afterY = top + body.size + (body.lines.length - 1) * body.lh + 56;
      setFont(ctx, 23, '400', SERIF, 0);
      ctx.fillStyle = '#8b7a5e';
      ctx.fillText('오늘의 한 문장', W / 2, afterY);

      if (st.name) {
        setFont(ctx, 28, '500', SERIF, 1);
        ctx.fillStyle = INK;
        ctx.fillText(st.name + ' 님께', W / 2, 1530);
      }
      setFont(ctx, 24, '400', SANS, 2);
      ctx.fillStyle = '#8a6c47';
      ctx.fillText(tagsText(st), W / 2, 1600);
      setFont(ctx, 18, '400', SERIF, 4);
      ctx.fillStyle = '#a89272';
      ctx.fillText('생 일 책 갈 피', W / 2, 1664);
      return;
    }

    // 우주 엽서형
    var space = st.images[st.theme] || st.images.nebula;
    if (space) {
      cover(ctx, space, 0, 0, W, H, 0);
    } else {
      ctx.fillStyle = '#0b1020';
      ctx.fillRect(0, 0, W, H);
    }
    // 엽서 안쪽 얇은 테두리
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 2;
    roundRect(ctx, 38, 38, W - 76, H - 76, 3);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.10)';
    ctx.lineWidth = 1;
    roundRect(ctx, 50, 50, W - 100, H - 100, 2);
    ctx.stroke();

    var g = ctx.createLinearGradient(0, 320, 0, H);
    g.addColorStop(0, 'rgba(6,10,24,0)');
    g.addColorStop(0.3, 'rgba(6,10,24,0.12)');
    g.addColorStop(0.48, 'rgba(6,10,24,0.66)');
    g.addColorStop(0.72, 'rgba(6,10,24,0.88)');
    g.addColorStop(1, 'rgba(6,10,24,0.96)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 밝은 배경에서도 날짜·꽃 이름이 읽히도록 뒤를 부드럽게 어둡게 한다
    ctx.save();
    ctx.translate(W / 2, 500);
    ctx.scale(1, 0.36);
    var sg = ctx.createRadialGradient(0, 0, 60, 0, 0, 470);
    sg.addColorStop(0, 'rgba(6,10,24,.74)');
    sg.addColorStop(0.5, 'rgba(6,10,24,.5)');
    sg.addColorStop(1, 'rgba(6,10,24,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(-470, -470, 940, 940);
    ctx.restore();

    // 탄생화 메달
    var cx = W / 2, cy = 272, r = 118;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.fill();
    ctx.clip();
    var f = st.images.birthflower;
    if (f) {
      var s = Math.max((r * 2) / f.width, (r * 2) / f.height) * 1.6;
      ctx.drawImage(f, cx - (f.width * s) / 2, cy - (f.height * s) / 2, f.width * s, f.height * s);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.55)';
    ctx.shadowBlur = 14;
    setFont(ctx, 28, '500', SANS, 3);
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    ctx.fillText(dayLabel(st) + '의 탄생화', W / 2, 446);
    setFont(ctx, 54, '600', SERIF, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(flower.name, W / 2, 516);

    // 테마 캡슐
    var themeText = st.themeLabel || '';
    if (themeText) {
      setFont(ctx, 22, '500', SANS, 1);
      var tw = ctx.measureText(themeText).width;
      ctx.fillStyle = 'rgba(10,16,30,.55)';
      roundRect(ctx, W / 2 - tw / 2 - 24, 546, tw + 48, 48, 24);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      ctx.fillText(themeText, W / 2, 578);
    }

    ctx.fillStyle = '#ffffff';
    var body2 = fitQuote(ctx, st.quote.text, 860, 300, [54, 50, 46, 42, 38, 34, 30]);
    var top2 = 1070;
    ctx.textAlign = 'center';
    drawLines(ctx, body2.lines, W / 2, top2, body2.lh);

    ctx.strokeStyle = 'rgba(255,255,255,.4)';
    ctx.lineWidth = 1.5;
    var lineY = top2 + (body2.lines.length - 1) * body2.lh + 54;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 36, lineY);
    ctx.lineTo(W / 2 + 36, lineY);
    ctx.stroke();

    setFont(ctx, 32, '500', SERIF, 1);
    ctx.fillStyle = 'rgba(244,247,253,.98)';
    ctx.fillText('꽃말 · ' + flower.meaning, W / 2, lineY + 62);

    if (st.name) {
      setFont(ctx, 36, '500', SERIF, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(st.name + ' 님께', W / 2, 1512);
    }
    setFont(ctx, 24, '400', SANS, 3);
    ctx.fillStyle = 'rgba(240,245,253,.95)';
    ctx.fillText(tagsText(st), W / 2, 1572);

    setFont(ctx, 18, '400', SERIF, 5);
    ctx.fillStyle = 'rgba(206,217,235,.75)';
    ctx.fillText('탄 생 화 · 우 주 에 디 션', W / 2, 1648);
    ctx.restore();
  }

  function draw(ctx, st) {
    if (st.mode === 'custom') drawCustom(ctx, st);
    else drawOriginal(ctx, st);
  }

  global.Bookmark = {
    W: W, H: H, draw: draw, preload: preload, img: img, IMAGES: IMAGES
  };
})(window);
