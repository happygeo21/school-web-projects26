/* app.js — 화면과 조합(recipe)을 잇는다. 그림은 renderer, 문구는 model, 배치는 print 가 맡는다. */
(function () {
  'use strict';

  var M = window.BBS_MODEL, A = window.BBS_ART, R = window.BBS_RENDER, P = window.BBS_PRINT;
  var $ = function (id) { return document.getElementById(id); };
  var QUEUE_MAX = 50;
  var PREF_KEY = 'bbs2.print';

  var S = {
    recipe: Object.assign({}, M.DEFAULTS),
    side: 'front',
    linkSide: 'front',    // 링크가 열 면. 화면이 저절로 넘긴 면은 여기에 넣지 않는다
    styleTouched: false,
    queue: [],            // [{ id, recipe, roster: 명단으로 담음, edited: 따로 고침 }]
    nextId: 1,
    editing: null,        // 고치고 있는 목록 항목의 id
    before: null,         // 고치기 전에 만들던 책갈피. 고치기가 끝나면 되돌린다
    handed: '',           // 마지막으로 담거나 저장·인쇄한 '날짜|이름'
    dirty: false,         // 파일로 저장하지 않은 목록이 있는가
    photos: {},           // 내 사진. 메모리에만 있다.
    print: { mode: 'duplex-long', count: 9, marks: true, wide: false, dx: 0, dy: 0 },
    base: '',
    busy: false,
    urls: []
  };

  // ---------------------------------------------------------------- 도우미
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (attrs[k] === true) n.setAttribute(k, '');
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.append(c); });
    return n;
  }
  function fill(node, kids) { node.replaceChildren.apply(node, kids.filter(Boolean)); }

  var toastTimer;
  function toast(msg) {
    $('toast').textContent = msg;
    $('toast').classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $('toast').classList.remove('is-on'); }, 4200);
  }

  function env(r) {
    var base = shareBase();
    return { photos: S.photos, qrUrl: base ? base + M.shareQuery(r) : '' };
  }
  function shareBase() { return M.publicBase(location.href) || S.base; }

  function toBlob(canvas, type, q) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (b) { if (b) resolve(b); else reject(new Error('blob')); }, type, q);
    });
  }
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  function savePrefs() {
    // 개인 정보가 아닌 인쇄 설정만 남긴다
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ print: S.print, base: S.base })); } catch (e) { /* 저장이 막힌 브라우저 */ }
  }
  function loadPrefs() {
    try {
      var x = JSON.parse(localStorage.getItem(PREF_KEY) || '{}'), p = x.print || {};
      if (P.MODES[p.mode]) S.print.mode = p.mode;
      if ([1, 2, 3, 4, 6, 8, 9].indexOf(p.count) >= 0) S.print.count = p.count;
      if (typeof p.marks === 'boolean') S.print.marks = p.marks;
      if (typeof p.wide === 'boolean') S.print.wide = p.wide;
      ['dx', 'dy'].forEach(function (k) { if (typeof p[k] === 'number' && Math.abs(p[k]) <= 5) S.print[k] = p[k]; });
      S.base = M.publicBase(x.base);
    } catch (e) { /* 읽을 수 없으면 기본값 */ }
  }

  // ---------------------------------------------------------------- 미리보기
  // 508 PPI 그림을 브라우저가 단번에 줄이면 작은 글씨의 획이 사라져 보인다. 화면 크기에 맞춰 곱게 줄인다.
  function shrink(full) {
    var h = Math.min(full.height, Math.round(620 * Math.max(1, window.devicePixelRatio || 1)));
    var out = el('canvas', { height: h, width: Math.round(full.width * h / full.height) });
    var cx = out.getContext('2d');
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(full, 0, 0, out.width, out.height);
    return out;
  }

  var seq = 0;
  function dropNote(cv) {
    return cv.dropped.length ? '자리가 모자라 뒷면에서 ‘' + cv.dropped.join('’, ‘') + '’을 뺐습니다. 격려 문구를 줄이거나 QR을 끄면 들어갑니다.' : '';
  }
  function render() {
    var t = ++seq, r = Object.assign({}, S.recipe);
    clearSheet();
    syncNow();
    syncApply();
    return R.prepare(r, env(r)).then(function (job) {
      if (t !== seq) return;
      var drop = '';
      ['front', 'back'].forEach(function (side) {
        var full = R.render(job, side, {}), cv = shrink(full);
        if (side === 'back') drop = dropNote(full);
        var v = job.view;
        cv.setAttribute('role', 'img');
        cv.setAttribute('aria-label', side === 'front'
          ? '앞면. ' + [v.dateKo, v.flower && v.flower.name, v.heading, v.main, v.credit, v.nameLine, v.tags].filter(Boolean).join('. ')
          : '뒷면. ' + [v.nameLine, v.message, v.signature].concat(v.rows.map(function (x) { return x.label + ' ' + x.text; })).filter(Boolean).join('. '));
        if (v.style === 'clear') cv.className = 'is-clear';
        fill($(side + 'Slot'), [cv]);
      });
      var note = job.notice;
      if (!note) note = drop;
      if (!note && r.qr && !job.view.qrUrl) note = '공유 주소가 없어 QR은 넣지 않았습니다. ‘링크·QR’에서 주소를 정해 주세요.';
      if (!note && !job.view.main && !job.view.missingFlower) note = '앞면 문장이 비어 있습니다.';
      $('previewStatus').textContent = note;
    });
  }
  function showSide(side) { S.side = side; $('stage').dataset.side = side; check('side', side); }
  // 고치는 면이 보이게 한다. ‘앞뒤’를 함께 보고 있으면 그대로 둔다.
  function followSide(side) { if (S.side !== 'both' && S.side !== side) showSide(side); }

  var renderTimer;
  function renderSoon() { clearTimeout(renderTimer); renderTimer = setTimeout(render, 90); clearSheet(); }

  // ---------------------------------------------------------------- 화면 만들기 (한 번만)
  function radio(name, value, body, cls) {
    return el('label', { class: cls || null }, [el('input', { type: 'radio', name: name, value: value }), body]);
  }
  function check(name, value) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (i) { i.checked = i.value === String(value); });
  }

  function buildStatic() {
    fill($('monthSelect'), M.DAYS.map(function (_, i) { return el('option', { value: i + 1, text: (i + 1) + '월' }); }));
    fill($('modeGroup'), Object.keys(M.MODES).map(function (k) { return radio('mode', k, el('span', { text: M.MODES[k].label })); }));
    fill($('styleGroup'), Object.keys(M.STYLES).map(function (k) { return radio('style', k, el('span', { text: M.STYLES[k] })); }));
    fill($('sizeGroup'), Object.keys(R.FORMATS).map(function (k) { return radio('size', k, el('span', { text: R.FORMATS[k].label })); }));
    fill($('colorGroup'), [radio('color', 'auto', el('span', { text: '자동' }))].concat(Object.keys(R.PALETTES).map(function (k) {
      var sw = el('i', { class: 'swatch' });
      sw.style.background = 'linear-gradient(135deg,' + R.PALETTES[k].paper + ' 55%,' + R.PALETTES[k].accent + ' 55%)';
      return radio('color', k, el('span', {}, [sw, R.PALETTES[k].label]));
    })));
    fill($('artGroup'), A.ART_CHOICES.map(function (a) {
      var pic;
      if (A.isScene(a.id)) {
        pic = el('img', { class: 'pic', src: 'assets/thumbs/' + a.id + '.webp', alt: '', width: 66, height: 88, loading: 'lazy' });
      } else if (a.group === '선 그림') {
        pic = el('canvas', { class: 'pic', width: 132, height: 176 });
        A.drawVector(pic.getContext('2d'), a.id, 0, 0, 132, 176, { seed: 1013, mm: 4, P: R.PALETTES.ivory });
      } else {
        pic = el('span', { class: 'pic', text: { auto: '추천', none: '없음', 'real-photo': '사진', own: '내 것' }[a.id] });
      }
      return radio('art', a.id, el('span', { class: 'art' }, [pic, el('span', { text: a.label })]));
    }));
    fill($('printMode'), Object.keys(P.MODES).map(function (k) { return el('option', { value: k, text: P.MODES[k] }); }));
  }

  // ---------------------------------------------------------------- 조합 → 화면
  function syncDate() {
    var r = S.recipe, key = M.dayKey(r);
    $('monthSelect').value = r.month;
    var days = M.DAYS[r.month - 1];
    if ($('daySelect').options.length !== days) {
      fill($('daySelect'), Array.from({ length: days }, function (_, i) { return el('option', { value: i + 1, text: (i + 1) + '일' }); }));
    }
    $('daySelect').value = r.day;

    var fl = M.flowersOf(key), h = M.historyOf(key), note = M.flowerNote(key);
    var rows = [
      ['탄생화', fl ? fl.map(function (f) { return f.name + ' (' + f.meaning + ')'; }).join(', ') : '기준 자료에 이 날짜가 없습니다'],
      ['역사', h ? h.year + '년 ' + h.text : '기록 없음']
    ];
    if (note && fl) rows.push(['확인', note]);
    fill($('dayFacts'), [].concat.apply([], rows.map(function (x) { return [el('dt', { text: x[0] }), el('dd', { text: x[1] })]; })));
  }

  function syncChoices() {
    var r = S.recipe, list = M.buildChoices(r), cur = M.pick(r, list);
    check('mode', r.mode);
    $('modeNote').textContent = M.MODES[r.mode].desc;
    fill($('choiceList'), list.map(function (c) {
      var isTitle = c.title && c.title !== c.main;
      var small = c.badge === '창작' ? '창작 문장' : [c.badge, c.made ? '' : c.credit].filter(Boolean).join(' · ');
      return radio('choice', c.id, el('span', { class: 'choice' }, [
        el('small', { text: small }),
        isTitle ? el('strong', { text: c.title }) : null,
        c.main ? el('span', { class: 'say', text: c.main }) : null,
        c.subtitle ? el('small', { text: c.subtitle }) : null,
        c.note ? el('small', { text: c.note }) : null,
        c.meaningHold && !c.meaningShown ? el('small', { class: 'warn', text: '꽃말을 뺐습니다: ' + c.meaningHold + '. ‘뒷면 꾸미기’에서 켤 수 있습니다.' }) : null,
        c.caution ? el('small', { class: 'warn', text: '생일 카드에는 신중히: ' + c.caution }) : null
      ]));
    }));
    check('choice', cur.id);
    fill($('sources'), (cur.sources || []).filter(function (s) { return /^https:\/\//.test(s[1]); }).map(function (s) {
      return el('a', { href: s[1], target: '_blank', rel: 'noopener noreferrer', text: s[0] });
    }));
    syncQuote(cur);
    syncArt(cur);
  }

  function syncQuote(cur) {
    var r = S.recipe, v = cur.custom ? r.dailyCustom : r.quoteOverride != null ? r.quoteOverride : cur.main;
    if ($('quoteEdit').value !== v) $('quoteEdit').value = v;
    if (cur.custom || r.quoteOverride != null) $('quoteBox').open = true;
    noteQuote(cur);
  }
  function noteQuote(cur) {
    var r = S.recipe;
    $('quoteReset').hidden = r.quoteOverride == null;
    $('quoteNote').textContent = cur.credit && !cur.made && !cur.hubble && M.rewritten(r, cur) ? '원문과 달라져 카드에서 작가와 출처를 뺐습니다. 작가가 하지 않은 말에 이름이 붙지 않게 하려는 것입니다.' : '';
  }

  function syncArt(cur) {
    var r = S.recipe, hasPhoto = Boolean(cur.photo);
    var used = M.artOf(r, cur), clear = r.style === 'clear';
    // 투명 용지에는 선 그림만 찍힌다. 골라도 달라지지 않는 그림은 감춘다.
    A.ART_CHOICES.forEach(function (a) {
      document.querySelector('input[name="art"][value="' + a.id + '"]').parentElement.hidden = clear && a.group !== '선 그림' && a.id !== 'none';
    });
    var line = A.ART_MAP[used].group === '선 그림';
    check('art', clear && !line ? 'none' : r.art === 'auto' && clear ? used : r.art);
    var real = document.querySelector('input[name="art"][value="real-photo"]');
    real.disabled = !hasPhoto;
    real.parentElement.style.opacity = hasPhoto ? '' : '.5';
    var note = r.art === 'auto' ? '지금은 ‘' + A.ART_MAP[used].label + '’을 씁니다.' : '';
    if (r.art === 'real-photo' && hasPhoto) note = cur.photo.origin + '에 접속해 사진만 내려받습니다. 입력한 글은 보내지 않습니다. 안 열리면 원본을 저장해 ‘내 사진’으로 넣으세요.';
    if (r.art === 'own') note = '사진은 이 화면 안에서만 쓰며 목록 파일에도 저장되지 않습니다.';
    if (clear) note = '투명 용지에는 선으로 그린 그림만 들어갑니다.';
    $('artNote').textContent = note;
    $('ownPhoto').hidden = r.art !== 'own' || clear;
    $('fitField').hidden = r.art !== 'own' && r.art !== 'real-photo';
    $('photoOpts').hidden = used === 'none' || r.style === 'postcard' || r.style === 'clear';
    if (r.style === 'postcard' && !$('fitField').hidden) $('photoOpts').hidden = false;
  }

  function syncDesign() {
    var r = S.recipe;
    check('style', r.style); check('size', r.size); check('color', r.color);
    $('nameInput').value = r.name; $('callSelect').value = r.call;
    $('tag1Input').value = r.tag1; $('tag2Input').value = r.tag2;
    $('photoFit').value = r.photoFit; $('photoSize').value = r.photoSize; $('photoCredit').value = r.photoCredit;
  }

  function syncBack() {
    var r = S.recipe, key = M.dayKey(r);
    $('encSelect').value = r.encKey;
    $('encCustomBlock').hidden = r.encKey !== 'custom';
    if ($('encCustom').value !== r.encCustom) $('encCustom').value = r.encCustom;
    $('sigInput').value = r.signature;
    $('factSelect').value = r.fact;
    $('flowerBack').checked = r.flowerBack; $('writeLines').checked = r.writeLines; $('qrCheck').checked = r.qr;
    $('flowerBack').closest('label').hidden = r.mode === 'flower';
    var f = M.factOf(r), h = M.historyOf(key);
    var why = r.fact === 'auto' && h && h.hold ? '이날의 역사는 ‘' + h.hold + '’라서 추천에서 뺐습니다. ' : '';
    $('factNote').textContent = why + (f ? '실릴 내용: ' + f.text : '기록을 싣지 않습니다.');
    var hold = M.meaningHold(key);
    $('meaningRow').hidden = !hold;
    if (hold) $('meaningText').textContent = '꽃말도 싣기: ‘' + M.flowersOf(key).map(function (x) { return x.meaning; }).join(', ') + '’ (' + hold + ')';
    $('meaningShow').checked = r.meaning === 'show';
  }

  // 접어 둔 칸 옆에 지금 값을 한 줄로 보여 준다
  function syncNow() {
    var r = S.recipe, enc = $('encSelect').querySelector('option[value="' + r.encKey + '"]');
    var art = document.querySelector('input[name="art"]:checked');
    $('frontNow').textContent = [M.STYLES[r.style], R.FORMATS[r.size].label.split(' ')[0],
      r.color === 'auto' ? '자동 색' : R.PALETTES[r.color].label, !art ? '' : art.value === 'auto' ? '자동 그림' : A.ART_MAP[art.value].label].filter(Boolean).join(' · ');
    $('backNow').textContent = [r.encKey === 'none' ? '격려 문구 없음' : enc.textContent, r.signature.trim(), r.qr ? 'QR' : ''].filter(Boolean).join(' · ');
  }

  function syncAll() { syncDate(); syncChoices(); syncDesign(); syncBack(); render(); }

  // ---------------------------------------------------------------- 목록
  function title(r) { return r.month + '월 ' + r.day + '일' + (r.name ? ' ' + r.name : ''); }

  function syncQueue() {
    var n = S.queue.length;
    var ed = S.queue.find(function (q) { return q.id === S.editing; });
    if (!ed) {
      S.editing = null;
      if (S.before) {   // 고치기가 끝났다: 그 학생의 이름과 디자인이 화면에 남지 않게 한다
        S.recipe = S.before.recipe; S.styleTouched = S.before.styleTouched; S.before = null;
        syncAll();
      }
    }
    $('queueCount').textContent = n + '장 담음';
    $('queueEmpty').hidden = n > 0;
    $('clearList').hidden = n === 0;
    $('saveList').hidden = n === 0;
    $('listHint').hidden = n === 0;
    $('dockAdd').textContent = ed ? '수정 저장' : (n ? '담기 (' + n + ')' : '담기');
    fill($('queueList'), S.queue.map(function (q) {
      var r = q.recipe;
      return el('li', { class: S.editing === q.id ? 'is-editing' : null }, [
        el('span', { class: 'who' }, [title(r), el('small', { text: [M.MODES[r.mode].label, M.STYLES[r.style], r.size === 'pocket' ? '54×86' : '50×125'].join(' · ') })]),
        el('button', { type: 'button', class: 'btn quiet', 'data-edit': q.id, 'aria-label': title(r) + ' 고치기', text: '고치기' }),
        el('button', { type: 'button', class: 'btn quiet danger', 'data-del': q.id, 'aria-label': title(r) + ' 빼기', text: '빼기' })
      ]);
    }));
    $('editBanner').hidden = !ed;
    $('addBtn').hidden = Boolean(ed);
    if (ed) $('editText').textContent = '목록의 ' + title(ed.recipe) + ' 고치는 중';
    syncPlan();
    syncApply();
    clearSheet();
  }

  function push(recipe, roster) {
    if (S.queue.length >= QUEUE_MAX) return false;
    S.queue.push({ id: S.nextId++, recipe: Object.assign({}, recipe), roster: Boolean(roster), edited: false });
    S.dirty = true;
    return true;
  }

  function handKey(r) { return M.dayKey(r) + '|' + r.name; }
  function handedOver() { S.handed = handKey(S.recipe); }

  function addCurrent() {
    if (S.editing != null) { saveEdit(); return; }
    // 조합 자체를 담으므로 화면이 아직 그려지는 중이어도 담긴 내용은 정확하다
    if (!push(S.recipe)) { toast('목록에는 ' + QUEUE_MAX + '장까지 담을 수 있습니다. 인쇄한 뒤 비워 주세요.'); return; }
    handedOver();
    syncQueue();
    toast(title(S.recipe) + ' 책갈피를 담았습니다 (' + S.queue.length + '장)');
  }

  function startEdit(id) {
    var q = S.queue.find(function (x) { return x.id === id; });
    if (!q) return;
    if (!S.before) S.before = { recipe: S.recipe, styleTouched: S.styleTouched };
    S.editing = id;
    S.recipe = Object.assign({}, q.recipe);
    S.styleTouched = true;
    syncAll(); syncQueue();
    $('preview').scrollIntoView({ block: 'start' });
  }
  function saveEdit() {
    var q = S.queue.find(function (x) { return x.id === S.editing; });
    if (q) { q.recipe = Object.assign({}, S.recipe); q.edited = true; S.dirty = true; toast(title(q.recipe) + ' 책갈피를 고쳤습니다'); }
    S.editing = null;
    syncQueue();
  }

  function saveList() {
    var hasOwn = S.queue.some(function (q) { return q.recipe.art === 'own'; });
    var data = {
      app: 'birthday-bookmark-studio', version: 2, notice: '학생 이름이 들어 있을 수 있습니다. 학교에서 정한 곳에만 보관하세요.',
      items: S.queue.map(function (q) { var r = Object.assign({}, q.recipe); delete r.photoId; return r; })
    };
    var d = new Date();
    download(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }),
      '생일책갈피_목록_' + d.getFullYear() + M.pad2(d.getMonth() + 1) + M.pad2(d.getDate()) + '.json');
    S.dirty = false;
    toast(hasOwn ? '목록을 저장했습니다. 내 사진은 파일에 들어가지 않습니다.' : '목록을 파일로 저장했습니다');
  }

  function loadList(file) {
    if (file.size > 2e6) { toast('목록 파일이 아닙니다.'); return; }
    file.text().then(function (txt) {
      var x = JSON.parse(txt);
      if (!x || x.app !== 'birthday-bookmark-studio' || !Array.isArray(x.items)) throw new Error('format');
      var ok = 0, skip = 0;
      x.items.forEach(function (it) {
        var r = M.sanitize(it, R.PALETTES, A.ART_MAP);
        if (r && push(r)) ok++; else skip++;
      });
      syncQueue();
      toast(ok + '장을 불러왔습니다' + (skip ? '. ' + skip + '장은 담지 못했습니다(' + QUEUE_MAX + '장 초과 또는 잘못된 값)' : ''));
    }).catch(function () { toast('이 도구에서 저장한 목록 파일이 아닙니다.'); });
  }

  // 날짜와 이름만 학생 것으로, 나머지는 지금 화면의 디자인으로. 문장은 되도록 겹치지 않게 고른다.
  function forStudent(who, used) {
    var cur = M.pick(S.recipe);
    var r = Object.assign({}, S.recipe, { month: who.month, day: who.day, name: who.name, choice: null, quoteOverride: null, meaning: 'auto' });
    if (r.mode === 'daily' && (cur.custom || S.recipe.quoteOverride != null)) {   // 직접 쓴 응원 문장은 모두에게 같은 글을 쓴다
      if (cur.custom) r.choice = cur.id; else r.quoteOverride = S.recipe.quoteOverride;
      return r;
    }
    var list = M.buildChoices(r), c = M.pickFresh(r, used);
    if (c.id !== list[0].id) r.choice = c.id;
    used[c.main] = (used[c.main] || 0) + 1;
    return r;
  }
  function usedLines(items) {
    var used = Object.create(null);
    items.forEach(function (q) { var t = M.resolve(q.recipe).main; used[t] = (used[t] || 0) + 1; });
    return used;
  }

  // 문장이 적은 주제에서는 겹칠 수밖에 없다. 몇 명인지 알려 준다. 꽃·천체는 이름이 다르므로 세지 않는다.
  function sameNote() {
    var r = S.recipe;
    if (r.mode === 'flower' || r.mode === 'hubble' || (r.mode === 'daily' && (r.quoteOverride != null || M.pick(r).custom))) return '';
    var used = usedLines(S.queue.filter(function (q) { return q.recipe.mode === r.mode; }));
    var n = Object.keys(used).reduce(function (a, k) { return used[k] > 1 ? a + used[k] : a; }, 0);
    return n ? ' 이 주제는 문장 수가 적어 ' + n + '명은 다른 학생과 문장이 겹칩니다.' : '';
  }

  var DESIGN = ['mode', 'size', 'style', 'color', 'art', 'photoFit', 'photoSize', 'photoId', 'photoCredit', 'call', 'tag1', 'tag2',
    'encKey', 'encCustom', 'signature', 'fact', 'flowerBack', 'writeLines', 'qr'];
  function designKey(r) {
    var own = r.mode === 'daily' && M.pick(r).custom;
    return JSON.stringify(DESIGN.map(function (k) { return r[k]; }).concat(own ? [r.dailyCustom] : r.mode === 'daily' ? [r.quoteOverride] : []));
  }
  // 명단으로 담은 것 가운데 지금 화면과 디자인이 다른 것. 한 장씩 담았거나 따로 고친 것은 건드리지 않는다.
  function stale() {
    var now = designKey(S.recipe);
    return S.editing != null ? [] : S.queue.filter(function (q) { return q.roster && !q.edited && designKey(q.recipe) !== now; });
  }
  function syncApply() {
    var n = stale().length;
    $('applyBox').hidden = n === 0;
    $('applyText').textContent = '명단으로 담은 ' + n + '장은 담을 때의 디자인 그대로입니다.';
  }
  function applyAll() {
    var old = stale(), used = usedLines(S.queue.filter(function (q) { return old.indexOf(q) < 0; }));
    old.forEach(function (q) { q.recipe = forStudent(q.recipe, used); });
    S.dirty = true;
    syncQueue();
    var kept = S.queue.filter(function (q) { return q.roster && q.edited; }).length;
    toast(old.length + '장을 지금 디자인으로 바꿨습니다' + (kept ? '. 따로 고친 ' + kept + '장은 그대로 두었습니다' : '') + '.' + sameNote());
    $('printBtn').focus({ preventScroll: true });
  }

  function addRoster() {
    var p = M.parseRoster($('rosterText').value), over = 0, added = 0;
    if (!p.rows.length && !p.bad.length) { $('rosterStatus').textContent = '붙여 넣은 명단이 없습니다.'; return; }
    var used = usedLines(S.queue);
    p.rows.forEach(function (row) { if (push(forStudent(row, used), true)) added++; else over++; });
    syncQueue();
    var msg = added + '명을 담았습니다.';
    if (added) msg += sameNote();
    if (over) msg += ' ' + over + '명은 ' + QUEUE_MAX + '장을 넘어 담지 못했습니다.';
    if (p.bad.length) msg += ' 날짜를 읽지 못한 줄: ' + p.bad.map(function (b) { return b.line + '번째 “' + b.text + '”'; }).join(', ');
    $('rosterStatus').textContent = msg;
    $('rosterGo').hidden = added === 0;
    if (added) $('rosterText').value = p.bad.map(function (b) { return b.text; }).join('\n');
  }

  // ---------------------------------------------------------------- 인쇄·PDF
  function cards() { return S.queue.length ? S.queue.map(function (q) { return q.recipe; }) : [Object.assign({}, S.recipe)]; }
  function pagesFor(list) {
    return P.layout(list, { mode: S.print.mode, count: S.print.count, marks: S.print.marks, wide: S.print.wide, dx: S.print.dx, dy: S.print.dy });
  }

  function syncPlan() {
    var list = cards(), sizes = list.map(function (r) { return r.size; });
    var max = Math.max.apply(null, sizes.map(function (s) { return P.maxPerPage(s, S.print.mode, S.print.wide); }));
    fill($('printCount'), [1, 2, 3, 4, 6, 8, 9].filter(function (n) { return n <= max; }).map(function (n) {
      return el('option', { value: n, text: n + (S.print.mode === 'fold' ? '쌍' : '개') + (n === max ? ' (가득)' : '') });
    }));
    $('printCount').value = Math.min(S.print.count, max);
    if ($('printCount').selectedIndex < 0) $('printCount').selectedIndex = $('printCount').options.length - 1;
    $('printMode').value = S.print.mode;
    $('printMarks').checked = S.print.marks;
    $('printWide').checked = S.print.wide;
    $('offX').value = S.print.dx; $('offY').value = S.print.dy;
    var pages = pagesFor(list), duplex = S.print.mode.indexOf('duplex') === 0;
    var sheets = duplex ? pages.length / 2 : pages.length;
    var mixed = sizes.indexOf('pocket') >= 0 && sizes.indexOf('bookmark') >= 0;
    $('printPlan').textContent = '책갈피 ' + list.length + '장 → A4 ' + sheets + '장, ' + P.MODES[S.print.mode] +
      (S.print.wide ? ', 간격 ' + P.WIDE.gap + ' mm' : '') + (mixed ? '. 크기가 다른 책갈피는 종이를 나누어 찍습니다.' : '.');
  }

  function clearSheet() {
    if (S.busy) return;
    $('printSheet').replaceChildren();
    S.urls.forEach(function (u) { URL.revokeObjectURL(u); });
    S.urls = [];
  }

  // 필요한 면만 차례로 그려 JPEG로 만든다. 투명 용지도 종이에서는 흰 바탕이 곧 '잉크 없음'이다.
  function rasterize(list, pages) {
    var need = {};
    pages.forEach(function (p) { p.items.forEach(function (it) { (need[it.card] = need[it.card] || {})[it.side] = true; }); });
    var out = [], notes = {}, i = 0;
    function step() {
      if (i >= list.length) return Promise.resolve({ images: out, notes: Object.keys(notes) });
      var idx = i++;
      $('printStatus').textContent = '준비 중 ' + (idx + 1) + ' / ' + list.length;
      return R.prepare(list[idx], env(list[idx])).then(function (job) {
        if (job.notice) notes[job.notice] = true;
        out[idx] = {};
        return Object.keys(need[idx] || {}).reduce(function (chain, side) {
          return chain.then(function () {
            var cv = R.render(job, side, { bleed: pages[0].bleed, white: true });
            if (cv.dropped.length) notes['일부 뒷면은 자리가 모자라 기록 한두 줄을 뺐습니다.'] = true;
            return toBlob(cv, 'image/jpeg', 0.94).then(function (b) { out[idx][side] = { blob: b, w: cv.width, h: cv.height }; cv.width = cv.height = 0; });
          });
        }, Promise.resolve());
      }).then(step);
    }
    return step();
  }

  function withBusy(fn) {
    if (S.busy) return;
    clearSheet();
    S.busy = true;
    ['printBtn', 'pdfBtn', 'testBtn'].forEach(function (id) { $(id).disabled = true; });
    fn().catch(function (e) {
      $('printStatus').textContent = '인쇄 준비에 실패했습니다. 목록을 나누어 다시 해 보세요.';
      console.error(e);
    }).then(function () {
      S.busy = false;
      ['printBtn', 'pdfBtn', 'testBtn'].forEach(function (id) { $(id).disabled = false; });
    });
  }

  function showSheet(html) {
    $('printSheet').innerHTML = html;
    return Promise.all(Array.from($('printSheet').querySelectorAll('img')).map(function (im) { return im.decode(); })).then(function () { window.print(); });
  }

  function doPrint() {
    if (!S.queue.length) handedOver();
    withBusy(function () {
      var list = cards(), pages = pagesFor(list);
      return rasterize(list, pages).then(function (r) {
        var urls = r.images.map(function (c) {
          var o = {};
          Object.keys(c).forEach(function (s) { o[s] = URL.createObjectURL(c[s].blob); S.urls.push(o[s]); });
          return o;
        });
        $('printStatus').textContent = r.notes.join(' ') || '인쇄 창에서 배율 100%, 배경 그래픽 켜기를 확인하세요.';
        return showSheet(P.html(pages, urls));
      });
    });
  }

  function doPdf() {
    if (!S.queue.length) handedOver();
    withBusy(function () {
      var list = cards(), pages = pagesFor(list);
      return rasterize(list, pages).then(function (r) {
        return Promise.all(r.images.map(function (c) {
          return Promise.all(Object.keys(c).map(function (s) {
            return c[s].blob.arrayBuffer().then(function (b) { c[s].bytes = new Uint8Array(b); });
          }));
        })).then(function () {
          download(window.BBS_PDF.build(pages, r.images), '생일책갈피_A4_' + pages.length + '쪽.pdf');
          $('printStatus').textContent = r.notes.join(' ') || 'PDF를 저장했습니다. 인쇄할 때 ‘실제 크기’를 고르세요.';
        });
      });
    });
  }

  // ---------------------------------------------------------------- 그림 파일 저장
  // PNG에 실제 크기(508 PPI)를 적어 두면 한글·워드에 넣었을 때 54×86 mm로 들어간다
  function withDpi(blob) {
    return blob.arrayBuffer().then(function (buf) {
      var src = new Uint8Array(buf), chunk = new Uint8Array(21), dv = new DataView(chunk.buffer);
      dv.setUint32(0, 9);
      chunk.set([112, 72, 89, 115], 4);
      dv.setUint32(8, 20000); dv.setUint32(12, 20000); chunk[16] = 1;
      var c = 0xffffffff;
      for (var i = 4; i < 17; i++) { c ^= chunk[i]; for (var k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); }
      dv.setUint32(17, (c ^ 0xffffffff) >>> 0);
      return new Blob([src.subarray(0, 33), chunk, src.subarray(33)], { type: 'image/png' });
    });
  }
  function cardPng(side) {
    var r = Object.assign({}, S.recipe);
    handedOver();
    return R.prepare(r, env(r)).then(function (job) { return toBlob(R.render(job, side, {}), 'image/png'); }).then(withDpi)
      .then(function (b) { return { blob: b, name: '책갈피_' + M.pad2(r.month) + M.pad2(r.day) + (side === 'front' ? '_앞면' : '_뒷면') + '.png' }; });
  }
  function savePng(side) {
    cardPng(side).then(function (x) { download(x.blob, x.name); toast(x.name + ' 저장'); })
      .catch(function (e) { console.error(e); toast('그림을 만들지 못했습니다. 다른 그림을 골라 다시 해 보세요.'); });
  }
  function sharePng() {
    Promise.all([cardPng('front'), cardPng('back')]).then(function (x) {
      return navigator.share({ files: x.map(function (f) { return new File([f.blob], f.name, { type: 'image/png' }); }) });
    }).catch(function (e) { if (e && e.name !== 'AbortError') toast('보내기를 열지 못했습니다. ‘앞면 저장’을 써 주세요.'); });
  }

  // ---------------------------------------------------------------- 링크·QR
  function openLink() {
    var base = shareBase();
    $('linkReady').hidden = !base;
    $('linkBase').hidden = Boolean(M.publicBase(location.href));
    $('linkWhy').textContent = base ? '다른 주소를 쓰려면 바꿔 주세요.'
      : '지금은 이 컴퓨터에서만 열리는 주소라 다른 사람이 쓸 수 있는 링크를 만들 수 없습니다. 이 도구를 웹에 올려 두었다면 그 주소를 적어 주세요.';
    $('baseInput').value = S.base;
    $('baseStatus').textContent = '';
    if (base) {
      var url = base + M.shareQuery(S.recipe, S.linkSide);
      $('linkUrl').textContent = url;
      try { $('qrBox').innerHTML = window.BBS_QR.toSvg(window.BBS_QR.build(url, 'M'), { quiet: 4, px: 6, fg: '#111111' }); }
      catch (e) { $('qrBox').textContent = '주소가 너무 길어 QR로 만들 수 없습니다. 링크를 복사해 쓰세요.'; }
    }
    if (!$('linkDialog').open) $('linkDialog').showModal();
  }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (resolve, reject) {
      var ta = el('textarea', { readonly: true });
      ta.value = t;
      $('linkDialog').append(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      if (ok) resolve(); else reject(new Error('copy'));
    });
  }

  // ---------------------------------------------------------------- 내 사진
  function loadPhoto(file) {
    if (!/^image\//.test(file.type) || file.size > 15 * 1024 * 1024) { toast('15 MB보다 작은 사진 파일을 골라 주세요.'); return; }
    var url = URL.createObjectURL(file);
    A.loadImage(url).then(function (im) {
      var k = Math.min(1, 2600 / Math.max(im.naturalWidth, im.naturalHeight));
      var cv = el('canvas', { width: Math.round(im.naturalWidth * k), height: Math.round(im.naturalHeight * k) });
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      var id = 'p' + S.nextId++;
      S.photos[id] = cv;
      S.recipe.photoId = id;
      render();
    }).catch(function () { toast('이 사진은 열 수 없습니다. JPG나 PNG로 바꿔 주세요.'); })
      .then(function () { URL.revokeObjectURL(url); });
  }

  function openZoom() {
    var r = Object.assign({}, S.recipe);
    R.prepare(r, env(r)).then(function (job) {
      fill($('zoomBody'), (S.side === 'both' ? ['front', 'back'] : [S.side]).map(function (s) { return R.render(job, s, {}); }));
      if (!$('zoomDialog').open) $('zoomDialog').showModal();
    });
  }

  // ---------------------------------------------------------------- 움직임
  function setDate(m, d) {
    var r = S.recipe, lost = [];
    // 이미 담거나 인쇄한 학생의 이름이 다음 생일로 따라가지 않게 한다. 이름만 적고 날짜를 바로잡는 중이면 그대로 둔다.
    if (S.editing == null && r.name && S.handed === handKey(r)) { r.name = ''; $('nameInput').value = ''; lost.push('이름'); }
    r.month = m;
    r.day = Math.min(d, M.DAYS[m - 1]);
    r.meaning = 'auto';
    if (r.mode !== 'daily') { if (r.quoteOverride != null) lost.push('고친 문장'); r.choice = null; r.quoteOverride = null; }
    if (lost.length) toast('날짜가 바뀌어 비웠습니다: ' + lost.join(', '));
    syncDate(); syncChoices(); syncBack(); render();
  }
  function shiftDay(n) {
    var r = S.recipe, m = r.month, d = r.day + n;
    if (d < 1) { m = m === 1 ? 12 : m - 1; d = M.DAYS[m - 1]; }
    if (d > M.DAYS[m - 1]) { m = m === 12 ? 1 : m + 1; d = 1; }
    setDate(m, d);
  }

  function bind() {
    function on(id, ev, fn) { $(id).addEventListener(ev, fn); }
    function text(id, key, after) { on(id, 'input', function () { S.recipe[key] = this.value; if (after) after(); renderSoon(); }); }
    function pickOf(id, key, after) { on(id, 'change', function () { S.recipe[key] = this.type === 'checkbox' ? this.checked : this.value; if (after) after(); render(); }); }
    function group(id, fn) { on(id, 'change', function (e) { if (e.target.type === 'radio') fn(e.target.value); }); }

    on('monthSelect', 'change', function () { setDate(+this.value, S.recipe.day); });
    on('daySelect', 'change', function () { setDate(S.recipe.month, +this.value); });
    on('prevDay', 'click', function () { shiftDay(-1); });
    on('nextDay', 'click', function () { shiftDay(1); });
    on('todayBtn', 'click', function () { var d = new Date(); setDate(d.getMonth() + 1, d.getDate()); });

    group('modeGroup', function (v) {
      var r = S.recipe;
      r.mode = v; r.choice = null; r.quoteOverride = null;
      if (!S.styleTouched) r.style = M.MODES[v].style;
      syncChoices(); syncDesign(); syncBack(); render();
    });
    group('choiceList', function (v) {
      var r = S.recipe;
      r.choice = +v; r.quoteOverride = null;
      var cur = M.pick(r);
      syncQuote(cur); syncArt(cur);
      fill($('sources'), (cur.sources || []).filter(function (s) { return /^https:\/\//.test(s[1]); }).map(function (s) {
        return el('a', { href: s[1], target: '_blank', rel: 'noopener noreferrer', text: s[0] });
      }));
      render();
    });
    on('quoteEdit', 'input', function () {
      var cur = M.pick(S.recipe);
      if (cur.custom) S.recipe.dailyCustom = this.value;
      else S.recipe.quoteOverride = this.value === cur.main ? null : this.value;
      noteQuote(cur);
      renderSoon();
    });
    on('quoteReset', 'click', function () { S.recipe.quoteOverride = null; syncQuote(M.pick(S.recipe)); render(); $('quoteEdit').focus(); });

    group('styleGroup', function (v) { S.recipe.style = v; S.styleTouched = true; syncArt(M.pick(S.recipe)); render(); });
    group('sizeGroup', function (v) { S.recipe.size = v; syncPlan(); render(); });
    group('colorGroup', function (v) { S.recipe.color = v; render(); });
    group('artGroup', function (v) { S.recipe.art = v; syncArt(M.pick(S.recipe)); render(); });
    text('nameInput', 'name'); text('tag1Input', 'tag1'); text('tag2Input', 'tag2'); text('photoCredit', 'photoCredit');
    pickOf('callSelect', 'call'); pickOf('photoFit', 'photoFit'); pickOf('photoSize', 'photoSize');
    on('photoFile', 'change', function () { if (this.files[0]) loadPhoto(this.files[0]); });

    pickOf('encSelect', 'encKey', syncBack);
    text('encCustom', 'encCustom'); text('sigInput', 'signature');
    pickOf('factSelect', 'fact', syncBack);
    pickOf('flowerBack', 'flowerBack'); pickOf('writeLines', 'writeLines');
    on('meaningShow', 'change', function () { S.recipe.meaning = this.checked ? 'show' : 'auto'; syncChoices(); render(); });
    on('qrCheck', 'change', function () { S.recipe.qr = this.checked; render(); if (this.checked && !shareBase()) openLink(); });

    document.querySelector('.seg').addEventListener('change', function (e) { showSide(e.target.value); S.linkSide = S.side; });
    [['step2', 'front'], ['frontBox', 'front'], ['backBox', 'back']].forEach(function (x) {
      ['input', 'change'].forEach(function (ev) { on(x[0], ev, function () { followSide(x[1]); }); });
    });
    ['frontBox', 'backBox'].forEach(function (id) {
      on(id, 'toggle', function () { if (this.open) followSide(id === 'backBox' ? 'back' : 'front'); });
    });
    on('zoomBtn', 'click', openZoom);
    on('addBtn', 'click', addCurrent); on('dockAdd', 'click', addCurrent);
    on('editSave', 'click', saveEdit);
    on('editCancel', 'click', function () { S.editing = null; syncQueue(); });
    on('applyBtn', 'click', applyAll);
    on('saveFront', 'click', function () { savePng('front'); });
    on('saveBack', 'click', function () { savePng('back'); });
    on('shareBtn', 'click', sharePng);
    on('linkBtn', 'click', openLink);
    on('copyLink', 'click', function () { copyText($('linkUrl').textContent).then(function () { toast('링크를 복사했습니다'); }, function () { toast('복사하지 못했습니다. 주소를 길게 눌러 복사해 주세요.'); }); });
    on('baseSave', 'click', function () {
      var b = M.publicBase($('baseInput').value);
      if (!b) { $('baseStatus').textContent = 'https://로 시작하는 공개 주소만 쓸 수 있습니다. 이 컴퓨터의 폴더나 학교 내부 주소는 다른 사람이 열 수 없습니다.'; return; }
      S.base = b; savePrefs(); openLink(); render();
    });
    document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });
    document.querySelectorAll('dialog').forEach(function (d) { d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); });
    on('zoomDialog', 'close', function () { $('zoomBody').replaceChildren(); });

    on('queueList', 'click', function (e) {
      var ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
      if (ed) startEdit(+ed.dataset.edit);
      if (del) {
        S.queue = S.queue.filter(function (q) { return q.id !== +del.dataset.del; });
        S.dirty = S.queue.length > 0;
        syncQueue();
        ($('queueList').querySelector('button') || $('addBtn')).focus({ preventScroll: true });
      }
    });
    on('clearList', 'click', function () {
      if (S.dirty && !window.confirm('파일로 저장하지 않은 목록 ' + S.queue.length + '장을 모두 지울까요?')) return;
      S.queue = []; S.dirty = false; syncQueue();
    });
    on('saveList', 'click', saveList);
    on('loadList', 'click', function () { $('listFile').click(); });
    on('listFile', 'change', function () { if (this.files[0]) loadList(this.files[0]); this.value = ''; });
    on('rosterAdd', 'click', addRoster);

    function printOpt() { savePrefs(); clearSheet(); syncPlan(); }
    on('printMode', 'change', function () { S.print.mode = this.value; printOpt(); });
    on('printCount', 'change', function () { S.print.count = +this.value; printOpt(); });
    on('printMarks', 'change', function () { S.print.marks = this.checked; printOpt(); });
    on('printWide', 'change', function () { S.print.wide = this.checked; printOpt(); });
    [['offX', 'dx'], ['offY', 'dy']].forEach(function (x) {
      on(x[0], 'change', function () { S.print[x[1]] = Math.max(-5, Math.min(5, parseFloat(this.value) || 0)); printOpt(); });
    });
    on('printBtn', 'click', doPrint);
    on('pdfBtn', 'click', doPdf);
    on('testBtn', 'click', function () { withBusy(function () { return showSheet(P.testHtml(S.print.mode)); }); });

    on('dockPreview', 'click', openZoom);   // 고르던 자리를 잃지 않게 창으로 띄운다
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (en) { $('dock').hidden = en[0].isIntersecting; }, { threshold: 0.25 }).observe($('preview'));
    }
    window.addEventListener('beforeunload', function (e) { if (S.dirty && S.queue.length) { e.preventDefault(); e.returnValue = ''; } });

    try {
      var probe = new File([''], 'a.png', { type: 'image/png' });
      $('shareBtn').hidden = !(navigator.canShare && navigator.canShare({ files: [probe] }));
    } catch (e) { /* 보내기를 지원하지 않는 브라우저 */ }
  }

  function readUrl() {
    var q = M.parseQuery(location.search, R.PALETTES, A.ART_MAP);
    Object.assign(S.recipe, q.recipe);
    if (q.recipe.side) { showSide(q.recipe.side); S.linkSide = S.side; delete S.recipe.side; }
    if (q.recipe.style) S.styleTouched = true;
    if (Object.keys(q.priv).length) {
      // 옛 링크에 이름이 들어 있으면 입력칸에만 옮기고 주소에서는 바로 지운다
      Object.assign(S.recipe, q.priv);
      var p = new URLSearchParams(location.search);
      ['n', 't', 'u'].forEach(function (k) { p.delete(k); });
      try { history.replaceState(null, '', location.pathname + '?' + p.toString()); } catch (e) { /* file:// 에서 막힌 경우 */ }
    }
    // 확인되지 않아 뺀 문장을 가리키는 옛 링크는 그날의 기본 문장으로 연다
    if (S.recipe.choice != null && M.pick(S.recipe).id !== S.recipe.choice) { S.recipe.choice = null; toast('링크의 문장은 원문이 확인되지 않아 다른 문장으로 바꿨습니다'); }
  }

  loadPrefs();
  buildStatic();
  readUrl();
  bind();
  syncQueue();
  syncAll();
})();
