/* pdf.js — JPEG를 정해진 자리에 놓는 최소 PDF 작성기 (외부 라이브러리 없음)
 * 인쇄 창의 여백·배율 설정과 상관없이 크기가 고정된 A4 파일이 필요할 때 쓴다.
 */
(function (global) {
  'use strict';
  var K = 72 / 25.4;

  function ascii(s) {
    var a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255;
    return a;
  }
  function n(v) { return (Math.round(v * 1000) / 1000).toString(); }

  // images[card][side] = { bytes:Uint8Array, w, h } (도련 포함 JPEG)
  function build(pages, images) {
    var P = global.BBS_PRINT, chunks = [], pos = 0, offs = [], ids = {}, H = P.A4.h;
    function put(x) { var u = typeof x === 'string' ? ascii(x) : x; chunks.push(u); pos += u.length; }
    var next = 3;
    function obj(id, head, stream) {
      offs[id] = pos;
      put(id + ' 0 obj\n' + head);
      if (stream) { put('\nstream\n'); put(stream); put('\nendstream'); }
      put('\nendobj\n');
    }
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    var kids = [];
    pages.forEach(function (pg) {
      var c = P.CARD[pg.size], iw = c.w + pg.bleed * 2, ih = c.h + pg.bleed * 2, res = {}, s = '';
      pg.items.forEach(function (it) {
        var key = it.card + it.side, im = images[it.card][it.side];
        if (!ids[key]) {
          ids[key] = next++;
          obj(ids[key], '<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.bytes.length + ' >>', im.bytes);
        }
        res['I' + ids[key]] = ids[key];
        var b = it.bleed;
        // 도련까지만 보이도록 자른 뒤, 카드 중심을 기준으로 돌려 놓는다. PDF의 y축은 아래에서 위로 간다.
        s += 'q ' + n((it.x - b[3]) * K) + ' ' + n((H - it.y - it.h - b[2]) * K) + ' ' + n((it.w + b[1] + b[3]) * K) + ' ' + n((it.h + b[0] + b[2]) * K) + ' re W n\n';
        var a = -it.rot * Math.PI / 180, cos = Math.round(Math.cos(a)), sin = Math.round(Math.sin(a));
        var cx = (it.x + it.w / 2) * K, cy = (H - it.y - it.h / 2) * K, w = iw * K, h = ih * K;
        s += [w * cos, w * sin, -h * sin, h * cos, cx - w * cos / 2 + h * sin / 2, cy - w * sin / 2 - h * cos / 2].map(n).join(' ') + ' cm /I' + ids[key] + ' Do Q\n';
      });
      function rule(l, extra) { s += 'q 0.35 G ' + extra + ' ' + n(l[0] * K) + ' ' + n((H - l[1]) * K) + ' m ' + n(l[2] * K) + ' ' + n((H - l[3]) * K) + ' l S Q\n'; }
      pg.marks.forEach(function (l) { rule(l, '0.35 w'); });
      pg.folds.forEach(function (l) { rule(l, '0.5 w [1.6 1.2] 0 d'); });
      var cid = next++, pid = next++, st = ascii(s);
      obj(cid, '<< /Length ' + st.length + ' >>', st);
      obj(pid, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + n(P.A4.w * K) + ' ' + n(H * K) + '] /Contents ' + cid + ' 0 R /Resources << /XObject << ' +
        Object.keys(res).map(function (k) { return '/' + k + ' ' + res[k] + ' 0 R'; }).join(' ') + ' >> >> >>');
      kids.push(pid + ' 0 R');
    });
    obj(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>');
    obj(2, '<< /Type /Pages /Count ' + kids.length + ' /Kids [' + kids.join(' ') + '] >>');
    var xref = pos, size = next;
    var t = 'xref\n0 ' + size + '\n0000000000 65535 f \n';
    for (var i = 1; i < size; i++) t += ('0000000000' + offs[i]).slice(-10) + ' 00000 n \n';
    put(t + 'trailer\n<< /Size ' + size + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(chunks, { type: 'application/pdf' });
  }

  global.BBS_PDF = { build: build };
})(window);
