/* app.js — 생일 책갈피 화면 로직 */
(function () {
  'use strict';

  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  var SCENES = [
    { id: 'library-fox', label: '서재의 여우' },
    { id: 'autumn-window', label: '가을 창가' },
    { id: 'snow-village', label: '눈 마을' },
    { id: 'summer-lighthouse', label: '여름 등대' },
    { id: 'spring-blossom', label: '벚꽃길' },
    { id: 'rainy-bookshop', label: '비 오는 서점' }
  ];
  var SEASON_ART = { '겨울': 'snow-village', '봄': 'spring-blossom', '여름': 'summer-lighthouse', '가을': 'autumn-window' };

  var STYLES = {
    original: [
      { id: 'color', label: '컬러 삽화' },
      { id: 'clear', label: '투명 (문장만)' }
    ],
    custom: [
      { id: 'space', label: '우주 엽서' },
      { id: 'flower', label: '탄생화 수채화' },
      { id: 'clear', label: '투명 책갈피' }
    ]
  };

  var MODE_DESC = {
    original: '생일을 알려 주면 그날의 고전·문학·지리 문장 가운데 마음에 드는 한 편을 골라 드려요.',
    custom: '그날의 탄생화와 우주 배경 24종, 오늘의 한 문장을 조합한 에디션이에요.'
  };

  var state = {
    mode: 'original',
    month: 10,
    day: 13,
    qi: 0,
    style: 'color',
    art: 'auto',          // 'auto' 또는 삽화 id
    space: 'auto',        // 'auto'(문장마다 다른 배경) 또는 우주 배경 id
    textOverride: null,
    name: '',
    tag1: '',
    tag2: ''
  };

  var catalog = null;
  var layoutRaf = null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey() { return pad(state.month) + '-' + pad(state.day); }
  function dayData() { return catalog ? catalog.days[dateKey()] : null; }

  function currentQuote() {
    var d = dayData();
    if (!d) return null;
    if (state.mode === 'original') return d.original[Math.min(state.qi, d.original.length - 1)];
    return d.custom.combos[Math.min(state.qi, d.custom.combos.length - 1)];
  }

  function quoteText() {
    var q = currentQuote();
    if (!q) return '';
    return state.textOverride != null ? state.textOverride : q.text;
  }

  function resolvedArt() {
    var d = dayData();
    if (state.art !== 'auto') return state.art;
    return SEASON_ART[d ? d.season : '가을'] || 'autumn-window';
  }

  function themes() { return catalog ? catalog.meta.themes : []; }
  function themeById(id) {
    return themes().filter(function (t) { return t.id === id; })[0] || null;
  }
  function resolvedTheme(q) { return themeById(state.space) || { id: q.theme, label: q.themeLabel, line: q.themeLine }; }
  // 우주 배경 24종 미리보기는 이미지 한 장(space-thumbs.webp)을 나눠 쓴다
  function spaceThumb(id) {
    var ids = themes().map(function (t) { return t.id; });
    var i = Math.max(0, ids.indexOf(id));
    return '<i class="space-thumb" style="background-position:' + (i / (ids.length - 1) * 100) + '% 0"></i>';
  }

  // ------------------------------------------------------------ canvas
  function buildDrawState() {
    var d = dayData();
    var q = currentQuote();
    var theme = state.mode === 'custom' ? resolvedTheme(q) : null;
    return {
      mode: state.mode,
      style: state.style,
      images: {},
      date: { m: state.month, d: state.day },
      season: d ? d.season : '',
      art: resolvedArt(),
      theme: theme ? theme.id : 'nebula',
      themeLine: theme ? theme.line : '',
      themeLabel: theme ? theme.label : '',
      flower: d ? d.custom.flower : { name: '', meaning: '' },
      quote: {
        text: quoteText(),
        author: q.author,
        work: q.work,
        year: q.year || ''
      },
      name: state.name.trim(),
      tag1: state.tag1.trim(),
      tag2: state.tag2.trim()
    };
  }

  function renderPreview() {
    if (!catalog) return;
    var st = buildDrawState();
    var keys = ['birthflower', st.art];
    if (state.mode === 'custom') keys.push(st.theme);
    Bookmark.preload(keys).then(function (list) {
      keys.forEach(function (k, i) { if (list[i]) st.images[k] = list[i]; });
      var cv = $('#preview');
      var ctx = cv.getContext('2d');
      Bookmark.draw(ctx, st);
      cv.setAttribute('aria-label', '책갈피 미리보기: ' + state.month + '월 ' + state.day + '일, ' + styleLabel() + '. ' + st.quote.text);
      $('#previewLoading').style.display = 'none';
      updateMeta();
      syncUrl();
    });
  }

  function styleLabel() {
    var list = STYLES[state.mode];
    for (var i = 0; i < list.length; i++) if (list[i].id === state.style) return list[i].label;
    return '';
  }

  function updateMeta() {
    var q = currentQuote();
    var bits = [state.month + '월 ' + state.day + '일'];
    if (state.mode === 'original') {
      bits.push(styleLabel());
      bits.push(currentQuote().kind);
    } else {
      bits.push(dayData().custom.flower.name);
      bits.push(styleLabel());
    }
    $('#previewMeta').textContent = bits.join(' · ');
  }

  function scheduleDraw() {
    if (layoutRaf) cancelAnimationFrame(layoutRaf);
    layoutRaf = requestAnimationFrame(function () {
      layoutRaf = null;
      renderPreview();
    });
  }

  // ------------------------------------------------------------ url
  function encodeParams() {
    var p = new URLSearchParams();
    p.set('v', state.mode === 'custom' ? 'c' : 'o');
    p.set('d', pad(state.month) + pad(state.day));
    p.set('q', String(state.qi));
    p.set('s', state.style);
    if (state.mode === 'original' && state.art !== 'auto') p.set('a', state.art);
    if (state.mode === 'original' && state.art === 'auto') p.set('a', 'auto');
    if (state.mode === 'custom' && state.space !== 'auto') p.set('b', state.space);
    // 이름·해시태그·고친 문구는 주소·QR에 넣지 않는다 (주소창 기록과 공유 링크로 남지 않게).
    // 예전 링크의 n·t·u 값은 readParams에서 한 번 읽어 화면에만 채운다.
    return p;
  }

  function currentUrl() {
    return location.origin + location.pathname + '?' + encodeParams().toString();
  }

  function syncUrl() {
    try { history.replaceState(null, '', '?' + encodeParams().toString()); } catch (e) {}
  }

  function readParams() {
    var p = new URLSearchParams(location.search);
    var v = p.get('v');
    if (v === 'c' || v === 'o') state.mode = v === 'c' ? 'custom' : 'original';
    var d = p.get('d');
    if (d && /^\d{4}$/.test(d)) {
      var m = parseInt(d.slice(0, 2), 10), dd = parseInt(d.slice(2), 10);
      if (m >= 1 && m <= 12 && dd >= 1 && dd <= daysIn(m)) { state.month = m; state.day = dd; }
    }
    var st = p.get('s');
    if (st && STYLES[state.mode].some(function (x) { return x.id === st; })) state.style = st;
    else state.style = state.mode === 'custom' ? 'space' : 'color';
    var a = p.get('a');
    if (a === 'auto' || SCENES.some(function (x) { return x.id === a; })) state.art = a;
    var b = p.get('b');
    if (b && /^[a-z-]{3,24}$/.test(b)) state.space = b; // 목록에 없는 값이면 자동 배경으로 그린다
    var q = parseInt(p.get('q'), 10);
    state.qi = isNaN(q) ? 0 : Math.max(0, q);
    var t = p.get('t'); if (t != null) state.tag1 = t;
    var u = p.get('u'); if (u != null) state.tag2 = u;
    var n = p.get('n'); if (n) state.name = n;
  }

  // ------------------------------------------------------------ selects
  function daysIn(m) {
    return [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }

  function fillMonths() {
    var sel = $('#month');
    sel.innerHTML = '';
    for (var m = 1; m <= 12; m++) {
      var o = document.createElement('option');
      o.value = String(m);
      o.textContent = m + '월';
      sel.appendChild(o);
    }
  }

  function fillDays() {
    var sel = $('#day');
    var keep = Math.min(state.day, daysIn(state.month));
    sel.innerHTML = '';
    for (var d = 1; d <= daysIn(state.month); d++) {
      var o = document.createElement('option');
      o.value = String(d);
      o.textContent = d + '일';
      sel.appendChild(o);
    }
    state.day = keep;
    sel.value = String(keep);
  }

  // ------------------------------------------------------------ step 2
  function renderQuotes() {
    var d = dayData();
    var list = $('#quoteList');
    list.innerHTML = '';
    if (!d) return;
    state.qi = Math.min(state.qi, (state.mode === 'original' ? d.original.length : d.custom.combos.length) - 1);

    if (state.mode === 'original') {
      $('#step2Hint').textContent = '그날의 문장 ' + d.original.length + '편이에요. 마음에 드는 문장을 골라 주세요.';
      d.original.forEach(function (q, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'qcard' + (i === state.qi ? ' is-on' : '');
        b.setAttribute('aria-pressed', i === state.qi ? 'true' : 'false');
        b.dataset.i = String(i);
        b.innerHTML =
          '<span class="kind">' + esc(q.kind) + '</span>' +
          '<span class="check">✓</span>' +
          '<div class="qtext">' + esc(q.text) + '</div>' +
          '<div class="qmeta">' + esc(q.author) + ' · 『' + esc(q.work) + '』' + (q.year ? ' (' + esc(q.year) + ')' : '') + '</div>';
        b.addEventListener('click', function () { selectQuote(i); });
        list.appendChild(b);
      });
    } else {
      $('#step2Hint').textContent = d.custom.flower.name + '의 꽃말과 우주 테마를 조합한 ' + d.custom.combos.length + '가지예요.';
      d.custom.combos.forEach(function (c, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'qcard combo' + (i === state.qi ? ' is-on' : '');
        b.setAttribute('aria-pressed', i === state.qi ? 'true' : 'false');
        b.dataset.i = String(i);
        b.innerHTML =
          '<span class="combo-thumb">' + spaceThumb(c.theme) + '</span>' +
          '<span class="combo-body">' +
            '<span class="combo-theme">' + esc(c.themeLabel) + '</span>' +
            '<span class="combo-flower">' + esc(d.custom.flower.name) + ' · ' + esc(d.custom.flower.meaning) + '</span>' +
            '<span class="qtext">' + esc(c.text) + '</span>' +
          '</span>' +
          '<span class="check">✓</span>';
        b.addEventListener('click', function () { selectQuote(i); });
        list.appendChild(b);
      });
    }
  }

  function selectQuote(i) {
    state.qi = i;
    state.textOverride = null;
    $('#quoteEdit').value = currentQuote().text;
    syncResetBtn();
    $$('#quoteList .qcard').forEach(function (el, idx) {
      el.classList.toggle('is-on', idx === i);
      el.setAttribute('aria-pressed', idx === i ? 'true' : 'false');
    });
    renderArtRow();
    scheduleDraw();
  }

  // ------------------------------------------------------------ step 3
  function renderStyleSeg() {
    var seg = $('#styleSeg');
    seg.innerHTML = '';
    STYLES[state.mode].forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = s.label;
      b.className = state.style === s.id ? 'is-on' : '';
      b.setAttribute('aria-pressed', state.style === s.id ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.style = s.id;
        renderStyleSeg();
        renderArtRow();
        scheduleDraw();
      });
      seg.appendChild(b);
    });
  }

  function renderArtRow() {
    var field = $('#artField');
    var row = $('#artRow');
    var isSpace = state.mode === 'custom' && state.style === 'space';
    row.classList.toggle('is-space', isSpace);
    field.querySelector('.label').textContent = isSpace ? '우주 배경' : '삽화';
    if (isSpace) {
      field.style.display = '';
      renderSpaceRow(row);
      return;
    }
    if (state.mode !== 'original' || state.style !== 'color') {
      field.style.display = 'none';
      return;
    }
    field.style.display = '';
    row.innerHTML = '';
    var items = [{ id: 'auto', label: '계절 자동' }].concat(SCENES);
    items.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'art-chip' + (state.art === a.id ? ' is-on' : '');
      b.setAttribute('aria-pressed', state.art === a.id ? 'true' : 'false');
      var src = a.id === 'auto' ? 'assets/scene-' + (SEASON_ART[dayData() ? dayData().season : '가을']) + '.webp' : 'assets/scene-' + a.id + '.webp';
      b.innerHTML = '<span class="thumb"><img src="' + src + '" alt=""></span><span>' + esc(a.label) + '</span>';
      b.addEventListener('click', function () {
        state.art = a.id;
        renderArtRow();
        scheduleDraw();
      });
      row.appendChild(b);
    });
  }

  function renderSpaceRow(row) {
    var left = row.scrollLeft;
    row.innerHTML = '';
    var q = currentQuote();
    if (!q) return;
    if (!themeById(state.space)) state.space = 'auto';
    [{ id: 'auto', label: '자동 (문장마다 다름)' }].concat(themes()).forEach(function (t) {
      var on = state.space === t.id;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'art-chip' + (on ? ' is-on' : '');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.innerHTML = '<span class="thumb">' + spaceThumb(t.id === 'auto' ? q.theme : t.id) + '</span><span>' + esc(t.label.split(' · ')[0]) + '</span>';
      b.addEventListener('click', function () {
        state.space = t.id;
        renderSpaceRow(row);
        scheduleDraw();
      });
      row.appendChild(b);
    });
    row.scrollLeft = left;
  }

  // ------------------------------------------------------------ notes
  function updateNotes() {
    var d = dayData();
    if (!d) return;
    if (state.mode === 'original') {
      $('#dateNote').innerHTML = '<b>' + state.month + '월 ' + state.day + '일</b>의 문장 ' + d.original.length + '편을 찾았어요.';
    } else {
      $('#dateNote').innerHTML = state.month + '월 ' + state.day + '일은 <b>' + esc(d.custom.flower.name) + '</b>' + josa(d.custom.flower.name, '이', '가') + ' 피는 날이에요. 꽃말은 ‘' + esc(d.custom.flower.meaning) + '’.';
    }
    $('#modeDesc').textContent = MODE_DESC[state.mode];
  }

  // ------------------------------------------------------------ actions
  function download() {
    var cv = $('#preview');
    cv.toBlob(function (blob) {
      var a = document.createElement('a');
      var url = URL.createObjectURL(blob);
      a.href = url;
      a.download = fileName();
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('이미지를 저장했어요 (1080 × 1720 px)');
    }, 'image/png');
  }

  function fileName() {
    return '생일책갈피_' + state.month + '월' + state.day + '일_' + (state.mode === 'original' ? '원조' : '맞춤형') + '_' + styleLabel().replace(/[ ()]/g, '') + '.png';
  }

  // 휴대폰: 공유 시트로 사진 앱·메신저에 바로 보낸다 (지원하는 브라우저에서만 버튼을 보인다)
  function canShareFiles() {
    try {
      if (!navigator.share || !navigator.canShare || typeof File !== 'function') return false;
      return navigator.canShare({ files: [new File([''], 'test.png', { type: 'image/png' })] });
    } catch (e) { return false; }
  }

  function share() {
    $('#preview').toBlob(function (blob) {
      if (!blob) { toast('이미지를 만들지 못했어요. 다시 눌러 주세요'); return; }
      var file = new File([blob], fileName(), { type: 'image/png' });
      navigator.share({ files: [file], title: '생일 책갈피' }).then(function () {
        toast('보냈어요');
      }, function (err) {
        if (err && err.name === 'AbortError') return;
        toast('보내기가 안 되면 ‘이미지 저장’을 눌러 주세요');
      });
    }, 'image/png');
  }

  // A4 한 장에 54 × 86 mm 실제 크기로 1·3·9개를 놓고 자르는 선을 함께 인쇄한다
  function buildPrintSheet() {
    var count = parseInt($('#printCount').value, 10) || 1;
    var src = $('#preview').toDataURL('image/png');
    var sheet = $('#printSheet');
    sheet.innerHTML = '';
    sheet.style.setProperty('--cols', String(Math.min(3, count)));
    for (var i = 0; i < count; i++) {
      var cell = document.createElement('div');
      cell.className = 'print-cell';
      var img = document.createElement('img');
      img.src = src;
      img.alt = '';
      cell.appendChild(img);
      sheet.appendChild(cell);
    }
    return Array.prototype.slice.call(sheet.querySelectorAll('img'));
  }

  function printSheet() {
    if (!catalog) return;
    var imgs = buildPrintSheet();
    var ready = imgs.map(function (img) {
      return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    });
    Promise.all(ready).then(function () { window.print(); });
  }

  function syncResetBtn() {
    var q = currentQuote();
    $('#resetQuote').hidden = !(q && state.textOverride != null && state.textOverride !== q.text);
  }

  function openZoom() {
    var cv = $('#preview');
    $('#zoomImg').src = cv.toDataURL('image/png');
    $('#zoomMeta').textContent = state.month + '월 ' + state.day + '일 · ' + styleLabel() + ' · 1080 × 1720 px';
    var dlg = $('#zoomModal');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  function openQr() {
    var url = currentUrl();
    var box = $('#qrBox');
    try {
      var qr = QR.build(url);
      box.innerHTML = QR.toSvg(qr, { px: 10, quiet: 3 });
    } catch (e) {
      box.innerHTML = '<p style="font-size:12px;color:#8a6c47;padding:10px">QR을 만들 수 없어요. 아래 링크를 복사해 주세요.</p>';
    }
    $('#qrUrl').textContent = url;
    var dlg = $('#qrModal');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  function copyUrl() {
    var url = currentUrl();
    var done = function () { toast('링크를 복사했어요'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { fallbackCopy(url, done); });
    } else fallbackCopy(url, done);
  }

  function fallbackCopy(text, cb) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); cb(); } catch (e) { toast('복사가 안 되면 주소창의 링크를 사용해 주세요'); }
    document.body.removeChild(ta);
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2400);
  }

  // 받침 유무에 따라 조사를 고른다 (이/가, 은/는, 을/를)
  function josa(word, withBatchim, without) {
    var t = String(word || '').trim();
    if (!t) return without;
    var c = t.charCodeAt(t.length - 1);
    if (c < 0xac00 || c > 0xd7a3) {
      var map = { '1': '일', '2': '이', '3': '삼', '4': '사', '5': '오', '6': '육', '7': '칠', '8': '팔', '9': '구', '0': '영' };
      var last = t[t.length - 1];
      if (!map[last]) return without;
      c = map[last].charCodeAt(0);
    }
    return (c - 0xac00) % 28 === 0 ? without : withBatchim;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ------------------------------------------------------------ mode
  function setMode(mode, opts) {
    if (mode !== 'original' && mode !== 'custom') return;
    state.mode = mode;
    if (!(opts && opts.keepQi)) state.qi = 0;
    state.textOverride = null;
    if (!(opts && opts.keepStyle)) state.style = mode === 'custom' ? 'space' : 'color';
    $$('.mode-btn').forEach(function (b) {
      var on = b.dataset.mode === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderQuotes();
    renderStyleSeg();
    renderArtRow();
    var q = currentQuote();
    $('#quoteEdit').value = q ? q.text : '';
    syncResetBtn();
    updateNotes();
    scheduleDraw();
    if (opts && opts.scroll) {
      document.querySelector('.step-2').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ------------------------------------------------------------ init
  function bind() {
    $('#month').addEventListener('change', function (e) {
      state.month = parseInt(e.target.value, 10);
      fillDays();
      state.qi = 0;
      state.textOverride = null;
      renderQuotes();
      renderArtRow();
      var q = currentQuote(); if (q) $('#quoteEdit').value = q.text;
      syncResetBtn();
      updateNotes();
      scheduleDraw();
    });
    $('#day').addEventListener('change', function (e) {
      state.day = parseInt(e.target.value, 10);
      state.qi = 0;
      state.textOverride = null;
      renderQuotes();
      renderArtRow();
      var q = currentQuote(); if (q) $('#quoteEdit').value = q.text;
      syncResetBtn();
      updateNotes();
      scheduleDraw();
    });
    $('#findBtn').addEventListener('click', function () {
      renderQuotes();
      updateNotes();
      scheduleDraw();
      toast(state.month + '월 ' + state.day + '일의 문장을 다시 찾았어요');
      document.querySelector('.step-2').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $$('.mode-btn').forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.dataset.mode, { scroll: true }); });
    });
    var editTimer = null;
    $('#quoteEdit').addEventListener('input', function (e) {
      state.textOverride = e.target.value;
      syncResetBtn();
      clearTimeout(editTimer);
      editTimer = setTimeout(scheduleDraw, 220);
    });
    $('#nameInput').addEventListener('input', function (e) { state.name = e.target.value; scheduleDraw(); });
    $('#tag1').addEventListener('input', function (e) { state.tag1 = e.target.value; scheduleDraw(); });
    $('#tag2').addEventListener('input', function (e) { state.tag2 = e.target.value; scheduleDraw(); });
    $('#downloadBtn').addEventListener('click', download);
    if (canShareFiles()) {
      $('#shareBtn').hidden = false;
      $('#shareBtn').addEventListener('click', share);
    }
    $('#printBtn').addEventListener('click', printSheet);
    window.addEventListener('beforeprint', function () {
      if (catalog && !$('#printSheet').childElementCount) buildPrintSheet();
    });
    window.addEventListener('afterprint', function () { $('#printSheet').innerHTML = ''; });
    $('#resetQuote').addEventListener('click', function () {
      state.textOverride = null;
      var q = currentQuote();
      $('#quoteEdit').value = q ? q.text : '';
      syncResetBtn();
      scheduleDraw();
      $('#quoteEdit').focus();
    });
    $('#zoomBtn').addEventListener('click', openZoom);
    $('#qrBtn').addEventListener('click', openQr);
    $('#copyBtn').addEventListener('click', copyUrl);
    $('#qrCopy').addEventListener('click', copyUrl);
    $('#toPreview').addEventListener('click', function () {
      document.querySelector('.preview-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    // 미리보기를 지나 아래로 내려갔을 때만 떠 있는 버튼을 보여 준다
    var previewCard = document.querySelector('.preview-card');
    var checkPreview = function () {
      var r = previewCard.getBoundingClientRect();
      var passed = r.bottom < 90;
      $('#toPreview').classList.toggle('is-visible', passed);
    };
    window.addEventListener('scroll', checkPreview, { passive: true });
    window.addEventListener('resize', checkPreview);
    checkPreview();
    $$('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dlg = b.closest('dialog');
        if (dlg) dlg.close();
      });
    });
    $$('dialog').forEach(function (dlg) {
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg) dlg.close();
      });
    });
  }

  function todayDefaults() {
    var now = new Date();
    state.month = now.getMonth() + 1;
    state.day = now.getDate();
  }

  function init() {
    fillMonths();
    todayDefaults();
    readParams();
    $('#month').value = String(state.month);
    fillDays();
    $('#day').value = String(state.day);
    $('#nameInput').value = state.name;
    $('#tag1').value = state.tag1;
    $('#tag2').value = state.tag2;

    fetch('data/catalog.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        catalog = data;
        var qc = currentQuote();
        $('#quoteEdit').value = qc ? qc.text : '';
        setMode(state.mode, { keepStyle: true, keepQi: true });
      })
      .catch(function (err) {
        $('#previewLoading').textContent = '카탈로그를 불러오지 못했어요. 로컬 서버(HTTP)로 열어 주세요.';
        console.error('catalog load failed', err);
      });

    bind();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
