/* 「하늘에서 읽는 지리」 통합 화면 — 지도 하나로 세계·한국을 오간다 */
import { route, buildHash, addressBar, shareUrl } from './core/url.mjs';
import { createLoader, createModeGate } from './core/loader.mjs';
import { BASEMAPS, BASEMAP_LAYERS, CREDIT_TEXT, DEM_CREDIT, MAP_STYLE, TOPO_FALLBACK, maxZoomFor } from './core/basemap.mjs';
import { veil, placeCode, idFromCode, SAFE_BASEMAPS, LAST_STEP, STEP_LABEL } from './core/question.mjs';
import { assetUrl } from './core/assets.mjs';
import { createWorld } from './modes/world.mjs';
import { createKorea } from './modes/korea.mjs';

const $ = id => document.getElementById(id);
const compact = () => matchMedia('(max-width:900px), (max-width:1400px) and (pointer:coarse)').matches;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function el (tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

const S = { mode: '', q: false, step: 0, base: 'sat', view: '2d', wb: null, ex: 2, rotate: false, prevBase: '' };
const Q = window.__skyview = { ready: false, mode: '', errors: [], stage: {} };
const loader = createLoader({ onStatus: (k, s) => { Q.stage[k.split('/').pop().split('?')[0]] = s; } });
const enter = createModeGate();
let map = null, mapFail = '', lastHref = '', loading = '';
const BOUNDS_MSG = '행정구역 경계를 받고 있어요. 목록은 먼저 쓸 수 있습니다.', TILE_MSG = '배경지도를 다 받지 못했어요. 인터넷 연결을 확인해 주세요.';

/* 이름 숨기기(퀴즈)는 '숨기기 끝내기' 전까지 진행 중이다. 3/3 이름을 공개해도 목록·검색·지명·배경지도 잠금은 그대로 둔다 */
const locked = () => S.q;
const env = { loader, veiled: locked, fail: (text, retry) => notice(text, retry),
  ready (what) { if (what === 'bounds') doneNotice(BOUNDS_MSG); if (map && M().st.id && !M().st.poi) fly(false); drawLabels(); } };
const mods = { world: createWorld(env), korea: createKorea(env) };
const M = () => mods[S.mode];

/* ---------------- 지도 ---------------- */
const mapReady = (async () => {
  const V = 'maplibre-gl@5.24.2/dist/maplibre-gl.js';
  try { await loader.script('https://unpkg.com/' + V); } catch { try { await loader.script('https://cdn.jsdelivr.net/npm/' + V); } catch { mapFail = 'lib'; return; } }
  try {
    const m = new window.maplibregl.Map({ container: 'map', style: MAP_STYLE, center: [22, 18], zoom: 1.2, renderWorldCopies: false, maxPitch: 78, minZoom: 0, maxZoom: 19,
      canvasContextAttributes: { antialias: true }, attributionControl: false, fadeDuration: 80, pixelRatio: Math.min(devicePixelRatio || 1, 2),
      locale: { 'Map.Title': '지도' } });
    m.on('error', e => { const t = String(e?.error?.message || 'map'); Q.errors.push(t); console.warn('지도:', t); if (e.tile) tileError(e.sourceId); });
    m.on('data', e => { if (e.tile) tileOk(e.sourceId); });
    await new Promise(ok => (m.isStyleLoaded() ? ok() : m.once('style.load', ok)));
    map = m; Q.map = m;
  } catch (e) { mapFail = 'webgl'; Q.errors.push(String(e?.message || e)); return; }
  map.addControl(new window.maplibregl.ScaleControl({ maxWidth: 90, unit: 'metric' }), 'bottom-right');
  try { map.setSky({ 'sky-color': '#6ea8dd', 'sky-horizon-blend': 0.5, 'horizon-color': '#e6f1fa', 'horizon-fog-blend': 0.45, 'fog-color': '#dcebf7', 'fog-ground-blend': 0.05 }); } catch { /* 하늘 표현은 없어도 된다 */ }
  map.on('move', () => { placeMarkers(); scheduleLabels(); });
  map.on('resize', scheduleLabels);
  map.on('rotate', compass);
  map.on('dragstart', () => setRotate(false));
  map.on('click', e => {
    closeDrops();
    const h = M().hit(map, e.point);
    if (!h) return;
    if (h.popup) new window.maplibregl.Popup({ offset: 8 }).setLngLat(e.lngLat).setText(h.popup).addTo(map);
    else select(h.id, { poi: h.poi });
  });
  map.on('mousemove', e => { if (!map.isMoving()) map.getCanvas().style.cursor = M()?.hit(map, e.point) ? 'pointer' : ''; });
})();

function padding () {
  const box = $('map').getBoundingClientRect(), card = $('cityCard').getBoundingClientRect(), bar = $('topbar').getBoundingClientRect();
  const side = innerHeight <= 520 && compact();
  let top = side ? 20 : bar.bottom - box.top + 14, bottom = side || document.body.classList.contains('wb-on') ? 20 : box.bottom - card.top + 30;
  const spare = box.height - top - bottom;
  if (spare < 90) { const k = Math.max(0, (box.height - 90) / (top + bottom)); top *= k; bottom *= k; }
  return { top, bottom, left: side ? card.right + 14 : 24, right: 78 };
}
function target () {
  const c = M().camera(S.view);
  const out = { center: c.center, zoom: c.zoom, pitch: c.pitch, bearing: c.bearing };
  if (c.keepZoomAbove && map.getZoom() > c.keepZoomAbove) out.zoom = map.getZoom();
  if (!c.center) {
    let cam = null;
    if (c.points) {
      const b = new window.maplibregl.LngLatBounds();
      c.points.forEach(p => b.extend(p));
      try { cam = map.cameraForBounds(b, { padding: padding(), maxZoom: c.maxZoom }); } catch { /* 아래 기본값 */ }
    }
    if (cam && Number.isFinite(cam.zoom)) { out.center = cam.center; out.zoom = Math.max(c.minZoom ?? 0, cam.zoom - (c.ease || 0)); }
    else Object.assign(out, c.fallback || M().home);
  }
  return out;
}
let flying = false;
function fly (instant) {
  if (!map) return;
  const t = target();
  stopRotate();
  if (instant || reduced()) { map.jumpTo(t); afterMove(); return; }
  flying = true;
  map.flyTo({ ...t, duration: 900, curve: 1.32 });
  map.once('moveend', () => { flying = false; afterMove(); });
}
function afterMove () { drawLabels(); placeMarkers(); terrainCheck(); if (S.rotate) startRotate(); }

/* 고도 자료가 깨진 곳에서는 입체 지형을 끈다(기존 세계 지도와 같음) */
function setTerrain () {
  if (!map) return;
  map.setTerrain(S.view === '3d' && M().terrain ? { source: 'terrainSource', exaggeration: S.ex } : null);
}
function terrainCheck () {
  if (S.view !== '3d' || !M().terrain) return;
  map.once('idle', () => {
    if (S.view !== '3d' || !M().terrain) return;
    const e = map.queryTerrainElevation(map.getCenter());
    if (e !== null && (e < -60 * S.ex || e > 9000 * S.ex)) map.setTerrain(null);
  });
}
function applyBase () {
  const bm = BASEMAPS.find(b => b.id === S.base);
  $('baseSelect').value = bm.id;
  document.querySelectorAll('#baseGrid button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.base === bm.id)));
  credit();
  if (!map) return;
  BASEMAP_LAYERS.forEach(l => map.setLayoutProperty(l, 'visibility', bm.layers.includes(l) ? 'visible' : 'none'));
  map.setPaintProperty('bg', 'background-color', bm.bg);
  map.setMaxZoom(maxZoomFor(bm, S.mode));
  if (bm.id === 'topo') probeTopo();
}
/* 배경지도 타일이 잇달아 실패하고 그 뒤로 하나도 오지 않으면 알린다(-1: 이미 알림) */
let tileFails = 0, tileT = 0;
const baseLayers = () => BASEMAPS.find(b => b.id === S.base).layers;
function tileReset () { clearTimeout(tileT); tileFails = tileT = 0; doneNotice(TILE_MSG); }
function tileOk (id) { if (baseLayers().includes(id) && (tileFails || tileT)) tileReset(); }
function tileError (id) { if (baseLayers().includes(id) && (S.base !== 'topo' || topo === 'esri') && ++tileFails >= 3 && !tileT) tileT = setTimeout(tileWarn, 2500); }
function tileWarn () {
  if (!$('notice').hidden) { tileT = setTimeout(tileWarn, 2500); return; }
  tileT = -1;
  notice(TILE_MSG, () => { tileReset(); baseLayers().forEach(l => { const s = map.getSource(l); s.setTiles(s.tiles); }); });
}
/* OpenTopoMap 이 막힌 곳에서는 Esri 지형도로 바꾼다. 지형도를 고를 때만 확인한다 */
let topo = '';
function probeTopo () {
  if (topo) return;
  topo = 'otm';
  const i = new Image();
  i.onerror = () => { topo = 'esri'; map.getSource('topo').setTiles([TOPO_FALLBACK]); credit(); };
  i.src = 'https://tile.opentopomap.org/7/54/24.png';
}
function credit () {
  const c = CREDIT_TEXT[S.base === 'topo' && topo === 'esri' ? 'topoEsri' : S.base];
  $('credit').replaceChildren(el('b', '', c.main), c.rest + (S.view === '3d' && S.mode === 'world' ? ' · ' + DEM_CREDIT : '') + ' · MapLibre GL JS · 전체 출처는 ? 안내');
}
function setBase (id, { byUser = true } = {}) {
  if (locked() && !SAFE_BASEMAPS.includes(id)) {
    toast('이름을 숨기는 동안에는 지명이 없는 위성·무라벨 지형도만 쓸 수 있어요.');
    applyBase(); return;
  }
  if (byUser) S.prevBase = '';
  tileReset(); S.base = id; applyBase(); writeUrl();
}
function setView (v) {
  S.view = v;
  document.querySelectorAll('#viewSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  setTerrain(); credit();
}
let raf = 0;
function startRotate () {
  if (raf || !map) return;
  const step = () => { raf = 0; if (!S.rotate || flying) return; map.setBearing(map.getBearing() + 0.09); raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
}
function stopRotate () { cancelAnimationFrame(raf); raf = 0; }
function setRotate (on) { if (S.rotate === on) return; S.rotate = on; $('rotate').setAttribute('aria-pressed', String(on)); if (on) startRotate(); else stopRotate(); }
function compass () {
  const d = ((Math.round(map.getBearing()) % 360) + 360) % 360, b = $('north');
  b.firstElementChild.style.transform = `rotate(${-d}deg)`;
  b.setAttribute('aria-label', d ? `나침반 — 지도가 ${d}° 돌아가 있어요. 누르면 정북으로 맞춥니다` : '나침반 — 지금 위쪽이 정북입니다');
}

/* ---------------- 지명 라벨과 현장 마커 ---------------- */
const pool = [], marks = [];
let labelTimer = 0;
function scheduleLabels () { if (!labelTimer) labelTimer = requestAnimationFrame(() => { labelTimer = 0; drawLabels(); }); }
function drawLabels () {
  if (!map || !S.mode) return;
  /* 숨기는 동안에는 지명을 문서에서 아예 뺀다 */
  if (locked()) { $('labels').replaceChildren(); pool.length = 0; Q.labels = 0; return; }
  const w = map.getCanvas().clientWidth, h = map.getCanvas().clientHeight, { max, list } = M().labels(map.getZoom(), w < 700), placed = [];
  for (const c of list) {
    if (placed.length >= max) break;
    const p = map.project([c.lng, c.lat]), wide = c.text.length * 11.4 + 12;
    if (p.x < 0 || p.y < 0 || p.x > w || p.y > h) continue;
    const flip = !c.mid && !c.up && p.x > w - wide - 14, x = c.mid || c.up ? p.x : flip ? p.x - wide / 2 : p.x + wide / 2, y = c.up ? p.y - 14 : p.y;
    if (placed.some(q => Math.abs(q.y - y) < 14 && Math.abs(q.x - x) < (q.w + wide) / 2 + 4)) continue;
    let e = pool[placed.length];
    if (!e) { e = pool[placed.length] = el('button'); e.type = 'button'; e.tabIndex = -1; e.addEventListener('click', () => { if (e.dataset.id) select(e.dataset.id); }); $('labels').append(e); }
    e.textContent = c.text; e.dataset.id = c.id || '';
    e.className = 'lb ' + c.cls + (c.on ? ' on' : '');
    e.style.transform = `translate(${p.x.toFixed(1)}px,${y.toFixed(1)}px) translate(${c.mid || c.up ? '-50%' : flip ? '-100%' : '0'},-50%)`;
    e.hidden = false;
    placed.push({ x, y, w: wide });
  }
  for (let i = placed.length; i < pool.length; i++) pool[i].hidden = true;
  Q.labels = placed.length;
}
function drawMarkers () {
  marks.length = 0; $('markers').replaceChildren();
  if (!map || locked()) return;
  M().pois().forEach(p => {
    const b = el('button', 'mk', p.icon); b.type = 'button'; b.title = p.name; b.setAttribute('aria-label', p.name);
    b.setAttribute('aria-pressed', String(p.id === M().st.poi));
    b.addEventListener('click', () => select(M().st.id, { poi: p.id }));
    $('markers').append(b); marks.push([b, [p.lng, p.lat]]);
  });
  placeMarkers();
}
function placeMarkers () { marks.forEach(([b, at]) => { const p = map.project(at); b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; }); }

/* ---------------- 카드 ---------------- */
function renderCard () {
  const st = M().st, full = M().card(), on = S.q && !!st.id, c = on ? veil(full, S.step) : full;
  $('cardName').textContent = c.name;
  $('cardEn').textContent = c.en || '';
  $('cardBadge').textContent = c.badge || ''; $('cardBadge').hidden = !c.badge; $('cardBadge').className = 'badge ' + (c.veiled ? '' : c.badgeKind || '');
  $('cardCountry').textContent = [c.flag, c.country].filter(Boolean).join(' ');
  $('cardNote').textContent = c.veiled ? c.note : [c.short, c.note].filter(Boolean).join(' — ');
  $('cardFacts').replaceChildren(...c.facts.map(f => { const s = el('span', '', f.label + ' '); s.append(el('b', '', f.value)); return s; }));
  $('cardExtra').textContent = c.extra || '';
  $('cardQuestions').replaceChildren(...c.questions.map(t => el('p', '', '탐구 질문 · ' + t)));
  $('cardSrc').textContent = c.sources.length ? '출처 · ' + c.sources.join(' / ') : '';
  $('cardLegend').replaceChildren(...(!S.q && c.legend || []).map(([color, t]) => { const s = el('span'), i = el('i'); i.style.background = color; s.append(i, t); return s; }));
  $('cardPois').replaceChildren(...c.pois.map(p => {
    const b = el('button', 'chip', p.icon + ' ' + p.name); b.type = 'button'; b.setAttribute('aria-pressed', String(p.id === st.poi));
    b.addEventListener('click', () => select(st.id, { poi: p.id })); return b;
  }));
  renderPhoto(c.photo, c.name);
  renderLinks(c);
  const g = $('gmap'); g.hidden = !c.gmap;
  if (c.gmap) {
    const at = c.gmap.lat.toFixed(6) + ',' + c.gmap.lng.toFixed(6);
    g.href = c.gmap.zoom ? `https://www.google.com/maps/@?api=1&map_action=map&center=${at}&zoom=${c.gmap.zoom}` : `https://www.google.com/maps/search/?api=1&query=${at}`;
    g.setAttribute('aria-label', `구글 지도에서 ‘${c.gmap.name}’ 열기 (새 탭)`);
  } else { g.removeAttribute('href'); g.removeAttribute('aria-label'); }
  $('legend').innerHTML = locked() ? '' : M().legendHTML();   /* 모듈이 만든 고정 문구와 숫자만 들어간다 */
  renderReveal(on);
}
function renderPhoto (ph, name) {
  const f = $('cardPhoto'); f.replaceChildren(); f.hidden = !ph;
  if (!ph) return;
  const a = el('a'), i = el('img'), cap = el('figcaption'), title = ph.caption || name + ' 경관';
  a.href = ph.page; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', title + ' 사진 원본(위키미디어 공용) 새 창으로 열기');
  i.src = ph.thumb; i.alt = title + ' 사진'; i.loading = 'lazy'; i.decoding = 'async'; i.width = 120; i.height = 80; i.referrerPolicy = 'no-referrer';
  i.addEventListener('error', () => i.replaceWith(el('span', 'nophoto', '사진을 불러오지 못했어요. 눌러서 원본 보기')));
  a.append(i);
  const lic = ph.licenseUrl ? el('a', '', ph.license) : el('span', '', ph.license);
  if (ph.licenseUrl) { lic.href = ph.licenseUrl; lic.target = '_blank'; lic.rel = 'noopener license'; }
  cap.append(el('b', '', title), el('br'), '사진: ' + ph.artist + ' · ', lic, ' · 위키미디어 공용');
  f.append(a, cap);
}
function renderLinks (c) {
  const box = $('cardLinks'), wb = window.SkyviewWayback;
  box.replaceChildren(...c.links.map(l => { const a = el('a', '', l.text); a.href = l.href; return a; }));
  box.classList.remove('has-wb');
  if (!wb || !map) return;
  wb.sync(c.wayback || null);
  const html = c.wayback ? wb.linkHTML(c.wayback) : '';
  if (html) { box.insertAdjacentHTML('afterbegin', html); wb.bind(box); box.classList.add('has-wb'); }   /* 접힌 카드에서도 버튼을 보이게 */
}
function clearWayback () {
  window.SkyviewWayback?.close();
  ['wbTitle', 'wbNote', 'wbQ'].forEach(id => { if ($(id)) $(id).textContent = ''; });
}

/* ---------------- 이름 숨기기 ---------------- */
function renderReveal (on) {
  document.body.classList.toggle('veiled', locked());
  $('hideBtn').setAttribute('aria-pressed', String(S.q));
  $('hideBtn').textContent = S.q ? '👁 숨기기 끝내기' : '🙈 이름 숨기기';
  $('reveal').hidden = !S.q; $('revealReset').hidden = !on || !S.step;
  if (!S.q) return;
  $('revealState').textContent = !on ? '점이나 지역을 누르거나 ▼ 다음을 누르면 문제가 나와요.' : S.step >= LAST_STEP ? '모두 공개했어요.' : S.step ? STEP_LABEL.slice(1, S.step + 1).join('·') + ' 공개됨' : '이름·국가·설명을 모두 숨겼어요.';
  $('revealNext').hidden = !on || S.step >= LAST_STEP;
  $('revealNext').textContent = `${S.step + 1}/3 ${STEP_LABEL[Math.min(S.step + 1, LAST_STEP)]} 공개`;
}
/* 앞 화면의 비교창·말풍선·검색어를 지운다. 검색어가 남으면 ▲▼가 검색 결과 안에서만 돈다 */
function clearTraces () {
  clearWayback(); document.querySelectorAll('.maplibregl-popup').forEach(p => p.remove());
  $('search').value = M().st.query = ''; M().filter();
}
function applyVeil () {
  if (locked()) {
    clearTraces();
    M().st.poi = '';
    if (!SAFE_BASEMAPS.includes(S.base)) { S.prevBase = S.base; S.base = 'sat'; }
  } else if (S.prevBase && !S.q) { S.base = S.prevBase; S.prevBase = ''; }
  renderAll();
}
function toggleHide () { S.q = !S.q; S.step = 0; setSettings(false); setList(false); applyVeil(); writeUrl(); if (S.q) fold(false); if (M().st.id) fly(false); }
/* 카드가 커져 고른 지점을 덮으면 지도를 다시 맞춘다 */
function keepInView () {
  const m = M(); if (!map || !m.st.id) return;
  const p = map.project(m.spot()), box = $('map').getBoundingClientRect(), card = $('cityCard').getBoundingClientRect();
  if (p.y + box.top > card.top - 8 && p.x + box.left < card.right) fly(false);
}
function reveal () { if (S.step < LAST_STEP) S.step++; if (S.step >= LAST_STEP) renderAll(); else renderCard(); fold(false); keepInView(); ($('revealNext').hidden ? $('revealReset') : $('revealNext')).focus({ preventScroll: true }); }

/* ---------------- 목록·필터 ---------------- */
let shown = 60, kbd = -1;
function renderFilters () {
  $('filters').replaceChildren(...(locked() ? [] : M().filters()).map(f => {
    const pick = v => {
      const go = M().setFilter(f.key, v);
      refresh();
      if (go) select(go.id, { fromFilter: true }); else { drawMarkers(); renderCard(); writeUrl(); }
    };
    if (!f.chips) {
      const s = el('select'); s.setAttribute('aria-label', f.label + ' 고르기');
      f.options.forEach(([v, t]) => s.append(new Option(t, v)));
      s.value = f.value; s.addEventListener('change', () => pick(s.value)); return s;
    }
    const row = el('div', 'chips'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', f.label);
    f.options.forEach(([v, t, color]) => {
      const b = el('button', 'chip'); b.type = 'button'; b.setAttribute('aria-pressed', String(v === f.value));
      if (color) { const i = el('i'); i.style.background = color; b.append(i); }
      b.append(t); b.addEventListener('click', () => pick(v)); row.append(b);
    });
    return row;
  }));
  const n = M().filterCount();
  $('filterBtn').textContent = n ? `필터 ${n}` : '필터';
}
function renderList () {
  const box = $('list'); box.replaceChildren(); kbd = -1;
  if (locked()) return;
  $('count').textContent = M().count();
  $('reset').hidden = !M().filterCount() && !M().st.query.trim();
  let left = shown, total = 0;
  for (const g of M().groups()) {
    total += g.rows.length;
    if (left <= 0) continue;
    const h = el('h3', '', g.title + ' '); h.append(el('small', '', g.sub), el('span', '', String(g.rows.length))); box.append(h);
    g.rows.slice(0, left).forEach(r => {
      const b = el('button', 'row'), i = el('i'), t = el('span', 'rt'), n = el('b', '', r.name); b.type = 'button';
      i.style.background = r.color; if (r.en) n.append(el('em', '', r.en));
      t.append(n, el('small', '', r.sub)); b.append(i, t, el('span', 'badge', r.badge));
      if (r.id === M().st.id && !r.poi) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => select(r.id, { poi: r.poi })); box.append(b);
    });
    left -= g.rows.length;
  }
  if (!total) box.append(el('p', 'empty', '조건에 맞는 곳이 없습니다. 검색어나 필터를 바꿔 보세요.'));
  if (total > shown) { const b = el('button', 'more', `나머지 ${total - shown}곳 더 보기`); b.type = 'button'; b.addEventListener('click', () => { const y = box.scrollTop; shown += 120; renderList(); box.scrollTop = y; }); box.append(b); }
}
function refresh () { M().filter(); shown = 60; renderFilters(); renderList(); if (map) M().update(map); drawLabels(); }
function setList (on) { document.body.classList.toggle('list-open', on); $('listBtn').setAttribute('aria-expanded', String(on)); }
function setFilters (on) { document.body.classList.toggle('filters-open', on); $('filterBtn').setAttribute('aria-expanded', String(on)); }
function setSettings (on) { $('settings').hidden = !on; $('settingsBtn').setAttribute('aria-expanded', String(on)); }
function closeDrops () { setList(false); setSettings(false); if (compact()) setFilters(false); }
function fold (on) { document.body.classList.toggle('folded', on); $('fold').setAttribute('aria-expanded', String(!on)); $('fold').textContent = on ? '자세히' : '접기'; }

/* ---------------- 고르기와 주소 ---------------- */
function select (id, { poi = '', instant = false, push = true, fromFilter = false } = {}) {
  const st = M().st, changed = id !== st.id;
  st.id = id; st.poi = S.q ? '' : poi || '';
  if (changed && S.q) { clearTraces(); S.step = 0; if (!SAFE_BASEMAPS.includes(S.base)) { S.prevBase = S.base; S.base = 'sat'; applyBase(); } }
  setList(false);
  if (document.activeElement === $('search')) $('search').blur();
  if (changed && S.q) renderAll(); else { renderCard(); renderList(); drawMarkers(); if (map) M().update(map); }
  if (changed && !fromFilter && compact()) fold(!S.q);
  fly(instant);
  writeUrl(push);
}
function step (d) {
  const ids = M().order(); if (!ids.length) return;
  const i = ids.indexOf(M().st.id);
  select(ids[i < 0 ? (d > 0 ? 0 : ids.length - 1) : (i + d + ids.length) % ids.length]);
}
function urlState () {
  const m = M(), id = m.st.id, base = { mode: S.mode, base: S.base, view: S.view };
  if (S.q) return { ...base, q: id ? placeCode(S.mode, id) : S.mode[0] };
  const wb = window.SkyviewWayback?.state();
  return { ...base, id, poi: m.st.poi, wb: wb ? wb.mix : null, ...m.urlState() };
}
function writeUrl (push = false) {
  const to = addressBar(location.pathname, location.search, urlState());
  if (to !== location.pathname + location.search + location.hash) history[push ? 'pushState' : 'replaceState'](null, '', to);
  lastHref = location.href;
}
async function share () {
  const url = shareUrl(location.origin, location.pathname, urlState());
  try { await navigator.clipboard.writeText(url); toast(S.q ? '🔗 이름을 숨긴 문제 링크를 복사했어요.' : '🔗 지금 화면의 링크를 복사했어요.'); }
  catch { window.prompt('아래 링크를 복사해 학생에게 보내 주세요.', url); }
}

/* ---------------- 모드 전환 ---------------- */
function renderAll () {
  document.body.dataset.mode = S.mode;
  $('tabWorld').setAttribute('aria-pressed', String(S.mode === 'world')); $('tabKorea').setAttribute('aria-pressed', String(S.mode === 'korea'));
  $('homeBtn').textContent = M().homeLabel; $('search').placeholder = M().searchHint; if (!locked()) $('search').value = M().st.query;
  document.querySelectorAll('#baseGrid button, #baseSelect option').forEach(b => { b.disabled = locked() && !SAFE_BASEMAPS.includes(b.dataset.base || b.value); });
  setView(S.view); applyBase(); koreaSettings(); renderFilters(); renderList(); renderCard(); drawMarkers();
  if (map) M().update(map);
  drawLabels();
}
function leave () {
  if (!S.mode) return;
  clearWayback();
  if (map) { const c = map.getCenter(); M().st.cam = { center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() }; M().unmount(map); document.querySelectorAll('.maplibregl-popup').forEach(p => p.remove()); }
}
function open (mode, { req = null, push = false } = {}) {
  const m = mods[mode], kind = mode === 'world' ? '세계' : '한국';
  loading = mode; notice(kind + ' 지도를 준비하고 있어요…');
  return enter(() => Promise.all([mapReady, m.load(), loader.script(assetUrl('wayback'))]), () => {
    const moved = S.mode !== mode; loading = '';
    if (moved) { leave(); S.mode = Q.mode = mode; if (map) { map.setMinZoom(0); m.mount(map); } }
    let open14 = null;
    hideNotice();
    if (req) open14 = applyRequest(m, req); else if (S.q) S.step = 0;
    if (locked() && !SAFE_BASEMAPS.includes(S.base)) { S.prevBase = S.base; S.base = 'sat'; }
    if (S.q) m.st.poi = m.st.query = '';
    m.filter(); shown = 60;
    if (map) window.SkyviewWayback.mount({ map, page: mode, setBasemap: id => setBase(id), flyTo: s => map.flyTo({ center: [s.lng, s.lat], zoom: s.zoom, pitch: 0, bearing: 0, duration: 900 }), onChange: () => writeUrl() });
    fold(compact() && !S.q);
    renderAll();
    if (map) {
      if (!req && m.st.cam) { map.jumpTo(m.st.cam); drawLabels(); } else fly(true);
      if (moved) map.setMinZoom(m.minZoom);
    } else document.body.classList.add('no-map');
    writeUrl(push);
    if (open14 !== null && map && !S.q) { window.SkyviewWayback.open(m.st.id, open14); }
    if (mapFail) notice(mapFail === 'lib' ? '지도 엔진을 불러오지 못했어요. 목록·검색·설명은 쓸 수 있습니다.' : '이 기기에서는 지도를 그릴 수 없어요(WebGL). 목록·검색·설명은 쓸 수 있습니다.', () => location.reload());
    if (mode === 'korea' && map && !map.getSource('sgg') && $('notice').hidden) notice(BOUNDS_MSG);
    Q.ready = true;
    m.loadExtras().then(() => { if (S.mode === mode) renderCard(); }, () => { /* 사진 목록이 없어도 지도는 쓴다 */ });
  }, e => { loading = ''; Q.errors.push(String(e?.message || e)); notice(kind + ' 자료를 받지 못했어요. 인터넷 연결을 확인해 주세요.', () => open(mode, { req, push })); });
}
/* 주소에 담긴 상태를 옮긴다. 위성 비교를 열어야 하면 밀대값을 돌려준다 */
function applyRequest (m, req) {
  S.q = !!req.q; S.step = 0; S.prevBase = ''; S.base = req.base || 'sat'; S.view = req.view || '2d';
  if (S.q) {
    m.st.id = req.q.length > 1 ? idFromCode(req.q, S.mode, m.ids()) : ''; m.st.poi = '';
    if (req.badQ) notice('문제 링크가 잘렸거나 잘못됐어요. 링크를 다시 받아 열거나 ▼ 다음을 눌러 주세요.');
    else if (req.q.length > 1 && !m.st.id) notice('문제 링크의 지역을 찾지 못했어요.');
    return null;
  }
  const r = m.resolve(req); m.applyReq(req); m.st.id = r.id; m.st.poi = r.poi;
  if (r.status === 'not-found') notice('주소의 지역을 찾지 못해 전체 지도를 열었어요.');
  if (r.status === 'ambiguous') pickOne(r.candidates);
  return r.id ? req.wb : null;
}
function applyLocation () {
  if (location.href === lastHref) return;
  lastHref = location.href;
  const req = route(location.hash, location.search);
  return open(req.mode, { req });
}

/* ---------------- 알림 ---------------- */
function notice (text, retry) {
  const n = $('notice'); n.replaceChildren(el('span', '', text)); n.hidden = false;
  const add = (t, f) => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', f); n.append(b); };
  if (retry) add('다시 시도', () => { hideNotice(); retry(); });
  if (!text.endsWith('…')) add('닫기', hideNotice);
}
function hideNotice () { $('notice').hidden = true; }
function doneNotice (text) { if ($('notice').firstChild?.textContent === text) hideNotice(); }
function pickOne (list) {
  notice('이름이 같은 곳이 여러 곳이에요. 골라 주세요.');
  list.forEach(c => { const b = el('button', '', (c.sido ? c.sido + ' ' : '') + c.name); b.type = 'button'; b.addEventListener('click', () => { hideNotice(); select(c.code); }); $('notice').insertBefore(b, $('notice').lastChild); });
}
let toastT = 0;
function toast (t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 3600); }

/* ---------------- 설정·단추 ---------------- */
function koreaSettings () {
  const st = mods.korea.st;
  $('fillToggle').setAttribute('aria-pressed', String(st.fill)); $('labelToggle').setAttribute('aria-pressed', String(st.labels));
  document.querySelectorAll('#statSeg button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.stat === st.stat)); b.disabled = locked(); });
  document.querySelectorAll('#selSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sel === st.selFill)));
}
function koreaChange (key, value) { mods.korea.st[key] = value; koreaSettings(); renderList(); renderCard(); if (map) M().update(map); drawLabels(); writeUrl(); }
const on = (id, f, type = 'click') => $(id).addEventListener(type, f);
const seg = (id, f) => on(id, e => { const b = e.target.closest('button'); if (b && !b.disabled) f(b.dataset); });

BASEMAPS.forEach(b => { const x = el('button', '', b.icon + ' ' + b.label); x.type = 'button'; x.dataset.base = b.id; $('baseGrid').append(x); $('baseSelect').append(new Option(b.icon + ' ' + b.label, b.id)); });
seg('baseGrid', d => setBase(d.base)); on('baseSelect', e => setBase(e.target.value), 'change');
seg('viewSeg', d => { setView(d.view); fly(false); writeUrl(); });
seg('exSeg', d => { S.ex = Number(d.ex); document.querySelectorAll('#exSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ex === d.ex))); setTerrain(); });
seg('statSeg', d => koreaChange('stat', d.stat)); seg('selSeg', d => koreaChange('selFill', d.sel));
on('fillToggle', () => koreaChange('fill', !mods.korea.st.fill)); on('labelToggle', () => koreaChange('labels', !mods.korea.st.labels));
on('rotate', () => setRotate(!S.rotate));
const tab = mode => {
  if (S.mode !== mode) open(mode, { push: true });
  else if (loading && loading !== mode) enter(() => null, () => { loading = ''; hideNotice(); writeUrl(); });   /* 받던 지도를 그만두고 여기 남는다 */
};
on('tabWorld', () => tab('world')); on('tabKorea', () => tab('korea'));
on('homeBtn', () => select('')); on('hideBtn', toggleHide); on('revealNext', reveal);
on('revealReset', () => { S.step = 0; applyVeil(); writeUrl(); $('revealNext').focus({ preventScroll: true }); });
on('prevBtn', () => step(-1)); on('nextBtn', () => step(1)); on('shareBtn', share);
on('listBtn', () => setList(!document.body.classList.contains('list-open'))); on('listClose', () => { setList(false); $('listBtn').focus({ preventScroll: true }); });
on('filterBtn', () => setFilters(!document.body.classList.contains('filters-open')));
on('settingsBtn', () => setSettings($('settings').hidden)); on('fold', () => fold(!document.body.classList.contains('folded')));
on('zoomIn', () => map?.zoomIn()); on('zoomOut', () => map?.zoomOut()); on('north', () => { setRotate(false); map?.easeTo({ bearing: 0, duration: reduced() ? 0 : 600 }); });
on('helpBtn', () => $('help').showModal()); on('helpClose', () => $('help').close());
on('help', e => { if (e.target === $('help')) $('help').close(); });
on('reset', () => { M().resetFilters(); $('search').value = ''; refresh(); drawMarkers(); renderCard(); writeUrl(); });

on('search', () => { if (compact()) setList(true); }, 'focus');
on('search', e => { M().st.query = e.target.value; M().filter(); shown = 60; renderList(); if (map) M().update(map); drawLabels(); if (compact()) setList(true); }, 'input');
on('search', e => {
  if (e.isComposing) return;
  const rows = [...document.querySelectorAll('#list .row')];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!rows.length) return;
    rows[kbd]?.classList.remove('kbd'); kbd = (kbd + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
    rows[kbd].classList.add('kbd'); rows[kbd].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') { e.preventDefault(); const q = e.target.value.trim();
    /* 이름·별칭·접미사를 뗀 어간·영문명이 똑같은 곳을 먼저 고른다(방향키로 고른 줄이 있으면 그 줄) */
    if (kbd < 0) { const hit = M().exact(q); if (hit) { select(hit.id, { poi: hit.poi }); return; } }
    const same = r => r.querySelector('b').firstChild.data === q;   /* 이름이 똑같은 곳 먼저 */
    (rows[kbd] || rows.find(same) || rows[0])?.click(); }
}, 'keydown');
document.addEventListener('keydown', e => {
  if ($('help').open) return;
  if (e.key === 'Escape') closeDrops();
  if (e.key === '/' && !locked() && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); $('search').focus(); $('search').select(); }
});
addEventListener('hashchange', applyLocation); addEventListener('popstate', applyLocation);

/* 카드 높이에 맞춰 지도 단추를 올린다 */
const fit = () => { const r = document.documentElement.style; r.setProperty('--card-h', Math.round($('cityCard').getBoundingClientRect().height) + 'px'); r.setProperty('--head-h', Math.round($('head').getBoundingClientRect().height) + 'px'); };
new ResizeObserver(fit).observe($('cityCard')); new ResizeObserver(fit).observe($('head')); fit();

applyLocation();
