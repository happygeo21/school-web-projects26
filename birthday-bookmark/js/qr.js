/* qr.js — 외부 라이브러리 없이 쓰는 최소 QR 생성기 (Byte 모드 · ECC L · 버전 1~9)
 * 내장 폰트/이미지 없이 canvas나 SVG로 그릴 수 있게 모듈 행렬만 돌려준다.
 */
(function (global) {
  'use strict';

  // 버전별 [전체 코드워드, ECC 블록당 코드워드, 데이터 블록 수]
  // ECC L 기준 (버전 1~9)
  var BLOCKS_L = {
    1: [26, 7, 1], 2: [44, 10, 1], 3: [70, 15, 1], 4: [100, 20, 1], 5: [134, 26, 1],
    6: [172, 18, 2], 7: [196, 20, 2], 8: [242, 24, 2], 9: [292, 30, 2]
  };
  // 정렬 패턴 중심 좌표
  var ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
    6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46]
  };

  function utf8Bytes(str) {
    var out = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(i + 1);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
        i++;
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }

  function dataCapacity(ver) {
    var b = BLOCKS_L[ver];
    return b[0] - b[1] * b[2];
  }

  function chooseVersion(byteLen) {
    for (var v = 1; v <= 9; v++) {
      var lenBits = v <= 9 ? 8 : 16;
      var need = Math.ceil((4 + lenBits + byteLen * 8) / 8);
      if (need <= dataCapacity(v)) return v;
    }
    return -1;
  }

  // ---- GF(256) / Reed-Solomon
  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(deg) {
    var poly = [1];
    for (var i = 0; i < deg; i++) {
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly; // 길이 deg+1, 최고차 계수 1
  }

  function rsRemainder(data, deg) {
    var gen = rsGenerator(deg);
    var res = new Array(deg).fill(0);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ res[0];
      res.shift();
      res.push(0);
      if (factor !== 0) {
        for (var j = 0; j < deg; j++) res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return res;
  }

  // ---- 비트 스트림
  function encodeData(text, ver) {
    var bytes = utf8Bytes(text);
    var bits = [];
    function push(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    }
    push(4, 4);            // byte mode
    push(bytes.length, ver <= 9 ? 8 : 16);
    bytes.forEach(function (b) { push(b, 8); });
    var cap = dataCapacity(ver) * 8;
    // 종결자
    for (var t = 0; t < 4 && bits.length < cap; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    var words = [];
    for (var i = 0; i < bits.length; i += 8) {
      var v = 0;
      for (var j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      words.push(v);
    }
    var pad = [0xec, 0x11], p = 0;
    while (words.length < dataCapacity(ver)) words.push(pad[p++ % 2]);
    return words;
  }

  function interleave(words, ver) {
    var spec = BLOCKS_L[ver];
    var ecLen = spec[1], numBlocks = spec[2];
    var rawTotal = spec[0];
    var dataTotal = rawTotal - ecLen * numBlocks;
    var shortLen = Math.floor(dataTotal / numBlocks);
    var numLong = dataTotal % numBlocks; // 뒤쪽 블록이 1바이트 김
    var blocks = [], eccs = [], pos = 0;
    for (var b = 0; b < numBlocks; b++) {
      var len = shortLen + (b >= numBlocks - numLong ? 1 : 0);
      var block = words.slice(pos, pos + len);
      pos += len;
      blocks.push(block);
      eccs.push(rsRemainder(block, ecLen));
    }
    var out = [];
    var maxLen = shortLen + (numLong > 0 ? 1 : 0);
    for (var i = 0; i < maxLen; i++) {
      for (var bi = 0; bi < numBlocks; bi++) {
        if (i < blocks[bi].length) out.push(blocks[bi][i]);
      }
    }
    for (var e = 0; e < ecLen; e++) {
      for (var bj = 0; bj < numBlocks; bj++) out.push(eccs[bj][e]);
    }
    return out;
  }

  // ---- 행렬
  function makeMatrix(ver) {
    var size = ver * 4 + 17;
    var modules = [], fn = [];
    for (var y = 0; y < size; y++) {
      modules.push(new Array(size).fill(false));
      fn.push(new Array(size).fill(false));
    }
    function set(x, y, dark) {
      modules[y][x] = dark;
      fn[y][x] = true;
    }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var x = cx + dx, y = cy + dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          var d = Math.max(Math.abs(dx), Math.abs(dy));
          set(x, y, d !== 2 && d !== 4);
        }
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // 타이밍
    for (var i = 0; i < size; i++) {
      if (!fn[6][i]) set(i, 6, i % 2 === 0);
      if (!fn[i][6]) set(6, i, i % 2 === 0);
    }
    // 정렬 패턴
    var centers = ALIGN[ver];
    for (var a = 0; a < centers.length; a++) {
      for (var b = 0; b < centers.length; b++) {
        var cx = centers[a], cy = centers[b];
        if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) continue;
        for (var dy = -2; dy <= 2; dy++) {
          for (var dx = -2; dx <= 2; dx++) {
            var d = Math.max(Math.abs(dx), Math.abs(dy));
            set(cx + dx, cy + dy, d !== 1);
          }
        }
      }
    }
    // 포맷 정보 자리 예약
    for (var k = 0; k <= 8; k++) {
      if (!fn[k][8]) set(8, k, false);
      if (!fn[8][k]) set(k, 8, false);
    }
    for (var m = 0; m < 8; m++) {
      if (!fn[size - 1 - m][8]) set(8, size - 1 - m, false);
      if (!fn[8][size - 1 - m]) set(size - 1 - m, 8, false);
    }
    set(8, size - 8, true); // dark module
    // 버전 정보(7 이상) 자리도 데이터 배치 전에 비워 둔다
    if (ver >= 7) {
      for (var vi = 0; vi < 18; vi++) {
        var va = size - 11 + (vi % 3), vb = Math.floor(vi / 3);
        set(va, vb, false);
        set(vb, va, false);
      }
    }
    return { size: size, modules: modules, fn: fn, set: set };
  }

  function placeData(mat, data, ver) {
    var size = mat.size, modules = mat.modules, fn = mat.fn;
    var i = 0, total = data.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var y = upward ? size - 1 - vert : vert;
          if (!fn[y][x] && i < total) {
            modules[y][x] = ((data[i >> 3] >> (7 - (i & 7))) & 1) === 1;
            i++;
          }
        }
      }
    }
  }

  function maskFn(id, x, y) {
    switch (id) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    }
    return false;
  }

  function applyMask(mat, id) {
    var size = mat.size, modules = mat.modules, fn = mat.fn;
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        if (!fn[y][x] && maskFn(id, x, y)) modules[y][x] = !modules[y][x];
      }
    }
  }

  function bchFormat(maskId) {
    // ECC L = 01
    var data = (1 << 3) | maskId; // 5비트
    var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }

  function drawFormat(mat, maskId) {
    var bits = bchFormat(maskId), size = mat.size, set = mat.set;
    function bit(i) { return ((bits >> i) & 1) === 1; }
    for (var i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (var j = 9; j < 15; j++) set(14 - j, 8, bit(j));
    for (var k = 0; k < 8; k++) set(size - 1 - k, 8, bit(k));
    for (var m = 8; m < 15; m++) set(8, size - 15 + m, bit(m));
    set(8, size - 8, true);
  }

  function drawVersion(mat, ver) {
    if (ver < 7) return;
    var rem = ver, set = mat.set, size = mat.size;
    for (var i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
    var bits = (ver << 12) | rem;
    for (var b = 0; b < 18; b++) {
      var dark = ((bits >> b) & 1) === 1;
      var a = size - 11 + (b % 3), c = Math.floor(b / 3);
      set(a, c, dark);
      set(c, a, dark);
    }
  }

  // 페널티 점수 (마스크 선택용)
  function penalty(modules, size) {
    var score = 0, x, y, run, dark;
    // 규칙 1: 가로/세로 5개 이상 같은 색
    for (y = 0; y < size; y++) {
      run = 1; dark = modules[y][0];
      for (x = 1; x < size; x++) {
        if (modules[y][x] === dark) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; }
        else { dark = modules[y][x]; run = 1; }
      }
    }
    for (x = 0; x < size; x++) {
      run = 1; dark = modules[0][x];
      for (y = 1; y < size; y++) {
        if (modules[y][x] === dark) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; }
        else { dark = modules[y][x]; run = 1; }
      }
    }
    // 규칙 2: 2x2 같은 색 블록
    for (y = 0; y < size - 1; y++) {
      for (x = 0; x < size - 1; x++) {
        var c = modules[y][x];
        if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) score += 3;
      }
    }
    // 규칙 3: 1:1:3:1:1 패턴
    var pat1 = [true, false, true, true, true, false, true, false, false, false, false];
    var pat2 = [false, false, false, false, true, false, true, true, true, false, true];
    function match(arr, pat, start) {
      for (var i = 0; i < 11; i++) if (arr[start + i] !== pat[i]) return false;
      return true;
    }
    for (y = 0; y < size; y++) {
      var row = modules[y];
      for (x = 0; x + 10 < size; x++) {
        if (match(row, pat1, x) || match(row, pat2, x)) score += 40;
      }
    }
    for (x = 0; x < size; x++) {
      var col = [];
      for (y = 0; y < size; y++) col.push(modules[y][x]);
      for (y = 0; y + 10 < size; y++) {
        if (match(col, pat1, y) || match(col, pat2, y)) score += 40;
      }
    }
    // 규칙 4: 어두운 모듈 비율
    var count = 0;
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (modules[y][x]) count++;
    var percent = (count * 100) / (size * size);
    score += Math.floor(Math.abs(percent - 50) / 5) * 10;
    return score;
  }

  function build(text) {
    var bytes = utf8Bytes(text);
    var ver = chooseVersion(bytes.length);
    if (ver < 0) throw new Error('QR 데이터가 너무 큽니다 (' + bytes.length + ' bytes)');
    var words = encodeData(text, ver);
    var all = interleave(words, ver);
    var base = makeMatrix(ver);
    placeData(base, all, ver);
    var best = null, bestScore = Infinity;
    for (var m = 0; m < 8; m++) {
      var mat = {
        size: base.size,
        modules: base.modules.map(function (r) { return r.slice(); }),
        fn: base.fn,
        set: null
      };
      applyMask(mat, m);
      // set()을 다시 만들어 포맷/버전 정보 기록
      mat.set = (function (mm, f) {
        return function (x, y, dark) { mm[y][x] = dark; };
      })(mat.modules, mat.fn);
      drawFormat(mat, m);
      drawVersion(mat, ver);
      var p = penalty(mat.modules, mat.size);
      if (p < bestScore) { bestScore = p; best = mat; }
    }
    return { size: best.size, modules: best.modules, version: ver };
  }

  function toSvg(qr, opts) {
    opts = opts || {};
    var quiet = opts.quiet == null ? 4 : opts.quiet;
    var px = opts.px || 8;
    var n = qr.size + quiet * 2;
    var parts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" width="' + n * px + '" height="' + n * px + '" shape-rendering="crispEdges">'];
    parts.push('<rect width="' + n + '" height="' + n + '" fill="#ffffff"/>');
    var d = '';
    for (var y = 0; y < qr.size; y++) {
      for (var x = 0; x < qr.size; x++) {
        if (qr.modules[y][x]) d += 'M' + (x + quiet) + ' ' + (y + quiet) + 'h1v1h-1z';
      }
    }
    parts.push('<path d="' + d + '" fill="#111111"/>');
    parts.push('</svg>');
    return parts.join('');
  }

  global.QR = { build: build, toSvg: toSvg };
})(window);
