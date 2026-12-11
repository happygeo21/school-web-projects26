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

const map = new maplibregl.Map({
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
window.__map = map;
map.addControl(new maplibregl.NavigationControl({ visualizePitch:true }), 'bottom-left');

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
  if (state.view !== 'day') return;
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
    '</div>';
  new maplibregl.Popup({ closeButton:true, offset:18, maxWidth:'280px', className:'trip-pop' })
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
  const a = document.getElementById('startDate'), b = document.getElementById('mStart');
  if (a) a.value = state.startDate;
  if (b) b.value = state.startDate;
  renderDateBits();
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
    '<button class="chip' + (state.country === id ? ' active' : '') + '" data-c="' + id + '" type="button">' +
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

function poiChips (day) {
  return '<div class="dc-sec"><h3>지점 · ' + day._pins.length + '</h3><div class="poi-chips">' +
    day._pins.map(id => {
      const p = PLACES[id];
      if (!p) return '';
      const isStay = id === day.stayPlace;
      return '<button class="poi-chip' + (isStay ? ' stay' : '') + '" type="button" data-place="' + id + '">' +
        (isStay ? '🛏️' : (KIND_ICON[p.kind] || '📍')) + ' ' + esc(shortName(p.name)) + '</button>';
    }).join('') + '</div></div>';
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
      poiChips(day) +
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
    '</div>' +
    '<h2 class="dc-title">아프리카 7개국 25일 세미프리</h2>' +
    '<div class="dc-route">인천 → 케냐 → 탄자니아 → 잔지바르 → 짐바브웨 → 보츠와나 → 나미비아 → 남아공 → 인천</div>' +
    '<div class="dc-modes">' + Object.keys(MODES).map(m => {
      const cfg = MODES[m];
      return '<span class="mode-pill" style="--c:' + cfg.color + '">' + cfg.icon + ' ' + cfg.label + '</span>';
    }).join('') + '</div>' +
    '<div class="dc-secs">' +
      '<div class="dc-sec"><h3>한눈에</h3><div class="kv">' +
        '<div><span>기간</span><b>25일 · 24박 (8개 지역)</b></div>' +
        '<div><span>이동</span><b>' + SEG_COUNT + '개 구간 · 약 ' + Math.round(TOTAL_KM).toLocaleString('ko-KR') + ' km</b></div>' +
        '<div><span>지점</span><b>' + Object.keys(TRIP.places).length + '곳 (공항·숙소·국립공원·폭포·사구)</b></div>' +
      '</div></div>' +
      '<div class="dc-sec"><h3>나라별 일정</h3><ul class="ctry-list">' +
        TRIP.countries.map(c => '<li><span class="cflag">' + c.flag + '</span>' +
          '<b style="color:' + c.color + '">' + esc(c.short) + '</b>' +
          '<span class="cdays">' + countryRanges(c.id) + '</span></li>').join('') +
      '</ul></div>' +
      '<div class="dc-sec"><h3>이렇게 보세요</h3><ul>' +
        '<li>목록에서 일차를 고르면 그날의 이동 구간이 지도에 강조됩니다.</li>' +
        '<li><b>▶ 이동 재생</b>을 누르면 이동 순서대로 3D 지형 위를 따라갑니다.</li>' +
        '<li>출발일을 넣으면 25일 전체에 실제 날짜·요일이 붙습니다.</li>' +
      '</ul></div>' +
    '</div>';
}

function bindCardActions (root) {
  if (!root) return;
  root.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => startPlayback()));
  root.querySelectorAll('.leg-btn').forEach(b => b.addEventListener('click', () =>
    focusSegment(+b.dataset.day, +b.dataset.seg)));
  root.querySelectorAll('.poi-chip').forEach(b => b.addEventListener('click', () => focusPlace(b.dataset.place)));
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
function pad () {
  if (isMobile()) return { top:126, bottom:252, left:34, right:34 };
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
  if (!pts.length) return null;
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
    ? { top:130, bottom:250, left:16, right:16 } : { top:84, bottom:110, left:48, right:476 } });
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
  const padding = isMobile() ? { top:150, bottom:250, left:30, right:30 }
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
function openSheet () {
  const sh = document.getElementById('sheet'), sc = document.getElementById('scrim');
  sh.classList.add('open');
  if (sc) sc.classList.add('show');
}
function closeSheet () {
  const sh = document.getElementById('sheet'), sc = document.getElementById('scrim');
  sh.classList.remove('open');
  if (sc) sc.classList.remove('show');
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

  document.getElementById('prevDay').addEventListener('click', () => stepDay(-1));
  document.getElementById('nextDay').addEventListener('click', () => stepDay(1));
  document.getElementById('mPrev').addEventListener('click', () => stepDay(-1));
  document.getElementById('mNext').addEventListener('click', () => stepDay(1));
  document.getElementById('allRoute').addEventListener('click', () => selectAll());
  document.getElementById('playBtn').addEventListener('click', togglePlay);
  document.getElementById('mPlay').addEventListener('click', togglePlay);
  document.getElementById('bnStop').addEventListener('click', () => stopPlayback());

  const s1 = document.getElementById('startDate'), s2 = document.getElementById('mStart');
  [s1, s2].forEach(inp => {
    inp.value = state.startDate;
    inp.addEventListener('change', () => setStart(inp.value));
  });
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
  document.getElementById('shClose').addEventListener('click', closeSheet);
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
    if (ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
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
    padding: isMobile() ? { top:130, bottom:250, left:26, right:26 } : { top:92, bottom:118, left:56, right:452 } });
  if (!cam) return;
  map.jumpTo({ center:cam.center, zoom:cam.zoom, pitch:cam.pitch, bearing:0 });
}

/* ══════════════════ 16. 시작 ══════════════════ */
function boot () {
  renderChips();
  renderList();
  renderMobileSelect();
  renderDateBits();
  wire();
  renderCard();
  renderSheet();

  map.on('load', () => {
    buildLayers();
    setBasemap('satlabel');
    setRouteFilter();
    window.__mapState.ready = true;
    const loader = document.getElementById('loader');
    loader.classList.add('hide');
    setTimeout(() => { loader.style.display = 'none'; }, 500);
    setTimeout(() => {
      try { map.setTerrain({ source:'terrainSource', exaggeration:1.35 }); window.__mapState.terrain = true; }
      catch (e) { window.__mapState.terrain = false; }
      initialFrame();
    }, 500);
  });
  map.on('idle', () => { window.__mapState.idle = true; });

  /* 테스트·검증용 손잡이 */
  window.__app = {
    selectDay, selectAll, startPlayback, stopPlayback, togglePlay,
    pause: pausePlayback, resume: resumePlayback,
    setView, setBasemap, setStart, focusPlace, focusSegment,
    state, player, days: DAYS, places: PLACES
  };
}
boot();
})();
