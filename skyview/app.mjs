/* 「하늘에서 읽는 지리」 통합 화면 — 지도 하나로 세계·한국을 오간다 */
import { route, buildHash, addressBar, shareUrl } from './core/url.mjs';
import { createLoader, createModeGate } from './core/loader.mjs';
import { BASEMAPS, BASEMAP_LAYERS, CREDIT_TEXT, DEM_CREDIT, MAP_STYLE, TOPO_FALLBACK, maxZoomFor } from './core/basemap.mjs';
import { veil, placeCode, idFromCode, SAFE_BASEMAPS, LAST_STEP, STEP_LABEL } from './core/question.mjs';
import { assetUrl } from './core/assets.mjs';
import { createWorld, globeZoom, limbGap, spreadBadges } from './modes/world.mjs';
import { createKorea } from './modes/korea.mjs';
import { PRESETS, presetById } from './features/presets.mjs';
import { createLeague } from './features/league.mjs';
import { createMeasureTool } from './features/measure-tool.mjs';
import { listChangeSpots, renderCompareList } from './features/compare-spots.mjs';
import { createCapture } from './features/capture.mjs';
import { renderPinCard } from './features/pin.mjs';

const $ = id => document.getElementById(id);
const compact = () => matchMedia('(max-width:900px), (max-width:1400px) and (pointer:coarse)').matches;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function el (tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

const S = { mode: '', q: false, step: 0, base: 'sat', view: '2d', wb: null, ex: 2, rotate: false, prevBase: '', globe: false, graticule: true,
  pin: null, pinMode: false, preset: null, presetPrev: null, presenting: false };
/* 평면(원래 하늘)과 지구본의 하늘·우주 색. 지구본의 atmosphere-blend 가 지평선 대기 광채를 만든다 */
const SKY_FLAT = { 'sky-color': '#6ea8dd', 'sky-horizon-blend': 0.5, 'horizon-color': '#e6f1fa', 'horizon-fog-blend': 0.45, 'fog-color': '#dcebf7', 'fog-ground-blend': 0.05, 'atmosphere-blend': 0.8 };
const SKY_GLOBE = { 'sky-color': '#030712', 'sky-horizon-blend': 0.05, 'horizon-color': '#1b4a86', 'horizon-fog-blend': 0.04, 'fog-color': '#030712', 'fog-ground-blend': 0.01, 'atmosphere-blend': 0.9 };
const SPACE_BG = '#030712', CLUSTER_MAX_ZOOM = 3.4;
let skyMode = '';
const Q = window.__skyview = { ready: false, mode: '', errors: [], stage: {} };
const loader = createLoader({ onStatus: (k, s) => { Q.stage[k.split('/').pop().split('?')[0]] = s; } });
const enter = createModeGate();
let map = null, mapFail = '', lastHref = '', loading = '', league = null;
const BOUNDS_MSG = '행정구역 경계를 받고 있어요. 목록은 먼저 쓸 수 있습니다.', TILE_MSG = '배경지도를 다 받지 못했어요. 인터넷 연결을 확인해 주세요.';

/* 이름 숨기기(퀴즈)는 '숨기기 끝내기' 전까지 진행 중이다. 3/3 이름을 공개해도 목록·검색·지명·배경지도 잠금은 그대로 둔다 */
const locked = () => S.q;
const env = { loader, veiled: locked, fail: (text, retry) => notice(text, retry),
  /* 경계를 처음 받았을 때만 범위에 맞춰 이동한다. 철도 노선이 늦게 와도 보던 화면을 되돌리지 않는다 */
  ready (what) { if (what === 'bounds') { doneNotice(BOUNDS_MSG); if (map && M().st.id && !M().st.poi) fly(false); } drawLabels(); } };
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
  try { map.setSky(SKY_FLAT); } catch { /* 하늘 표현은 없어도 된다 */ }
  skyMode = 'flat';
  ensureGraticule();
  map.on('move', () => { placeMarkers(); scheduleLabels(); placePinMarker(); placeClusters(); hideEdgeDots(); syncTerrain(false); });
  map.on('resize', () => { scheduleLabels(); syncClusters(); });
  /* 배지를 지도 조작 층 안에 두어, 배지 위에서 시작한 끌기·두 손가락 확대·휠도 지도가 그대로 받게 한다 */
  map.getCanvasContainer().append(clusterBox);
  map.on('rotate', compass);
  map.on('dragstart', () => setRotate(false));
  map.on('moveend', () => { drawGrid(); drawLabels(); syncClusters(); syncTerrain(true); });
  map.on('click', e => {
    if (pickingCoords && !locked()) {
      clearCoords();
      const { lat, lng } = e.lngLat.wrap();
      const label = (n, pos, neg) => (Math.abs(n) < 0.00005 ? '' : n > 0 ? pos : neg) + Math.abs(n).toFixed(4) + '°';
      coordPopup = new window.maplibregl.Popup({ offset: 8 }).setLngLat(e.lngLat)
        .setText('위도 ' + label(lat, '북위 ', '남위 ') + ' · 경도 ' + label(lng, '동경 ', '서경 ')).addTo(map);
      return;
    }
    if (measure.isActive()) { measure.click(e.lngLat); return; }
    if (S.pinMode) { placePinAt(e.lngLat); return; }
    closeCompareGuide(); closeDrops();
    const h = M().hit(map, e.point);
    if (!h) return;
    if (h.popup) new window.maplibregl.Popup({ offset: 8 }).setLngLat(e.lngLat).setText(h.popup).addTo(map);
    else select(h.id, { poi: h.poi });
  });
  map.on('mousemove', e => {
    if (map.isMoving()) return;
    map.getCanvas().style.cursor = pickingCoords || measure.isActive() || S.pinMode ? 'crosshair' : M()?.hit(map, e.point) ? 'pointer' : '';
  });
  measure.ensureLayers();
})();

let pickingCoords = false, coordPopup;
function clearCoords () {
  pickingCoords = false;
  coordPopup?.remove();
  coordPopup = null;
}
function drawGrid () {
  if (!map) return;
  const lat = $('latGrid').checked, lng = $('lngGrid').checked;
  const id = 'coordinate-grid';
  if (!lat && !lng) {
    if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(id)) map.removeSource(id);
    return;
  }
  const b = map.getBounds(), lines = [];
  const step = Math.min(30, Math.max(0.0001, 10 ** Math.floor(Math.log10(180 / 2 ** map.getZoom()))));
  function add (lo, hi, segment) {
    for (let i = Math.ceil(lo / step); i <= Math.floor(hi / step) && lines.length < 300; i++) lines.push(segment(i * step));
  }
  if (lat) add(Math.max(-85, b.getSouth()), Math.min(85, b.getNorth()), y => [[-180, y], [180, y]]);
  if (lng) add(Math.max(-180, b.getWest()), Math.min(180, b.getEast()), x => [[x, -85], [x, 85]]);
  const data = { type: 'MultiLineString', coordinates: lines };
  if (map.getSource(id)) return map.getSource(id).setData(data);
  map.addSource(id, { type: 'geojson', data });
  map.addLayer({ id, type: 'line', source: id, paint: { 'line-color': '#ffcf4a', 'line-width': 1.5, 'line-dasharray': [4, 3] } });
}

/* ---------------- 지구본: 위선·경선 격자, 투영, 우주 배경 ---------------- */
/* 15° 간격 위선·경선. 30°마다 조금 더 진하게 그려 지구본에서 위도·경도 읽기 쉽게 한다 */
const GRATICULE_DATA = (() => {
  const features = [];
  for (let lng = -180; lng <= 180; lng += 15) {
    features.push({ type: 'Feature', properties: { major: lng % 30 === 0 }, geometry: { type: 'LineString', coordinates: lng === -180 || lng === 180 ? [[lng, -90], [lng, 90]] : [[lng, -85], [lng, 85]] } });
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    features.push({ type: 'Feature', properties: { major: lat % 30 === 0 }, geometry: { type: 'LineString', coordinates: [[-180, lat], [180, lat]] } });
  }
  return { type: 'FeatureCollection', features };
})();
function ensureGraticule () {
  if (!map || map.getSource('graticule')) return;
  try {
    map.addSource('graticule', { type: 'geojson', data: GRATICULE_DATA });
    map.addLayer({ id: 'graticule', type: 'line', source: 'graticule', layout: { visibility: 'none', 'line-cap': 'round' },
      paint: { 'line-color': '#eaf6ff', 'line-width': ['case', ['get', 'major'], 1.4, 0.9], 'line-opacity': ['case', ['get', 'major'], 0.5, 0.24] } });
  } catch { /* 지도가 없는 기기 */ }
}
function syncGraticule () {
  if (!map || !map.getLayer('graticule')) return;
  const bm = BASEMAPS.find(b => b.id === S.base) || BASEMAPS[0], light = bm.id === 'osm' || bm.id === 'topo' || bm.id === 'terrain';
  try {
    map.setLayoutProperty('graticule', 'visibility', S.globe && S.graticule ? 'visible' : 'none');
    map.setPaintProperty('graticule', 'line-color', light ? '#1d4d63' : '#eaf6ff');
    map.setPaintProperty('graticule', 'line-opacity', ['case', ['get', 'major'], light ? 0.6 : 0.52, light ? 0.32 : 0.24]);
  } catch { /* 무시 */ }
}
function applyGlobe () {
  const on = !!S.globe;
  document.body.classList.toggle('globe-on', on);
  if ($('globeBtn')) {
    $('globeBtn').setAttribute('aria-pressed', String(on));
    $('globeBtn').setAttribute('aria-label', on ? '지구본(🌐) 보기 — 지금 지구본. 누르면 평면 지도로 돌아갑니다' : '지구본(🌐) 보기 — 지금 평면 지도. 누르면 지구본으로 바꿉니다');
  }
  if ($('graticuleBtn')) $('graticuleBtn').setAttribute('aria-pressed', String(!!S.graticule));
  if (!map) return;
  /* 이미 그 투영·하늘일 때는 다시 건드리지 않는다(평면 기본 화면은 예전과 똑같이 동작) */
  const want = on ? 'globe' : 'mercator';
  let cur = '';
  try { cur = map.getProjection?.().type || ''; } catch { /* 무시 */ }
  if (cur !== want) { try { map.setProjection({ type: want }); } catch (e) { Q.errors.push('projection: ' + String(e?.message || e)); } }
  if (skyMode !== (on ? 'globe' : 'flat')) {
    try { map.setSky(on ? SKY_GLOBE : SKY_FLAT); } catch { /* 하늘 표현은 없어도 된다 */ }
    skyMode = on ? 'globe' : 'flat';
  }
  applyBase();
  drawLabels(); placeMarkers(); placePinMarker(); hideEdgeDots();
}
/* 들어갈 때 지구본 지름은 지도 짧은 변의 64~72%. 위쪽 조작부와 아래 카드 사이가 넉넉하면 크게, 좁으면 작게 잡는다 */
function globeFit (lat) {
  const { clientWidth: w, clientHeight: h } = $('map'), a = clearArea(), side = Math.min(w, h);
  const room = 2 * Math.min(h / 2 - a.top, h / 2 - a.bottom);
  return globeZoom({ diameter: Math.max(side * 0.64, Math.min(side * 0.72, room)), height: h, lat });
}
/* 지구본에 들어가기 전 평면 화면(중심·축척·기울기·방향)과 그때 고른 곳 */
let flatView = null;
const picked = () => [S.mode, M().st.id, M().st.poi].join('|');
function enterGlobe () {
  if (!map || !S.mode) return;
  let c = map.getCenter(), z = map.getZoom(), pitch = map.getPitch(), bearing = map.getBearing();
  if (flying) ({ center: c, zoom: z, pitch, bearing } = target());   /* 날아가는 중이면 도착할 화면을 기억한다 */
  /* 지도 한가운데가 아니라 조작부와 카드 사이에서 실제로 보던 곳을 지구본 가운데로 삼는다 */
  const a = clearArea(), at = flying ? c : map.unproject([(a.left + $('map').clientWidth - a.right) / 2, (a.top + $('map').clientHeight - a.bottom) / 2]);
  flatView = { of: picked(), cam: { center: c, zoom: z, pitch, bearing } };
  /* 처음 화면(세계 전체)을 옮기지 않고 들어가면 주소·'전체' 단추로 열 때와 같은 지구본을 보여 준다 */
  if (S.mode === 'world' && !M().st.id && wholeAt === seenAt()) return 'all';
  return window.maplibregl.LngLat.convert(at);
}
/* 평면으로 돌아올 때: 지구본에서 돌려 보기만 했으면 보던 중심·축척을 되살리고,
   배지·확대로 어느 곳에 들어가 있었으면 그 화면에 그대로 머문다 */
function leaveGlobe (z) {
  const saved = flatView; flatView = null;
  if (!map || !S.mode) return;
  if (z < CLUSTER_MAX_ZOOM) { stopRotate(); map.jumpTo(saved && saved.of === picked() ? saved.cam : target()); afterMove(); }
  map.setMinZoom(M().minZoom); syncTerrain(true);
}
/* 지구본으로 바꾸고 끄는 단추. 측정·위성 비교 중에는 평면만 허용한다 */
function setGlobe (on, { msg = '', quiet = false } = {}) {
  on = !!on;
  if (on && measure.isActive()) { on = false; if (!quiet) toast('📏 측정 중에는 평면 지도만 쓸 수 있어요.'); }
  if (on && window.SkyviewWayback?.isOpen()) { on = false; if (!quiet) toast('🛰️ 2014년 위성 비교 중에는 평면 지도만 쓸 수 있어요.'); }
  const changed = S.globe !== on, at = changed && on ? enterGlobe() : null, z = map ? map.getZoom() : 0;
  S.globe = on;
  applyGlobe();
  if (at) { stopRotate(); map.setMinZoom(0); map.jumpTo(at === 'all' ? target() : { center: at, zoom: globeFit(at.lat), pitch: 0, bearing: 0 }); afterMove(); }
  else if (changed) leaveGlobe(z);
  syncClusters();
  if (changed) { writeUrl(); if (msg) toast(msg); }
  return changed;
}
/* 평면이 필요한 도구(측정·2014년 위성 비교·두 도시 탐구)로 갈 때 지구본이면 자동으로 되돌린다 */
function revertFlat (reason) {
  if (!S.globe) return false;
  const z = map ? map.getZoom() : 0;
  S.globe = false;
  applyGlobe();
  leaveGlobe(z);
  syncClusters();
  writeUrl();
  toast(reason === 'measure' ? '📏 측정할 때는 좌표 오차를 막기 위해 평면 지도로 바꿨어요.'
    : reason === 'wayback' ? '🛰️ 2014년 위성 비교에서는 평면 지도로 바꿨어요.' : '🗺️ 두 도시 탐구에서는 평면 지도로 바꿨어요.');
  return true;
}

/* 휴대폰 가로 화면: 조작부와 카드가 모두 왼쪽에 붙는다 */
const sideCard = () => innerHeight <= 520 && compact();
/* 조작부와 카드 사이에서 지도가 실제로 보이는 자리(지도 가장자리에서 잰 여백) */
function clearArea () {
  const box = $('map').getBoundingClientRect(), card = $('cityCard').getBoundingClientRect();
  /* 위쪽을 덮는 것은 단추 줄만이 아니다. 단원 단추·리그 바까지 든 topDock 아래를 기준으로 맞춘다 */
  const topUi = Math.max($('topDock').getBoundingClientRect().bottom, $('topbar').getBoundingClientRect().bottom);
  const side = sideCard();
  return { top: side ? 20 : topUi - box.top + 24, bottom: side || document.body.classList.contains('wb-on') ? 20 : box.bottom - card.top + 30,
    left: side ? card.right + 14 : 24, right: 78 };
}
function padding () {
  const box = $('map').getBoundingClientRect(), area = clearArea();
  let { top, bottom } = area;
  const spare = box.height - top - bottom;
  if (spare < 90) { const k = Math.max(0, (box.height - 90) / (top + bottom)); top *= k; bottom *= k; }
  return { ...area, top, bottom };
}
/* at이 보이는 자리의 한가운데에 오는 지도 중심. 여백은 화면 길이라서 실제로 쓸 축척·방향·기울기로 땅의 거리로 바꿔야 한다 */
function centerFor (at, { zoom, bearing, pitch }) {
  const { MercatorCoordinate } = window.maplibregl, area = clearArea(), eye = $('map').clientHeight * 1.5;   /* 눈높이: 기본 시야각 36.87°에서 화면 높이의 1.5배 */
  const tilt = (pitch || 0) * Math.PI / 180, turn = (bearing || 0) * Math.PI / 180, sy = (area.top - area.bottom) / 2;
  const y = sy * eye / (eye * Math.cos(tilt) + sy * Math.sin(tilt)), x = (area.left - area.right) / 2 * (eye - y * Math.sin(tilt)) / eye;
  const m = MercatorCoordinate.fromLngLat(at), world = 512 * 2 ** zoom;
  return new MercatorCoordinate(m.x - (x * Math.cos(turn) - y * Math.sin(turn)) / world, m.y - (x * Math.sin(turn) + y * Math.cos(turn)) / world).toLngLat();
}
function target () {
  const c = M().camera(S.view);
  const out = { center: c.center, zoom: c.zoom, pitch: c.pitch, bearing: c.bearing };
  if (c.keepZoomAbove && map.getZoom() > c.keepZoomAbove) out.zoom = map.getZoom();
  if (!c.center) {
    let cam = null, b;
    if (c.points) {
      b = new window.maplibregl.LngLatBounds();
      c.points.forEach(p => b.extend(p));
      try { cam = map.cameraForBounds(b, { padding: padding(), maxZoom: c.maxZoom }); } catch { /* 아래 기본값 */ }
    }
    if (cam && Number.isFinite(cam.zoom)) {
      out.zoom = Math.max(c.minZoom ?? 0, cam.zoom - (c.ease || 0));
      /* 세계 도시를 문제로 낼 때는 흩어진 현장 지점이 아니라 도시를 가운데에 둔다 */
      const quiz = S.q && S.mode === 'world' && M().st.id, { MercatorCoordinate } = window.maplibregl;
      const sw = MercatorCoordinate.fromLngLat(b.getSouthWest()), ne = MercatorCoordinate.fromLngLat(b.getNorthEast());
      out.center = centerFor(quiz ? M().spot() : new MercatorCoordinate((sw.x + ne.x) / 2, (sw.y + ne.y) / 2).toLngLat(), out);
    }
    else Object.assign(out, c.fallback || M().home);
    /* 지구본에서 고른 곳 없이 전체를 볼 때는 화면 크기에 맞는 지구본으로. 필터로 좁혔으면 그 도시들 쪽을 가운데에 둔다 */
    if (S.globe && S.mode === 'world' && !M().st.id) {
      const all = M().order().length === M().ids().length, at = all || !b ? M().home.center : b.getCenter();
      out.center = window.maplibregl.LngLat.convert(at);
      out.zoom = Math.max(all ? 0 : out.zoom, globeFit(out.center.lat));
    }
  }
  return out;
}
let flying = false, wholeAt = '';   /* wholeAt: 전체 보기로 맞춘 직후의 화면. 그 뒤 옮겼는지 견주는 데 쓴다 */
const seenAt = () => { const c = map.getCenter(); return [c.lng, c.lat, map.getZoom()].map(v => v.toFixed(2)).join(); };
function fly (instant) {
  if (!map) return;
  const t = target();
  stopRotate();
  if (instant || reduced()) { map.jumpTo(t); landed(); return; }
  flying = true;
  map.flyTo({ ...t, duration: 900, curve: 1.32 });
  map.once('moveend', () => { flying = false; landed(); });
}
function landed () { wholeAt = M().st.id ? '' : seenAt(); afterMove(); }
function afterMove () { drawLabels(); placeMarkers(); terrainCheck(); syncClusters(); if (S.rotate) startRotate(); }

/* 고도 자료가 깨진 곳에서는 입체 지형을 끈다(기존 세계 지도와 같음) */
function setTerrain () {
  if (!map) return;
  const want = S.view === '3d' && M().terrain;
  terrainOff = want && globeFar();
  map.setTerrain(want && !terrainOff ? { source: 'terrainSource', exaggeration: S.ex } : null);
}
/* 지구본을 멀리서 볼 때는 입체 지형이 보이지 않으므로 끄고, 가까이 가거나 평면으로 오면 다시 켠다 */
let terrainOff = false;
const globeFar = () => S.globe && map.getZoom() < 6;
function syncTerrain (ended) {
  if (!map || !S.mode || S.view !== '3d' || !M().terrain) return;
  if (globeFar() ? !terrainOff : terrainOff && ended) setTerrain();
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
  map.setPaintProperty('bg', 'background-color', S.globe ? SPACE_BG : bm.bg);
  map.setMaxZoom(maxZoomFor(bm, S.mode));
  syncGraticule();
  if (bm.id === 'topo') probeTopo();
}
/* 배경지도 타일이 잇달아 실패하고 그 뒤로 하나도 오지 않으면 알린다(-1: 이미 알림) */
let tileFails = 0, tileT = 0;
const baseLayers = () => BASEMAPS.find(b => b.id === S.base).layers;
function tileReset () { clearTimeout(tileT); tileFails = tileT = 0; doneNotice(TILE_MSG); }
function tileOk (id) { if (baseLayers().includes(id) && (tileFails || tileT)) tileReset(); }
function tileError (id) {
  if (!baseLayers().includes(id)) return;
  /* OpenTopoMap 이 잇달아 막히면 고정 타일 1장 확인과 상관없이 Esri 지형도로 바꾼다 */
  if (S.base === 'topo' && topo === 'otm') {
    if (++tileFails >= 3) {
      tileFails = 0; topo = 'esri';
      try { map.getSource('topo').setTiles([TOPO_FALLBACK]); } catch { /* 무시 */ }
      credit(); toast('OpenTopoMap 지형도를 받지 못해 Esri 지형도로 바꿨어요.');
    }
    return;
  }
  if (++tileFails >= 3 && !tileT) tileT = setTimeout(tileWarn, 2500);
}
function tileWarn () {
  if (!$('notice').hidden) { tileT = setTimeout(tileWarn, 2500); return; }
  tileT = -1;
  notice(TILE_MSG, () => { tileReset(); baseLayers().forEach(l => { const s = map.getSource(l); s.setTiles(s.tiles); }); },
    () => { tileFails = 0; tileT = 0; });   /* 닫아도 다음 실패 때 다시 알리도록 잠금을 풀어 둔다 */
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
  /* 지구본에서 멀리 볼 때는 개수 배지가 도시 이름을 대신한다 */
  if (S.globe && S.mode === 'world' && map.getZoom() < CLUSTER_MAX_ZOOM) { $('labels').replaceChildren(); pool.length = 0; Q.labels = 0; return; }
  const w = map.getCanvas().clientWidth, h = map.getCanvas().clientHeight, { max, list } = M().labels(map.getZoom(), w < 700), placed = [], limb = globeLimb();
  for (const c of list) {
    if (placed.length >= max) break;
    if (!inGlobe(limb, c.lng, c.lat, 16)) continue;   /* 지구본 뒤편과 테두리에 걸치는 지명은 띄우지 않는다 */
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
function placeMarkers () { const limb = globeLimb(); marks.forEach(([b, at]) => { if (!inGlobe(limb, at[0], at[1], 16)) { b.style.display = 'none'; return; } b.style.display = ''; const p = map.project(at); b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; }); }
/* 지금 보이는 지구본의 지평선. 화면마다 한 번만 구해 여러 점에 쓴다. 평면 지도에서는 null */
function globeLimb () {
  if (!map || !S.globe) return null;
  try {
    /* 지도 엔진이 뒤편을 잘라 내는 평면: 앞 세 값은 눈이 있는 방향, 넷째 값은 지평선까지 각의 코사인(음수) */
    const [x, y, z, w] = map.transform.getProjectionDataForCustomLayer(true).clippingPlane, eye = map.transform.cameraToCenterDistance;
    if (!(-w > 0 && -w < 1)) return null;   /* 아주 가까이 확대하면 엔진이 평면으로 바꿔 그린다 */
    return { x, y, z, cosH: -w, eye, r: limbGap(1, -w, eye) };
  } catch { return null; }
}
/* 지구본 앞면에 있고 테두리에서 margin(px) 이상 안쪽인지. 평면 지도에서는 항상 true */
function inGlobe (limb, lng, lat, margin) {
  if (!limb) return true;
  const a = lng * Math.PI / 180, b = lat * Math.PI / 180;
  return limbGap(limb.x * Math.sin(a) * Math.cos(b) + limb.y * Math.sin(b) + limb.z * Math.cos(a) * Math.cos(b), limb.cosH, limb.eye) >= margin;
}
const DOT_MARGIN = 8;   /* 도시 점의 반지름과 테두리 선을 합친 크기 */
function hideEdgeDots () {
  if (!map || !S.mode || !M().horizon) return;
  const limb = globeLimb();
  M().horizon(map, limb && ((lng, lat) => inGlobe(limb, lng, lat, DOT_MARGIN)));
}

/* ---------------- 세계 지도: 멀리서 보이는 지역·나라 개수 배지 ---------------- */
const clusterBox = $('clusters');
let clusterList = [], clusterBtns = [], clusterSig = '';
function clearClusters () { if (clusterBox.firstChild || clusterList.length) { clusterBox.replaceChildren(); clusterList = []; clusterBtns = []; clusterSig = ''; clusterBox.style.visibility = ''; } }
/* 지구본 뒤편·테두리와 화면 밖 점은 빼고 화면 좌표를 돌려준다 */
function clusterPoint (lng, lat, pad = 70, limb = globeLimb()) {
  if (!map || !inGlobe(limb, lng, lat, 2)) return null;   /* 배지는 묶음의 대표 자리라 작은 지구본에서도 남도록 여백을 적게 둔다 */
  const p = map.project([lng, lat]), cv = map.getCanvas();
  return p.x < -pad || p.y < -pad || p.x > cv.clientWidth + pad || p.y > cv.clientHeight + pad ? null : p;
}
function clusterSignature (list) {
  return (locked() ? 'v|' : 'n|') + S.base + '|' + list.map(c => c.count + ':' + c.label + ':' + c.kind).join(',');
}
function renderClusters (list) {
  clusterBox.replaceChildren();
  clusterBtns = list.map(c => {
    const hide = locked(), b = el('button', 'cl ' + (hide ? 'cl-neutral' : 'cl-' + c.kind));
    b.type = 'button';
    b.append(el('span', 'clDot', ''));
    if (!hide && c.label) b.append(el('span', 'clL', c.label));
    const n = el('span', 'clN', String(c.count)); n.append(el('span', 'clU', '곳')); b.append(n);
    b.setAttribute('aria-label', hide ? `도시 ${c.count}곳 묶음 — 눌러서 확대` : `${c.label ? c.label + ' ' : ''}도시 ${c.count}곳 — 눌러서 이 지역 확대`);
    /* 배지가 지도 층 안에 있으므로 누름이 아래 도시 고르기·두 번 눌러 확대로 이어지지 않게 막는다 */
    b.addEventListener('click', e => { e.stopPropagation(); zoomCluster(c); });
    b.addEventListener('dblclick', e => e.stopPropagation());
    clusterBox.append(b);
    return b;
  });
  clusterList = list; clusterSize = null;
  placeClusters();
}
/* 배지가 놓일 수 있는 자리(지도 왼쪽 위에서 잰 px): 위 조작부와 아래 카드 사이, '다른 자료' 탭 안쪽. 지도 단추 줄은 따로 피한다 */
let badgeArea = null, clusterSize = null;
function badgeSafe () {
  const box = $('map').getBoundingClientRect(), pad = 6, area = { left: pad, top: pad, right: box.width - pad, bottom: box.height - pad, blocks: [] };
  const rect = e => { const r = e?.getBoundingClientRect(); return r && r.width && r.height ? { left: r.left - box.left, top: r.top - box.top, right: r.right - box.left, bottom: r.bottom - box.top } : null; };
  const dock = rect($('topDock')), card = rect($('cityCard')), btns = rect($('mapBtns')), tab = rect(document.querySelector('happygeo-menu')?.shadowRoot?.querySelector('.open'));
  if (card && sideCard()) area.left = card.right + pad;
  else {
    if (dock) area.top = dock.bottom + pad;
    if (card && card.top - area.top > 60) area.bottom = card.top - pad;
  }
  /* 휴대폰의 왼쪽 탭은 보이는 폭보다 16px 넓게 눌린다(hub/menu.js) */
  if (tab) { if (tab.left < box.width / 2) area.left = Math.max(area.left, tab.right + 16 + 2); else area.right = Math.min(area.right, tab.left - pad); }
  if (btns) area.blocks.push({ left: btns.left - pad, top: btns.top - pad, right: box.width, bottom: btns.bottom + pad });
  return area;
}
function placeClusters () {
  if (!clusterList.length || !map) return;
  if (map.getZoom() >= CLUSTER_MAX_ZOOM) { clusterBox.style.visibility = 'hidden'; return; }
  clusterBox.style.visibility = '';
  const limb = globeLimb(), mini = !!limb && limb.r < 120, area = badgeArea ||= badgeSafe(), show = [];
  if (clusterBox.classList.contains('mini') !== mini) { clusterBox.classList.toggle('mini', mini); clusterSize = null; }
  if (!clusterSize) { clusterBtns.forEach(b => { b.hidden = false; }); clusterSize = clusterBtns.map(b => ({ w: b.offsetWidth, h: b.offsetHeight })); }
  clusterList.forEach((c, i) => {
    /* 묶음의 가운데가 조작부·카드 뒤로 깊이 들어가면 배지를 억지로 끌어오지 않는다 */
    const p = clusterPoint(c.lng, c.lat, 0, limb), far = 24;
    const on = p && p.x > area.left - far && p.x < area.right + far && p.y > area.top - far && p.y < area.bottom + far;
    clusterBtns[i].hidden = !on;
    if (on) show.push({ b: clusterBtns[i], x: p.x, y: p.y, ...clusterSize[i] });
  });
  spreadBadges(show, area).forEach((p, i) => { show[i].b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; });
}
function syncClusters () {
  if (!map || !S.globe || S.mode !== 'world' || !M().clusters) { clearClusters(); return; }
  const z = map.getZoom(), limb = globeLimb();
  /* 지구본이 통째로 보이는 동안에는 큰 화면에서도 대륙 배지로 둔다 */
  const whole = limb && limb.r * 2 < Math.min($('map').clientWidth, $('map').clientHeight) * 0.8;
  badgeArea = null;
  const list = z >= CLUSTER_MAX_ZOOM ? [] : M().clusters(([lng, lat]) => clusterPoint(lng, lat, 70, limb), { zoom: whole ? Math.min(z, 2) : z, threshold: (compact() ? 56 : 66) + Math.max(0, 3.8 - z) * 70 });
  const sig = clusterSignature(list);
  if (sig !== clusterSig) { clusterSig = sig; renderClusters(list); }
  else { clusterList = list; placeClusters(); }
}
/* 배지를 누르면 그 묶음이 화면에 들어오도록 부드럽게 날아간다 */
function zoomCluster (c) {
  if (!map) return;
  let fit = null;
  try { fit = map.cameraForBounds([[c.bounds[0], c.bounds[1]], [c.bounds[2], c.bounds[3]]], { padding: padding(), maxZoom: 6.4 }); } catch { /* 기본값 */ }
  const minZ = c.kind === 'country' ? 4.8 : 3.45, maxZ = c.kind === 'country' ? 6.4 : 3.6;
  const to = c.kind === 'country' && fit && Number.isFinite(fit.zoom) && fit.center
    ? { center: fit.center, zoom: Math.max(minZ, Math.min(maxZ, fit.zoom + 0.3)) }
    : { center: [c.lng, c.lat], zoom: Math.max(minZ, Math.min(maxZ, (fit && Number.isFinite(fit.zoom) ? fit.zoom + 0.6 : minZ))) };
  stopRotate();
  if (reduced()) { map.jumpTo({ ...to, pitch: 0, bearing: 0 }); afterMove(); syncClusters(); }
  else {
    flying = true;
    map.flyTo({ ...to, pitch: 0, bearing: 0, duration: 1100, curve: 1.32 });
    map.once('moveend', () => { flying = false; afterMove(); });
  }
  toast(locked() ? `🔍 도시 ${c.count}곳이 모인 곳으로 확대했어요.` : `🔍 ${c.label ? c.label + ' ' : ''}도시 ${c.count}곳 쪽으로 확대했어요.`);
}

/* ---------------- 카드 ---------------- */
function renderCard () {
  const st = M().st, full = M().card(), on = S.q && !!st.id, c = on ? veil(full, S.step) : full;
  $('cardName').textContent = c.name;
  $('cardEn').textContent = c.en || '';
  $('cardBadge').textContent = c.badge || ''; $('cardBadge').hidden = !c.badge; $('cardBadge').className = 'badge ' + (c.veiled ? '' : c.badgeKind || '');
  $('cardCountry').textContent = c.country || '';
  $('cardCountry').dataset.region = regionLabel(c.flag || '');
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
  renderLegend();
  renderReveal(on);
  league?.syncAnswer();
}
/* 범례는 모듈이 만든 고정 문구와 숫자만 들어간다. 접기 단추를 붙여 작은 화면에서 지도를 가리지 않게 한다 */
function renderLegend () {
  const box = $('legend');
  box.innerHTML = locked() ? '' : M().legendHTML();
  box.classList.remove('collapsed', 'hasFold');
  if (!box.querySelector('b')) return;
  const fold = el('button', 'lgFold', '범례 접기'); fold.type = 'button'; fold.setAttribute('aria-expanded', 'true');
  fold.addEventListener('click', () => { const on = box.classList.toggle('collapsed'); fold.textContent = on ? '범례 펼치기' : '범례 접기'; fold.setAttribute('aria-expanded', String(!on)); });
  box.classList.add('hasFold'); box.append(fold);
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
  $('hideBtn').textContent = S.q ? '숨기기 끝내기' : '이름 숨기기';
  $('reveal').classList.toggle('done', !!on && S.step >= LAST_STEP);
  $('reveal').hidden = !S.q; $('revealReset').hidden = !on || !S.step; $('revealRandom').hidden = !S.q;
  if (!S.q) return;
  const filt = M().filterCount(), fs = filt ? ` · 필터 ${filt} 적용 중` : '';
  $('revealState').textContent = (!on ? '점이나 지역을 누르거나 ▼ 다음을 누르면 문제가 나와요.' : S.step >= LAST_STEP ? '모두 공개했어요.' : S.step ? STEP_LABEL.slice(1, S.step + 1).join('·') + ' 공개됨' : '이름·국가·설명을 모두 숨겼어요.') + fs;
  $('revealNext').hidden = !on || S.step >= LAST_STEP;
  $('revealNext').textContent = `${S.step + 1}/3 ${STEP_LABEL[Math.min(S.step + 1, LAST_STEP)]} 공개`;
  $('revealNext').disabled = !on || S.step >= LAST_STEP;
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
function toggleHide () {
  S.q = !S.q; S.step = 0; setSettings(false); setList(false);
  if (S.q) { clearToast(); S.pinMode = false; $('pinMemo').value = ''; $('pinTag').value = ''; }   /* 숨기기 중에는 핀 메모와 앞 안내 문구를 가린다 */
  applyVeil(); writeUrl(); renderPin();
  if (S.q) fold(false); if (M().st.id) fly(false);
}
/* 카드나 위쪽 조작부가 커져 고른 지점을 덮으면 지도를 다시 맞춘다. 도시 표시의 반지름(15px쯤)까지 셈한다 */
function keepInView () {
  const m = M(); if (!map || !m.st.id) return;
  const p = map.project(m.spot()), box = $('map').getBoundingClientRect(), x = p.x + box.left, y = p.y + box.top;
  const under = r => x > r.left - 24 && x < r.right + 24 && y > r.top - 24 && y < r.bottom + 24;
  if (['cityCard', 'topDock'].some(id => under($(id).getBoundingClientRect()))) fly(false);
}
function reveal () { if (S.step < LAST_STEP) S.step++; if (S.step >= LAST_STEP) renderAll(); else renderCard(); fold(false); keepInView(); ($('revealNext').hidden ? $('revealReset') : $('revealNext')).focus({ preventScroll: true }); }

/* ---------------- 목록·필터 ---------------- */
let shown = 60, kbd = -1;
function renderFilters () {
  $('filters').replaceChildren(...(locked() ? [] : M().filters()).map(f => {
    const pick = v => {
      if (S.preset) endPreset(true);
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
  const active = Array.from($('filters').querySelectorAll('select'), s => s.selectedOptions[0]?.textContent).filter(Boolean);
  if (active.length) {
    const summary = el('div', 'filterSummary', active.join(' · '));
    $('filters').prepend(summary);
  }
  const n = M().filterCount();
  $('filterBtn').lastChild.textContent = n ? `필터 ${n}` : '필터';
}
// 국기 글꼴이 없는 환경에서도 동일하게 보이는 두 글자 국가 코드
function regionLabel (text) {
  return text.replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, pair =>
    Array.from(pair, c => String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 65)).join(''));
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
    const h = el('h3', '', regionLabel(g.title) + ' '); h.append(el('small', '', g.sub), el('span', '', String(g.rows.length))); box.append(h);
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
function refresh () {
  document.querySelectorAll('.maplibregl-popup').forEach(p => p.remove());
  M().filter(); shown = 60; renderFilters(); renderList(); if (map) M().update(map); drawLabels(); syncClusters();
}
function setList (on) { document.body.classList.toggle('list-open', on); $('listBtn').setAttribute('aria-expanded', String(on)); }
function setFilters (on) { document.body.classList.toggle('filters-open', on); $('filterBtn').setAttribute('aria-expanded', String(on)); }
function setSettings (on) { $('settings').hidden = !on; $('settingsBtn').setAttribute('aria-expanded', String(on)); }
function closeDrops () { setList(false); setSettings(false); if (compact()) setFilters(false); }
function fold (on) { document.body.classList.toggle('folded', on); $('fold').setAttribute('aria-expanded', String(!on)); $('fold').textContent = on ? '자세히' : '접기'; }

/* ---------------- 고르기와 주소 ---------------- */
function select (id, { poi = '', instant = false, push = true, fromFilter = false } = {}) {
  const st = M().st, changed = id !== st.id;
  document.querySelectorAll('.maplibregl-popup').forEach(p => p.remove());
  if (changed) closeCompareGuide();
  st.id = id; st.poi = S.q ? '' : poi || '';
  if (changed && S.q) { clearTraces(); S.step = 0; if (!SAFE_BASEMAPS.includes(S.base)) { S.prevBase = S.base; S.base = 'sat'; applyBase(); } }
  setList(false);
  if (document.activeElement === $('search')) $('search').blur();
  if (changed && S.q) renderAll(); else { renderCard(); renderList(); drawMarkers(); if (map) M().update(map); }
  if (changed && !fromFilter && (S.q || compact())) fold(!S.q);   /* 채점에서 접은 카드는 넓은 화면에서도 다음 문제 때 펼친다 */
  fly(instant);
  writeUrl(push);
}
function step (d) {
  const ids = M().order(); if (!ids.length) return;
  const i = ids.indexOf(M().st.id);
  select(ids[i < 0 ? (d > 0 ? 0 : ids.length - 1) : (i + d + ids.length) % ids.length]);
}
function urlState () {
  const m = M(), id = m.st.id, base = { mode: S.mode, base: S.base, view: S.view, globe: S.globe || undefined };
  if (S.q) return { ...base, q: id ? placeCode(S.mode, id) : S.mode[0] };
  const wb = window.SkyviewWayback?.state();
  return { ...base, id, poi: m.st.poi, wb: wb ? wb.mix : null, ...m.urlState(), pin: (!S.q && S.pin) ? S.pin : null };
}
function writeUrl (push = false) {
  const to = addressBar(location.pathname, location.search, urlState());
  if (to !== location.pathname + location.search + location.hash) history[push ? 'pushState' : 'replaceState'](null, '', to);
  lastHref = location.href;
}
async function share () {
  const url = shareUrl(location.origin, location.pathname, urlState());
  copyText(url, S.q ? '🔗 이름을 숨긴 문제 링크를 복사했어요.' : '🔗 지금 화면의 링크를 복사했어요.');
}
/* 클립보드가 막힌 브라우저·앱 안 화면(iframe)에서는 textarea가 든 창으로 대신 보여 준다 */
async function copyText (url, okMsg) {
  try { await navigator.clipboard.writeText(url); toast(okMsg); return true; }
  catch {
    $('shareText').value = url; if (!$('shareDialog').open) $('shareDialog').showModal();
    $('shareText').focus(); $('shareText').select(); return false;
  }
}

/* ---------------- 학생 핀·1줄 메모 ---------------- */
function renderPin () {
  document.body.classList.toggle('pin-picking', S.pinMode);
  const box = $('pinCard');
  renderPinCard({ el: box, pin: S.pin, pickMode: S.pinMode, locked: S.q, onCopy: copyPinLink, onEdit: editPin, onDelete: deletePin, onCancel: cancelPinPick });
  const mk = $('pinMarker');
  if (S.pin && !S.q) { mk.hidden = false; placePinMarker(); } else mk.hidden = true;
  updatePinState();
}
function placePinMarker () {
  const mk = $('pinMarker'); if (!mk || mk.hidden || !map || !S.pin) return;
  mk.style.visibility = inGlobe(globeLimb(), S.pin.lng, S.pin.lat, DOT_MARGIN) ? '' : 'hidden';   /* 지구본 뒤편 핀은 비치지 않게 */
  const p = map.project([S.pin.lng, S.pin.lat]);
  mk.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-90%)`;
}
function updatePinState () {
  const s = $('pinState'); if (!s) return;
  if (locked()) { s.textContent = '이름 숨기기 중에는 핀 메모를 쓰거나 볼 수 없어요. 숨기기를 끝내면 다시 보여요.'; if ($('pinUpdateMemo')) $('pinUpdateMemo').hidden = true; return; }
  s.textContent = S.pin ? `지금 핀 · ${S.pin.memo || '(메모 없음)'}${S.pin.tag ? ' [' + S.pin.tag + ']' : ''} (${S.pin.lat.toFixed(3)}, ${S.pin.lng.toFixed(3)})` : '아직 찍은 핀이 없어요. 메모를 적고 지도에서 찍거나, 지금 고른 곳에 찍으세요.';
  if ($('pinUpdateMemo')) $('pinUpdateMemo').hidden = !S.pin;
}
function pinTexts () {
  const memo = $('pinMemo').value.replace(/\s+/g, ' ').trim().slice(0, 80);
  const tag = $('pinTag').value.replace(/\s+/g, ' ').trim().slice(0, 16);
  return { memo, tag };
}
/* 좌표 확인·핀 찍기·측정은 같은 '지도 누르기'를 쓴다. 하나를 켜면 나머지를 끈다 */
function endMapTools ({ keepMeasure = false } = {}) {
  if (!keepMeasure && measure.isActive()) measure.stop();
  if (S.pinMode) cancelPinPick();
  clearCoords();
}
function startPinPick () {
  if (locked()) { toast('이름을 숨기는 동안에는 핀을 찍을 수 없어요.'); return; }
  const { memo } = pinTexts();
  if (!memo) { toast('1줄 메모를 먼저 적어 주세요.'); $('pinMemo').focus(); return; }
  closeToolbox(); endMapTools(); S.pinMode = true; renderPin(); toast('📌 지도를 눌러 핀을 찍으세요.');
}
function cancelPinPick () { S.pinMode = false; renderPin(); }
function placePinAt (lngLat) {
  if (locked()) { S.pinMode = false; renderPin(); return; }
  const ll = typeof lngLat.wrap === 'function' ? lngLat.wrap() : lngLat;
  const { memo, tag } = pinTexts();
  if (!memo) { S.pinMode = false; renderPin(); toast('1줄 메모를 먼저 적어 주세요. (🧰 → 핀·메모)'); openToolbox('pin'); $('pinMemo').focus(); return; }
  S.pin = { lat: Number(ll.lat.toFixed(5)), lng: Number(ll.lng.toFixed(5)), zoom: map ? Number(map.getZoom().toFixed(2)) : 10, memo, tag };
  S.pinMode = false; renderPin(); writeUrl();
  toast('📌 핀을 찍었어요. [🔗 링크 복사]로 공유해 보세요.');
}
function placePinAtSpot () {
  if (locked()) { toast('이름을 숨기는 동안에는 핀을 찍을 수 없어요.'); return; }
  const { memo, tag } = pinTexts();
  if (!memo) { toast('1줄 메모를 먼저 적어 주세요.'); $('pinMemo').focus(); return; }
  const m = M(); let at = null;
  if (m.st.id) { const p = m.spot(); at = { lng: p[0], lat: p[1] }; }
  else if (map) { const c = map.getCenter(); at = { lng: c.lng, lat: c.lat }; }
  if (!at) { toast('지도를 먼저 불러와 주세요.'); return; }
  S.pin = { lat: Number(at.lat.toFixed(5)), lng: Number(at.lng.toFixed(5)), zoom: map ? Number(map.getZoom().toFixed(2)) : 10, memo, tag };
  S.pinMode = false; closeToolbox(); renderPin(); writeUrl();
  toast('📌 고른 곳에 핀을 찍었어요.');
}
function editPin () {
  if (locked()) return;
  if (S.pin) { $('pinMemo').value = S.pin.memo || ''; $('pinTag').value = S.pin.tag || ''; }
  openToolbox('pin'); updatePinState();
}
function updatePinMemo () {
  if (!S.pin || locked()) return;
  const { memo, tag } = pinTexts();
  if (!memo) { toast('1줄 메모를 적어 주세요.'); $('pinMemo').focus(); return; }
  S.pin = { ...S.pin, memo, tag }; closeToolbox(); renderPin(); writeUrl(); toast('✎ 핀 메모를 고쳤어요.');
}
function deletePin () { S.pin = null; S.pinMode = false; renderPin(); writeUrl(); toast('핀을 지웠어요.'); }
function copyPinLink () {
  if (!S.pin) return;
  copyText(shareUrl(location.origin, location.pathname, urlState()), '🔗 핀 메모 링크를 복사했어요. 여는 사람에게 같은 화면·핀·메모가 보여요.');
}

/* ---------------- 단원 프리셋 ---------------- */
function renderPresetBar () {
  const bar = $('presetBar'); if (!bar) return;
  bar.replaceChildren();
  const lg = el('button', '', '교실 리그'); lg.type = 'button'; lg.id = 'presetLeagueBtn'; lg.title = '교실 리그 점수판·타이머 열기/닫기';
  lg.setAttribute('aria-pressed', String(league.isOpen()));
  lg.addEventListener('click', () => league.toggle());
  bar.append(lg, el('span', 'pSep'));
  for (const p of PRESETS) {
    const b = el('button', '', p.label); b.type = 'button'; b.dataset.preset = p.id;
    b.setAttribute('aria-pressed', String(S.preset === p.id)); b.title = p.subject + ' · ' + p.effect;
    b.addEventListener('click', () => applyPreset(p.id));
    bar.append(b);
  }
  const active = presetById(S.preset), tip = $('presetTip');
  if (active) {
    tip.hidden = false; tip.replaceChildren();
    tip.append(el('span', '', `${active.icon} ${active.label} · 교사 질문 · ${active.question}`));
    const x = el('button', '', '닫기'); x.type = 'button'; x.addEventListener('click', clearPreset); tip.append(x);
  } else { tip.hidden = true; tip.replaceChildren(); }
  const tl = $('toolboxLeagueToggle');
  if (tl) { tl.setAttribute('aria-pressed', String(league.isOpen())); tl.textContent = league.isOpen() ? '🏆 교실 리그 바 닫기' : '🏆 교실 리그 바 열기'; }
  document.querySelectorAll('#presetList .presetItem').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === S.preset)));
  layoutTop();
}
function renderPresetList () {
  const box = $('presetList'); if (!box) return;
  box.replaceChildren();
  for (const p of PRESETS) {
    const b = el('button', 'presetItem'); b.type = 'button'; b.dataset.preset = p.id; b.setAttribute('aria-pressed', String(S.preset === p.id));
    b.append(el('b', '', `${p.icon} ${p.label} · ${p.subject}`), el('span', '', 'Q. ' + p.question), el('small', '', p.effect));
    b.addEventListener('click', () => { applyPreset(p.id); closeToolbox(); });
    box.append(b);
  }
}
function endPreset (restore = true) {
  if (!S.preset) return;
  if (restore && S.presetPrev) {
    const pv = S.presetPrev;
    if (pv.base && pv.base !== S.base) setBase(pv.base, { byUser: false });
    if (pv.view !== S.view) setView(pv.view);
  }
  S.preset = null; S.presetPrev = null;
  renderPresetBar();
}
function clearPreset () {
  if (!S.preset) return;
  const m = M(); m.resetFilters(); $('search').value = '';
  if (S.mode === 'korea') mods.korea.st.stat = 'off';
  endPreset(true);
  refresh(); koreaSettings();
  if (m.st.id && !m.order().includes(m.st.id)) select(''); else { drawMarkers(); renderCard(); writeUrl(); }
}
function applyPreset (id) {
  if (locked()) { toast('이름을 숨기는 동안에는 단원 프리셋을 바꿀 수 없어요.'); return; }
  const p = presetById(id); if (!p) return;
  if (S.preset === id) { clearPreset(); return; }
  if (!S.preset) S.presetPrev = { base: S.base, view: S.view }; else endPreset(true);
  const m = M(); m.resetFilters(); $('search').value = '';
  const spec = (S.mode === 'korea' ? p.korea : p.world) || {};
  if (S.mode === 'korea') { if (m.st.stat !== 'off') m.st.stat = 'off'; Object.assign(m.st, spec.filters || {}); if (spec.stat) m.st.stat = spec.stat; }
  else Object.assign(m.st, spec.filters || {});
  S.preset = id;
  if (spec.view) setView(spec.view);
  if (spec.base) setBase(spec.base, { byUser: false });
  refresh(); koreaSettings(); renderPresetBar();
  if (m.st.id && !m.order().includes(m.st.id)) select(''); else { drawMarkers(); renderCard(); writeUrl(); if (S.mode === 'world') fly(false); }   /* 세계는 남은 도시 전체가 화면에 들어오게 다시 맞춘다 */
  toast(`${p.icon} ${p.label} 프리셋을 켰어요.`);
}

/* ---------------- 교실 리그·발표 모드 ---------------- */
function nextQuestion () {
  if (!S.q) toggleHide();
  step(1);   /* 이름을 보던 도시는 문제로 내지 않고 다음 곳으로 넘어간다 */
}
function stepRandom () {
  const ids = M().order(); if (!ids.length) { toast('지금 조건에 맞는 곳이 없어요.'); return; }
  let id = ids[Math.floor(Math.random() * ids.length)];
  if (ids.length > 1 && id === M().st.id) id = ids[(ids.indexOf(id) + 1) % ids.length];
  if (!S.q) toggleHide();
  select(id);
}
/* 2. 문제 → 3. 채점: 도시 이름까지 모두 공개한다(숨기기 자체는 끝내지 않는다). 정답은 리그 창에 나오므로 카드는 접어 지도를 남긴다 */
function revealAnswer () {
  if (!S.q || !M().st.id) return false;
  S.step = LAST_STEP;
  renderCard(); fold(true); keepInView();
  return true;
}
/* 3. 채점 단계에 보여 줄 정답 도시 */
function currentAnswer () {
  if (!S.mode || !M().st.id) return null;
  const c = M().card();
  return { name: c.name, en: c.en || '', country: [c.flag, c.country].filter(Boolean).join(' '), veiled: S.q && S.step < LAST_STEP };
}
function setPresent (on) {
  on = !!on;
  league.setPresenting(on);
  if (S.presenting === on) return;
  S.presenting = on;
  document.body.classList.toggle('presenting', on);
  if (on) {
    closeDrops(); setSettings(false); closeToolbox(); closeCompareGuide();
    if (!league.isOpen()) league.show();
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      const r = document.documentElement.requestFullscreen(); if (r && r.catch) r.catch(() => { /* 전체화면이 막혀도 화면 정리는 유지 */ });
    }
  } else if (document.fullscreenElement) { const r = document.exitFullscreen?.(); if (r && r.catch) r.catch(() => {}); }
  fit();
}

/* ---------------- 위성 과거·현재 비교 지점 고르기 ---------------- */
let compareSpots = [], pendingGuide = null;
function refreshCompareList () {
  compareSpots = listChangeSpots(window.SKYVIEW_WAYBACK);
  renderCompareList($('compareList'), compareSpots, openCompareSpot);
}
function closeCompareGuide () { const g = $('compareGuide'); if (g) { g.hidden = true; g.replaceChildren(); } }
function showCompareGuide (spot) {
  const g = $('compareGuide'); g.replaceChildren();
  g.append(el('h3', '', `📍 ${spot.title} · ${spot.place}`), el('p', '', spot.note), el('p', 'cgQ', '탐구 질문 · ' + spot.q),
    el('p', 'cgVer', '검증된 과거 위성 영상 아님 · 가짜 ‘과거’ 사진을 만들지 않고 현재 위성 관찰과 비교 방법만 안내합니다. · 위치: ' + spot.src));
  const b = el('button', '', '닫기'); b.type = 'button'; b.addEventListener('click', closeCompareGuide); g.append(b);
  g.hidden = false;
}
async function openCompareSpot (spot) {
  if (locked()) { toast('이름을 숨기는 동안에는 위성 비교를 열 수 없어요.'); return; }
  closeToolbox(); closeCompareGuide();
  if (spot.page === S.mode) {
    if (spot.verified) revertFlat('wayback');
    select(spot.key, { instant: true });
    if (spot.verified) { window.SkyviewWayback?.open(spot.key, 0); return; }
    if (map) map.flyTo({ center: [spot.lng, spot.lat], zoom: spot.zoom, pitch: 0, bearing: 0, duration: 900 });
    showCompareGuide(spot); return;
  }
  const req = { mode: spot.page, key: spot.key, poi: '', base: 'sat', view: spot.verified ? (S.view || '2d') : '2d', wb: spot.verified ? 0 : null,
    q: '', pin: null, memo: '', tag: '', rg: '', cat: '', st: '' };
  pendingGuide = spot.verified ? null : spot;
  await open(spot.page, { req, push: true });
  if (S.mode !== spot.page) return;
  if (!spot.verified) {
    if (map) map.flyTo({ center: [spot.lng, spot.lat], zoom: spot.zoom, pitch: 0, bearing: 0, duration: 900 });
    if (pendingGuide && pendingGuide.id === spot.id) showCompareGuide(spot); pendingGuide = null;
  }
}

/* ---------------- 측정·캡처 카드 ---------------- */
function updateMeasureState () {
  const r = measure.result();
  const on = measure.isActive();
  $('measureState').textContent = on ? (r && r.text ? '측정 중 · ' + r.text : '측정 중 · 지도를 눌러 점을 추가하세요.') : r && r.count ? '지난 측정 · ' + r.text : '아직 측정한 값이 없어요.';
  $('measureClearBtn').disabled = !r || !r.count;
}
function captureStamp () {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}
function buildCaptureInfo () {
  const m = M(), full = m.card(), on = S.q && !!m.st.id, c = on ? veil(full, S.step) : full;
  const center = map ? map.getCenter() : { lat: 0, lng: 0 };
  const bm = BASEMAPS.find(b => b.id === S.base);
  return {
    title: c.name || '하늘에서 읽는 지리', subtitle: [c.badge, c.country].filter(Boolean).join(' · '),
    hidden: !!(S.q && S.step < LAST_STEP), step: S.step,
    coords: { lat: center.lat, lng: center.lng }, zoom: map ? map.getZoom() : 0,
    modeLabel: S.mode === 'world' ? '세계 도시' : '한국 도시', baseLabel: bm ? bm.label : S.base,
    viewLabel: S.view === '3d' ? '3D 하늘뷰' : '수직뷰(2D)',
    measure: measure.result(), measurePoints: measure.points(),
    pin: (!S.q && S.pin) ? S.pin : null, spot: m.st.id ? m.spot() : null,
    credit: $('credit').textContent, dateText: new Date().toLocaleString('ko-KR'), stamp: captureStamp()
  };
}
function openCapture () { closeToolbox(); capture.open(); }

/* ---------------- 수업 도구 창 ---------------- */
function showToolTab (tab) {
  document.querySelectorAll('#toolbox [data-tooltab]').forEach(b => { const on = b.dataset.tooltab === tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  document.querySelectorAll('#toolbox .toolPanel').forEach(p => { p.hidden = p.id !== 'panel-' + tab; });
  if (tab === 'compare') refreshCompareList();
  if (tab === 'pin') updatePinState();
  if (tab === 'preset') renderPresetList();
  if (tab === 'measure') updateMeasureState();
  if (tab === 'league') {
    const b = $('toolboxLeagueToggle'); b.setAttribute('aria-pressed', String(league.isOpen()));
    b.textContent = league.isOpen() ? '🏆 교실 리그 바 닫기' : '🏆 교실 리그 바 열기';
  }
}
function openToolbox (tab = 'league') {
  clearCoords();
  closeDrops(); setSettings(false); closeCompareGuide();
  if (!$('toolbox').open) $('toolbox').showModal();
  showToolTab(tab);
  if (tab === 'pin' && S.pin && !locked()) { $('pinMemo').value = S.pin.memo || ''; $('pinTag').value = S.pin.tag || ''; }
}
function closeToolbox () { if ($('toolbox').open) $('toolbox').close(); }

/* ---------------- 모드 전환 ---------------- */
function renderAll () {
  clearCoords();
  for (const id of ['coordPick', 'latGrid', 'lngGrid']) $(id).disabled = locked() || !map;
  if (locked()) { $('latGrid').checked = $('lngGrid').checked = false; drawGrid(); }
  document.body.dataset.mode = S.mode;
  $('tabWorld').setAttribute('aria-pressed', String(S.mode === 'world')); $('tabKorea').setAttribute('aria-pressed', String(S.mode === 'korea'));
  $('homeBtn').lastChild.textContent = M().homeLabel.split(' ').pop(); $('search').placeholder = M().searchHint; if (!locked()) $('search').value = M().st.query;
  document.querySelectorAll('#baseGrid button, #baseSelect option').forEach(b => { b.disabled = locked() && !SAFE_BASEMAPS.includes(b.dataset.base || b.value); });
  setView(S.view); applyGlobe(); koreaSettings(); renderFilters(); renderList(); renderCard(); drawMarkers();
  if (map) M().update(map);
  drawLabels(); syncClusters(); renderPresetBar(); renderPin();
}
function leave () {
  if (!S.mode) return;
  clearWayback(); clearClusters();
  if (map) { const c = map.getCenter(); M().st.cam = { center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() }; M().st.camGlobe = S.globe; M().unmount(map); document.querySelectorAll('.maplibregl-popup').forEach(p => p.remove()); }
}
function open (mode, { req = null, push = false } = {}) {
  const m = mods[mode], kind = mode === 'world' ? '세계' : '한국';
  loading = mode; notice(kind + ' 지도를 준비하고 있어요…');
  /* 위성 비교 스크립트는 선택 기능이라 실패해도 지도·목록·숨기기는 그대로 연다 */
  return enter(() => Promise.all([mapReady, m.load(), loader.script(assetUrl('wayback')).catch(() => null)]), () => {
    const moved = S.mode !== mode; loading = '';
    if (moved) { leave(); S.mode = Q.mode = mode; if (map) { map.setMinZoom(0); m.mount(map); } }
    let open14 = null;
    hideNotice();
    if (req) open14 = applyRequest(m, req); else if (S.q) S.step = 0;
    if (locked() && !SAFE_BASEMAPS.includes(S.base)) { S.prevBase = S.base; S.base = 'sat'; }
    if (S.q) m.st.poi = m.st.query = '';
    m.filter(); shown = 60;
    if (map && window.SkyviewWayback) window.SkyviewWayback.mount({ map, page: mode, setBasemap: id => setBase(id), flyTo: s => map.flyTo({ center: [s.lng, s.lat], zoom: s.zoom, pitch: 0, bearing: 0, duration: 900 }), onChange: () => writeUrl() });
    fold(compact() && !S.q);
    renderAll();
    if (map) {
      if (req && req.pin) { map.jumpTo({ center: [req.pin.lng, req.pin.lat], zoom: req.pin.zoom }); drawLabels(); placeMarkers(); syncClusters(); }
      else if (!req && m.st.cam && m.st.camGlobe === S.globe) { map.jumpTo(m.st.cam); drawLabels(); syncClusters(); }
      else fly(true);
      if (moved || req) map.setMinZoom(S.globe ? 0 : m.minZoom);
      measure.raise();
    } else document.body.classList.add('no-map');
    renderPin(); placePinMarker();
    writeUrl(push);
    if (open14 !== null && map && !S.q && window.SkyviewWayback) { window.SkyviewWayback.open(m.st.id, open14); }
    if (mapFail) notice(mapFail === 'lib' ? '지도 엔진을 불러오지 못했어요. 목록·검색·설명은 쓸 수 있습니다.' : '이 기기에서는 지도를 그릴 수 없어요(WebGL). 목록·검색·설명은 쓸 수 있습니다.', () => location.reload());
    if (mode === 'korea' && map && !map.getSource('sgg') && $('notice').hidden) notice(BOUNDS_MSG);
    Q.ready = true;
    m.loadExtras().then(() => { if (S.mode === mode) renderCard(); }, () => { /* 사진 목록이 없어도 지도는 쓴다 */ });
  }, e => { loading = ''; Q.errors.push(String(e?.message || e)); notice(kind + ' 자료를 받지 못했어요. 인터넷 연결을 확인해 주세요.', () => open(mode, { req, push })); });
}
/* 주소에 담긴 상태를 옮긴다. 위성 비교를 열어야 하면 밀대값을 돌려준다 */
function applyRequest (m, req) {
  S.q = !!req.q; S.step = 0; S.prevBase = ''; S.base = req.base || 'sat'; S.view = req.view || '2d';
  /* 2014년 위성 비교(wb)가 있거나 측정 중이면 평면 지도만 쓴다. 지구본 주소와 섞여 와도 평면으로 연다 */
  S.globe = !!req.globe && req.wb === null && !measure.isActive(); flatView = null;
  if (S.preset) { S.preset = null; S.presetPrev = null; renderPresetBar(); }
  S.pin = req.pin ? { ...req.pin, memo: req.memo || '', tag: req.tag || '' } : null;
  S.pinMode = false;
  if (S.q) {
    clearToast();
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
  /* 이름 숨기기 중에는 뒤로/앞으로 가기로 이름이 보이는 화면으로 나가지 않는다(숨기기 끝내기로만 끝낸다) */
  if (S.q && !req.q) {
    writeUrl(false);
    toast('이름 숨기기 중에는 뒤로 가기로 숨기기가 풀리지 않아요. [👁 숨기기 끝내기]로 끝내 주세요.');
    return;
  }
  if (req.league && !league.isOpen()) league.show();
  return open(req.mode, { req });
}

/* ---------------- 알림 ---------------- */
function notice (text, retry, onClose) {
  const n = $('notice'); n.replaceChildren(el('span', '', text)); n.hidden = false;
  const add = (t, f) => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', f); n.append(b); };
  if (retry) add('다시 시도', () => { hideNotice(); retry(); });
  if (!text.endsWith('…')) add('닫기', () => { hideNotice(); if (onClose) onClose(); });
}
function hideNotice () { $('notice').hidden = true; }
function doneNotice (text) { if ($('notice').firstChild?.textContent === text) hideNotice(); }
function pickOne (list) {
  notice('이름이 같은 곳이 여러 곳이에요. 골라 주세요.');
  list.forEach(c => { const b = el('button', '', (c.sido ? c.sido + ' ' : '') + c.name); b.type = 'button'; b.addEventListener('click', () => { hideNotice(); select(c.code); }); $('notice').insertBefore(b, $('notice').lastChild); });
}
let toastT = 0;
/* 가리기만 하면 도시·지역 이름이 문서에 남으므로 글자까지 지운다 */
function clearToast () { clearTimeout(toastT); $('toast').textContent = ''; $('toast').hidden = true; }
function toast (t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(clearToast, 3600); }

/* ---------------- 설정·단추 ---------------- */
function koreaSettings () {
  const st = mods.korea.st;
  $('fillToggle').setAttribute('aria-pressed', String(st.fill)); $('labelToggle').setAttribute('aria-pressed', String(st.labels));
  $('fillToggle').disabled = locked(); $('labelToggle').disabled = locked();
  document.querySelectorAll('#statSeg button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.stat === st.stat)); b.disabled = locked(); });
  document.querySelectorAll('#selSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sel === st.selFill)));
}
function koreaChange (key, value) { mods.korea.st[key] = value; koreaSettings(); renderList(); renderCard(); if (map) M().update(map); drawLabels(); writeUrl(); }
const on = (id, f, type = 'click') => $(id).addEventListener(type, f);
const seg = (id, f) => on(id, e => { const b = e.target.closest('button'); if (b && !b.disabled) f(b.dataset); });

BASEMAPS.forEach(b => { const x = el('button', '', b.icon + ' ' + b.label); x.type = 'button'; x.dataset.base = b.id; $('baseGrid').append(x); $('baseSelect').append(new Option(b.label, b.id)); });
seg('baseGrid', d => { if (S.preset) endPreset(true); setBase(d.base); }); on('baseSelect', e => { if (S.preset) endPreset(true); setBase(e.target.value); }, 'change');
seg('viewSeg', d => { if (S.preset) endPreset(true); setView(d.view); fly(false); writeUrl(); });
seg('exSeg', d => { S.ex = Number(d.ex); document.querySelectorAll('#exSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ex === d.ex))); setTerrain(); });
seg('statSeg', d => { if (S.preset) endPreset(true); koreaChange('stat', d.stat); }); seg('selSeg', d => koreaChange('selFill', d.sel));
on('fillToggle', () => koreaChange('fill', !mods.korea.st.fill)); on('labelToggle', () => koreaChange('labels', !mods.korea.st.labels));
on('rotate', () => setRotate(!S.rotate));
const tab = mode => {
  if (S.preset) endPreset(true);
  if (S.mode !== mode) open(mode, { push: true });
  else if (loading && loading !== mode) enter(() => null, () => { loading = ''; hideNotice(); writeUrl(); });   /* 받던 지도를 그만두고 여기 남는다 */
};
on('tabWorld', () => tab('world')); on('tabKorea', () => tab('korea'));
on('homeBtn', () => select('')); on('hideBtn', toggleHide); on('revealNext', reveal); on('revealRandom', stepRandom);
on('revealReset', () => { S.step = 0; applyVeil(); writeUrl(); $('revealNext').focus({ preventScroll: true }); });
on('prevBtn', () => step(-1)); on('nextBtn', () => step(1)); on('shareBtn', share);
on('listBtn', () => setList(!document.body.classList.contains('list-open'))); on('listClose', () => { setList(false); $('listBtn').focus({ preventScroll: true }); });
on('filterBtn', () => setFilters(!document.body.classList.contains('filters-open')));
on('settingsBtn', () => setSettings($('settings').hidden)); on('fold', () => fold(!document.body.classList.contains('folded')));
on('zoomIn', () => map?.zoomIn()); on('zoomOut', () => map?.zoomOut()); on('north', () => { setRotate(false); map?.easeTo({ bearing: 0, duration: reduced() ? 0 : 600 }); });
on('helpBtn', () => $('help').showModal()); on('helpClose', () => $('help').close());
on('help', e => { if (e.target === $('help')) $('help').close(); });
on('reset', () => { if (S.preset) endPreset(true); M().resetFilters(); $('search').value = ''; refresh(); drawMarkers(); renderCard(); writeUrl(); });

on('search', () => { if (compact()) setList(true); }, 'focus');
on('search', e => { if (S.preset) endPreset(true); M().st.query = e.target.value; M().filter(); shown = 60; renderList(); if (map) M().update(map); drawLabels(); syncClusters(); if (compact()) setList(true); }, 'input');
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
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') {
    if (S.presenting) { setPresent(false); return; }
    if (pickingCoords) { clearCoords(); return; }
    if (S.pinMode) { cancelPinPick(); return; }
    if (measure.isActive()) { measure.stop(); return; }
    if (window.SkyviewWayback?.isOpen()) { window.SkyviewWayback.close(); return; }
    closeDrops();
  }
  if (e.key === '/' && !locked() && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); $('search').focus(); $('search').select(); }
});
addEventListener('hashchange', applyLocation); addEventListener('popstate', applyLocation);
addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && S.presenting) setPresent(false); });

/* 카드·머리·맨 위 도구 묶음 높이에 맞춰 범례·알림·지도 단추 자리를 옮긴다 */
function layoutTop () {
  const r = document.documentElement.style;
  const dock = $('topDock').getBoundingClientRect(), bar = $('topbar').getBoundingClientRect();
  r.setProperty('--top-ui-b', Math.round(Math.max(dock.bottom, bar.bottom) + 8) + 'px');
  const wb = $('wbPanel');
  r.setProperty('--wb-h', (wb && !wb.hidden && compact() ? Math.round(wb.getBoundingClientRect().height + 8) : 0) + 'px');
  r.setProperty('--map-btns-h', Math.round($('mapBtns').getBoundingClientRect().height) + 'px');
  badgeArea = null; placeClusters();
}
const fit = () => {
  const r = document.documentElement.style;
  r.setProperty('--card-h', Math.round($('cityCard').getBoundingClientRect().height) + 'px');
  r.setProperty('--head-h', Math.round($('head').getBoundingClientRect().height) + 'px');
  layoutTop();
};

/* ---- 수업 도구 모듈 ---- */
league = createLeague({ bar: $('leagueBar'),
  onChange: () => { document.body.classList.toggle('league-open', league.isOpen()); document.body.classList.toggle('league-score', league.isOpen() && league.state().step === 3); fit(); renderPresetBar(); },
  onNext: nextQuestion, onRandom: stepRandom, onReveal: revealAnswer, getAnswer: currentAnswer,
  onPresent: () => setPresent(!S.presenting), toast });
const measure = createMeasureTool({ bar: $('measureBar'), modeEl: $('measureMode'), valueEl: $('measureValue'),
  undoBtn: $('measureUndo'), clearBtn: $('measureClear'), stopBtn: $('measureStop'), getMap: () => map,
  beforeStart: () => revertFlat('measure'),
  onChange: () => { document.body.classList.toggle('measuring', measure.isActive()); updateMeasureState(); fit(); }, toast });
const capture = createCapture({ dialog: $('captureDialog'), img: $('captureImg'), saveBtn: $('captureSave'), closeBtn: $('captureClose'), getInfo: buildCaptureInfo, toast });

on('toolsBtn', () => { if ($('toolbox').open) closeToolbox(); else openToolbox(); });
on('toolboxClose', closeToolbox);
$('toolbox').addEventListener('click', e => { if (e.target === $('toolbox')) closeToolbox(); });
document.querySelectorAll('#toolbox [data-tooltab]').forEach(b => b.addEventListener('click', () => showToolTab(b.dataset.tooltab)));
on('toolboxLeagueToggle', () => { league.toggle(); closeToolbox(); });
on('pinAtPick', startPinPick); on('pinAtSpot', placePinAtSpot); on('pinUpdateMemo', updatePinMemo); on('pinMarker', editPin);
on('coordPick', () => {
  if (!map || locked()) return;
  closeToolbox(); endMapTools(); pickingCoords = true; toast('위도와 경도를 확인할 곳을 누르세요.');
});
on('latGrid', drawGrid, 'change');
on('lngGrid', drawGrid, 'change');
on('globeBtn', () => setGlobe(!S.globe, { msg: S.globe ? '🗺️ 평면 지도로 돌아왔어요.' : '🌐 지구본으로 바꿨어요.' }));
on('graticuleBtn', () => { S.graticule = !S.graticule; $('graticuleBtn').setAttribute('aria-pressed', String(S.graticule)); syncGraticule(); toast(S.graticule ? '🧭 위선·경선 격자를 켰어요.' : '🧭 위선·경선 격자를 껐어요.'); });
on('measureLineBtn', () => { closeToolbox(); endMapTools({ keepMeasure: true }); revertFlat('measure'); measure.start('line'); });
on('measurePolyBtn', () => { closeToolbox(); endMapTools({ keepMeasure: true }); revertFlat('measure'); measure.start('polygon'); });
on('measureClearBtn', () => { measure.clear(); updateMeasureState(); });
on('captureBtn', openCapture);
on('shareClose', () => $('shareDialog').close());
on('shareSelect', () => { const t = $('shareText'); t.focus(); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* 무시 */ } toast(ok ? '링크를 복사했어요.' : '전체 선택했어요. 길게 눌러 복사해 주세요.'); });

let wbRO = null;
function watchWaybackPanel () { const wb = $('wbPanel'); if (wb && !wbRO) { wbRO = new ResizeObserver(layoutTop); wbRO.observe(wb); } }
new ResizeObserver(fit).observe($('cityCard')); new ResizeObserver(fit).observe($('head')); new ResizeObserver(fit).observe($('topDock'));
new MutationObserver(() => { layoutTop(); watchWaybackPanel(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
fit(); renderPresetBar(); updateMeasureState(); watchWaybackPanel();
Q.get = () => ({ mode: S.mode, q: S.q, step: S.step, preset: S.preset, pin: S.pin, pinMode: S.pinMode, presenting: S.presenting,
  globe: S.globe, graticule: S.graticule, clusters: clusterList.length, clusterMode: clusterList.length ? clusterList[0].kind : '',
  measure: measure.result(), league: league.state(), compareGuide: !$('compareGuide').hidden });

/* 평면이 필요한 곳으로 들어가기 전에 지구본이면 자동으로 되돌린다: 2014년 위성 비교(.wb-open·wb 주소)와 두 도시 탐구(compare.html) */
document.addEventListener('click', e => {
  const t = e.target && e.target.closest ? e.target : null;
  if (!t) return;
  if (t.closest('.wb-open')) { revertFlat('wayback'); return; }
  const cmp = t.closest('a[href*="compare.html"]');
  if (cmp && S.globe) revertFlat('compare');
}, true);

applyLocation();
