/* 세계 모듈 — 데이터·검색 규칙·필터·지도 레이어는 기존 「하늘에서 읽는 세계」와 같다 */
import { assetUrl } from '../core/assets.mjs';
import { resolveWorld } from '../core/url.mjs';
import { SEARCH_EXTRA } from './world-search.mjs';

/* global DATA */
const RANK = { cap: 1, met: 2, sec: 3, third: 3, ind: 3, tour: 4 };
const GROUP = { cap: 'cap', met: 'met', sec: 'city', third: 'city', ind: 'ind', tour: 'tour' };
const COLOR = { cap: '#ffc247', met: '#5aa9ff', city: '#43d6a4', ind: '#ff8a5c', tour: '#b98cff' };
const TYPE_COLOR = ['match', ['get', 'type'], 'cap', COLOR.cap, 'met', COLOR.met, 'ind', COLOR.ind, 'tour', COLOR.tour, COLOR.city];
const TYPES = [['all', '전체'], ['cap', '수도'], ['met', '주요 도시'], ['city', '제2·3도시'], ['ind', '공업·항구'], ['tour', '관광·지형']];
const GROWTH = [['up', '성장 전망 (+5% 초과)'], ['flat', '정체 전망 (±5% 이내)'], ['down', '감소 전망 (−5% 미만)']];
const DOTS = [['city-r1', 1, 0], ['city-r2', 2, 2.2], ['city-r3', 3, 3.4], ['city-r4', 4, 4.8]];
const NONE = '__none__';
/* 설명문에 함께 적힌 새 이름·옛 이름과 답이 바로 드러나는 지역명 — 이름을 숨길 때 같이 가린다 */
const OLD_NAME = { kyiv: ['키예프'], hochiminh: ['사이공'], portelizabeth: ['그케베라'], luxor: ['테베'], newdelhi: ['델리'], budapest: ['페스트'], guangzhou: ['캔톤'], fukuoka: ['하카타'], yeosu: ['여천'],
  porto: ['포트'], plze: ['필스너', '필젠'], bruges: ['브뤼헤', '제브뤼헤'], mosul: ['니네베'], tunis: ['카르타고'], ostrava: ['오스트라비체'] };
/* 도시 이름이 나라 이름 속에 들어가 일부만 가리면 빈칸 채우기가 되는 곳 — 나라 이름을 통째로 가린다 */
const NAME_PARTS = { porto: ['포르투갈'], algiers: ['알제리'] };

const norm = v => String(v == null ? '' : v).toLowerCase().replace(/[\s\u00b7.,\-_()[\]{}'"’`~!?/:;+&|<>]+/g, '');
const words = v => String(v == null ? '' : v).toLowerCase().split(/[\s\u00b7.,\-_()[\]{}'"’`~!?/:;+&|<>]+/).filter(Boolean);
export const unChange = c => (c.un ? (c.un.p50 / c.un.p25 - 1) * 100 : null);
const growthOf = c => { const g = unChange(c); return g === null ? '' : g > 5 ? 'up' : g < -5 ? 'down' : 'flat'; };
function popText (k) {
  const n = k * 1000;
  if (n >= 1e6) return Math.round(n / 1e4).toLocaleString() + '만';
  return (Math.round(n / 1e3) / 10).toLocaleString() + '만';
}
/* 남극은 나라가 아니므로 나라 수에서 뺀다 */
function nations (codes) {
  const n = [...codes].filter(c => c !== 'AQ').length;
  return !codes.has('AQ') ? `${n}개국` : n ? `${n}개국·남극` : '남극';
}

/* 멀리서 볼 때 화면에서 가까운 도시 점들을 하나로 묶어 '지역·나라별 개수 배지'로 만든다.
   zoom < 2.2에서는 대륙별로 하나씩(지역 배지), 그보다 가까우면 같은 대륙 안에서 화면상 가까운
   도시끼리 묶고 한 나라만 모이면 나라 배지를 만든다. project([lng, lat]) → { x, y }
   (화면 밖·지구 반대편은 null). 이름을 숨기는 동안(veiled)에는 나라·도시·대륙 이름과 코드를
   하나도 담지 않고 개수만 돌려준다. */
export function worldClusters (list, { countries, continentName, project, veiled = false, threshold = 64, margin = 70, zoom = 2, width = 0, height = 0 } = {}) {
  if (!Array.isArray(list) || list.length < 2 || typeof project !== 'function') return [];
  const coOf = code => (countries && typeof countries.get === 'function' ? countries.get(code) : countries && countries[code]) || null;
  const contOf = k => (continentName && continentName[k]) || '';
  const avgGeo = members => {
    const n = members.length, lats = members.map(c => c.lat), lngs = members.map(c => c.lng);
    const lat = lats.reduce((s, v) => s + v, 0) / n, l0 = lngs[0];
    /* 날짜변경선 근처에서도 평균이 튀지 않게 첫 경도를 기준으로 경도를 펼친다 */
    const ulng = lngs.map(v => { let d = v - l0; if (d > 180) d -= 360; if (d < -180) d += 360; return l0 + d; });
    let lng = ulng.reduce((s, v) => s + v, 0) / n; if (lng > 180) lng -= 360; if (lng < -180) lng += 360;
    const lo = Math.min(...ulng.map(v => v > 180 ? v - 360 : v)), hi = Math.max(...ulng.map(v => v > 180 ? v - 360 : v));
    return { lat, lng, bounds: [lo, Math.min(...lats), hi, Math.max(...lats)] };
  };
  const bucketOf = c => coOf(c.c)?.continent || '';
  const pushOut = (members, at) => {
    const codes = new Set(members.map(c => c.c));
    let label = '', kind = 'mixed';
    if (!veiled) {
      if (codes.size === 1) { label = coOf([...codes][0])?.name || ''; kind = 'country'; }
      else { label = contOf(bucketOf(members[0])); kind = 'region'; }
    }
    const g = avgGeo(members), p = project([g.lng, g.lat]);
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    out.push({ id: 'cl-' + out.length, count: members.length, lng: g.lng, lat: g.lat, x: p.x, y: p.y, bounds: g.bounds, label, kind, veiled });
  };
  const out = [];
  /* 아주 멀리서는 대륙별 배지 하나씩 */
  if (zoom < 2.2) {
    const by = new Map();
    for (const c of list) { const k = bucketOf(c); if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
    for (const members of by.values()) if (members.length >= 2) pushOut(members, null);
    return out.sort((a, b) => b.count - a.count || a.lng - b.lng);
  }
  /* 가까이서는 같은 대륙 안에서 화면상 가까운 점끼리 묶는다 */
  const buckets = new Map();
  for (const c of list) {
    let p = null;
    try { p = project([c.lng, c.lat]); } catch { p = null; }
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    if (width && height && (p.x < -margin || p.y < -margin || p.x > width + margin || p.y > height + margin)) continue;
    const k = bucketOf(c); if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push({ c, x: p.x, y: p.y });
  }
  for (const pts of buckets.values()) {
    if (pts.length < 2) continue;
    pts.sort((a, b) => (RANK[a.c.type] || 3) - (RANK[b.c.type] || 3) || String(a.c.id).localeCompare(String(b.c.id)));
    const groups = [];
    for (const pt of pts) {
      let hit = null;
      for (const g of groups) if (Math.hypot(g.x - pt.x, g.y - pt.y) <= threshold) { hit = g; break; }
      if (!hit) { hit = { sumX: 0, sumY: 0, x: pt.x, y: pt.y, members: [] }; groups.push(hit); }
      hit.members.push(pt.c);
      hit.sumX += pt.x; hit.sumY += pt.y;
      hit.x = hit.sumX / hit.members.length; hit.y = hit.sumY / hit.members.length;
    }
    for (const g of groups) if (g.members.length >= 2) pushOut(g.members, g);
  }
  return out.sort((a, b) => b.count - a.count || a.lng - b.lng);
}

/* ---- 지구본 화면 셈(지도 엔진 없이 시험할 수 있는 순수 함수) ---- */
/* 지구본 지름이 화면에서 diameter(px)로 보이는 축척. 눈높이는 화면 높이의 1.5배(기본 시야각 36.87°)이고,
   지도 엔진은 가운데 위도가 높을수록 지구본을 키우므로 그만큼 축척을 낮춘다 */
export function globeZoom ({ diameter, height, lat = 0 }) {
  const r = diameter / 2, eye = height * 1.5, R = r * r / eye + r * Math.hypot(r / eye, 1);
  return Math.log2(2 * Math.PI * R * Math.cos(lat * Math.PI / 180) / 512);
}
/* 지구본 테두리에서 안쪽으로 떨어진 화면 거리(px). 테두리는 0, 뒤편은 음수다.
   cosA: 눈 바로 아래 지점과 그 지점 사이 각의 코사인, cosH: 지평선까지 각의 코사인, eye: 눈에서 지도 가운데까지 거리(px) */
export function limbGap (cosA, cosH, eye) {
  if (cosA < cosH) return (cosA - cosH) * eye;
  return eye * (cosH / Math.sqrt(1 - cosH * cosH) - Math.sqrt(Math.max(0, 1 - cosA * cosA)) / (1 / cosH - cosA));
}
/* 배지 가운데 좌표와 크기 [{ x, y, w, h }]를 받아, 서로 gap 이상 떨어지고 안전 여백(left·top·right·bottom) 안에
   들어오도록 가장 조금 밀어낸 자리를 돌려준다. blocks는 피해야 할 단추 자리로, 가까운 화면 가장자리의 반대쪽으로 민다 */
export function spreadBadges (boxes, { left, top, right, bottom, gap = 6, blocks = [] }) {
  const at = boxes.map(b => ({ x: b.x, y: b.y })), mid = (left + right) / 2;
  const between = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  const keep = () => at.forEach((p, i) => {
    const w = boxes[i].w / 2, h = boxes[i].h / 2; let lo = left + w, hi = right - w;
    p.y = between(p.y, top + h, bottom - h);
    for (const k of blocks) if (p.y + h > k.top && p.y - h < k.bottom) { if ((k.left + k.right) / 2 > mid) hi = Math.min(hi, k.left - w); else lo = Math.max(lo, k.right + w); }
    p.x = between(p.x, lo, hi);
  });
  keep();
  for (let n = 0; n < 160; n++) {
    let moved = false;
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
      const dx = at[j].x - at[i].x, dy = at[j].y - at[i].y;
      const ox = (boxes[i].w + boxes[j].w) / 2 + gap - Math.abs(dx), oy = (boxes[i].h + boxes[j].h) / 2 + gap - Math.abs(dy);
      if (ox < 0.05 || oy < 0.05) continue;
      moved = true;
      /* 겹친 폭이 작은 쪽(대개 위아래)으로 반씩 민다. 위아래가 꽉 차 풀리지 않으면 옆으로 민다 */
      if (oy <= ox && n < 60) { const d = (dy < 0 ? -oy : oy) / 2; at[i].y -= d; at[j].y += d; }
      else { const d = (dx < 0 ? -ox : ox) / 2; at[i].x -= d; at[j].x += d; }
    }
    if (!moved) break;
    keep();
  }
  return at;
}

/* 카드 내용(이름 숨기기 전). 화면과 무관해서 전 도시를 시험할 수 있다 */
export function worldCard (c, { country, continent, photo = null, links = [], questions = [] }) {
  const g = unChange(c);
  return {
    mode: 'world', name: c.name, en: c.en, aliases: [...(c.un ? [c.un.n] : []), ...(OLD_NAME[c.id] || []), ...(NAME_PARTS[c.id] || [])], flag: country.flag,
    country: country.name + (continent && continent !== country.name ? ' · ' + continent : ''),
    badge: c.badge, badgeKind: GROUP[c.type], short: c.short, note: c.note,
    facts: c.un ? [
      { label: 'UN 도시 인구 2025', value: '약 ' + popText(c.un.p25) + '명' },
      { label: '2050 전망', value: '약 ' + popText(c.un.p50) + '명' },
      { label: '변화', value: (g > 0 ? '+' : g < 0 ? '−' : '') + Math.abs(g).toFixed(1) + '% ' + { up: '성장', flat: '정체', down: '감소' }[growthOf(c)] },
      { label: '나라 안 순위', value: c.un.r + '위' }] : [],
    extra: c.un ? `유엔 「세계 도시화 전망 2025」의 도시 ‘${c.un.n}’ 값입니다. 사람이 빽빽하게 사는 시가지(1㎢당 1,500명 이상이 이어진 인구 5만 명 이상 지역)를 센 것이라 행정구역 인구와 다릅니다.` : '',
    questions, sources: c.un ? ['UN DESA, World Urbanization Prospects 2025 (2025년 값·2050년 전망)'] : [],
    pois: c.pois.map(p => ({ id: p.id, icon: p.icon, name: p.name })), photo, links, gmap: null, wayback: c.id
  };
}

export function createWorld (env) {
  const st = { id: '', poi: '', query: '', continent: 'all', country: 'all', growth: 'all', type: 'all', cam: null };
  let D, byId, country, contName, contOrder, index, photos = {}, items = [];

  async function load () {
    const L = env.loader;
    await Promise.all([L.script(assetUrl('worldData')), L.script(assetUrl('pairs'))]);
    if (D) return;
    D = DATA;
    byId = new Map(D.items.map(c => [c.id, c]));
    country = new Map(D.countries.map(c => [c.code, c]));
    contName = Object.fromEntries(D.continents.map(c => [c.k, c.name]));
    contOrder = Object.fromEntries(D.continents.map((c, i) => [c.k, i]));
    index = new Map(D.items.map(c => {
      const co = country.get(c.c);
      return [c.id, words([c.name, c.en, c.short, c.note, c.badge, c.kw || '', SEARCH_EXTRA[c.id] || '', co.name, co.en, co.code,
        contName[co.continent] || '', c.pois.map(p => p.name).join(' ')].join(' ')).map(norm).concat(norm(c.name), norm(c.en), norm(co.name), norm(co.en))];
    }));
    filter();
  }
  /* 사진 목록은 없어도 지도를 쓸 수 있어 따로 받는다 */
  async function loadExtras () {
    await env.loader.script(assetUrl('worldPhotos'));
    photos = Object.fromEntries((window.WORLD_PHOTOS || []).map(p => [p.id, p]));
  }

  function match (c) {
    const co = country.get(c.c);
    if (st.growth !== 'all' && growthOf(c) !== st.growth) return false;
    if (st.continent !== 'all' && co.continent !== st.continent) return false;
    if (st.country !== 'all' && c.c !== st.country) return false;
    if (st.type !== 'all' && GROUP[c.type] !== st.type) return false;
    const w = index.get(c.id);
    return st.query.trim().split(/\s+/).map(norm).filter(Boolean).every(p => w.some(x => x.includes(p)));
  }
  function filter () { items = D.items.filter(match); }

  /* Enter를 눌렀을 때 여는 도시: 이름·영문명·별칭이 검색어와 똑같은 도시를 먼저 찾는다(Nice→니스, Ur→우르) */
  function exact (query) {
    const q = norm(query);
    if (!q) return null;
    const alias = c => [...(c.un ? [c.un.n] : []), ...(OLD_NAME[c.id] || []), ...(NAME_PARTS[c.id] || [])];
    const hit = items.find(c => norm(c.name) === q) || items.find(c => norm(c.en) === q)
      || items.find(c => alias(c).some(a => norm(a) === q));
    return hit ? { id: hit.id, poi: '' } : null;
  }

  function filters () {
    const label = new Set(D.countries.map(c => c.code));
    return [
      { key: 'continent', label: '대륙', value: st.continent, options: [['all', '모든 대륙'], ...D.continents.map(c => [c.k, c.name])] },
      { key: 'country', label: '국가', value: st.country, options: [['all', `모든 국가(${nations(label)})`],
        ...D.countries.slice().sort((a, b) => a.name.localeCompare(b.name, 'ko')).map(c => [c.code, c.flag + ' ' + c.name])] },
      { key: 'growth', label: 'UN 인구 전망', value: st.growth, options: [['all', `UN 인구 전망 2025→2050: 전체 (값 있는 곳 ${D.items.filter(c => c.un).length})`],
        ...GROWTH.map(([k, t]) => [k, `${t} · ${D.items.filter(c => growthOf(c) === k).length}곳`])] },
      { key: 'type', label: '유형', chips: true, value: st.type, options: TYPES.map(([k, t]) => [k, t, COLOR[k]]) }
    ];
  }
  function setFilter (key, value) {
    st[key] = value;
    if (key === 'continent' && value !== 'all' && st.country !== 'all' && country.get(st.country).continent !== value) st.country = 'all';
    if (key === 'country' && value !== 'all') st.continent = 'all';
    return null;
  }
  function resetFilters () { Object.assign(st, { continent: 'all', country: 'all', growth: 'all', type: 'all', query: '' }); }
  const filterCount = () => ['continent', 'country', 'growth', 'type'].filter(k => st[k] !== 'all').length;

  function groups () {
    const by = new Map();
    items.forEach(c => { if (!by.has(c.c)) by.set(c.c, []); by.get(c.c).push(c); });
    return [...by.keys()].map(k => country.get(k)).sort((a, b) => (b.code === 'KR') - (a.code === 'KR') ||
      contOrder[a.continent] - contOrder[b.continent] || a.name.localeCompare(b.name, 'ko'))
      .map(co => ({ title: `${co.flag} ${co.name}`, sub: co.en, rows: by.get(co.code).map(c => ({
        id: c.id, name: c.name, en: c.en, sub: c.short, badge: c.badge, color: COLOR[GROUP[c.type]] })) }));
  }

  function links (id) {
    const kr = (window.SKYVIEW_KR_LINKS || {})[id], out = [], q = [];
    if (kr) out.push({ href: '#r=' + kr, text: '🇰🇷 한국 지도에서 보기' });
    for (const p of window.SKYVIEW_PAIRS || []) {
      if (p.world === id) { out.push({ href: '#r=' + p.korea, text: `↔ 한국 비교: ${p.kname} · ${p.theme}` }); q.push({ text: p.question, names: [p.kname, p.wname] }); }
      else if (kr && p.korea === kr && byId.has(p.world)) { out.push({ href: '#city=' + p.world, text: `↔ 세계 비교: ${p.wname} · ${p.theme}` }); q.push({ text: p.question, names: [p.kname, p.wname] }); }
    }
    return { out, q: q.map(x => x.text) };
  }

  function card () {
    const c = byId.get(st.id);
    if (!c) return { mode: 'world', name: '🌍 세계 지도', en: '', country: `${nations(new Set(D.countries.map(x => x.code)))} ${D.items.length}곳`, flag: '', badge: '',
      note: '지도 위의 점을 누르면 그곳으로 날아가 하늘에서 내려다봅니다. 도시를 고르면 항구·산업단지·지형 같은 현장 포인트가 나타납니다.',
      short: '', facts: [], extra: '', questions: [], sources: [], pois: [], photo: null, links: [], gmap: null, wayback: '',
      legend: TYPES.slice(1).map(([k, t]) => [COLOR[k], t]) };
    const co = country.get(c.c), l = links(c.id), poi = c.pois.find(p => p.id === st.poi);
    const out = worldCard(c, { country: co, continent: contName[co.continent], photo: photos[c.id] || null, links: l.out, questions: l.q });
    out.pois.unshift({ id: '', icon: '🏙️', name: '도시 전경' });
    out.gmap = poi ? { name: poi.name, lat: poi.lat, lng: poi.lng } : { name: c.name, lat: c.lat, lng: c.lng, zoom: Math.min(15, Math.max(4, Math.round(c.zoom || 11))) };
    return out;
  }

  /* ---- 지도 ---- */
  function mount (map) {
    edge.clear();
    map.addSource('cities', { type: 'geojson', promoteId: 'id', data: { type: 'FeatureCollection', features: D.items.map(c => ({ type: 'Feature',
      properties: { id: c.id, type: c.type, rank: RANK[c.type] || 3, c: c.c }, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } })) } });
    map.addLayer({ id: 'city-sel', type: 'circle', source: 'cities', filter: ['==', ['get', 'id'], NONE], paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 7, 4, 9, 8, 12, 14, 15], 'circle-color': TYPE_COLOR, 'circle-stroke-width': 2.4, 'circle-stroke-color': '#fff', ...FADE } });
    DOTS.forEach(([id, rank, minzoom]) => map.addLayer({ id, type: 'circle', source: 'cities', minzoom, filter: ['==', ['get', 'rank'], rank], paint: {
      'circle-radius': radius(rank), 'circle-color': TYPE_COLOR, 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 0, 1, 6, 1.6], 'circle-stroke-color': 'rgba(255,255,255,.92)', ...FADE } }));
    update(map);
  }
  /* 지구본 테두리에 걸치거나 뒤로 넘어간 도시 점을 숨긴다. visible(경도, 위도)가 없으면(평면) 모두 되살린다 */
  const edge = new Set(), OFF = ['boolean', ['feature-state', 'edge'], false];
  const FADE = { 'circle-opacity': ['case', OFF, 0, 1], 'circle-stroke-opacity': ['case', OFF, 0, 1] };
  function horizon (map, visible) {
    if (!D || !map.getSource('cities')) return;
    for (const c of D.items) {
      const off = !!visible && !visible(c.lng, c.lat);
      if (off === edge.has(c.id)) continue;
      if (off) edge.add(c.id); else edge.delete(c.id);
      map.setFeatureState({ source: 'cities', id: c.id }, { edge: off });
    }
  }
  const radius = rank => ['interpolate', ['linear'], ['zoom'], 0, rank === 1 ? 4.2 : 3, 4, rank === 1 ? 6 : 4.6, 8, rank === 1 ? 7 : 5.6, 13, rank === 1 ? 8 : 6.2];
  function unmount (map) {
    ['city-sel', ...DOTS.map(d => d[0])].forEach(id => map.getLayer(id) && map.removeLayer(id));
    if (map.getSource('cities')) map.removeSource('cities');
  }
  function update (map) {
    if (!map.getLayer('city-r1')) return;
    const all = items.length === D.items.length, ids = all ? null : items.map(c => c.id), hide = env.veiled();
    DOTS.forEach(([id, rank, minzoom]) => {
      /* 필터·검색으로 후보가 줄면 그 도시들은 지금 줌과 상관없이 지도에 보인다(왼쪽 목록과 지도가 같은 도시를 가리키게) */
      map.setLayerZoomRange(id, ids ? 0 : minzoom, 24);
      map.setFilter(id, ['all', ['==', ['get', 'rank'], rank], ...(ids ? [['in', ['get', 'id'], ['literal', ids]]] : [])]);
      /* 숨기는 동안에는 색·크기로 등급(수도 등)이 드러나지 않게 한다 */
      map.setPaintProperty(id, 'circle-color', hide ? '#dfe8ee' : TYPE_COLOR);
      map.setPaintProperty(id, 'circle-radius', radius(hide ? 3 : rank));
    });
    map.setPaintProperty('city-sel', 'circle-color', hide ? '#dfe8ee' : TYPE_COLOR);
    map.setFilter('city-sel', ['==', ['get', 'id'], st.id || NONE]);
  }
  function hit (map, point) {
    const layers = ['city-sel', ...DOTS.map(d => d[0])].filter(l => map.getLayer(l));
    const f = map.queryRenderedFeatures([[point.x - 9, point.y - 9], [point.x + 9, point.y + 9]], { layers }).filter(x => !edge.has(x.properties.id));
    return f.length ? { id: f[0].properties.id } : null;
  }
  function labels (z, mobile) {
    const top = z < 2.6 ? 1 : z < 3.4 ? 2 : z < 4.8 ? 3 : 4, sel = byId.get(st.id);
    /* 필터·검색으로 후보가 줄었을 때는 남은 도시 이름을 등급(수도 등)과 상관없이 보여 준다 */
    const pool = items.length < D.items.length ? items.slice() : items.filter(c => RANK[c.type] <= top || c === sel);
    if (sel && !pool.includes(sel)) pool.push(sel);
    return { max: z < 2.6 ? (mobile ? 13 : 28) : (mobile ? 16 : 34),
      list: pool.sort((a, b) => (b === sel) - (a === sel) || RANK[a.type] - RANK[b.type])
        .map(c => ({ id: c.id, text: c.name, lng: c.lng, lat: c.lat, on: c === sel, cls: 't-' + GROUP[c.type] })) };
  }
  const pois = () => (byId.get(st.id)?.pois || []).map(p => ({ id: p.id, name: p.name, icon: p.icon, lng: p.lng, lat: p.lat }));

  function camera (view) {
    const d3 = view === '3d', c = byId.get(st.id);
    if (!c) return { points: (items.length ? items : D.items).map(x => [x.lng, x.lat]), maxZoom: 2.2, minZoom: 0, pitch: 0, bearing: 0 };
    const p = c.pois.find(x => x.id === st.poi);
    if (p) return { center: [p.lng, p.lat], zoom: Math.min(Math.max(p.zoom || 14.8, 15), 16.4), pitch: d3 ? 55 : 0, bearing: d3 ? c.bearing * 0.6 : 0 };
    return { points: [[c.lng, c.lat], ...c.pois.map(x => [x.lng, x.lat])], maxZoom: c.zoom, minZoom: 9, ease: 0.35, fallback: { center: [c.lng, c.lat], zoom: c.zoom },
      pitch: d3 ? 60 : 0, bearing: d3 ? c.bearing : 0 };
  }

  const spot = () => { const c = byId.get(st.id); return [c.lng, c.lat]; };
  /* 지금 필터에 남은 도시들을 화면 위치로 묶는다. 숨기기는 env.veiled()를 따른다.
     검색·필터로 후보가 크게 줄면(전체의 60% 미만) 점을 그대로 보여 주도록 묶지 않는다 */
  const clusters = (project, opts = {}) => (items.length < D.items.length * 0.6 ? [] : worldClusters(items, { countries: country, continentName: contName, project, veiled: env.veiled(), ...opts }));

  return { mode: 'world', spot, st, load, loadExtras, filter, filters, setFilter, resetFilters, filterCount, groups, card, mount, unmount, update, horizon, hit, labels, pois, camera, exact, clusters,
    home: { center: [22, 18], zoom: 1.2 }, minZoom: 0, terrain: true, searchHint: '도시·명소·국가 검색 (예: 뉴욕, 에펠탑)', homeLabel: '🌍 전체',
    resolve: req => resolveWorld(req, D.items), ids: () => D.items.map(c => c.id), order: () => items.map(c => c.id),
    count: () => `${nations(new Set(items.map(c => c.c)))} · ${items.length}곳`, urlState: () => ({}), applyReq () {}, legendHTML: () => '' };
}
