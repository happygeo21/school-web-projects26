/* =====================================================================
   아프리카 7개국 25일 3D 여행 일정 지도
   ---------------------------------------------------------------------
   · world-city-skyview 와 같은 MapLibre GL JS 4.7.1 · 위성/지형 배경지도
     6종 · AWS Terrarium DEM 3D 지형 · 2D/3D 전환 · flyTo 카메라 패턴을 잇는다.
   · 이동 구간은 모드별(항공·차량·사파리·보트) 색·선 스타일로 나누고,
     일차를 고르면 그 날의 구간만 발광 라인 + 방향 화살표로 강조한다.
   · 재생은 구간 경로를 따라 마커가 움직이고 카메라가 3D로 따라간다.
   ===================================================================== */
(function () {
'use strict';

const TRIP = window.AFRICA_TRIP;
const COUNTRY = Object.fromEntries(TRIP.countries.map(c => [c.id, c]));
const MODES = TRIP.modes;
const KIND_ICON = {
  airport:'✈️', city:'🏙️', hotel:'🛏️', park:'🦁', viewpoint:'🔭', lake:'💧',
  waterfall:'💦', island:'🏝️', desert:'🏜️', coast:'🌅', site:'🏛️', village:'🛖',
  mountain:'⛰️', hub:'🔄'
};
const KIND_NAME = {
  airport:'공항', city:'도시', hotel:'숙소', park:'국립공원', viewpoint:'전망대', lake:'호수·온천',
  waterfall:'폭포', island:'섬', desert:'사막·사구', coast:'해변', site:'문화유적', village:'마을',
  mountain:'산', hub:'환승'
};
const WEEKDAY = ['일','월','화','수','목','금','토'];
const PHOTOS = window.AFRICA_PHOTOS || {};

/* ══════════════════ 1. 기하 도우미 ══════════════════ */
const R = Math.PI / 180;
function slerp (a, b, t) {
  const φ1 = a[1] * R, λ1 = a[0] * R, φ2 = b[1] * R, λ2 = b[0] * R;
  const d = 2 * Math.asin(Math.min(1, Math.sqrt(
    Math.sin((φ2 - φ1) / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2)));
  if (!isFinite(d) || d < 1e-9) return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const A = Math.sin((1 - t) * d) / Math.sin(d), B = Math.sin(t * d) / Math.sin(d);
  const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
  const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
  const z = A * Math.sin(φ1) + B * Math.sin(φ2);
  return [Math.atan2(y, x) / R, Math.atan2(z, Math.sqrt(x * x + y * y)) / R];
}
function km (a, b) {
  const dLat = (b[1] - a[1]) * R, dLng = (b[0] - a[0]) * R;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * R) * Math.cos(b[1] * R) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}
function bearing (a, b) {
  const φ1 = a[1] * R, φ2 = b[1] * R, Δλ = (b[0] - a[0]) * R;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (Math.atan2(y, x) / R + 360) % 360;
}
function linePath (a, b) {
  const n = km(a, b) > 1500 ? 72 : 40;
  const out = [];
  for (let i = 0; i <= n; i++) out.push(slerp(a, b, i / n));
  return out;
}
/* 항공은 아치형 — 대권 중간점을 수직으로 밀어 부드러운 곡선을 만든다 */
function arcPath (a, b) {
  const d = km(a, b);
  if (d < 40) return linePath(a, b);
  const mid = slerp(a, b, 0.5);
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const k = Math.min(14, Math.max(0.35, Math.hypot(dx, dy) * 0.18));
  const c = [mid[0] - dy / len * k, mid[1] + dx / len * k];
  const n = 64, out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
              u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}
/* 같은 자리 사파리(종일 드라이브) — 작은 타원 궤적으로 표현 */
function loopPath (p) {
  const out = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48 * Math.PI * 2;
    out.push([p[0] + Math.cos(t) * 0.26, p[1] + Math.sin(t) * 0.17]);
  }
  return out;
}

/* ══════════════════ 2. 데이터 준비 ══════════════════ */
const PLACES = {};
Object.keys(TRIP.places).forEach(id => { PLACES[id] = Object.assign({ id }, TRIP.places[id]); });
Object.keys(TRIP.virtual).forEach(id => {
  const v = TRIP.virtual[id];
  const a = PLACES[v.between[0]], b = PLACES[v.between[1]];
  const p = slerp([a.lng, a.lat], [b.lng, b.lat], 0.5);
  PLACES[id] = { id, name:v.name, sub:v.sub, lng:p[0], lat:p[1], kind:v.kind, country:null, virtual:true, zoom:5 };
});

const DAYS = TRIP.days.slice().sort((a, b) => a.n - b.n);
const DAY_BY_N = Object.fromEntries(DAYS.map(d => [d.n, d]));
const PLACE_DAYS = {};
let TOTAL_KM = 0, SEG_COUNT = 0;

DAYS.forEach(day => {
  day._pins = [];
  day._modes = [];
  day._km = 0;
  day._segs = (day.segments || []).map((s, i) => {
    const A = PLACES[s.from], B = PLACES[s.to];
    const a = [A.lng, A.lat], b = [B.lng, B.lat];
    let path;
    if (s.loop) path = loopPath(a);
    else if (s.mode === 'flight') path = arcPath(a, b);
    else path = linePath(a, b);
    let cum = [0], len = 0;
    for (let k = 1; k < path.length; k++) {
      len += km(path[k - 1], path[k]);
      cum.push(len);
    }
    const d = s.loop ? 8 : km(a, b);
    if (!s.alt) { day._km += d; TOTAL_KM += d; SEG_COUNT++; }
    if (day._modes.indexOf(s.mode) < 0) day._modes.push(s.mode);
    [s.from, s.to].forEach(id => { if (day._pins.indexOf(id) < 0) day._pins.push(id); });
    (PLACE_DAYS[s.from] = PLACE_DAYS[s.from] || []).push(day.n);
    if (s.to !== s.from) (PLACE_DAYS[s.to] = PLACE_DAYS[s.to] || []).push(day.n);
    return { seg:s, path, cum, len, a, b, alt:!!s.alt, dist:d };
  });
  if (day.focus && PLACES[day.focus] && day._pins.indexOf(day.focus) < 0) day._pins.push(day.focus);
  if (day.stayPlace && PLACES[day.stayPlace]) {
    if (day._pins.indexOf(day.stayPlace) < 0) day._pins.push(day.stayPlace);
    (PLACE_DAYS[day.stayPlace] = PLACE_DAYS[day.stayPlace] || []).push(day.n);
  }
  if (!day._pins.length) day._pins = [];
});
Object.values(PLACE_DAYS).forEach(arr => {
  const uniq = arr.filter((v, i) => arr.indexOf(v) === i).sort((a, b) => a - b);
  arr.length = 0; arr.push.apply(arr, uniq);
});

/* 지도에 그릴 이동 구간 GeoJSON */
const ROUTE_FC = { type:'FeatureCollection', features: [] };
DAYS.forEach(day => {
  day._segs.forEach((s, i) => {
    ROUTE_FC.features.push({
      type:'Feature', properties:{ day:day.n, mode:s.seg.mode, alt:s.alt, idx:i },
      geometry:{ type:'LineString', coordinates:s.path }
    });
  });
});
const PLACE_FC = { type:'FeatureCollection', features: Object.values(PLACES)
  .filter(p => !p.virtual)
  .map(p => ({ type:'Feature', properties:{ id:p.id, name:p.name, kind:p.kind, c:p.country || '' },
    geometry:{ type:'Point', coordinates:[p.lng, p.lat] } })) };
const HUB_FC = { type:'FeatureCollection', features: Object.values(PLACES)
  .filter(p => p.virtual)
  .map(p => ({ type:'Feature', properties:{ id:p.id, name:p.name },
    geometry:{ type:'Point', coordinates:[p.lng, p.lat] } })) };

/* ══════════════════ 3. 상태 ══════════════════ */
const state = {
  view:'all', day:null, country:'all',
  camera3d:true, basemap:'satlabel', rotate:false,
  startDate: (function () { try { return localStorage.getItem('africa25.start') || ''; } catch (e) { return ''; } })(),
  focusPlace:null
};
window.__state = state;
window.__mapState = { ready:false, idle:false, terrain:false, playing:false, zoom:null, pitch:null };

/* ══════════════════ 4. 배경지도 · 지도 초기화 ══════════════════ */
const SAT   = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const LBL   = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const DEM   = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{y}/{x}.png';
const OSM_T = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TOPO  = 'https://tile.opentopomap.org/{z}/{x}/{y}.png';
const DARK_B = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const DARK_R = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}';
const PHYS  = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}';
const RELIEF= 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}';
const HILL  = 'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}';

const BASEMAPS = [
  { id:'satlabel', label:'🛰️ 위성 + 라벨',  layers:['satellite','labels'],  credit:'Esri World Imagery + Reference' },
  { id:'sat',      label:'🛰️ 위성 (라벨 없음)', layers:['satellite'],      credit:'Esri World Imagery' },
  { id:'terrain',  label:'⛰️ 지형도 (라벨 없음)', layers:['phys','relief','hill'], credit:'Esri Physical · Shaded Relief · Hillshade' },
  { id:'topo',     label:'🗺️ 지형도 (OpenTopo)', layers:['topo'],          credit:'© OpenTopoMap (CC-BY-SA)' },
  { id:'osm',      label:'🗺️ OSM 표준',     layers:['osm'],               credit:'© OpenStreetMap contributors' },
  { id:'dark',     label:'🌙 어두운 지도',   layers:['darkB','darkR'],      credit:'Esri Dark Gray Canvas' }
];
const BASE_LAYERS = ['osm','topo','phys','relief','hill','satellite','labels','darkB','darkR'];

/* 지도를 못 그리는 기기(WebGL 꺼짐·엔진 차단)에서도 일정 목록·상세는 쓰도록 빈 지도 대역을 둔다 */
let MAP_LIVE = false;
let MAP_FAIL = '';
function mapStub () {
  const fixed = { getLayer:() => null, getSource:() => null, getBearing:() => 0, getZoom:() => 2.8,
    getPitch:() => 0, getTerrain:() => null, getContainer:() => document.getElementById('map') };
  return new Proxy({}, { get:(t, k) => (k in fixed ? fixed[k] : () => undefined) });
}
function webglOK () {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch (e) { return false; }
}
const map = (function makeMap () {
  if (typeof maplibregl === 'undefined') { MAP_FAIL = 'lib'; return mapStub(); }
  if (!webglOK()) { MAP_FAIL = 'webgl'; return mapStub(); }
  try {
  const m = new maplibregl.Map({
  container: 'map',
  style: {
    version: 8,
    sources: {
      osm:{ type:'raster', tiles:[OSM_T], tileSize:256, minzoom:0, maxzoom:19, attribution:'© OpenStreetMap' },
      topo:{ type:'raster', tiles:[TOPO], tileSize:256, minzoom:0, maxzoom:17, attribution:'© OpenTopoMap' },
      satellite:{ type:'raster', tiles:[SAT], tileSize:256, minzoom:0, maxzoom:19, attribution:'Esri World Imagery' },
      labels:{ type:'raster', tiles:[LBL], tileSize:256, minzoom:0, maxzoom:19, attribution:'Esri Reference' },
      darkB:{ type:'raster', tiles:[DARK_B], tileSize:256, minzoom:0, maxzoom:16, attribution:'Esri Dark Gray' },
      darkR:{ type:'raster', tiles:[DARK_R], tileSize:256, minzoom:0, maxzoom:16, attribution:'Esri Dark Gray Ref' },
      phys:{ type:'raster', tiles:[PHYS], tileSize:256, minzoom:0, maxzoom:8, attribution:'Esri Physical Map' },
      relief:{ type:'raster', tiles:[RELIEF], tileSize:256, minzoom:0, maxzoom:10, attribution:'Esri Shaded Relief' },
      hill:{ type:'raster', tiles:[HILL], tileSize:256, minzoom:0, maxzoom:13, attribution:'Esri Hillshade' },
      terrainSource:{ type:'raster-dem', tiles:[DEM], tileSize:256, encoding:'terrarium', minzoom:0, maxzoom:15,
        attribution:'Terrain: Mapzen / AWS' }
    },
    layers: [
      { id:'bg', type:'background', paint:{ 'background-color':'#08121a' } },
      { id:'osm', type:'raster', source:'osm', layout:{ visibility:'none' }, paint:{ 'raster-fade-duration':80 } },
      { id:'topo', type:'raster', source:'topo', layout:{ visibility:'none' }, paint:{ 'raster-fade-duration':80 } },
      { id:'satellite', type:'raster', source:'satellite', paint:{ 'raster-fade-duration':80 } },
      { id:'labels', type:'raster', source:'labels', paint:{ 'raster-opacity':0.95, 'raster-fade-duration':80 } },
      { id:'darkB', type:'raster', source:'darkB', layout:{ visibility:'none' }, paint:{ 'raster-fade-duration':80 } },
      { id:'darkR', type:'raster', source:'darkR', layout:{ visibility:'none' }, paint:{ 'raster-opacity':0.95, 'raster-fade-duration':80 } },
      { id:'phys', type:'raster', source:'phys', layout:{ visibility:'none' },
        paint:{ 'raster-opacity':['interpolate',['linear'],['zoom'],0,1,7,1,8.5,0] } },
      { id:'relief', type:'raster', source:'relief', layout:{ visibility:'none' },
        paint:{ 'raster-opacity':['interpolate',['linear'],['zoom'],0,0,7,0,8.5,1], 'raster-contrast':0.22, 'raster-saturation':0.4 } },
      { id:'hill', type:'raster', source:'hill', layout:{ visibility:'none' },
        paint:{ 'raster-opacity':['interpolate',['linear'],['zoom'],0,0,8,0,9.5,0.3,13,0.28] } }
    ]
  },
  center:[21, -5], zoom:2.8, pitch:0, bearing:0,
  maxPitch:78, minZoom:0, maxZoom:17, renderWorldCopies:false,
  antialias:true, attributionControl:false, fadeDuration:80,
  pixelRatio: Math.min(window.devicePixelRatio || 1, 2)
  });
  MAP_LIVE = true;
  return m;
  } catch (e) {
    MAP_FAIL = 'webgl';
    window.__mapErrors = [String((e && e.message) || e)];
    return mapStub();
  }
})();
window.__map = map;
window.__mapState.mapFail = MAP_FAIL;
if (MAP_LIVE) map.addControl(new maplibregl.NavigationControl({ showCompass:false }), 'bottom-left');

/* ══════════════════ 5. 레이어 ══════════════════ */
function chevronImage () {
  const s = 34, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(4,12,18,.85)'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(10, 9); g.lineTo(23, 17); g.lineTo(10, 25); g.stroke();
  g.strokeStyle = '#ffffff'; g.lineWidth = 3.6;
  g.beginPath(); g.moveTo(10, 9); g.lineTo(23, 17); g.lineTo(10, 25); g.stroke();
  return g.getImageData(0, 0, s, s);
}

function buildLayers () {
  map.addSource('routes', { type:'geojson', data:ROUTE_FC });
  map.addSource('places', { type:'geojson', data:PLACE_FC });
  map.addSource('hubs',   { type:'geojson', data:HUB_FC });

  const modeOf = m => ['==', ['get', 'mode'], m];

  /* 25일 전체를 흐리게 — 배경 맥락 */
  map.addLayer({
    id:'r-dim', type:'line', source:'routes',
    filter:['all', ['!=', ['get','alt'], true]],
    layout:{ 'line-cap':'round', 'line-join':'round' },
    paint:{ 'line-color':'#a9c2d3', 'line-width':['interpolate',['linear'],['zoom'],2,1.1,6,1.7],
      'line-opacity':['interpolate',['linear'],['zoom'],2,0.20,7,0.12] }
  });

  /* 선택 일차의 구간 — 모드별 색·선 스타일 + 발광 */
  Object.keys(MODES).forEach(m => {
    const cfg = MODES[m];
    map.addLayer({
      id:'r-glow-' + m, type:'line', source:'routes',
      filter:['all', modeOf(m), ['!=', ['get','alt'], true]],
      layout:{ 'line-cap':'round', 'line-join':'round' },
      paint:{ 'line-color':cfg.color, 'line-width':['interpolate',['linear'],['zoom'],2,9,7,13,12,16],
        'line-opacity':0.32, 'line-blur':7 }
    });
    map.addLayer({
      id:'r-line-' + m, type:'line', source:'routes',
      filter:['all', modeOf(m), ['!=', ['get','alt'], true]],
      layout:{ 'line-cap':'round', 'line-join':'round' },
      paint:Object.assign({ 'line-color':cfg.color,
        'line-width':['interpolate',['linear'],['zoom'],2,cfg.width - 0.6,7,cfg.width + 0.6,12,cfg.width + 1.4] },
        cfg.dash ? { 'line-dasharray':cfg.dash } : {})
    });
  });

  /* 선택 옵션(대체 일정) — 점선 회색 */
  map.addLayer({
    id:'r-alt', type:'line', source:'routes',
    filter:['==', ['get','alt'], true],
    layout:{ 'line-cap':'round', 'line-join':'round' },
    paint:{ 'line-color':'#9fb6c8', 'line-width':1.8, 'line-dasharray':[1.2, 1.6], 'line-opacity':0.55 }
  });

  /* 방향 화살표 */
  if (!map.hasImage('chev')) map.addImage('chev', chevronImage());
  map.addLayer({
    id:'r-arrow', type:'symbol', source:'routes',
    filter:['all', ['!=', ['get','alt'], true]],
    layout:{ 'symbol-placement':'line', 'symbol-spacing':78, 'icon-image':'chev', 'icon-size':0.62,
      'icon-rotation-alignment':'map', 'icon-allow-overlap':true, 'icon-ignore-placement':true,
      'icon-padding':0, visibility:'visible' },
    paint:{ 'icon-opacity':0.92 }
  });

  /* 모든 지점 점 */
  map.addLayer({
    id:'place-dot', type:'circle', source:'places', minzoom:2.4,
    paint:{
      'circle-radius':['interpolate',['linear'],['zoom'],2.4,2.6,6,4.4,10,6.2],
      'circle-color':['match', ['get','c'],
        'kr','#8ea6b8','ke','#ff8a5c','tz','#43d6a4','zn','#5ad1c9',
        'zw','#ffc247','bw','#b98cff','na','#ff6f9c','za','#5aa9ff','#9fb6c8'],
      'circle-stroke-width':['interpolate',['linear'],['zoom'],2.4,0.7,8,1.4],
      'circle-stroke-color':'rgba(255,255,255,.85)',
      'circle-opacity':0.9
    }
  });
  map.addLayer({
    id:'hub-dot', type:'circle', source:'hubs',
    paint:{ 'circle-radius':4, 'circle-color':'#0e1b25', 'circle-stroke-width':1.4,
      'circle-stroke-color':'rgba(255,255,255,.55)', 'circle-opacity':0.9 }
  });

  setRouteFilter();
}

/* 선택 상태에 따라 어떤 구간을 강조할지 결정 */
function setRouteFilter () {
  if (!map.getLayer('r-line-flight')) return;
  const d = state.view === 'day' ? state.day : null;
  const dayF = d ? ['==', ['get','day'], d] : ['!=', ['get','day'], -1];
  const modes = Object.keys(MODES);
  modes.forEach(m => {
    ['r-line-', 'r-glow-'].forEach(pre => {
      map.setFilter(pre + m, ['all', ['==', ['get','mode'], m], ['!=', ['get','alt'], true], dayF]);
    });
  });
  map.setFilter('r-arrow', ['all', ['!=', ['get','alt'], true], dayF]);
  map.setFilter('r-dim', d
    ? ['all', ['!=', ['get','alt'], true], ['!=', ['get','day'], d]]
    : ['all', ['==', ['get','day'], -1]]);
  /* 전체 보기에서는 모든 구간이 주인공 — 발광을 조금 약하게 */
  const glow = d ? 0.34 : 0.2;
  modes.forEach(m => { if (map.getLayer('r-glow-' + m)) map.setPaintProperty('r-glow-' + m, 'line-opacity', glow); });
}

/* ══════════════════ 6. 마커 ══════════════════ */
let markers = [];
let activeMarkerId = null;

function clearMarkers () {
  markers.forEach(m => m.remove());
  markers = [];
  activeMarkerId = null;
}

function renderMarkers () {
  clearMarkers();
  if (!MAP_LIVE || state.view !== 'day') return;
  const day = DAY_BY_N[state.day];
  if (!day) return;
  const isStay = id => id === day.stayPlace;
  const shown = [];
  day._pins.forEach(id => {
    const p = PLACES[id];
    if (!p) return;
    /* 같은 자리에 겹치는 지점(예: 공원과 공원 안 롯지)은 하나만 표시한다 */
    const dup = shown.some(s => km([s.p.lng, s.p.lat], [p.lng, p.lat]) < 1.6);
    if (dup) return;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'place-marker' + (isStay(id) ? ' stay' : '');
    el.dataset.place = id;
    const icon = isStay(id) ? '🛏️' : (KIND_ICON[p.kind] || '📍');
    el.innerHTML = '<span class="pm-dot' + (isStay(id) ? ' stay' : '') + '">' + icon + '</span>' +
      '<span class="pm-label">' + esc(shortName(p.name)) + '</span>';
    el.addEventListener('click', ev => { ev.stopPropagation(); focusPlace(id); });
    const mk = new maplibregl.Marker({ element: el, anchor:'center' }).setLngLat([p.lng, p.lat]).addTo(map);
    markers.push(mk);
    shown.push({ id, p });
  });
  updateMarkerSides();
}

function shortName (n) {
  return n.replace(/^BEST WESTERN PLUS /, 'BEST WESTERN ')
          .replace(/ 또는 동급$/, '');
}

function updateMarkerSides () {
  if (!MAP_LIVE || !markers.length) return;
  const box = map.getContainer().getBoundingClientRect();
  const w = box.width;
  const card = document.getElementById('dayCard');
  const limit = (card && !isMobile()) ? card.getBoundingClientRect().left - box.left - 8 : w - 150;
  const items = [];
  markers.forEach(mk => {
    const el = mk.getElement();
    const id = el.dataset.place;
    const p = PLACES[id];
    if (!p) return;
    const x = map.project([p.lng, p.lat]).x;
    el.classList.toggle('flip', x > limit - 160);
    el.classList.toggle('active', id === activeMarkerId);
    const lbl = el.querySelector('.pm-label');
    lbl.classList.remove('hide');
    items.push({ el, lbl });
  });
  /* 이웃한 지점의 이름이 겹치면 위아래로 비켜 놓고, 그래도 겹치면 감춘다 */
  const hit = (a, b) => !(a.right < b.left - 2 || a.left > b.right + 2 || a.bottom < b.top - 1 || a.top > b.bottom + 1);
  const dotOf = it => it.el.querySelector('.pm-dot');
  const placed = [];
  items.forEach(it => { const d = dotOf(it); if (d) placed.push({ r:d.getBoundingClientRect(), own:d }); });
  items.forEach(it => {
    const lbl = it.lbl;
    const own = dotOf(it);
    lbl.style.top = '';
    lbl.classList.remove('hide');
    let r = lbl.getBoundingClientRect();
    if (!r.width) return;
    const obs = placed.filter(p => p.own !== own).map(p => p.r).filter(b => b.width);
    if (obs.some(s => hit(r, s))) { lbl.style.top = 'calc(50% + 18px)'; r = lbl.getBoundingClientRect(); }
    if (obs.some(s => hit(r, s))) { lbl.style.top = 'calc(50% - 18px)'; r = lbl.getBoundingClientRect(); }
    if (obs.some(s => hit(r, s))) lbl.classList.add('hide');
    else placed.push({ r, own:null });
  });
}

/* 지점 팝업 */
function focusPlace (id) {
  const p = PLACES[id];
  if (!p) return;
  if (!MAP_LIVE) { toast(p.name + ' · 지도를 그릴 수 없는 기기라 위치 이동은 쉬어요'); return; }
  if (isMobile()) closeSheet();
  state.focusPlace = id;
  activeMarkerId = id;
  updateMarkerSides();
  const z = Math.min(12.6, Math.max(p.zoom || 12, 11.8));
  map.flyTo({ center:[p.lng, p.lat], zoom:z, pitch: state.camera3d ? 55 : 0,
    bearing: state.camera3d ? map.getBearing() : 0, duration:900, essential:true, curve:1.3 });
  const days = (PLACE_DAYS[id] || []).map(n => n + '일차').join(' · ');
  const c = p.country ? COUNTRY[p.country] : null;
  const html = '<div class="pp-wrap">' +
    '<span class="pp-name">' + esc(p.name) + '</span>' +
    (p.sub ? '<span class="pp-sub">' + esc(p.sub) + '</span>' : '') +
    '<div class="pp-meta">' + (c ? '<span class="pp-tag">' + c.flag + ' ' + esc(c.short) + '</span>' : '') +
      '<span class="pp-tag">' + (KIND_ICON[p.kind] || '📍') + ' ' + esc(KIND_NAME[p.kind] || '지점') + '</span></div>' +
    (days ? '<div class="pp-days">방문 ' + esc(days) + '</div>' : '') +
    '<div class="pp-coord">📍 ' + dmLatLng(p.lat, p.lng) + ' <small>(' + decLatLng(p.lat, p.lng) + ')</small></div>' +
    (PHOTOS[id] && PHOTOS[id].file ? '<img class="pp-img" loading="lazy" decoding="async" width="320" height="200" alt="' + esc(p.name) + ' 사진" src="' + photoSrc(PHOTOS[id].file, 400) + '">' +
      '<div class="pp-credit">' + photoCredit(PHOTOS[id]) + '</div>' : '') +
    '<a class="pp-gm" href="' + gmapURL(id) + '" target="_blank" rel="noopener">구글 지도에서 보기 ↗</a>' +
    '</div>';
  new maplibregl.Popup({ closeButton:true, offset:18, maxWidth:'300px', className:'trip-pop' })
    .setLngLat([p.lng, p.lat]).setHTML(html).addTo(map);
}

/* ══════════════════ 7. 날짜 ══════════════════ */
function dayDate (n) {
  if (!state.startDate) return null;
  const d = new Date(state.startDate + 'T00:00:00');
  if (isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + (n - 1));
  return d;
}
function md (d) { return (d.getMonth() + 1) + '.' + d.getDate(); }
function wd (d) { return WEEKDAY[d.getDay()]; }
function setStart (v) {
  state.startDate = v || '';
  try { v ? localStorage.setItem('africa25.start', v) : localStorage.removeItem('africa25.start'); } catch (e) {}
  ['startDate', 'mStart', 'sStart'].forEach(id => { const el = document.getElementById(id); if (el) el.value = state.startDate; });
  renderDateBits();
  const sb = document.getElementById('sched');
  if (sb && !sb.hidden) renderSched();
}
function renderDateBits () {
  const first = dayDate(1), last = dayDate(25);
  const note = document.getElementById('departNote');
  if (first) {
    note.textContent = md(first) + '(' + wd(first) + ') 출발 → ' + md(last) + '(' + wd(last) + ') 귀국 · 25일';
    note.classList.add('on');
  } else {
    note.textContent = '출발일을 고르면 25일 전체에 날짜·요일이 붙습니다';
    note.classList.remove('on');
  }
  renderList();
  if (state.view === 'day') { renderCard(); } else { renderOverview(); }
  renderMobileSelect();
}

/* ══════════════════ 8. UI 렌더 ══════════════════ */
function esc (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}
function flagsOf (day) {
  return day.countries.map(c => COUNTRY[c] ? COUNTRY[c].flag : '').join('');
}

function renderChips () {
  const box = document.getElementById('countryChips');
  const mbox = document.getElementById('mChips');
  const counts = {};
  DAYS.forEach(d => d.countries.forEach(c => { counts[c] = (counts[c] || 0) + 1; }));
  const make = (id, name, flag, cnt) =>
    '<button class="chip' + (state.country === id ? ' active' : '') + '" data-c="' + id + '" type="button"' +
      (id === 'zn' ? ' title="잔지바르는 탄자니아의 반자치 지역(국가 아님)"' : '') + '>' +
      (flag ? '<span>' + flag + '</span>' : '') + esc(name) + '<span class="cnt">' + cnt + '</span></button>';
  let h = make('all', '전체', '', 25);
  TRIP.countries.forEach(c => { if (counts[c.id]) h += make(c.id, c.short, c.flag, counts[c.id]); });
  box.innerHTML = h;
  if (mbox) mbox.innerHTML = h;
  [box, mbox].forEach(b => {
    if (!b) return;
    b.querySelectorAll('.chip').forEach(ch => ch.addEventListener('click', () => setCountry(ch.dataset.c)));
  });
}

function setCountry (id) {
  state.country = id;
  renderChips();
  const list = filteredDays();
  renderList();
  if (!list.length) return;
  if (state.view === 'all') return;
  if (!list.some(d => d.n === state.day)) selectDay(list[0].n, { silentChip:true });
}

function filteredDays () {
  return state.country === 'all' ? DAYS : DAYS.filter(d => d.countries.indexOf(state.country) >= 0);
}

function renderList () {
  const box = document.getElementById('dayList');
  const list = filteredDays();
  const countText = document.getElementById('countText');
  const distText = document.getElementById('distText');
  if (countText) countText.innerHTML = state.country === 'all'
    ? '25일 전체 · 이동 <b>' + SEG_COUNT + '</b>구간'
    : '<b>' + list.length + '</b>일 · ' + esc(COUNTRY[state.country].short);
  if (distText) distText.textContent = '총 이동 약 ' + Math.round(TOTAL_KM).toLocaleString('ko-KR') + ' km';

  if (!list.length) { box.innerHTML = '<div class="empty">이 국가의 일정이 없습니다.</div>'; return; }
  box.innerHTML = list.map(d => {
    const dt = dayDate(d.n);
    const w = dt ? wd(dt) : '';
    const weekend = dt && (dt.getDay() === 0 || dt.getDay() === 6);
    return '<button class="day-item' + (state.view === 'day' && state.day === d.n ? ' active' : '') +
      (player.on && player.day === d.n ? ' playing' : '') + '" type="button" data-day="' + d.n + '">' +
      '<span class="di-no"><b>' + d.n + '</b><small>일차</small></span>' +
      '<span class="di-main">' +
        '<span class="di-top"><span class="di-title">' + esc(d.title) + '</span>' +
          (dt ? '<span class="di-wd' + (weekend ? ' weekend' : '') + '">' + md(dt) + ' ' + w + '</span>' : '') +
        '</span>' +
        '<span class="di-route">' + esc(d.route) + '</span>' +
        '<span class="di-stay">🛏️ ' + esc(d.stay) + '</span>' +
      '</span>' +
      '<span class="di-flags">' + flagsOf(d) + '</span>' +
    '</button>';
  }).join('');
  box.querySelectorAll('.day-item').forEach(b => b.addEventListener('click', () => selectDay(+b.dataset.day)));
}

function renderMobileSelect () {
  const sel = document.getElementById('mDay');
  if (!sel) return;
  const list = filteredDays();
  sel.innerHTML = '<option value="all">전체 25일 루트</option>' + list.map(d => {
    const dt = dayDate(d.n);
    return '<option value="' + d.n + '">' + d.n + '일차' + (dt ? ' (' + md(dt) + ' ' + wd(dt) + ')' : '') +
      ' · ' + esc(d.title) + '</option>';
  }).join('');
  sel.value = state.view === 'day' ? String(state.day) : 'all';
}

function modePills (day) {
  return day._modes.map(m => {
    const cfg = MODES[m];
    return '<span class="mode-pill" style="--c:' + cfg.color + '">' + cfg.icon + ' ' + cfg.label + '</span>';
  }).join('');
}

function legsHTML (day) {
  if (!day._segs.length) {
    return '<div class="dc-sec"><h3>이동</h3><ul><li>이 날은 이동 없이 ' +
      esc(day.stayPlace ? PLACES[day.stayPlace].name : day.area) + '에서 머뭅니다.</li></ul></div>';
  }
  return '<div class="dc-sec"><h3>이동 구간 · ' + day._segs.filter(s => !s.alt).length + '개</h3><ol class="legs">' +
    day._segs.map((s, i) => {
      const cfg = MODES[s.seg.mode];
      return '<li><button class="leg-btn' + (s.alt ? ' leg-alt' : '') + '" type="button" data-day="' + day.n +
        '" data-seg="' + i + '">' +
        '<span class="leg-ic" style="--c:' + cfg.color + '">' + cfg.icon + '</span>' +
        '<span class="leg-tx"><b>' + esc(s.seg.label) + '</b>' +
        (s.seg.note ? '<small>' + esc(s.seg.note) + '</small>' : '') + '</span>' +
      '</button></li>';
    }).join('') + '</ol></div>';
}

/* ══════════════════ 좌표 · 사진 · 구글 지도 ══════════════════ */
/* 도·분 표기: 앱 좌표가 약 0.01° 근사치라 초(″)는 쓰지 않는다 */
function dm (v, pos, neg) {
  const a = Math.abs(v);
  let d = Math.floor(a), m = Math.round((a - d) * 60);
  if (m === 60) { d += 1; m = 0; }
  return d + '°' + (m < 10 ? '0' : '') + m + '′' + (v >= 0 ? pos : neg);
}
function dmLatLng (lat, lng) { return dm(lat, 'N', 'S') + ' ' + dm(lng, 'E', 'W'); }
function decLatLng (lat, lng) { return lat.toFixed(3) + ', ' + lng.toFixed(3); }
function gmapURL (id) {
  const p = PLACES[id], ph = PHOTOS[id];
  const q = ph && ph.q ? ph.q : p.lat.toFixed(4) + ',' + p.lng.toFixed(4);
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
}
const LIC_URL = {
  'CC BY 2.0':'https://creativecommons.org/licenses/by/2.0/',
  'CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 2.0':'https://creativecommons.org/licenses/by-sa/2.0/',
  'CC BY-SA 3.0':'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC0':'https://creativecommons.org/publicdomain/zero/1.0/'
};
function photoSrc (file, w) {
  return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=' + w;
}
function photoPage (file) {
  return 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file.replace(/ /g, '_'));
}
function photoCredit (ph) {
  const lic = LIC_URL[ph.lic] ? '<a href="' + LIC_URL[ph.lic] + '" target="_blank" rel="noopener">' + esc(ph.lic) + '</a>' : esc(ph.lic);
  const when = ph.date ? (/^업로드/.test(ph.date) ? ph.date : '촬영 ' + ph.date) : '촬영일 정보 없음';
  return (ph.cap ? '<b class="pl-cap">' + esc(ph.cap) + '</b> · ' : '') + '📷 ' + (ph.by ? esc(ph.by) : '작가는 원본 페이지 참조') + ' · ' + lic + ' · ' + esc(when) +
    ' · <a href="' + photoPage(ph.file) + '" target="_blank" rel="noopener">위키미디어 공용 원본</a>';
}
const NO_PHOTO_KIND = { hotel:1, airport:1, hub:1 };
function placeRow (id, isStay) {
  const p = PLACES[id];
  const ph = PHOTOS[id];
  const icon = isStay ? '🛏️' : (KIND_ICON[p.kind] || '📍');
  const coord = '<span class="pl-coord" title="위도·경도 (지도 시각화용 근사치)">📍 ' + dmLatLng(p.lat, p.lng) +
    ' <small>(' + decLatLng(p.lat, p.lng) + ')</small></span>';
  const acts = '<div class="pl-acts">' +
      '<button class="pl-btn" type="button" data-place="' + id + '">지도에서 보기</button>' +
      '<a class="pl-btn gm" href="' + gmapURL(id) + '" target="_blank" rel="noopener" ' +
        'aria-label="' + esc(p.name) + ' 구글 지도 새 탭으로 열기">구글 지도 ↗</a>' +
    '</div>';
  const photo = ph && ph.file && !p.virtual ?
    '<figure class="pl-fig"><img loading="lazy" decoding="async" width="640" height="400" alt="' + esc(p.name) + ' 사진" ' +
      'src="' + photoSrc(ph.file, 640) + '"><figcaption>' + photoCredit(ph) + '</figcaption></figure>' : '';
  return '<div class="pl-card' + (photo ? ' has-photo' : '') + '">' + photo +
    '<div class="pl-body"><b class="pl-name">' + icon + ' ' + esc(p.name) + '</b>' +
      (p.sub ? '<small class="pl-sub">' + esc(p.sub) + '</small>' : '') + coord + acts + '</div></div>';
}
function placesHTML (day) {
  const pins = day._pins.filter(id => PLACES[id]);
  const sights = pins.filter(id => !NO_PHOTO_KIND[PLACES[id].kind] && id !== day.stayPlace);
  const others = pins.filter(id => sights.indexOf(id) < 0);
  return '<div class="dc-sec"><h3>명소 사진 · 위치 · ' + pins.length + '곳</h3>' +
    (sights.length ? '<div class="pl-list">' + sights.map(id => placeRow(id, false)).join('') + '</div>' : '') +
    (others.length ? '<div class="pl-list compact">' + others.map(id => placeRow(id, id === day.stayPlace)).join('') + '</div>' : '') +
    '<p class="pl-note">좌표는 지도 시각화용 근사치(약 0.01°)입니다. 사진은 위키미디어 공용의 재사용 허용 사진이며, ' +
      '구글 지도는 새 탭에서 열립니다.</p></div>';
}

function cardHTML (day) {
  const dt = dayDate(day.n);
  const c = day.countries.map(x => COUNTRY[x]).filter(Boolean);
  const dlabel = dt ? md(dt) + ' (' + wd(dt) + ')' : '';
  const inc = day.included || [], opt = day.optional || [], tips = day.tips || [];
  return '<div class="dc-head">' +
      '<span class="dc-badge">제' + day.n + '일차</span>' +
      (dlabel ? '<span class="dc-date">' + dlabel + '</span>' : '') +
      '<span class="dc-flags">' + flagsOf(day) + '</span>' +
      '<button class="dc-hd-play" type="button" data-play="1">▶ 이 날 이동 재생</button>' +
      '<button class="dc-hd-btn" type="button" data-share="1" title="이 일차를 바로 여는 링크">🔗 링크</button>' +
      '<button class="dc-hd-btn m-only" type="button" data-all="1">☰ 전체</button>' +
    '</div>' +
    '<h2 class="dc-title">' + esc(day.title) + '</h2>' +
    '<div class="dc-route">' + esc(day.route) + '</div>' +
    '<div class="dc-modes">' + modePills(day) + '</div>' +
    '<div class="dc-secs">' +
      legsHTML(day) +
      (inc.length ? '<div class="dc-sec"><h3>포함 일정</h3><ul>' +
        inc.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') +
      (opt.length ? '<div class="dc-sec"><h3>자유 · 선택 일정</h3><ul class="opt">' +
        opt.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') +
      '<div class="dc-sec"><h3>숙소 · 식사</h3><div class="kv">' +
        '<div><span>숙소</span><b class="stay">' + esc(day.stay) + '</b></div>' +
        '<div><span>식사</span><b>조 ' + esc(day.meals.b) + ' · 중 ' + esc(day.meals.l) + ' · 석 ' + esc(day.meals.d) + '</b></div>' +
      '</div></div>' +
      (tips.length ? '<div class="dc-sec"><h3>준비물 · 유의사항</h3><ul class="tips">' +
        tips.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') +
      placesHTML(day) +
    '</div>' +
    '<div class="dc-foot-note">' + c.map(x => x.flag + ' ' + esc(x.name)).join(' · ') +
      ' · 좌표는 근사치입니다.</div>';
}

/* 국가별 체류 일차를 "2~4일차" 처럼 구간으로 묶는다 */
function countryRanges (cid) {
  const ns = DAYS.filter(d => d.countries.indexOf(cid) >= 0).map(d => d.n);
  const out = [];
  ns.forEach(n => {
    const last = out[out.length - 1];
    if (last && n === last[1] + 1) last[1] = n; else out.push([n, n]);
  });
  return out.map(r => r[0] === r[1] ? r[0] + '일차' : r[0] + '~' + r[1] + '일차').join(' · ');
}

function overviewHTML () {
  return '<div class="dc-head">' +
      '<span class="dc-badge">전체</span>' +
      '<span class="dc-date">24박 25일</span>' +
      '<span class="dc-flags">🌍</span>' +
      '<button class="dc-hd-btn" type="button" data-sched="1" style="margin-left:auto">📋 25일 일정표</button>' +
    '</div>' +
    '<h2 class="dc-title">아프리카 7개국 25일 세미프리</h2>' +
    '<div class="dc-route">인천 → 케냐 → 탄자니아 → 잔지바르 → 짐바브웨 → 보츠와나 → 나미비아 → 남아공 → 인천</div>' +
    '<div class="dc-modes">' + Object.keys(MODES).map(m => {
      const cfg = MODES[m];
      return '<span class="mode-pill" style="--c:' + cfg.color + '">' + cfg.icon + ' ' + cfg.label + '</span>';
    }).join('') + '</div>' +
    '<div class="dc-secs">' +
      '<div class="dc-sec"><h3>한눈에</h3><div class="kv">' +
        '<div><span>기간</span><b>25일 · 24박</b></div>' +
        '<div><span>나라</span><b>6개국 + 잔지바르</b></div>' +
        '<div><span>이동</span><b>' + SEG_COUNT + '개 구간 · 약 ' + Math.round(TOTAL_KM).toLocaleString('ko-KR') + ' km</b></div>' +
        '<div><span>지점</span><b>' + Object.keys(TRIP.places).length + '곳 (공항·숙소·국립공원·폭포·사구)</b></div>' +
      '</div></div>' +
      '<div class="dc-note">상품명은 ‘7개국’이지만 <b>잔지바르는 탄자니아에 속한 반자치 지역</b>이에요. ' +
        '국가 기준으로는 케냐·탄자니아·짐바브웨·보츠와나·나미비아·남아공 6개국입니다.</div>' +
      '<div class="dc-sec"><h3>나라별 일정</h3><ul class="ctry-list">' +
        TRIP.countries.map(c => '<li><span class="cflag">' + c.flag + '</span>' +
          '<b style="color:' + c.color + '">' + esc(c.short) + '</b>' +
          '<span class="cdays">' + countryRanges(c.id) + '</span></li>').join('') +
      '</ul></div>' +
      '<div class="dc-sec"><h3>이렇게 보세요</h3><ul>' +
        '<li>목록에서 일차를 고르면 그날의 이동 구간이 지도에 강조됩니다.</li>' +
        '<li><b>▶ 이동 재생</b>을 누르면 이동 순서대로 3D 지형 위를 따라갑니다.</li>' +
        '<li>출발일을 넣으면 25일 전체에 실제 날짜·요일이 붙습니다.</li>' +
        '<li><b>📋 25일 일정표</b>에서 전체 일정을 표로 보고 인쇄할 수 있습니다.</li>' +
        '<li><b>🔗 링크</b>로 보고 있는 일차를 바로 여는 주소를 보낼 수 있습니다.</li>' +
      '</ul></div>' +
    '</div>';
}

function bindCardActions (root) {
  if (!root) return;
  root.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => startPlayback()));
  root.querySelectorAll('[data-share]').forEach(b => b.addEventListener('click', shareLink));
  root.querySelectorAll('[data-all]').forEach(b => b.addEventListener('click', () => selectAll({ keepSheet:true })));
  root.querySelectorAll('[data-sched]').forEach(b => b.addEventListener('click', openSched));
  root.querySelectorAll('.leg-btn').forEach(b => b.addEventListener('click', () =>
    focusSegment(+b.dataset.day, +b.dataset.seg)));
  root.querySelectorAll('.poi-chip, .pl-btn[data-place]').forEach(b => b.addEventListener('click', () => focusPlace(b.dataset.place)));
  root.querySelectorAll('.pl-fig img').forEach(img => img.addEventListener('error', () => {
    const f = img.closest('.pl-fig');
    if (f) { img.remove(); f.classList.add('broken'); f.insertAdjacentHTML('afterbegin', '<span class="pl-broken">사진을 불러오지 못했어요. 아래 원본 링크로 볼 수 있어요.</span>'); }
  }, { once:true }));
}

function renderCard () {
  const card = document.getElementById('dayCard');
  if (!card) return;
  if (state.view === 'all') { card.innerHTML = '<div class="dc-scroll">' + overviewHTML() + '</div>'; bindCardActions(card); return; }
  const day = DAY_BY_N[state.day];
  if (!day) return;
  card.innerHTML = '<div class="dc-scroll">' + cardHTML(day) + '</div>';
  bindCardActions(card);
}
function renderOverview () { renderCard(); }

function renderSheet () {
  const body = document.getElementById('sheetBody');
  if (!body) return;
  if (state.view === 'all') { body.innerHTML = overviewHTML(); bindCardActions(body); return; }
  const day = DAY_BY_N[state.day];
  if (!day) return;
  body.innerHTML = cardHTML(day);
  bindCardActions(body);
  body.scrollTop = 0;
}

/* ══════════════════ 9. 카메라 ══════════════════ */
function isMobile () { return window.matchMedia('(max-width: 1024px)').matches; }
function mtH () {
  const el = document.getElementById('mobileTop');
  return el && el.offsetHeight ? el.offsetHeight : 150;
}
function peekH () {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--peek'));
  return isFinite(v) && v > 0 ? v : 176;
}
function pad () {
  if (isMobile()) return { top:mtH() + 10, bottom:peekH() + 66, left:34, right:34 };
  return { top:86, bottom:74, left:48, right:452 };
}
function boundsOf (pts) {
  const b = new maplibregl.LngLatBounds();
  pts.forEach(p => b.extend([p.lng, p.lat]));
  return b;
}
/* 기복(pitch)이 있는 지도는 cameraForBounds 로 한 번에 맞지 않는다.
   평면 기준 카메라를 출발점으로 삼고, 표본점의 실제 화면 좌표를 재어
   중심을 옮기고 줌을 줄이는 일을 몇 번 반복해 화면 안에 꼭 맞춘다. */
function fitCamera (pts, opts) {
  const o = opts || {};
  if (!MAP_LIVE || !pts.length) return null;
  const b = boundsOf(pts);
  const padding = o.padding || pad();
  const maxZoom = o.maxZoom || 11.5;
  const pitch = o.pitch != null ? o.pitch : (state.camera3d ? 46 : 0);
  const bearing = o.bearing || 0;
  const cam = map.cameraForBounds(b, { padding, maxZoom });
  if (!cam) return null;
  const c = Array.isArray(cam.center) ? cam.center : [cam.center.lng, cam.center.lat];
  let center = [c[0], c[1]];
  let zoom = Math.min(cam.zoom, maxZoom);
  const w = map.getContainer().clientWidth, h = map.getContainer().clientHeight;
  const sw = b.getSouthWest(), ne = b.getNorthEast();
  const samples = [];
  [sw.lng, (sw.lng + ne.lng) / 2, ne.lng].forEach(x =>
    [sw.lat, (sw.lat + ne.lat) / 2, ne.lat].forEach(y => samples.push([x, y])));
  const ax0 = padding.left, ax1 = w - padding.right;
  const ay0 = padding.top, ay1 = h - padding.bottom;
  const availW = Math.max(80, ax1 - ax0), availH = Math.max(80, ay1 - ay0);
  for (let i = 0; i < 7; i++) {
    map.jumpTo({ center, zoom, pitch, bearing });
    let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
    samples.forEach(pt => {
      const p = map.project(pt);
      minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x);
      miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y);
    });
    const bw = Math.max(1, maxx - minx), bh = Math.max(1, maxy - miny);
    const over = Math.max(bw / availW, bh / availH);
    const inside = minx >= ax0 - 6 && maxx <= ax1 + 6 && miny >= ay0 - 6 && maxy <= ay1 + 6;
    if (inside && over < 1.04) break;
    const dz = Math.max(-1.1, Math.min(0.4, Math.log2(Math.max(over, 0.9))));
    zoom = Math.max(1, zoom - dz);
    const dx = (minx + maxx) / 2 - (ax0 + ax1) / 2;
    const dy = (miny + maxy) / 2 - (ay0 + ay1) / 2;
    map.jumpTo({ center });
    const cc = map.unproject([w / 2 + dx, h / 2 + dy]);
    center = [cc.lng, cc.lat];
  }
  map.jumpTo({ center, zoom, pitch, bearing });
  return { center, zoom:Math.max(1, zoom), pitch, bearing };
}
function zoomForKm (d) {
  if (d < 3) return 13;
  if (d < 12) return 11.8;
  if (d < 40) return 10.4;
  if (d < 120) return 8.8;
  if (d < 400) return 7.1;
  if (d < 900) return 5.8;
  if (d < 2000) return 4.6;
  if (d < 4000) return 3.8;
  return 3.0;
}

function flyDay (day) {
  const pts = day._pins.map(id => PLACES[id]).filter(Boolean);
  if (!pts.length) return;
  if (pts.length === 1) {
    map.flyTo({ center:[pts[0].lng, pts[0].lat], zoom: Math.min(pts[0].zoom || 11, 11.2),
      pitch: state.camera3d ? 48 : 0, duration:1100, essential:true, curve:1.3 });
    return;
  }
  const cam = fitCamera(pts, { maxZoom:11.4 });
  if (!cam) return;
  map.flyTo({ center:cam.center, zoom:cam.zoom, pitch:cam.pitch, bearing:cam.bearing,
    duration:1050, essential:true, curve:1.25 });
}
function flyAll () {
  const pts = Object.values(PLACES).filter(p => !p.virtual);
  const cam = fitCamera(pts, { maxZoom:2.7, pitch:0, padding: isMobile()
    ? { top:mtH() + 4, bottom:peekH() + 60, left:16, right:16 } : { top:84, bottom:110, left:48, right:476 } });
  if (!cam) return;
  map.flyTo({ center:cam.center, zoom:cam.zoom, pitch:0, bearing:0, duration:1100, essential:true });
}

function focusSegment (dayN, idx) {
  const day = DAY_BY_N[dayN];
  if (!day) return;
  const s = day._segs[idx];
  if (!s) return;
  const pts = s.path.map(c => ({ lng:c[0], lat:c[1] }));
  const cam = fitCamera(pts, { maxZoom:11.8 });
  if (!cam) return;
  map.flyTo({ center:cam.center, zoom:cam.zoom, pitch:cam.pitch, bearing:cam.bearing,
    duration:950, essential:true });
}

/* ══════════════════ 10. 선택 ══════════════════ */
function selectDay (n, opts) {
  const o = opts || {};
  stopPlayback();
  state.view = 'day';
  state.day = n;
  state.focusPlace = null;
  setRouteFilter();
  renderMarkers();
  renderList();
  renderCard();
  renderSheet();
  renderMobileSelect();
  const allBtn = document.getElementById('allRoute');
  if (allBtn) allBtn.classList.remove('active');
  if (!o.silent) flyDay(DAY_BY_N[n]);
  if (!o.keepSheet) closeSheet();
  writeHash();
}

function selectAll (opts) {
  const o = opts || {};
  stopPlayback();
  state.view = 'all';
  state.day = null;
  state.focusPlace = null;
  clearMarkers();
  setRouteFilter();
  renderList();
  renderCard();
  renderSheet();
  renderMobileSelect();
  const allBtn = document.getElementById('allRoute');
  if (allBtn) allBtn.classList.add('active');
  if (!o.silent) flyAll();
  writeHash();
}

/* ══════════════════ 11. 이동 재생 ══════════════════ */
const player = { on:false, paused:false, seq:[], i:0, raf:null, marker:null, day:null, t0:0, dur:0, step:null, done:0 };

function buildSeq (mode) {
  const seq = [];
  const days = mode === 'day' ? [DAY_BY_N[state.day]] : DAYS;
  days.forEach(day => {
    if (!day) return;
    day._segs.forEach((s, i) => {
      if (s.alt) return;
      seq.push({ day:day.n, i, s });
    });
  });
  return seq;
}

function ensurePlayMarker (mode) {
  if (player.marker) player.marker.remove();
  const el = document.createElement('div');
  el.className = 'play-marker';
  el.innerHTML = '<span class="pv">' + (MODES[mode] || MODES.vehicle).icon + '</span>';
  player.marker = new maplibregl.Marker({ element:el, anchor:'center' }).setLngLat([0, 0]).addTo(map);
}

function pathPointAt (s, t) {
  const target = s.len * Math.min(1, Math.max(0, t));
  let lo = 0, hi = s.cum.length - 1;
  while (lo < hi - 1) {
    const midCount = (lo + hi) >> 1;
    if (s.cum[midCount] <= target) lo = midCount; else hi = midCount;
  }
  const span = s.cum[hi] - s.cum[lo] || 1;
  const f = (target - s.cum[lo]) / span;
  const a = s.path[lo], b = s.path[Math.min(hi, s.path.length - 1)];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

function banner (show, day, title, note, progress) {
  const b = document.getElementById('banner');
  if (!b) return;
  b.classList.toggle('show', !!show);
  if (!show) return;
  document.getElementById('bnDay').textContent = day ? '제' + day + '일차' : '전체 루트';
  document.getElementById('bnTitle').textContent = title || '';
  document.getElementById('bnNote').textContent = note || '';
  document.getElementById('bnBar').style.width = Math.round((progress || 0) * 100) + '%';
}

function startPlayback (mode) {
  if (!MAP_LIVE) { toast('지도를 그릴 수 없는 기기라 이동 재생은 쓸 수 없어요'); return; }
  closeSheet();
  let m = mode || (state.view === 'day' ? 'day' : 'all');
  if (m === 'day' && !state.day) m = 'all';
  const seq = buildSeq(m === 'day' ? 'day' : 'all');
  if (!seq.length) {
    banner(true, state.day, '이동이 없는 날', '숙소·도시에서 머무는 자유 일정입니다.', 1);
    if (state.view === 'day') flyDay(DAY_BY_N[state.day]);
    setTimeout(() => { if (!player.on) banner(false); }, 2600);
    return;
  }
  player.on = true; player.paused = false; player.seq = seq; player.i = 0; player.done = 0;
  player.mode = m;
  document.body.classList.add('playing');
  updatePlayButtons();
  runStep(0);
}

function playCamera (s) {
  const b = new maplibregl.LngLatBounds();
  s.path.forEach(c => b.extend(c));
  const padding = isMobile() ? { top:mtH() + 70, bottom:peekH() + 60, left:30, right:30 }
                             : { top:112, bottom:112, left:56, right:456 };
  const cam = map.cameraForBounds(b, { padding, maxZoom:11.4 });
  if (!cam) return { center:s.path[0], zoom:8 };
  const c = Array.isArray(cam.center) ? cam.center : [cam.center.lng, cam.center.lat];
  const zoom = Math.max(2.6, Math.min(cam.zoom, 9.2) - (state.camera3d ? 0.35 : 0));
  return { center:c, zoom };
}

function runStep (i) {
  if (!player.on) return;
  if (i >= player.seq.length) return finishPlayback();
  player.i = i;
  const item = player.seq[i];
  const day = DAY_BY_N[item.day];
  const s = item.s;

  if (player.day !== item.day) {
    player.day = item.day;
    state.view = 'day'; state.day = item.day;
    setRouteFilter(); renderMarkers(); renderList(); renderCard(); renderSheet(); renderMobileSelect();
    writeHash();
  }
  ensurePlayMarker(s.seg.mode);
  player.marker.setLngLat(s.path[0]);

  const zoom = zoomForKm(s.dist);
  const pitch = state.camera3d ? (s.dist > 80 ? 60 : 56) : 0;
  const brg = s.dist > 6 ? bearing(s.path[0], s.path[s.path.length - 1]) : map.getBearing();
  player.dur = Math.max(1300, Math.min(3800, 1000 + s.dist * 7));
  player.t0 = performance.now();
  player.step = { item, s, zoom };

  /* 구간의 처음과 끝이 한 화면에 들어오도록 맞춘 뒤 그 위로 3D 비행한다 */
  const cam = playCamera(s);
  map.easeTo({ center:cam.center, zoom:cam.zoom, pitch, bearing:brg,
    duration: player.dur, essential:true });

  const total = player.seq.length;
  banner(true, item.day, s.seg.label, s.seg.note, i / total);

  const tick = now => {
    if (!player.on) return;
    const t = Math.min(1, (now - player.t0) / player.dur);
    const p = pathPointAt(s, t);
    player.marker.setLngLat(p);
    document.getElementById('bnBar').style.width = Math.round(((i + t) / total) * 100) + '%';
    if (t < 1) { player.raf = requestAnimationFrame(tick); return; }
    player.raf = requestAnimationFrame(function wait (ts) {
      if (!player.on) return;
      player.waitUntil = player.waitUntil || ts + 420;
      if (ts < player.waitUntil) { player.raf = requestAnimationFrame(wait); return; }
      player.waitUntil = 0;
      runStep(i + 1);
    });
  };
  player.raf = requestAnimationFrame(tick);
}

function pausePlayback () {
  if (!player.on) return;
  player.paused = true;
  if (player.raf) cancelAnimationFrame(player.raf);
  player.raf = null;
  if (player.step) banner(true, player.step.item.day, player.step.s.seg.label,
    '일시정지 · 재생 버튼을 누르면 이어집니다.', null);
  else banner(true, player.day, '일시정지', '재생 버튼을 다시 누르면 이어집니다.', null);
  updatePlayButtons();
}
function resumePlayback () {
  if (!player.on) return;
  player.paused = false;
  player.waitUntil = 0;
  player.t0 = performance.now() - 0;   /* 현재 구간을 처음부터 이어서 */
  updatePlayButtons();
  if (player.step) {
    const { item, s } = player.step;
    const i = player.i, total = player.seq.length;
    banner(true, item.day, s.seg.label, s.seg.note, i / total);
    const restart = now => {
      if (!player.on || player.paused) return;
      player.t0 = now;
      const tick = ts => {
        if (!player.on || player.paused) return;
        const t = Math.min(1, (ts - player.t0) / player.dur);
        player.marker.setLngLat(pathPointAt(s, t));
        document.getElementById('bnBar').style.width = Math.round(((i + t) / total) * 100) + '%';
        if (t < 1) { player.raf = requestAnimationFrame(tick); return; }
        player.waitUntil = 0;
        setTimeout(() => { if (player.on) runStep(i + 1); }, 380);
      };
      player.raf = requestAnimationFrame(tick);
    };
    player.raf = requestAnimationFrame(restart);
  }
}
function finishPlayback () {
  player.done = 1;
  banner(true, player.day, '재생 완료', '▶ 를 다시 누르면 처음부터 재생합니다.', 1);
  setTimeout(() => {
    if (!player.on) banner(false);
  }, 3200);
  stopPlayback(true);
}
function stopPlayback (keepBanner) {
  player.on = false; player.paused = false;
  if (player.raf) cancelAnimationFrame(player.raf);
  player.raf = null; player.waitUntil = 0; player.step = null; player.day = null;
  document.body.classList.remove('playing');
  if (player.marker) { player.marker.remove(); player.marker = null; }
  if (!keepBanner) banner(false);
  updatePlayButtons();
  renderList();
}
function updatePlayButtons () {
  const lbl = document.getElementById('playLabel');
  const btn = document.getElementById('playBtn');
  const mbtn = document.getElementById('mPlay');
  const playing = player.on && !player.paused;
  if (btn) {
    btn.classList.toggle('playing', playing);
    btn.querySelector('.pi').textContent = playing ? '⏸' : '▶';
    if (lbl) lbl.textContent = playing ? '일시정지' : (player.on ? '이어서 재생' : '이동 재생');
  }
  if (mbtn) { mbtn.classList.toggle('playing', playing); mbtn.textContent = playing ? '⏸' : '▶'; }
}

function togglePlay () {
  if (player.on && !player.paused) pausePlayback();
  else if (player.on && player.paused) resumePlayback();
  else startPlayback();
}

/* ══════════════════ 12. 배경지도 · 시점 ══════════════════ */
function setBasemap (id) {
  const b = BASEMAPS.find(x => x.id === id) || BASEMAPS[0];
  BASE_LAYERS.forEach(l => { if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', b.layers.indexOf(l) >= 0 ? 'visible' : 'none'); });
  state.basemap = b.id;
  window.__mapState.basemap = b.id;
}
function setView (mode) {
  state.camera3d = mode === '3d';
  document.querySelectorAll('#viewSeg button').forEach(b => b.classList.toggle('active', b.dataset.view === mode));
  /* 지형을 새로 켜면 타일이 들어오며 카메라 애니메이션이 끊길 수 있어,
     이미 켜져 있으면 바로, 새로 켤 때는 잠깐 뒤에 기복을 올린다. */
  if (state.camera3d) {
    let fresh = false;
    try { fresh = !map.getTerrain(); } catch (e) { fresh = true; }
    if (fresh) {
      try { map.setTerrain({ source:'terrainSource', exaggeration:1.35 }); window.__mapState.terrain = true; }
      catch (e) { window.__mapState.terrain = false; }
    }
    const apply = () => { if (state.camera3d) map.easeTo({ pitch:52, duration:850, essential:true }); };
    fresh ? setTimeout(apply, 380) : apply();
  } else {
    try { map.setTerrain(null); } catch (e) {}
    window.__mapState.terrain = false;
    setTimeout(() => { if (!state.camera3d) map.easeTo({ pitch:0, bearing:0, duration:700, essential:true }); }, 60);
  }
}
/* ══════════════════ 위선·경선 격자 · 좌표 표시 ══════════════════
   적도·남북회귀선·본초자오선은 색을 달리해 구분한다.
   회귀선 위도는 23°26′(23.436°)로 둔다(자전축 기울기에 따라 해마다 아주 조금 변함). */
const TROPIC = 23.436;
const GRAT_SPECIAL = [
  { k:'eq',  lat:0,        name:'적도 0°' },
  { k:'trn', lat:TROPIC,   name:'북회귀선 23°26′N' },
  { k:'trs', lat:-TROPIC,  name:'남회귀선 23°26′S' }
];
let gratOn = false, gratStep = 0, gratMarkers = [];
function gratStepFor (z) { return z < 3.6 ? 10 : z < 5.6 ? 5 : z < 7.6 ? 1 : 0.5; }
function gratFC () {
  const z = map.getZoom();
  let step = gratStepFor(z);
  let w = -180, e = 180, sLat = -80, nLat = 80;
  if (step < 10) {
    const b = map.getBounds();
    const dx = (b.getEast() - b.getWest()) * 0.5, dy = (b.getNorth() - b.getSouth()) * 0.5;
    w = Math.max(-180, b.getWest() - dx); e = Math.min(180, b.getEast() + dx);
    sLat = Math.max(-80, b.getSouth() - dy); nLat = Math.min(80, b.getNorth() + dy);
    while (((e - w) / step + (nLat - sLat) / step) > 160) step *= 2;
  }
  gratStep = step;
  const f = [];
  const lng0 = Math.ceil(w / step) * step, lat0 = Math.ceil(sLat / step) * step;
  for (let x = lng0; x <= e + 1e-9; x += step) {
    const lng = +x.toFixed(4), pts = [];
    for (let y = sLat; y < nLat; y += Math.min(step, 5)) pts.push([lng, y]);
    pts.push([lng, nLat]);
    f.push({ type:'Feature', properties:{ k: lng === 0 ? 'pm' : 'g' }, geometry:{ type:'LineString', coordinates:pts } });
  }
  for (let y = lat0; y <= nLat + 1e-9; y += step) {
    const lat = +y.toFixed(4); if (lat === 0) continue;
    const pts = [];
    for (let x = w; x < e; x += Math.min(step, 5)) pts.push([x, lat]);
    pts.push([e, lat]);
    f.push({ type:'Feature', properties:{ k:'g' }, geometry:{ type:'LineString', coordinates:pts } });
  }
  GRAT_SPECIAL.forEach(sp => {
    const pts = []; for (let x = -180; x < 180; x += 5) pts.push([x, sp.lat]); pts.push([180, sp.lat]);
    f.push({ type:'Feature', properties:{ k:sp.k }, geometry:{ type:'LineString', coordinates:pts } });
  });
  return { type:'FeatureCollection', features:f };
}
function buildGratLayers () {
  if (map.getSource('grat')) return;
  map.addSource('grat', { type:'geojson', data:{ type:'FeatureCollection', features:[] } });
  const before = map.getLayer('r-dim') ? 'r-dim' : undefined;
  map.addLayer({ id:'grat-line', type:'line', source:'grat', filter:['==', ['get', 'k'], 'g'],
    layout:{ visibility:'none' },
    paint:{ 'line-color':'#ffffff', 'line-opacity':0.32, 'line-width':0.8 } }, before);
  map.addLayer({ id:'grat-special', type:'line', source:'grat', filter:['!=', ['get', 'k'], 'g'],
    layout:{ visibility:'none' },
    paint:{
      'line-color':['match', ['get', 'k'], 'eq', '#ff6b5e', 'pm', '#7fc8ff', '#ffd36b'],
      'line-opacity':0.9,
      'line-width':['match', ['get', 'k'], 'eq', 2, 1.6],
      'line-dasharray':['match', ['get', 'k'], 'eq', ['literal', [1, 0]], 'pm', ['literal', [1, 0]], ['literal', [4, 3]]]
    } }, before);
}
function gratLabel (txt, cls) {
  const el = document.createElement('div');
  el.className = 'grat-lbl' + (cls ? ' ' + cls : '');
  el.textContent = txt;
  return el;
}
function fmtDeg (v, pos, neg) {
  if (v === 0) return '0°';
  const a = Math.abs(v);
  return (a % 1 ? a.toFixed(1) : a) + '°' + (v > 0 ? pos : neg);
}
function updateGrat () {
  if (!MAP_LIVE || !gratOn || !map.getSource('grat')) return;
  map.getSource('grat').setData(gratFC());
  gratMarkers.forEach(m => m.remove()); gratMarkers = [];
  const c = map.getCenter(), b = map.getBounds(), step = gratStep;
  const add = (lng, lat, txt, cls) => {
    const vert = cls === 'lng' || cls === 'sp-pm';
    gratMarkers.push(new maplibregl.Marker({ element:gratLabel(txt, cls), anchor: vert ? 'bottom' : 'left',
      offset: vert ? [0, -3] : [4, 0] }).setLngLat([lng, lat]).addTo(map));
  };
  for (let y = Math.ceil(b.getSouth() / step) * step; y <= b.getNorth() + 1e-9; y += step) {
    const lat = +y.toFixed(4);
    if (lat === 0 || Math.abs(lat) > 80) continue;
    add(c.lng, lat, fmtDeg(lat, 'N', 'S'));
  }
  GRAT_SPECIAL.forEach(sp => { if (sp.lat >= b.getSouth() && sp.lat <= b.getNorth()) add(c.lng, sp.lat, sp.name, 'sp-' + sp.k); });
  for (let x = Math.ceil(b.getWest() / step) * step; x <= b.getEast() + 1e-9; x += step) {
    const lng = +x.toFixed(4);
    if (lng === 0) { add(0, c.lat, '본초자오선 0°', 'sp-pm'); continue; }
    if (Math.abs(lng) > 180) continue;
    add(lng, c.lat, fmtDeg(lng, 'E', 'W'), 'lng');
  }
}
function setGrat (on) {
  gratOn = !!on && MAP_LIVE;
  const btn = document.getElementById('gratBtn');
  if (btn) btn.setAttribute('aria-pressed', String(gratOn));
  if (MAP_LIVE) {
    buildGratLayers();
    ['grat-line', 'grat-special'].forEach(l => { if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', gratOn ? 'visible' : 'none'); });
  }
  if (gratOn) updateGrat(); else { gratMarkers.forEach(m => m.remove()); gratMarkers = []; }
  const pill = document.getElementById('coordPill');
  if (pill) pill.hidden = !gratOn;
  document.body.classList.toggle('grat-on', gratOn);
  updateCoordPill();
  try { localStorage.setItem('africa25.grat', gratOn ? '1' : '0'); } catch (e) {}
}
let pillCursor = null, pillRAF = 0;
function updateCoordPill () {
  if (pillRAF) return;
  pillRAF = requestAnimationFrame(() => {
    pillRAF = 0;
    const pill = document.getElementById('coordPill');
    if (!pill || pill.hidden || !MAP_LIVE) return;
    const ll = pillCursor || map.getCenter();
    pill.innerHTML = '<b>' + (pillCursor ? '커서' : '중심') + '</b> ' + dmLatLng(ll.lat, ll.lng) +
      ' <small>' + decLatLng(ll.lat, ll.lng) + '</small>';
  });
}
/* 나침반: 지도의 방위각만큼 바늘을 반대로 돌려 빨간 쪽이 늘 북쪽을 가리키게 한다 */
function updateCompass () {
  const svg = document.getElementById('northNeedle'), btn = document.getElementById('northBtn');
  if (!svg || !btn) return;
  const b = MAP_LIVE ? map.getBearing() : 0;
  svg.style.transform = 'rotate(' + (-b) + 'deg)';
  const d = ((b % 360) + 360) % 360;
  const off = d > 0.5 && d < 359.5;
  btn.classList.toggle('off-north', off);
  btn.title = off ? '누르면 위쪽이 정북이 됩니다 (지금 ' + Math.round(d) + '° 회전)' : '위쪽이 정북입니다';
}
function resetNorth () {
  if (!MAP_LIVE) return;
  if (state.rotate) stopRotate();
  map.easeTo({ bearing:0, duration:600, essential:true });
}
let rotateRAF = null;
function startRotate () {
  if (rotateRAF) return;
  const step = () => {
    if (!state.rotate) { rotateRAF = null; return; }
    map.setBearing(map.getBearing() + 0.06);
    rotateRAF = requestAnimationFrame(step);
  };
  rotateRAF = requestAnimationFrame(step);
}
function stopRotate () {
  state.rotate = false;
  if (rotateRAF) cancelAnimationFrame(rotateRAF);
  rotateRAF = null;
  document.getElementById('rotateBtn').setAttribute('aria-pressed', 'false');
}

/* ══════════════════ 13. 시트(모바일) ══════════════════ */
function sheetLabel (open) {
  const b = document.getElementById('shClose'), h = document.getElementById('shHint');
  if (b) { b.textContent = open ? '▾ 접기' : '▴ 펼치기'; b.setAttribute('aria-expanded', String(open)); }
  if (h) h.textContent = !MAP_LIVE ? '지도 없이 일정 목록과 상세를 보여 드려요'
    : open ? '아래로 밀거나 ‘접기’를 누르면 지도가 보여요' : '위로 밀거나 ‘펼치기’를 누르면 상세가 보여요';
}
function openSheet () {
  const sh = document.getElementById('sheet'), sc = document.getElementById('scrim');
  sh.classList.add('open');
  if (sc) sc.classList.add('show');
  sheetLabel(true);
}
function closeSheet () {
  if (!MAP_LIVE) return;               /* 지도가 없으면 시트가 곧 본문이라 접지 않는다 */
  const sh = document.getElementById('sheet'), sc = document.getElementById('scrim');
  if (!sh) return;
  sh.classList.remove('open');
  if (sc) sc.classList.remove('show');
  sheetLabel(false);
}

/* ══════════════════ 13-1. 링크 · 알림 ══════════════════ */
let hashReady = false;
function hashString () { return state.view === 'day' && state.day ? 'day=' + state.day : ''; }
function writeHash () {
  if (!hashReady) return;
  const h = hashString();
  const url = location.pathname + location.search + (h ? '#' + h : '');
  try { history.replaceState(null, '', url); } catch (e) {}
}
function readHash () {
  const m = /(?:^|[#&])day=(\d{1,2})/.exec(location.hash || '');
  const n = m ? +m[1] : null;
  return n && DAY_BY_N[n] ? n : null;
}
function applyHash (fly) {
  const n = readHash();
  if (n) { if (state.view !== 'day' || state.day !== n) selectDay(n, { silent:!fly }); }
  else if (state.view === 'day' && /^#?$/.test(location.hash)) selectAll({ silent:!fly });
}
function linkURL () {
  const h = hashString();
  return location.origin + location.pathname + (h ? '#' + h : '');
}
let toastT = null;
function toast (msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}
function shareLink () {
  const url = linkURL();
  const day = state.view === 'day' ? DAY_BY_N[state.day] : null;
  const title = day ? '아프리카 25일 · ' + day.n + '일차 ' + day.title : '아프리카 25일 3D 일정 지도';
  if (isMobile() && navigator.share) {
    navigator.share({ title, url }).catch(() => {});
    return;
  }
  const done = () => toast('링크를 복사했어요' + (day ? ' · ' + day.n + '일차가 바로 열립니다' : ''));
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(done, () => window.prompt('이 주소를 복사하세요', url));
  } else {
    window.prompt('이 주소를 복사하세요', url);
  }
}

/* ══════════════════ 13-2. 25일 일정표 ══════════════════ */
let schedReturn = null;
function schedHTML () {
  let prevC = null;
  const rows = DAYS.map(d => {
    const dt = dayDate(d.n);
    const we = dt && (dt.getDay() === 0 || dt.getDay() === 6);
    const main = d.countries[d.countries.length - 1];
    const brk = prevC !== null && main !== prevC;
    prevC = main;
    const modes = d._modes.map(m => '<span title="' + esc(MODES[m].label) + '">' + MODES[m].icon + ' ' + esc(MODES[m].label) + '</span>').join('<br>');
    return '<tr data-day="' + d.n + '" tabindex="0" class="' + (brk ? 'ctry-break' : '') +
        (state.view === 'day' && state.day === d.n ? ' active' : '') + '">' +
      '<td class="sc-no">' + d.n + '일차' + (dt ? '<small class="' + (we ? 'we' : '') + '">' + md(dt) + ' (' + wd(dt) + ')</small>' : '') + '</td>' +
      '<td class="sc-flags" data-k="나라">' + flagsOf(d) + ' ' + esc(d.countries.map(c => COUNTRY[c] ? COUNTRY[c].short : '').join('→')) + '</td>' +
      '<td><span class="sc-title">' + esc(d.title) + '</span><span class="sc-route">' + esc(d.route) + '</span></td>' +
      '<td class="sc-modes" data-k="이동">' + (modes || '이동 없음') + '</td>' +
      '<td class="sc-stay" data-k="숙소">' + esc(d.stay) + '</td>' +
      '<td class="sc-meal" data-k="식사">조 ' + esc(d.meals.b) + ' · 중 ' + esc(d.meals.l) + ' · 석 ' + esc(d.meals.d) + '</td>' +
    '</tr>';
  }).join('');
  const first = dayDate(1), last = dayDate(25);
  return '<table class="sc-table"><thead><tr><th>일차</th><th>나라</th><th>주요 일정 · 이동 경로</th><th>이동 수단</th><th>숙소</th><th>식사</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<p class="sc-print-note">' + esc(TRIP.meta.route) + (first ? ' · ' + md(first) + '(' + wd(first) + ') 출발 → ' + md(last) + '(' + wd(last) + ') 귀국' : '') +
    ' · 출처: ' + esc(TRIP.meta.source) + ' · 숙소는 ‘또는 동급’ 기준</p>';
}
function renderSched () {
  const box = document.getElementById('schedBody');
  if (!box) return;
  box.innerHTML = schedHTML();
  box.querySelectorAll('tr[data-day]').forEach(tr => {
    const go = () => { closeSched(true); selectDay(+tr.dataset.day); };
    tr.addEventListener('click', go);
    tr.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
  });
}
function openSched () {
  const box = document.getElementById('sched');
  if (!box) return;
  stopPlayback();
  schedReturn = document.activeElement;
  const s3 = document.getElementById('sStart');
  if (s3) s3.value = state.startDate;
  renderSched();
  box.hidden = false;
  document.body.classList.add('sched-open');
  const act = box.querySelector('tr.active');
  if (act) act.scrollIntoView({ block:'center' });
  const x = document.getElementById('schedClose');
  if (x) x.focus();
}
function closeSched (skipFocus) {
  const box = document.getElementById('sched');
  if (!box || box.hidden) return;
  box.hidden = true;
  document.body.classList.remove('sched-open');
  if (!skipFocus && schedReturn && schedReturn.focus) schedReturn.focus();
}
function printSched () {
  renderSched();
  document.body.classList.add('printing');
  const off = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', off); };
  window.addEventListener('afterprint', off);
  setTimeout(() => { window.print(); setTimeout(off, 1500); }, 60);
}

/* ══════════════════ 14. 이벤트 ══════════════════ */
function wire () {
  const baseSel = document.getElementById('baseSel');
  baseSel.innerHTML = BASEMAPS.map(b => '<option value="' + b.id + '">' + b.label + '</option>').join('');
  baseSel.value = state.basemap;
  baseSel.addEventListener('change', () => setBasemap(baseSel.value));

  document.querySelectorAll('#viewSeg button').forEach(b =>
    b.addEventListener('click', () => setView(b.dataset.view)));

  document.getElementById('rotateBtn').addEventListener('click', ev => {
    state.rotate = !state.rotate;
    ev.currentTarget.setAttribute('aria-pressed', String(state.rotate));
    state.rotate ? startRotate() : stopRotate();
  });

  document.getElementById('northBtn').addEventListener('click', resetNorth);
  document.getElementById('gratBtn').addEventListener('click', () => setGrat(!gratOn));
  map.on('move', updateCoordPill);
  map.on('moveend', updateGrat);
  map.on('mousemove', ev => { if (!isMobile()) { pillCursor = ev.lngLat; updateCoordPill(); } });
  map.on('mouseout', () => { pillCursor = null; updateCoordPill(); });
  map.on('rotate', updateCompass);
  map.on('moveend', updateCompass);
  document.getElementById('prevDay').addEventListener('click', () => stepDay(-1));
  document.getElementById('nextDay').addEventListener('click', () => stepDay(1));
  document.getElementById('mPrev').addEventListener('click', () => stepDay(-1));
  document.getElementById('mNext').addEventListener('click', () => stepDay(1));
  document.getElementById('allRoute').addEventListener('click', () => selectAll());
  document.getElementById('playBtn').addEventListener('click', togglePlay);
  document.getElementById('mPlay').addEventListener('click', togglePlay);
  document.getElementById('bnStop').addEventListener('click', () => stopPlayback());

  ['startDate', 'mStart', 'sStart'].forEach(id => {
    const inp = document.getElementById(id);
    if (!inp) return;
    inp.value = state.startDate;
    inp.addEventListener('change', () => setStart(inp.value));
  });
  ['openSched', 'mSched'].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', openSched);
  });
  document.getElementById('schedClose').addEventListener('click', () => closeSched());
  document.getElementById('schedPrint').addEventListener('click', printSched);
  document.getElementById('sched').addEventListener('click', ev => { if (ev.target.id === 'sched') closeSched(); });
  window.addEventListener('hashchange', () => applyHash(true));
  document.getElementById('clearDate').addEventListener('click', () => setStart(''));

  document.getElementById('mDay').addEventListener('change', ev => {
    const v = ev.target.value;
    if (v === 'all') selectAll(); else selectDay(+v);
  });

  document.getElementById('shGrab').addEventListener('click', () => {
    const sh = document.getElementById('sheet');
    sh.classList.contains('open') ? closeSheet() : openSheet();
  });
  /* 손가락으로 끌어 올리고 내리기 */
  (function sheetDrag () {
    let startY = null;
    const pick = e => e.touches ? e.touches[0].clientY : e.clientY;
    const down = e => { startY = pick(e); };
    const up = e => {
      if (startY === null) return;
      const dy = (e.changedTouches ? e.changedTouches[0].clientY : e.clientY) - startY;
      if (dy < -26) openSheet(); else if (dy > 26) closeSheet();
      startY = null;
    };
    ['shGrab'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', down, { passive:true });
      el.addEventListener('touchend', up);
    });
    const head = document.querySelector('#sheet .sh-head');
    if (head) {
      head.addEventListener('touchstart', down, { passive:true });
      head.addEventListener('touchend', up);
    }
  })();
  document.getElementById('shClose').addEventListener('click', () => {
    document.getElementById('sheet').classList.contains('open') ? closeSheet() : openSheet();
  });
  document.getElementById('scrim').addEventListener('click', closeSheet);

  /* 지도 조작을 시작하면 자동 회전은 멈춘다 */
  map.on('dragstart', () => { if (state.rotate) stopRotate(); });
  map.on('moveend', () => { updateMarkerSides(); });
  map.on('zoomend', () => {
    window.__mapState.zoom = map.getZoom();
    window.__mapState.pitch = map.getPitch();
  });

  window.addEventListener('resize', () => { updateMarkerSides(); });
  document.addEventListener('keydown', ev => {
    const sb = document.getElementById('sched');
    if (sb && !sb.hidden) { if (ev.key === 'Escape') closeSched(); return; }
    if (ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
    /* 버튼에 초점이 있을 때 스페이스는 그 버튼을 누르는 키로 둔다 */
    if (ev.key === ' ' && ev.target && /BUTTON|A|TR/.test(ev.target.tagName)) return;
    if (ev.key === 'ArrowLeft') stepDay(-1);
    else if (ev.key === 'ArrowRight') stepDay(1);
    else if (ev.key === ' ') { ev.preventDefault(); togglePlay(); }
    else if (ev.key === 'Escape') { stopPlayback(); closeSheet(); }
  });
}

function stepDay (delta) {
  const list = filteredDays();
  if (!list.length) return;
  let idx = list.findIndex(d => d.n === state.day);
  if (idx < 0) idx = delta > 0 ? -1 : 0;
  const next = list[Math.min(list.length - 1, Math.max(0, idx + delta))];
  if (next) selectDay(next.n);
}

/* ══════════════════ 15. 데이터 검증(자체 점검) ══════════════════ */
window.__verify = function () {
  const errors = [];
  if (DAYS.length !== 25) errors.push('일차 수가 25가 아닙니다: ' + DAYS.length);
  DAYS.forEach((d, i) => {
    if (d.n !== i + 1) errors.push('일차 번호 불연속: ' + d.n);
    ['title', 'route', 'stay'].forEach(k => { if (!d[k]) errors.push(d.n + '일차 ' + k + ' 누락'); });
    if (!d.meals || !d.meals.b || !d.meals.l || !d.meals.d) errors.push(d.n + '일차 식사 누락');
    if (!Array.isArray(d.tips) || !d.tips.length) errors.push(d.n + '일차 유의사항 누락');
    if (!Array.isArray(d.included)) errors.push(d.n + '일차 포함일정 형식 오류');
    if (!Array.isArray(d.optional)) errors.push(d.n + '일차 자유일정 형식 오류');
    (d.segments || []).forEach((s, k) => {
      if (!MODES[s.mode]) errors.push(d.n + '일차 ' + k + ' 이동수단 오류: ' + s.mode);
      if (!PLACES[s.from]) errors.push(d.n + '일차 출발지 미정의: ' + s.from);
      if (!PLACES[s.to]) errors.push(d.n + '일차 도착지 미정의: ' + s.to);
    });
    d._pins.forEach(id => { if (!PLACES[id]) errors.push(d.n + '일차 지점 미정의: ' + id); });
  });
  Object.keys(PLACES).forEach(id => {
    const p = PLACES[id];
    if (typeof p.lng !== 'number' || typeof p.lat !== 'number' || !isFinite(p.lng) || !isFinite(p.lat))
      errors.push('좌표 오류: ' + id);
    if (p.lng < -180 || p.lng > 180 || p.lat < -90 || p.lat > 90) errors.push('좌표 범위 밖: ' + id);
  });
  return {
    ok: errors.length === 0,
    errors,
    stats: {
      days: DAYS.length,
      segments: SEG_COUNT,
      altSegments: DAYS.reduce((n, d) => n + d._segs.filter(s => s.alt).length, 0),
      places: Object.keys(TRIP.places).length,
      virtualPlaces: Object.keys(TRIP.virtual).length,
      km: Math.round(TOTAL_KM),
      modes: Object.keys(MODES).length
    }
  };
};

/* 첫 화면 — 아프리카 대륙을 3D로 내려본다(인천 구간은 동쪽 화면 밖으로 이어진다) */
function initialFrame () {
  const pts = Object.values(PLACES).filter(p => !p.virtual && p.id !== 'icn');
  const cam = fitCamera(pts, { maxZoom:3.0, pitch: state.camera3d ? 38 : 0,
    padding: isMobile() ? { top:mtH() + 4, bottom:peekH() + 60, left:26, right:26 } : { top:92, bottom:118, left:56, right:452 } });
  if (!cam) return;
  map.jumpTo({ center:cam.center, zoom:cam.zoom, pitch:cam.pitch, bearing:0 });
}

/* ══════════════════ 16. 시작 ══════════════════ */
const LOADER_HELP = {
  webgl: '<b>이 기기·브라우저에서는 3D 지도를 그릴 수 없어요.</b><br>그래픽 기능(WebGL)이 꺼져 있거나 지원되지 않습니다. ' +
         '크롬·엣지·삼성 인터넷 최신 버전으로 열거나, PC 크롬은 <b>설정 → 시스템 → ‘그래픽 가속 사용’</b>을 켜 주세요.<br>' +
         '일정 목록·상세·일정표는 지금도 볼 수 있습니다.',
  lib:   '<b>지도 엔진을 불러오지 못했어요.</b><br>인터넷이 끊겼거나 학교·회사망에서 막혀 있을 수 있습니다. ' +
         '다른 네트워크(휴대폰 데이터 등)로 다시 열어 주세요.<br>일정 목록·상세·일정표는 지금도 볼 수 있습니다.',
  slow:  '<b>지도를 불러오는 데 오래 걸리고 있어요.</b><br>와이파이가 느리면 위성 영상이 늦게 나옵니다. ' +
         '일정을 먼저 보면서 기다려도 됩니다.'
};
function hideLoader () {
  const loader = document.getElementById('loader');
  if (!loader || loader.classList.contains('hide')) return;
  loader.classList.add('hide');
  setTimeout(() => { loader.style.display = 'none'; }, 500);
}
function showLoaderHelp (kind) {
  const box = document.getElementById('loaderHelp'), loader = document.getElementById('loader');
  if (!box || !loader || loader.classList.contains('hide')) return;
  box.innerHTML = LOADER_HELP[kind] + '<div class="lh-actions">' +
    '<button type="button" class="primary" data-lh="list">' + (kind === 'slow' ? '일정 먼저 보기' : '일정 목록 보기') + '</button>' +
    '<button type="button" data-lh="sched">📋 일정표</button>' +
    '<button type="button" data-lh="retry">다시 시도</button></div>';
  box.hidden = false;
  if (kind !== 'slow') { const r = loader.querySelector('.ring'); if (r) r.style.display = 'none'; }
  const t = document.getElementById('loaderText');
  if (t && kind !== 'slow') t.style.display = 'none';
  box.querySelector('[data-lh="list"]').addEventListener('click', hideLoader);
  box.querySelector('[data-lh="sched"]').addEventListener('click', () => { hideLoader(); openSched(); });
  box.querySelector('[data-lh="retry"]').addEventListener('click', () => location.reload());
}
function watchTopHeight () {
  const el = document.getElementById('mobileTop');
  const set = () => { if (el && el.offsetHeight) document.documentElement.style.setProperty('--mt-h', el.offsetHeight + 'px'); };
  set();
  if (el && window.ResizeObserver) new ResizeObserver(set).observe(el);
  window.addEventListener('resize', set);
}

function boot () {
  watchTopHeight();
  if (!MAP_LIVE) document.body.classList.add('no-map');
  renderChips();
  renderList();
  renderMobileSelect();
  renderDateBits();
  wire();
  renderCard();
  renderSheet();

  /* 주소 끝 #day=5 로 그 일차를 바로 연다 */
  const startDay = readHash();
  if (startDay) selectDay(startDay, { silent:true });
  hashReady = true;

  if (!MAP_LIVE) {
    openSheet();
    showLoaderHelp(MAP_FAIL || 'webgl');
  } else {
    setTimeout(() => { if (!window.__mapState.ready) showLoaderHelp('slow'); }, 15000);
  }

  map.on('load', () => {
    buildLayers();
    buildGratLayers();
    setBasemap('satlabel');
    { let g = null; try { g = localStorage.getItem('africa25.grat'); } catch (e) {}
      setGrat(g === null ? !isMobile() : g === '1'); }
    setRouteFilter();
    window.__mapState.ready = true;
    hideLoader();
    setTimeout(() => {
      try { map.setTerrain({ source:'terrainSource', exaggeration:1.35 }); window.__mapState.terrain = true; }
      catch (e) { window.__mapState.terrain = false; }
      initialFrame();
      if (state.view === 'day' && state.day) { renderMarkers(); flyDay(DAY_BY_N[state.day]); }
    }, 500);
  });
  map.on('idle', () => { window.__mapState.idle = true; });

  /* 테스트·검증용 손잡이 */
  window.__app = {
    selectDay, selectAll, startPlayback, stopPlayback, togglePlay,
    pause: pausePlayback, resume: resumePlayback,
    setView, setBasemap, setStart, focusPlace, setGrat, dmLatLng, placesHTML, focusSegment, openSched, closeSched, shareLink,
    linkURL, mapLive: MAP_LIVE,
    state, player, days: DAYS, places: PLACES
  };
}
boot();
})();
