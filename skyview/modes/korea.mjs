/* 한국 모듈 — 데이터·검색 규칙·필터·경계·철도·통계 레이어는 기존 「하늘에서 읽는 한국」과 같다 */
import { assetUrl } from '../core/assets.mjs';
import { resolveKorea } from '../core/url.mjs';

/* global KOREA, KOREA_TRANSIT */
const REGIONS = [
  { k: 'sudogwon', name: '수도권', short: '수도권', color: '#ffc247', sidos: ['11', '28', '41'] },
  { k: 'gangwon', name: '강원권', short: '강원권', color: '#6fdc8c', sidos: ['51'] },
  { k: 'chungcheong', name: '충청권', short: '충청권', color: '#5aa9ff', sidos: ['30', '36', '43', '44'] },
  { k: 'honam', name: '호남권(제주 포함)', short: '호남권', color: '#c084fc', sidos: ['12', '52', '50'] },
  { k: 'yeongnam', name: '영남권', short: '영남권', color: '#ff7d7d', sidos: ['26', '27', '31', '47', '48'] }
];
const REGION = Object.fromEntries(REGIONS.map(r => [r.k, r]));
const OF_SIDO = Object.fromEntries(REGIONS.flatMap(r => r.sidos.map(s => [s, r.k])));
const CAT = { tour: ['관광명소', '#b98cff', '🏛️'], food: ['맛집·시장', '#ffd166', '🍜'], film: ['영화·드라마 촬영지', '#ff6fae', '🎬'], ind: ['산업·항구', '#ff8a5c', '🏭'], transit: ['교통·철도', '#7fd1ff', '🚄'] };
const T_COLOR = { hsr: '#ff4f6e', station: '#8fb8ff', airport: '#7fd8ff', port: '#ffb454' };
const HUB = ['서울', '부산', '대전', '동대구', '광주송정', '익산', '목포', '강릉', '수서', '오송', '천안아산', '여수엑스포', '청량리', '제천'];
/* 단계 색은 값이 클수록 진하다 — 수업 슬라이드(한지탐 4차시·세지 9차시)의 '높음=가장 진함', '진할수록 커요'와 같은 방향(2026-12-28에 뒤집음) */
export const STAT_DEFS = {
  pop:  { name:'주민등록인구', idx:0, breaks:[30000, 50000, 100000, 200000, 500000],
          colors:['#cce3fd','#9dc8f7','#6aabf1','#338ced','#2370cd','#1757ac'],
          labels:['3만 명 미만','3만~5만 명','5만~10만 명','10만~20만 명','20만~50만 명','50만 명 이상'],
          note:'일반구가 있는 시(수원·고양 등)는 시 전체 인구로 칠합니다.' },
  aged: { name:'65세 이상 인구 비율', idx:1, breaks:[14, 20, 30, 40],
          colors:['#fde2c8','#f9bb88','#f4924f','#e2681f','#b54a10'],
          labels:['14% 미만','14~20%','20~30%','30~40%','40% 이상'],
          note:'65세 이상 비율 7% 이상은 고령화 사회, 14% 이상은 고령 사회, 20% 이상은 초고령 사회라고 부릅니다.' },
  chg:  { name:'인구 증감률 (2022-02 → 2026-11)', idx:2, breaks:[-8, -4, -1, 1, 5, 15],
          colors:['#b03a3c','#eb6263','#f8b4b3','#c2c8ce','#b6d5f8','#6aabf1','#2370cd'],
          labels:['−8% 미만 (크게 감소)','−8 ~ −4%','−4 ~ −1%','−1 ~ +1% (거의 그대로)','+1 ~ +5%','+5 ~ +15%','+15% 이상 (크게 증가)'],
          note:'2026-07-01 새로 생긴 인천 제물포·영종·서해·검단구는 2022년 행정동 인구를 새 구역에 맞춰 더해 비교했습니다.' }
};
const NONE = '__none__', is = v => ['==', ['get', 'code'], v];
const zoomed = (...a) => ['interpolate', ['linear'], ['zoom'], ...a];
const regionColor = ['match', ['get', 'region'], ...REGIONS.flatMap(r => [r.k, r.color]), '#8fa8b8'];
const FILL = zoomed(5, 0.24, 9, 0.16, 13, 0.09), STAT_FILL = zoomed(5, 0.8, 9, 0.66, 13, 0.42);
const RAIL = ['rail-casing', 'rail-line', 'rail-hsr-casing', 'rail-hsr', 'transit-dots-major', 'transit-dots-station'];
const AREAS = ['sgg-fill', 'sgg-line-casing', 'sgg-line', 'sgg-sel', 'sgg-sel-glow', 'sgg-sel-casing', 'sgg-sel-line',
  'sido-line-casing', 'sido-line', 'sido-region-line', 'sido-sel', 'sido-sel-glow', 'sido-sel-casing', 'sido-sel-line'];
const POINTS = ['reg-sel', 'reg-r2', 'reg-r3', 'reg-r4', 'poi-dots'];

const norm = v => String(v == null ? '' : v).toLowerCase().replace(/[\s·.,\-_()[\]{}'"’`~!?/:;+&|<>]+/g, '');
/* '화성특례시'→'화성', '제주특별자치도'→'제주', '부산진구'→'부산진'처럼 행정구역 접미사를 뗀 어간 */
const STEM = /^([가-힣]{2,}?)(?:특별자치시|특별자치도|통합특별시|특별시|광역시|특례시|시|군|구|도)$/;
const stem = v => { const n = norm(v); const m = n.match(STEM); return m ? m[1] : n; };
const isStop = p => p.cat === 'transit' && (p.sub === 'station' || p.sub === 'hsr');
export const poiLabel = p => (isStop(p) ? p.name + '역' : p.name);
const pct = (v, sign) => (sign ? (v > 0 ? '+' : v < 0 ? '−' : '') : '') + Math.abs(v).toFixed(1) + '%';
export function statClass (key, v) { const b = STAT_DEFS[key].breaks; let i = 0; while (i < b.length && v >= b[i]) i++; return i; }
const gmapZoom = area => Math.min(14, Math.max(7, Math.floor(Math.log2(41200 / Math.sqrt(Math.max(1, Number(area) || 400))))));

/* 카드 내용(이름 숨기기 전). names 가 붙은 항목은 이름을 공개할 때만 보인다 */
export function koreaCard (u, { stats, photo = null, links = [], questions = [], pois = [], children = [] }) {
  const sido = u.code.length === 2, rg = REGION[u.region], v = stats && (sido ? stats.sido : stats.sgg)[u.code];
  const kinds = Object.entries(CAT).map(([k, c]) => [c[0], pois.filter(p => p.cat === k).length]).filter(x => x[1]);
  return {
    mode: 'korea', name: u.name, en: '', aliases: [...(u.alias || []), ...(sido ? [u.short] : []), ...(u.code === '26230' ? ['부산'] : [])], flag: '🇰🇷',   /* 부산진구는 상위 \'부산\'이 부산 안에서 유일한 단서 */
    country: ['대한민국', sido ? '' : u.sido, rg.name].filter(Boolean).join(' · '),
    badge: u.kind, badgeKind: 'rg-' + u.region, short: '', note: '',
    facts: [
      { label: '면적', value: (sido ? Math.round(u.area) : u.area).toLocaleString() + '㎢' },
      ...(v ? [{ label: '인구', value: v[0].toLocaleString() + '명' }, { label: '65세 이상', value: pct(v[1]) }, { label: '증감', value: pct(v[2], true) }] : []),
      ...(sido ? [{ label: '시·군·구', value: children.length + '곳' }] : []),
      ...(kinds.length ? [{ label: '현장', value: kinds.map(k => k[0] + ' ' + k[1]).join(', ') }] : []),
      ...(u.gu && u.gu.length ? [{ label: '일반구', value: u.gu.join('·'), names: true }] : []),
      ...(sido ? [{ label: '시·군·구 이름', value: children.map(c => c.name).slice(0, 12).join(' · ') + (children.length > 12 ? ' …' : ''), names: true }] : [])
    ],
    extra: '', questions,
    sources: [...(v ? [`인구 · 행정안전부 주민등록 인구(${stats.meta.date}), 증감은 ${stats.meta.base} 대비`] : []), '면적·경계 · 통계청 SGIS 기반 vuski/admdongkor(2026-10-01 기준)',
      ...(!sido ? ['현장 · 문화체육관광부·한국관광공사 · 해양수산부 · 산업통상자원부·한국산업단지공단 · 블루리본 서베이 · 소상공인시장진흥공단 · 한국문화정보원'] : [])],
    pois: sido ? [] : pois.slice().sort((a, b) => (a.rank || 3) - (b.rank || 3)).map(p => ({ id: p.id, icon: p.icon, name: poiLabel(p) })),
    photo, links, gmap: { name: (u.sido ? u.sido + ' ' : '') + u.name, lat: u.cy, lng: u.cx, zoom: gmapZoom(u.area) }, wayback: u.code
  };
}

export function createKorea (env) {
  const st = { id: '', poi: '', query: '', region: 'all', sido: 'all', cat: 'all', stat: 'off', fill: true, labels: true, selFill: 'light', cam: null };
  let sidos, sggs, all, byCode, pois, poiById, bySgg, index, stats, items = [], photos = {}, transit;
  let live = false, bounds = null, bbox = {};

  async function load () {
    const L = env.loader;
    await Promise.all(['koreaData', 'koreaTransit', 'koreaStats', 'pairs'].map(k => L.script(assetUrl(k))));
    if (all) return;
    sidos = KOREA.sido; sggs = KOREA.sgg; all = [...sidos, ...sggs]; stats = window.KOREA_STATS;
    byCode = new Map(all.map(u => [u.code, u]));
    transit = KOREA_TRANSIT.points.map(p => ({ ...p, cat: 'transit' }));
    pois = [...KOREA.pois, ...transit];
    poiById = new Map(pois.map(p => [p.id, p]));
    bySgg = new Map(sggs.map(u => [u.code, []]));
    pois.forEach(p => bySgg.get(p.code)?.push(p));
    index = new Map(all.map(u => [u.code, norm([u.name, u.short || byCode.get(u.si)?.short, u.sido, (u.alias || []).join(' '), REGION[u.region].short, (u.gu || []).join(' '),
      (bySgg.get(u.code) || []).map(p => p.name + ' ' + poiLabel(p) + ' ' + p.note).join(' ')].join(' '))]));
    filter();
  }
  async function loadExtras () {
    await env.loader.script(assetUrl('koreaPhotos'));
    photos = Object.fromEntries((window.KOREA_PHOTOS || []).map(p => [p.id, p]));
  }

  const parts = () => st.query.trim().split(/\s+/).map(norm).filter(Boolean);
  function filter () {
    const q = parts();
    items = all.filter(u => {
      const sido = u.code.length === 2;
      if (st.region !== 'all' && u.region !== st.region) return false;
      if (st.sido !== 'all' && u.code.slice(0, 2) !== st.sido) return false;
      if (st.cat !== 'all' && (sido || !bySgg.get(u.code).some(p => p.cat === st.cat))) return false;
      return q.every(p => index.get(u.code).includes(p));
    });
  }
  /* Enter를 누르면 여는 곳: 이름·별칭·시·도 약칭·접미사를 뗀 어간이 검색어와 똑같은 항목을 전체 결과에서 찾는다
     ('제주'→제주특별자치도, '세종'→세종특별자치시, '화성시'→화성특례시) */
  function exact (query) {
    const q = norm(query), qs = stem(query);
    if (!q) return null;
    const hit = items.find(u => norm(u.name) === q)
      || items.find(u => (u.short && norm(u.short) === q) || (u.alias || []).some(a => norm(a) === q))
      || items.find(u => { const s = stem(u.name); return s.length >= 2 && (s === q || s === qs); });
    return hit ? { id: hit.code, poi: '' } : null;
  }

  const units = () => items.filter(u => u.code.length === 5);

  function filters () {
    return [
      { key: 'sido', label: '시·도', value: st.sido, options: [['all', '모든 시·도 (16)'], ...sidos.slice().sort((a, b) => a.name.localeCompare(b.name, 'ko')).map(s => [s.code, s.name])] },
      { key: 'region', label: '5대 권역', chips: true, value: st.region, options: [['all', '전체'], ...REGIONS.map(r => [r.k, r.short + ' ' + sggs.filter(u => u.region === r.k).length, r.color])] },
      { key: 'cat', label: '현장 포인트', chips: true, value: st.cat, options: [['all', '현장 전체'], ...Object.entries(CAT).map(([k, c]) => [k, c[2] + ' ' + c[0].replace('영화·드라마 ', '')])] }
    ];
  }
  /* 돌려주는 값: 필터에 따라 화면이 옮겨 갈 곳(없으면 null) */
  function setFilter (key, value) {
    st[key] = value;
    if (key === 'region') { st.sido = 'all'; return { id: '' }; }
    if (key === 'sido') {
      if (value !== 'all' && st.region !== 'all' && OF_SIDO[value] !== st.region) st.region = 'all';
      return { id: value === 'all' ? '' : value };
    }
    if (key === 'cat') {
      st.poi = '';
      if (value !== 'all' && value !== 'transit' && st.id.length === 5 && !bySgg.get(st.id).some(p => p.cat === value)) return { id: '' };
    }
    return null;
  }
  function resetFilters () { Object.assign(st, { region: 'all', sido: 'all', cat: 'all', query: '' }); }
  const filterCount = () => ['region', 'sido', 'cat'].filter(k => st[k] !== 'all').length;

  function groups () {
    const row = u => {
      const n = (bySgg.get(u.code) || []).length, v = STAT_DEFS[st.stat] && (u.code.length === 2 ? stats.sido : stats.sgg)[u.code];
      return { id: u.code, name: u.name, en: '', badge: REGION[u.region].short, color: REGION[u.region].color,
        sub: [u.gu && u.gu.length ? '일반구 ' + u.gu.join('·') : u.kind, u.area.toLocaleString() + '㎢', n ? '현장 ' + n : '',
          v ? (st.stat === 'pop' ? '인구 ' + v[0].toLocaleString() + '명' : st.stat === 'aged' ? '65세 이상 ' + pct(v[1]) : '증감 ' + pct(v[2], true)) : ''].filter(Boolean).join(' · ') };
    };
    const out = sidos.map(s => ({ title: s.short, sub: s.name, rows: items.filter(u => u.code.slice(0, 2) === s.code).map(row) })).filter(g => g.rows.length);
    const q = parts();
    if (q.length) {
      /* 검색어와 이름이 맞는 현장을 맨 위에 따로 보인다 */
      const ok = new Set(units().map(u => u.code));
      const hits = pois.filter(p => {
        if (!ok.has(p.code) || (st.cat !== 'all' && p.cat !== st.cat)) return false;
        const nm = norm(p.name + ' ' + poiLabel(p)), u = byCode.get(p.code), hay = nm + norm(u.name + u.sido);
        return q.every(x => hay.includes(x)) && q.some(x => nm.includes(x));
      }).sort((a, b) => (a.rank || 3) - (b.rank || 3));
      /* '화순'처럼 지역 이름이 맞으면 지역을 먼저, 현장을 뒤에 둔다 */
      const named = items.some(u => q.every(x => norm(u.name).includes(x) || (u.short && norm(u.short).includes(x))
        || (u.alias || []).some(a => norm(a).includes(x)) || stem(u.name) === stem(x)));
      if (hits.length) out[named ? 'push' : 'unshift']({ title: '현장 포인트', sub: hits.length + '곳', rows: hits.slice(0, 8).map(p => ({ id: p.code, poi: p.id, name: poiLabel(p), en: '',
        sub: byCode.get(p.code).sido + ' ' + byCode.get(p.code).name, badge: CAT[p.cat][0].split('·')[0], color: CAT[p.cat][1] })) });
    }
    return out;
  }

  function links (u) {
    const PAIRS = window.SKYVIEW_PAIRS || [], KR = window.SKYVIEW_KR_LINKS || {}, sido = u.code.length === 2;
    const hits = PAIRS.filter(p => (sido ? p.korea.slice(0, 2) === u.code : p.korea === u.code || p.korea === u.code.slice(0, 2)));
    const self = Object.keys(KR).find(k => KR[k] === u.code);
    return { out: [...(self ? [{ href: '#city=' + self, text: '🌏 세계 지도에서 보기' }] : []), ...hits.map(p => ({ href: '#city=' + p.world, text: `↔ 세계 비교: ${p.wname} · ${p.theme}` }))], q: hits.map(p => p.question) };
  }

  const blank = { mode: 'korea', en: '', flag: '', short: '', facts: [], extra: '', questions: [], sources: [], pois: [], photo: null, links: [], gmap: null, wayback: '' };
  function card () {
    const p = poiById.get(st.poi), u = byCode.get(st.id);
    if (p && u) return { ...blank, name: poiLabel(p), country: [u.sido, u.name, p.addr].filter(Boolean).join(' · '), badge: CAT[p.cat][0], badgeKind: 'cat-' + p.cat, note: p.note || '',
      facts: [...(p.grade ? [{ label: '등급', value: p.grade }] : []), { label: '좌표', value: p.lat.toFixed(4) + ', ' + p.lng.toFixed(4) }],
      sources: p.src ? [p.src] : [], pois: [{ id: '', icon: '↩', name: u.name + ' 현장 목록' }], gmap: { name: poiLabel(p), lat: p.lat, lng: p.lng } };
    if (u) {
      const sido = u.code.length === 2, l = links(u), kids = sido ? sggs.filter(x => x.si === u.code) : [];
      const here = sido ? kids.flatMap(k => bySgg.get(k.code)) : bySgg.get(u.code);
      const out = koreaCard(u, { stats, photo: sido ? null : photos[u.code] || null, links: l.out, questions: l.q, children: kids, pois: here });
      if (!sido && st.cat !== 'all') {
        const keep = new Set(here.filter(x => x.cat === st.cat).map(x => x.id));
        out.pois = out.pois.filter(x => keep.has(x.id));
        if (!out.pois.length) out.note = '이 지역에는 ' + CAT[st.cat][0] + ' 현장 포인트가 없습니다.';
      }
      return out;
    }
    if (st.region !== 'all') {
      const r = REGION[st.region], us = units();
      return { ...blank, name: r.name, country: [...new Set(us.map(x => x.sido))].join(' · '), badge: '5대 권역', badgeKind: 'rg-' + r.k,
        facts: [{ label: '시·군·구', value: us.length + '곳' }, { label: '면적', value: Math.round(us.reduce((a, x) => a + x.area, 0)).toLocaleString() + '㎢' }],
        note: '지도나 목록에서 시·군·구를 눌러 들어가 보세요.' };
    }
    return { ...blank, name: '🇰🇷 대한민국', country: `16개 시·도 · 230개 시·군·구 · 현장 포인트 ${pois.length.toLocaleString()}곳`, badge: '',
      facts: [{ label: '인구', value: stats.nat[0].toLocaleString() + '명' }, { label: '65세 이상', value: pct(stats.nat[1]) }],
      note: '230곳 = 기초자치단체 227곳 + 세종특별자치시 1곳 + 제주 행정시 2곳(제주·서귀포). 5대 권역을 누르면 그 권역의 시·군·구만 볼 수 있습니다.',
      sources: [`인구 · 행정안전부 주민등록 인구(${stats.meta.date})`], legend: REGIONS.map(r => [r.color, r.name]) };
  }

  /* ---- 지도 ---- */
  function mount (map) {
    live = true;
    map.addSource('regions', { type: 'geojson', data: { type: 'FeatureCollection', features: sggs.map(u => ({ type: 'Feature',
      properties: { code: u.code, region: u.region, rank: u.rank }, geometry: { type: 'Point', coordinates: [u.cx, u.cy] } })) } });
    map.addSource('pois', { type: 'geojson', data: { type: 'FeatureCollection', features: pois.map(p => ({ type: 'Feature',
      properties: { id: p.id, cat: p.cat, code: p.code, sub: p.sub || '' }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } })) } });
    map.addLayer({ id: 'reg-sel', type: 'circle', source: 'regions', filter: is(NONE), paint: { 'circle-radius': zoomed(5, 9, 11, 13), 'circle-color': regionColor, 'circle-stroke-width': 2.4, 'circle-stroke-color': '#fff' } });
    [['reg-r2', 7.2], ['reg-r3', 8.4], ['reg-r4', 9.6]].forEach(([id, minzoom]) => map.addLayer({ id, type: 'circle', source: 'regions', minzoom, filter: is(NONE), paint: {
      'circle-radius': zoomed(6, 3.4, 10, 5.2, 14, 6.4), 'circle-color': regionColor, 'circle-opacity': 0.95, 'circle-stroke-width': 1.4, 'circle-stroke-color': 'rgba(4,12,18,.75)' } }));
    map.addLayer({ id: 'poi-dots', type: 'circle', source: 'pois', minzoom: 9, filter: is(NONE), paint: { 'circle-radius': zoomed(9, 3.4, 12, 5.4, 15, 7),
      'circle-color': ['match', ['get', 'cat'], 'food', CAT.food[1], 'film', CAT.film[1], 'ind', CAT.ind[1], CAT.tour[1]], 'circle-stroke-width': 1.4, 'circle-stroke-color': '#fff', 'circle-opacity': 0.95 } });
    if (bounds) addAreas(map); else getBounds(map);
    update(map);
  }
  /* 경계는 한국 지도를 열 때만 받는다. 받는 동안 세계로 옮겼으면 그리지 않는다(받은 파일은 다음에 쓴다) */
  async function getBounds (map) {
    try {
      const [sgg, sido] = await Promise.all([env.loader.json(assetUrl('sgg')), env.loader.json(assetUrl('sido'))]);
      if (!bounds) {
        sgg.features.forEach(f => {
          f.properties.region = OF_SIDO[f.properties.code.slice(0, 2)];
          const b = [999, 999, -999, -999];
          (function flat (a) { if (typeof a[0] === 'number') { b[0] = Math.min(b[0], a[0]); b[1] = Math.min(b[1], a[1]); b[2] = Math.max(b[2], a[0]); b[3] = Math.max(b[3], a[1]); } else a.forEach(flat); })(f.geometry.coordinates);
          bbox[f.properties.code] = b;
        });
        sido.features.forEach(f => { f.properties.region = OF_SIDO[f.properties.code]; });
        bounds = { sgg, sido };
      }
      if (!live || map.getSource('sgg')) return;
      addAreas(map); update(map); env.ready('bounds');
    } catch (e) {
      if (live) env.fail('행정구역 경계를 받지 못했어요. 목록은 쓸 수 있습니다.', () => { if (live) getBounds(map); });
    }
  }
  function addAreas (map) {
    const L = (id, source, color, width, opacity, sel, blur) => {
      const spec = { id, type: 'line', source, paint: { 'line-color': color, 'line-width': width, 'line-opacity': opacity, ...(blur ? { 'line-blur': blur } : {}) } };
      if (sel) spec.filter = is(NONE);
      map.addLayer(spec, 'reg-sel');
    };
    const F = (id, source, color, opacity, sel) => map.addLayer({ id, type: 'fill', source, ...(sel ? { filter: is(NONE) } : {}), paint: { 'fill-color': color, 'fill-opacity': opacity } }, 'reg-sel');
    map.addSource('sgg', { type: 'geojson', data: bounds.sgg }); map.addSource('sido', { type: 'geojson', data: bounds.sido });
    F('sgg-fill', 'sgg', regionColor, FILL);
    L('sgg-line-casing', 'sgg', 'rgba(4,12,18,.62)', zoomed(5, 2, 10, 2.6, 14, 3.4), 0.85);
    L('sgg-line', 'sgg', regionColor, zoomed(5, 0.7, 10, 1.2, 14, 1.8), 0.85);
    F('sgg-sel', 'sgg', '#43d6a4', 0.1, true);
    L('sgg-sel-glow', 'sgg', '#43d6a4', 11, 0.33, true, 3);
    L('sgg-sel-casing', 'sgg', 'rgba(3,10,15,.92)', 6, 0.9, true);
    L('sgg-sel-line', 'sgg', '#8dffd6', 2.8, 1, true);
    L('sido-line-casing', 'sido', 'rgba(4,12,18,.66)', zoomed(5, 3.2, 9, 3.8, 13, 4.6), 0.85);
    L('sido-line', 'sido', 'rgba(255,255,255,.9)', zoomed(5, 1.5, 9, 2.1, 13, 2.7), 0.92);
    L('sido-region-line', 'sido', regionColor, zoomed(5, 2.6, 9, 3.4, 13, 4.2), 0.95, true);
    F('sido-sel', 'sido', '#43d6a4', 0.05, true);
    L('sido-sel-glow', 'sido', '#43d6a4', 12, 0.3, true, 3);
    L('sido-sel-casing', 'sido', 'rgba(3,10,15,.92)', 6.5, 0.9, true);
    L('sido-sel-line', 'sido', '#8dffd6', 3.2, 1, true);
  }
  /* 노선도는 교통·철도를 켤 때 처음 받는다 */
  async function getRail (map) {
    try {
      const fc = await env.loader.json(assetUrl('rail'));
      if (!live || map.getSource('rail')) return;
      map.addSource('rail', { type: 'geojson', data: fc });
      const R = (id, kind, color, width, opacity) => map.addLayer({ id, type: 'line', source: 'rail', filter: ['==', ['get', 'kind'], kind], layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': color, 'line-width': width, 'line-opacity': opacity } }, 'poi-dots');
      R('rail-casing', 'rail', 'rgba(3,10,16,.78)', zoomed(5, 1.9, 8, 2.4, 11, 3.3, 14, 4.6), zoomed(5, 0.55, 9, 0.85));
      R('rail-line', 'rail', '#8fb8ff', zoomed(5, 0.8, 8, 1.1, 11, 1.7, 14, 2.6), zoomed(5, 0.62, 8, 0.8, 10, 0.95));
      R('rail-hsr-casing', 'hsr', 'rgba(3,10,16,.82)', zoomed(5, 4.4, 8, 5.8, 11, 7.4, 14, 9.4), 0.9);
      R('rail-hsr', 'hsr', '#ff4f6e', zoomed(5, 2.4, 8, 3.4, 11, 4.8, 14, 6.4), 0.98);
      const T = (id, station, minzoom, radius, color) => map.addLayer({ id, type: 'circle', source: 'pois', minzoom, filter: ['all', ['==', ['get', 'cat'], 'transit'], [station ? '==' : '!=', ['get', 'sub'], 'station']],
        paint: { 'circle-radius': radius, 'circle-color': color, 'circle-stroke-width': station ? 1.1 : 1.6, 'circle-stroke-color': station ? 'rgba(4,12,18,.85)' : '#fff', 'circle-opacity': 0.97 } });
      T('transit-dots-major', false, 0, zoomed(5, 3.4, 8, 4.6, 12, 6.2, 15, 7.6), ['match', ['get', 'sub'], 'hsr', T_COLOR.hsr, 'airport', T_COLOR.airport, 'port', T_COLOR.port, T_COLOR.station]);
      T('transit-dots-station', true, 9.2, zoomed(9, 2.2, 12, 3.4, 15, 5), T_COLOR.station);
      update(map); env.ready('rail');
    } catch (e) {
      if (live) env.fail('철도 노선도를 받지 못했어요.', () => { if (live) getRail(map); });
    }
  }
  function unmount (map) {
    live = false;
    [...RAIL, ...AREAS, ...POINTS].forEach(id => map.getLayer(id) && map.removeLayer(id));
    ['rail', 'sgg', 'sido', 'regions', 'pois'].forEach(id => map.getSource(id) && map.removeSource(id));
  }
  function update (map) {
    if (!map.getLayer('reg-sel')) return;
    const hide = env.veiled(), rail = st.cat === 'transit' && !hide;
    const codes = new Set(); items.forEach(u => { if (u.code.length === 5) codes.add(u.code); else sggs.forEach(x => { if (x.si === u.code) codes.add(x.code); }); });
    const inCodes = hide || codes.size === sggs.length ? null : ['in', ['get', 'code'], ['literal', [...codes]]];
    const show = (id, on) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    [2, 3, 4].forEach(r => { map.setFilter('reg-r' + r, ['all', ['==', ['get', 'rank'], r], ...(inCodes ? [inCodes] : [])]); show('reg-r' + r, !hide && !rail); });
    map.setFilter('reg-sel', is(st.id.length === 5 ? st.id : NONE)); show('reg-sel', !hide);
    map.setFilter('poi-dots', ['all', ['!=', ['get', 'cat'], 'transit'], ...(inCodes ? [inCodes] : []), ...(st.cat !== 'all' ? [['==', ['get', 'cat'], st.cat]] : [])]);
    map.setLayerZoomRange('poi-dots', st.cat === 'all' ? 9 : 5.6, 24); show('poi-dots', !hide);
    if (rail && !map.getSource('rail')) getRail(map);
    RAIL.forEach(id => show(id, rail));
    if (!map.getLayer('sgg-fill')) return;
    ['sgg-fill', 'sgg-line', 'sgg-line-casing'].forEach(id => map.setFilter(id, inCodes));
    const rg = !hide && st.region !== 'all' ? REGION[st.region].sidos : null;
    const sf = hide ? null : st.sido !== 'all' ? is(st.sido) : rg ? ['in', ['get', 'code'], ['literal', rg]] : null;
    map.setFilter('sido-line', sf); map.setFilter('sido-line-casing', sf);
    map.setFilter('sido-region-line', rg ? ['in', ['get', 'code'], ['literal', rg]] : is(NONE));
    AREAS.filter(id => id.startsWith('sgg-sel')).forEach(id => map.setFilter(id, is(st.id.length === 5 ? st.id : NONE)));
    AREAS.filter(id => id.startsWith('sido-sel')).forEach(id => map.setFilter(id, is(st.id.length === 2 ? st.id : NONE)));
    /* 숨기는 동안에는 권역색·통계색이 단서가 되지 않게 흰 경계선만 남긴다 */
    const d = !hide && STAT_DEFS[st.stat];
    map.setPaintProperty('sgg-fill', 'fill-color', d ? ['match', ['get', 'code'], ...Object.entries(stats.sgg).flatMap(([c, v]) => [c, d.colors[statClass(st.stat, v[d.idx])]]), '#2a3640'] : regionColor);
    map.setPaintProperty('sgg-fill', 'fill-opacity', hide ? 0 : d ? STAT_FILL : st.fill ? FILL : 0);
    map.setPaintProperty('sgg-line', 'line-color', hide ? 'rgba(255,255,255,.55)' : regionColor);
    const on = st.selFill === 'light' && !d;
    map.setPaintProperty('sgg-sel', 'fill-opacity', on ? 0.1 : 0); map.setPaintProperty('sido-sel', 'fill-opacity', on ? 0.05 : 0);
  }
  function hit (map, point) {
    const at = (ids, r) => { const l = ids.filter(id => map.getLayer(id)); return l.length ? map.queryRenderedFeatures([[point.x - r, point.y - r], [point.x + r, point.y + r]], { layers: l })[0] : null; };
    if (!env.veiled()) {
      const p = at(['poi-dots', 'transit-dots-major', 'transit-dots-station'], 7);
      if (p) return { id: p.properties.code, poi: p.properties.id };
      const r = st.cat === 'transit' && at(['rail-hsr', 'rail-line'], 12);
      if (r) return { popup: r.properties.name };
    }
    const f = at(['reg-sel', 'reg-r2', 'reg-r3', 'reg-r4'], 8) || at(['sgg-fill'], 0);
    return f ? { id: f.properties.code } : null;
  }

  function labels (z, mobile) {
    if (!st.labels) return { max: 0, list: [] };
    const rail = st.cat === 'transit', sel = byCode.get(st.id), out = [];
    if (sel && !st.poi) out.push({ id: sel.code, text: sel.short || sel.name, lng: sel.cx, lat: sel.cy, on: true, mid: true, cls: 'sido' });
    if (rail) {
      const prio = p => (p.sub === 'airport' ? 0 : p.sub === 'hsr' && HUB.includes(p.name) ? 1 : p.sub === 'port' ? 2 : p.sub === 'hsr' ? 3 : 4);
      transit.filter(p => p.sub !== 'station' || z >= 10).sort((a, b) => prio(a) - prio(b)).forEach(p => out.push({ text: p.name, lng: p.lng, lat: p.lat, cls: 'tr ' + p.sub, up: true }));
    }
    sidos.filter(s => (st.sido === 'all' || s.code === st.sido) && s !== sel).forEach(s => out.push({ id: s.code, text: s.short, lng: s.cx, lat: s.cy, mid: true, cls: 'sido' }));
    if (!rail) {
      const top = z < 7.2 ? 0 : z < 8.6 ? 2 : z < 10.4 ? 3 : 4;
      const focus = st.id.length === 2 ? [st.id] : st.region !== 'all' ? REGION[st.region].sidos : [];
      units().filter(u => u !== sel && (u.rank <= top || (z >= 6.3 && focus.includes(u.si))) && (z >= 8.6 || (focus.length && z >= 7.8) || u.area >= 60))
        .sort((a, b) => a.rank - b.rank).forEach(u => out.push({ id: u.code, text: u.name, lng: u.cx, lat: u.cy, cls: '' }));
    }
    return { max: rail ? (mobile ? 34 : 64) : mobile ? 26 : 56, list: out };
  }
  const markers = () => (st.id.length === 5 ? bySgg.get(st.id) : []).filter(p => st.cat === 'all' || p.cat === st.cat)
    .map(p => ({ id: p.id, name: poiLabel(p), icon: p.icon, lng: p.lng, lat: p.lat }));

  function camera (view) {
    const pitch = v => (view === '3d' ? v : 0), u = byCode.get(st.id), p = poiById.get(st.poi);
    if (p && u) return { center: [p.lng, p.lat], zoom: 13.6, keepZoomAbove: 13, pitch: pitch(45), bearing: 0 };
    if (!u) {
      const us = units(), part = us.length && us.length < sggs.length;
      return { points: (part ? us : sggs).map(x => [x.cx, x.cy]), maxZoom: 7.4, minZoom: 5, pitch: 0, bearing: 0 };
    }
    if (u.code.length === 2) return { points: sggs.filter(x => x.si === u.code).map(x => bbox[x.code]).flatMap(b => (b ? [[b[0], b[1]], [b[2], b[3]]] : [])).concat([[u.cx, u.cy]]), maxZoom: 9.4, minZoom: 6.2,
      fallback: { center: [u.cx, u.cy], zoom: 7.6 }, pitch: pitch(52), bearing: 0 };
    const b = bbox[u.code];
    return { points: b ? [[b[0], b[1]], [b[2], b[3]]] : null, maxZoom: 12, minZoom: 8, fallback: { center: [u.cx, u.cy], zoom: 10.2 }, pitch: pitch(52), bearing: 0 };
  }

  function legendHTML () {
    const d = STAT_DEFS[st.stat];
    if (st.cat === 'transit') return '<b>교통·철도 노선도</b><span><i class="ln" style="background:#ff4f6e"></i>고속철도 전용선</span><span><i class="ln" style="background:#8fb8ff"></i>일반철도</span>' +
      Object.entries({ hsr: '고속열차 정차역', station: '철도역', airport: '공항', port: '항만' }).map(([k, t]) => `<span><i style="background:${T_COLOR[k]}"></i>${t}</span>`).join('') +
      '<small>노선·역·공항 © OpenStreetMap 기여자(ODbL) · 항만 「항만법 시행령」 별표1 · 고속열차 정차역 한국철도공사 자료와 이후 변경 반영</small>';
    if (!d) return '';
    const n = d.colors.map(() => 0); Object.values(stats.sgg).forEach(v => { n[statClass(st.stat, v[d.idx])]++; });
    const nat = stats.nat[d.idx];
    return `<b>${d.name} · 전국 ${st.stat === 'pop' ? nat.toLocaleString() + '명' : pct(nat, st.stat === 'chg')}</b>` +
      d.labels.map((l, i) => `<span><i style="background:${d.colors[i]}"></i>${l}<em>${n[i]}곳</em></span>`).join('') +
      `<small>${d.note} 출처 · 행정안전부 주민등록 인구 ${stats.meta.date}</small>`;
  }

  const spot = () => { const u = byCode.get(st.id); return [u.cx, u.cy]; };

  return { mode: 'korea', spot, st, load, loadExtras, filter, filters, setFilter, resetFilters, filterCount, groups, card, mount, unmount, update, hit, labels, pois: markers, camera, legendHTML, exact,
    home: { center: [127.55, 35.95], zoom: 6.55 }, minZoom: 5, terrain: false, searchHint: '시·도·시군구·명소·역 검색 (예: 불국사)', homeLabel: '🇰🇷 전국',
    resolve: req => resolveKorea(req, { sido: sidos, sgg: sggs, pois }), ids: () => all.map(u => u.code), order: () => items.map(u => u.code),
    count: () => `시·군·구 ${units().length}곳`,
    urlState: () => ({ rg: st.region === 'all' ? '' : st.region, cat: st.cat === 'all' ? '' : st.cat, st: st.stat === 'off' ? '' : st.stat }),
    applyReq (req) { st.region = req.rg || 'all'; st.cat = req.cat || 'all'; st.stat = req.st || 'off'; if (st.region !== 'all') st.sido = 'all'; } };
}
