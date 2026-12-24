/* artwork.js — 삽화 10종, 벡터 그림 4종, 글꼴, 사진 불러오기
 * file:// 에서는 그림 파일을 직접 그리면 캔버스가 잠겨 저장·인쇄가 막힌다(Chrome 보안 규칙).
 * 그래서 file:// 일 때만 같은 그림을 글자로 바꿔 둔 assets/embed/*.js 를 필요할 때 불러온다.
 */
(function (global) {
  'use strict';

  var IS_FILE = global.location && global.location.protocol === 'file:';

  var SCENES = ['library-fox', 'spring-blossom', 'summer-lighthouse', 'autumn-window', 'snow-village', 'rainy-bookshop', 'birthflower', 'nebula', 'earth-night', 'moon-earth'];

  var ART_CHOICES = [
    { id: 'auto', label: '자동 추천', group: '기본' },
    { id: 'none', label: '그림 없이', group: '기본' },
    { id: 'library-fox', label: '서재의 여우', group: '삽화' },
    { id: 'spring-blossom', label: '벚꽃길', group: '삽화' },
    { id: 'summer-lighthouse', label: '여름 등대', group: '삽화' },
    { id: 'autumn-window', label: '가을 창가', group: '삽화' },
    { id: 'snow-village', label: '눈 마을', group: '삽화' },
    { id: 'rainy-bookshop', label: '비 오는 서점', group: '삽화' },
    { id: 'birthflower', label: '들꽃 수채화', group: '삽화' },
    { id: 'nebula', label: '성운', group: '우주 삽화 (관측 사진 아님)' },
    { id: 'earth-night', label: '지구 야경', group: '우주 삽화 (관측 사진 아님)' },
    { id: 'moon-earth', label: '달에서 본 지구', group: '우주 삽화 (관측 사진 아님)' },
    { id: 'world', label: '세계지도', group: '선 그림' },
    { id: 'stars', label: '별이 도는 밤', group: '선 그림' },
    { id: 'bloom', label: '꽃 문양', group: '선 그림' },
    { id: 'quote', label: '따옴표', group: '선 그림' },
    { id: 'real-photo', label: '실제 사진 (인터넷 연결)', group: '사진' },
    { id: 'own', label: '내 사진', group: '사진' }
  ];
  var ART_MAP = {};
  ART_CHOICES.forEach(function (a) { ART_MAP[a.id] = a; });

  function isScene(id) { return SCENES.indexOf(id) >= 0; }

  function addScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { s.remove(); resolve(); };
      s.onerror = function () { s.remove(); reject(new Error(src)); };
      document.head.appendChild(s);
    });
  }

  function loadImage(src, cors) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      if (cors) { im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer'; }
      im.onload = function () { resolve(im); };
      im.onerror = function () { reject(new Error('image')); };
      im.src = src;
    });
  }

  // ---------------------------------------------------------------- 내장 삽화
  var sceneCache = {};
  function loadScene(id) {
    if (!isScene(id)) return Promise.resolve(null);
    if (!sceneCache[id]) {
      var p = IS_FILE
        ? addScript('assets/embed/scene-' + id + '.js').then(function () {
            var src = global.BBS_EMBED && global.BBS_EMBED[id];
            if (global.BBS_EMBED) delete global.BBS_EMBED[id];
            return loadImage(src);
          })
        : loadImage('assets/scene-' + id + '.webp');
      // 실패는 기억하지 않는다. 다음에 다시 시도한다.
      sceneCache[id] = p.catch(function () { delete sceneCache[id]; return null; });
    }
    return sceneCache[id];
  }

  // ---------------------------------------------------------------- 실제 사진 (교사가 고른 때만)
  var remoteCache = {};
  function loadRemote(url, timeoutMs) {
    if (!url) return Promise.resolve(null);
    if (remoteCache[url]) return remoteCache[url];
    var p = Promise.race([
      loadImage(url, true),
      new Promise(function (_, reject) { setTimeout(function () { reject(new Error('timeout')); }, timeoutMs || 8000); })
    ]).catch(function () { delete remoteCache[url]; return null; });
    remoteCache[url] = p;
    return p;
  }

  // ---------------------------------------------------------------- 글꼴
  var FONTS = [
    { family: 'BBS Batang', weight: '400', file: 'GowunBatang-Regular' },
    { family: 'BBS Batang', weight: '700', file: 'GowunBatang-Bold' },
    { family: 'BBS Dodum', weight: '400', file: 'GowunDodum-Regular' }
  ];
  var fontPromise = null;
  function loadFonts() {
    if (fontPromise) return fontPromise;
    if (!global.FontFace || !document.fonts) return (fontPromise = Promise.resolve(false));
    fontPromise = Promise.all(FONTS.map(function (f) {
      function make(src) {
        var ff = new FontFace(f.family, src, { weight: f.weight, style: 'normal' });
        return ff.load().then(function () { document.fonts.add(ff); return true; });
      }
      return make('url("assets/fonts/' + f.file + '.subset.woff2") format("woff2")').catch(function () {
        // file:// 에서 글꼴 파일을 막는 브라우저를 위한 내장본
        return addScript('assets/embed/font-' + f.file + '.js').then(function () { return make('url("' + global.BBS_EMBED[f.file] + '") format("woff2")'); });
      }).catch(function () { return false; });
    })).then(function (r) { return r.every(Boolean); });
    return fontPromise;
  }

  // ---------------------------------------------------------------- 그리기
  function drawFitted(ctx, im, x, y, w, h, contain, focusY) {
    var iw = im.naturalWidth || im.width;
    var ih = im.naturalHeight || im.height;
    if (!iw || !ih) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    var s = contain ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
    var dw = iw * s, dh = ih * s;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) * (focusY == null ? 0.5 : focusY), dw, dh);
    ctx.restore();
  }

  // 크림색 바탕의 수채화에서 바탕만 흰색으로 끌어올린다. 곱하기로 겹치면 네모난 가장자리가 보이지 않는다.
  var whiteCache = null;
  function onWhite(im) {
    if (whiteCache && whiteCache.src === im) return whiteCache.cv;
    var cv = document.createElement('canvas');
    cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    var cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(im, 0, 0);
    var d = cx.getImageData(0, 0, cv.width, cv.height), p = d.data;
    for (var i = 0; i < p.length; i += 4) {
      p[i] = Math.min(255, p[i] * 1.045);
      p[i + 1] = Math.min(255, p[i + 1] * 1.07);
      p[i + 2] = Math.min(255, p[i + 2] * 1.15);
    }
    cx.putImageData(d, 0, 0);
    whiteCache = { src: im, cv: cv };
    return cv;
  }

  // 가로로 긴 칸에 세로 그림을 넣을 때 남길 부분 (0 = 위, 1 = 아래)
  var FOCUS = {
    'library-fox': 0.72, 'spring-blossom': 0.42, 'summer-lighthouse': 0.32, 'autumn-window': 0.78, 'snow-village': 0.62,
    'rainy-bookshop': 0.48, 'birthflower': 0.45, 'nebula': 0.5, 'earth-night': 0.3, 'moon-earth': 0.42
  };

  // Equal Earth 정식 (Šavrič·Patterson·Jenny, 2018). 데이터 좌표계에 맞춰 적도 끝을 ±280으로 둔다.
  function equalEarth(lat, lon) {
    var A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
    var k = 280 / (Math.PI / (M * A1));
    var t = Math.asin(M * Math.sin(lat * Math.PI / 180));
    var t2 = t * t, t6 = t2 * t2 * t2;
    var x = (lon * Math.PI / 180) * Math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
    var y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
    return [x * k, -y * k];
  }

  function rng(seed) {
    var s = seed % 233280;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }

  // opt: { point:[lat,lon], seed, mm(1mm의 픽셀 수), P(팔레트), line(투명 용지용: 바탕 없이 선만) }
  function drawVector(ctx, kind, x, y, w, h, opt) {
    var mm = opt.mm, P = opt.P, line = opt.line;
    ctx.save();
    if (!line) { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); }

    if (kind === 'world') {
      var eq = global.BBS_DATA.equalEarth;
      if (!line) { ctx.fillStyle = '#2c6478'; ctx.fillRect(x, y, w, h); }
      // 칸을 꽉 채우고, 이야기의 위치(없으면 한반도)가 가운데 오도록 옮긴다
      var s = line ? w / 560 : Math.max(h / 262, w / 548);
      var c = equalEarth.apply(null, opt.point || [36.5, 127.5]);
      var halfW = w / s / 2, halfH = h / s / 2;
      var ox = line ? 0 : Math.max(-280 + halfW, Math.min(280 - halfW, c[0]));
      var oy = line ? 0 : Math.max(-136.3 + halfH, Math.min(136.3 - halfH, c[1]));
      if (halfH > 136.3) oy = 0;
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(s, s);
      ctx.translate(-ox, -oy);
      if (!line) {
        ctx.strokeStyle = 'rgba(214,234,240,.30)'; ctx.lineWidth = 0.09 * mm / s; ctx.stroke(eq.grid);
        ctx.fillStyle = '#dfe9cf'; ctx.fill(eq.land, 'evenodd');
        ctx.strokeStyle = 'rgba(36,74,80,.55)'; ctx.lineWidth = 0.07 * mm / s; ctx.stroke(eq.land);
        ctx.strokeStyle = 'rgba(230,242,244,.7)'; ctx.lineWidth = 0.18 * mm / s; ctx.stroke(eq.outline);
      } else {
        ctx.strokeStyle = P.accent; ctx.lineWidth = 0.14 * mm / s; ctx.stroke(eq.land); ctx.stroke(eq.outline);
      }
      if (opt.point) {
        var u = mm / s;
        ctx.translate(c[0], c[1]);
        ctx.fillStyle = '#c4452d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.3 * u;
        ctx.beginPath(); ctx.arc(0, 0, 1.15 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#c4452d'; ctx.lineWidth = 0.22 * u;
        ctx.beginPath(); ctx.arc(0, 0, 2.5 * u, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (kind === 'stars') {
      // 북극성을 중심으로 별이 도는 자국. 날짜마다 배치가 다르다.
      var r = rng(opt.seed * 131 + 7);
      if (!line) {
        var g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, '#0c1528'); g.addColorStop(1, '#243a63');
        ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      }
      var px = x + w * (0.38 + r() * 0.24), py = y + h * (0.34 + r() * 0.16);
      var far = Math.hypot(w, h) * 0.86;
      if (line) far = Math.min(w, h) / 2;
      ctx.lineCap = 'round';
      var n = line ? 34 : 300;
      for (var i = 0; i < n; i++) {
        var rad = mm * 1.6 + (far - mm * 1.6) * Math.pow((i + r()) / n, 0.86);
        var a0 = r() * Math.PI * 2, len = 0.32 + r() * 0.5;
        ctx.strokeStyle = line ? P.accent : ['#ffffff', '#cfe0ff', '#ffe9c4', '#e6ecff'][Math.floor(r() * 4)];
        ctx.globalAlpha = line ? 0.8 : 0.16 + Math.pow(r(), 2) * 0.8;
        ctx.lineWidth = mm * (0.05 + r() * 0.12);
        ctx.beginPath(); ctx.arc(px, py, rad, a0, a0 + len); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = line ? P.accent : '#fff';
      ctx.beginPath(); ctx.arc(px, py, mm * 0.42, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'bloom' || kind === 'quote') {
      if (!line) { ctx.fillStyle = P.panel; ctx.fillRect(x, y, w, h); }
      ctx.translate(x + w / 2, y + h / 2);
      ctx.strokeStyle = P.accent; ctx.fillStyle = P.accent;
      if (kind === 'bloom') {
        var R = Math.min(w, h) * 0.36;
        for (var ring = 0; ring < 3; ring++) {
          var cnt = [16, 12, 8][ring], L = R * [1, 0.72, 0.44][ring];
          for (var p = 0; p < cnt; p++) {
            ctx.save();
            ctx.rotate((p + (ring % 2) * 0.5) * Math.PI * 2 / cnt);
            ctx.beginPath();
            ctx.moveTo(0, -L * 0.16);
            ctx.bezierCurveTo(L * 0.26, -L * 0.42, L * 0.2, -L * 0.9, 0, -L);
            ctx.bezierCurveTo(-L * 0.2, -L * 0.9, -L * 0.26, -L * 0.42, 0, -L * 0.16);
            ctx.globalAlpha = 0.13; if (!line) ctx.fill();
            ctx.globalAlpha = 0.9; ctx.lineWidth = mm * 0.13; ctx.stroke();
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(0, 0, R * 0.09, 0, Math.PI * 2); ctx.fill();
      } else {
        // 글꼴과 무관하게 같은 모양이 나오도록 곡선으로 그린 따옴표
        var q = Math.min(w, h) * 0.2;
        [-1.12, 0.12].forEach(function (off) {
          ctx.save();
          ctx.translate(off * q, -q * 0.6);
          ctx.beginPath(); ctx.arc(q * 0.42, q * 0.95, q * 0.42, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(q * 0.9, 0);
          ctx.bezierCurveTo(q * 0.32, q * 0.14, 0, q * 0.5, 0, q * 0.95);
          ctx.lineTo(q * 0.4, q * 0.95);
          ctx.bezierCurveTo(q * 0.4, q * 0.5, q * 0.62, q * 0.24, q * 0.95, q * 0.12);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        });
      }
    }
    ctx.restore();
  }

  global.BBS_ART = {
    IS_FILE: IS_FILE, SCENES: SCENES, ART_CHOICES: ART_CHOICES, ART_MAP: ART_MAP, FOCUS: FOCUS,
    isScene: isScene, loadScene: loadScene, loadRemote: loadRemote, loadFonts: loadFonts, loadImage: loadImage,
    drawFitted: drawFitted, onWhite: onWhite, drawVector: drawVector, equalEarth: equalEarth, rng: rng
  };
})(window);
