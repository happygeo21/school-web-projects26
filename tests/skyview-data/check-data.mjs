#!/usr/bin/env node
/* 세계·한국 3D 지도 데이터 재발 방지 검사 (node 18+, npm 의존성 없음)
   실행: node tests/skyview-data/check-data.mjs   (저장소 루트 어디서든)
   선택: tests/skyview-data 에서 `npm install` 하면 world-atlas(Natural Earth)로 '다른 나라·바다' 검사까지 실행
   결과: 오류가 있으면 exit 1. 예외는 exceptions.json 에 사유와 함께 적는다. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const EXC = JSON.parse(fs.readFileSync(path.join(HERE, 'exceptions.json'), 'utf8'));
const errors = [], warnings = [], info = [];
const err = (m) => errors.push(m), warn = (m) => warnings.push(m);

const R = 6371.0088;
const rad = (x) => x * Math.PI / 180;
function km (lat1, lng1, lat2, lng2) {
  const dl = rad(lat2 - lat1), dg = rad(lng2 - lng1);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dg / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const exSet = (list) => new Map((list || []).map((e) => [e.id, e.reason]));
function checkExceptions (name, map, used) {
  for (const [id, reason] of map) {
    if (!reason || reason.length < 6) err(`예외 사유 누락: ${name} ${id}`);
    if (!used.has(id)) warn(`쓰이지 않는 예외(지워도 됨): ${name} ${id}`);
  }
}

/* ---------- 공간 도구: 링 안/밖, 링까지 거리 ---------- */
function inRing (lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inPolys (lng, lat, polys) {            // polys: [[outer, hole...], ...]
  for (const poly of polys) {
    if (!inRing(lng, lat, poly[0])) continue;
    let hole = false;
    for (let k = 1; k < poly.length; k++) if (inRing(lng, lat, poly[k])) { hole = true; break; }
    if (!hole) return true;
  }
  return false;
}
function distToPolys (lng, lat, polys, maxKm) {    // 근사 거리(km): 위도 보정 평면
  const kx = 111.32 * Math.cos(rad(lat)), ky = 110.57;
  const padLat = maxKm / ky, padLng = maxKm / Math.max(kx, 1);
  let best = Infinity;
  for (const poly of polys) for (const ring of poly) {
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1], [x2, y2] = ring[i];
      if (Math.min(y1, y2) > lat + padLat || Math.max(y1, y2) < lat - padLat) continue;
      if (Math.min(x1, x2) > lng + padLng || Math.max(x1, x2) < lng - padLng) continue;
      const ax = (x1 - lng) * kx, ay = (y1 - lat) * ky, bx = (x2 - lng) * kx, by = (y2 - lat) * ky;
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      let t = L ? -(ax * dx + ay * dy) / L : 0; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d < best) best = d;
    }
  }
  return best;
}
const geomPolys = (g) => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];

/* ================= 1. 세계 도시 지도 ================= */
const WORLD_HTML = path.join(ROOT, 'world-city-skyview', 'index.html');
const html = fs.readFileSync(WORLD_HTML, 'utf8');
const WORLD_DATA = path.join(ROOT, 'world-city-skyview', 'world-data.js');
const wjs = fs.existsSync(WORLD_DATA) ? fs.readFileSync(WORLD_DATA, 'utf8') : html;   // 2026-12 분리 전에는 index.html 안에 있었음
const m = wjs.match(/^const DATA = (\{.*\});\s*$/m);
if (!m) { err('world: DATA 줄을 찾지 못함'); }
if (fs.existsSync(WORLD_DATA) && !/<script src="world-data\.js"><\/script>/.test(html)) err('world: index.html 이 world-data.js 를 읽지 않음');
if (fs.existsSync(WORLD_DATA) && /^const DATA = /m.test(html)) err('world: index.html 안에 DATA 가 남아 있음(world-data.js 와 이중 정의)');
const W = m ? JSON.parse(m[1]) : { countries: [], items: [] };
const ITEM_REQ = ['id', 'c', 'name', 'en', 'type', 'badge', 'short', 'note', 'zoom', 'bearing', 'lat', 'lng', 'pois'];
const POI_REQ = ['id', 'name', 'icon', 'lat', 'lng', 'zoom', 'src'];
const TYPES = new Set(['cap', 'met', 'sec', 'third', 'ind', 'tour']);
const countryCodes = new Set(W.countries.map((c) => c.code));
const ids = new Set(), poiIds = new Set();
const ex = {
  centre: exSet(EXC.world?.sameAsCentre), far: exSet(EXC.world?.farFromCity),
  dup: exSet(EXC.world?.duplicateCoord), country: exSet(EXC.world?.countryOrSea)
};
const used = { centre: new Set(), far: new Set(), dup: new Set(), country: new Set() };
const okNum = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
// src 첫 부분이 소속 도시 이름(또는 국가 이름)뿐이면 '도시 수준 출처'로 본다 — 지오코딩이 장소 대신 도시를 돌려준 흔적
const fold = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/^manual:\s*/, '').replace(/[0-9]{3,}[0-9 ]*/g, '').replace(/[^a-z\u3131-\uD79D]+/g, ' ').trim();
function cityLevelSrc (src, it) {
  const head = fold(src.split(/,| - /)[0]);
  if (!head) return false;                       // 번지·우편번호나 라틴·한글이 아닌 문자로 시작하면 판단하지 않음
  const names = [it.en, it.name, ...(String(it.en).split(/[ ,()/]+/))].map(fold).filter((x) => x.length >= 3);
  return names.includes(head);
}
const allPois = [];
for (const it of W.items) {
  for (const k of ITEM_REQ) if (it[k] === undefined || it[k] === '' || it[k] === null) err(`world 항목 ${it.id}: 필수 필드 ${k} 없음`);
  if (ids.has(it.id)) err(`world 항목 id 중복: ${it.id}`); ids.add(it.id);
  if (!countryCodes.has(it.c)) err(`world 항목 ${it.id}: 국가 코드 ${it.c} 가 countries 에 없음`);
  if (!TYPES.has(it.type)) err(`world 항목 ${it.id}: type ${it.type} 알 수 없음`);
  if (!okNum(it.lat, -90, 90) || !okNum(it.lng, -180, 180)) err(`world 항목 ${it.id}: 좌표 범위 오류`);
  for (const p of it.pois || []) {
    for (const k of POI_REQ) if (p[k] === undefined || p[k] === '' || p[k] === null) err(`world POI ${p.id}: 필수 필드 ${k} 없음`);
    if (poiIds.has(p.id)) err(`world POI id 중복: ${p.id}`); poiIds.add(p.id);
    if (!p.id.startsWith(it.id + '-')) err(`world POI ${p.id}: 소속 항목 ${it.id} 접두어가 아님`);
    if (!okNum(p.lat, -90, 90) || !okNum(p.lng, -180, 180)) { err(`world POI ${p.id}: 좌표 범위 오류`); continue; }
    allPois.push({ it, p });
    const d = km(it.lat, it.lng, p.lat, p.lng);
    if (d < 0.2) { if (ex.centre.has(p.id)) used.centre.add(p.id); else err(`world POI ${p.id} ${p.name}: 도시 중심과 같은 좌표(${(d * 1000).toFixed(0)}m)`); }
    if (d > 50) { if (ex.far.has(p.id)) used.far.add(p.id); else err(`world POI ${p.id} ${p.name}: 도시 중심에서 ${d.toFixed(0)}km`); }
    if (typeof p.src === 'string' && !/OSM|\[|중심|좌표/.test(p.src) && !ex.centre.has(p.id) && cityLevelSrc(p.src, it)) warn(`world POI ${p.id} ${p.name}: 출처(src)가 도시 이름 수준(좌표 신뢰도 낮음) — "${p.src}"`);
  }
}
// 좌표 중복(약 10m 이내)
const grid = new Map();
for (const { p } of allPois) {
  const key = p.lat.toFixed(4) + ',' + p.lng.toFixed(4);
  if (grid.has(key)) {
    const q = grid.get(key);
    const pair = q.id + '=' + p.id;
    if (ex.dup.has(pair)) used.dup.add(pair); else err(`world POI 좌표 중복: ${q.id}(${q.name}) = ${p.id}(${p.name})`);
  } else grid.set(key, p);
}
// 화면 문구의 개수와 실제 개수
const nItems = W.items.length, nPois = allPois.length;
// 남극(AQ)은 나라가 아니므로 나라 수에서 빼고, 문구에는 ‘83개국·남극’처럼 따로 적는다.
const hasPolar = W.countries.some(c => c.code === 'AQ');
const nCountries = W.countries.filter(c => c.code !== 'AQ').length;
const nationTxt = `${nCountries}개국${hasPolar ? '·남극' : ''}`;
const fmt = (n) => n.toLocaleString('en-US');
const countChecks = [
  [new RegExp(`<title>[^<]*${nationTxt} ${nItems}곳`), `<title> 의 "${nationTxt} ${nItems}곳"`],
  [new RegExp(`현장 포인트 ${fmt(nPois)}곳`), `meta description 의 "현장 포인트 ${fmt(nPois)}곳"`],
  [new RegExp(`현장 포인트 <b>${fmt(nPois)}개</b>`), `머리글의 "현장 포인트 ${fmt(nPois)}개"`]
];
for (const [re, label] of countChecks) if (!re.test(html)) err(`world 화면 문구 개수 불일치: ${label} 가 없음`);
info.push(`world: ${nationTxt} · 항목 ${nItems} · 현장 포인트 ${nPois}`);

// 다른 나라·바다 검사 (world-atlas 가 설치돼 있을 때)
const ISO_NUM = { KR: 410, JP: 392, CN: 156, IN: 356, ID: 360, SA: 682, TR: 792, AU: 36, US: 840, CA: 124, MX: 484, BR: 76, AR: 32, GB: 826, FR: 250, DE: 276, IT: 380, RU: 643, ZA: 710, CH: 756, NL: 528, SG: 702, AE: 784, EG: 818, GR: 300, PE: 604, NO: 578, VN: 704, TH: 764, TW: 158, MY: 458, PH: 608, QA: 634, IL: 376, ES: 724, PT: 620, CZ: 203, AT: 40, HU: 348, BE: 56, DK: 208, SE: 752, FI: 246, IS: 352, CL: 152, CO: 170, CU: 192, MA: 504, KE: 404, NZ: 554, NG: 566, ET: 231, GH: 288, TZ: 834, DZ: 12, TN: 788, SN: 686, MG: 450, PK: 586, BD: 50, LK: 144, NP: 524, MN: 496, UZ: 860, KZ: 398, IQ: 368, PL: 616, UA: 804, IE: 372, RO: 642, HR: 191, GT: 320, CR: 188, PA: 591, VE: 862, EC: 218, UY: 858, BO: 68, PG: 598, FJ: 242, CD: 180, IR: 364, KP: 408, AQ: 10 };
let topo = null;
try { topo = createRequire(path.join(HERE, 'package.json'))('world-atlas/countries-50m.json'); } catch (e) { /* 없음 */ }
if (!topo) {
  warn('world-atlas 가 없어 "다른 나라·바다" 검사를 건너뜀 (tests/skyview-data 에서 npm install 후 다시 실행)');
} else {
  const { scale, translate } = topo.transform;
  const arcs = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; }); });
  const ringOf = (idx) => { const out = []; for (const i of idx) { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; out.push(...(out.length ? a.slice(1) : a)); } return out; };
  // 날짜변경선(±180°)을 넘는 고리(러시아 추코트카·피지 등)는 음의 경도에 360을 더해 이어 붙이고, 점도 +360 해서 한 번 더 본다
  const unwrap = (ring) => { for (let i = 1; i < ring.length; i++) if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) return ring.map(([x, y]) => [x < 0 ? x + 360 : x, y]); return ring; };
  const byNum = new Map();
  for (const g of topo.objects.countries.geometries) {
    const polys = (g.type === 'Polygon' ? [g.arcs.map(ringOf)] : g.type === 'MultiPolygon' ? g.arcs.map((p) => p.map(ringOf)) : []).map((p) => p.map(unwrap));
    const num = Number(g.id), name = g.properties && g.properties.name;
    // 같은 번호를 쓰는 부속 영토(예: 036 오스트레일리아 + 애시모어·카르티에 제도)는 덮어쓰지 말고 합친다
    if (byNum.has(num)) byNum.get(num).polys.push(...polys); else byNum.set(num, { name, polys });
  }
  // 홍콩(344)·마카오(446)는 중국 특별행정구 — 데이터에서 c: CN 으로 묶으므로 중국 영역에 포함
  for (const sar of [344, 446]) if (byNum.has(sar) && byNum.has(156)) byNum.get(156).polys.push(...byNum.get(sar).polys);
  const inPolysW = (lng, lat, polys) => inPolys(lng, lat, polys) || (lng < 0 && inPolys(lng + 360, lat, polys));
  const distW = (lng, lat, polys, maxKm) => Math.min(distToPolys(lng, lat, polys, maxKm), lng < 0 ? distToPolys(lng + 360, lat, polys, maxKm) : Infinity);
  for (const c of W.countries) if (!byNum.has(ISO_NUM[c.code])) err(`world-atlas 에 국가 ${c.code} 가 없음 (ISO_NUM 표 확인)`);
  const TOL = 30;   // km — Natural Earth 1:50m 해안선 일반화·항만·만(灣) 수면 허용
  const others = [...byNum.entries()];
  const where = (lng, lat, ownNum) => { for (const [num, c] of others) if (num !== ownNum && !(ownNum === 156 && (num === 344 || num === 446)) && inPolysW(lng, lat, c.polys)) return { num, name: c.name }; return null; };
  const test = (key, label, cc, lat, lng, tol) => {
    const own = byNum.get(ISO_NUM[cc]); if (!own) return;
    if (inPolysW(lng, lat, own.polys)) return;
    const d = distW(lng, lat, own.polys, tol + 1);
    const other = where(lng, lat, ISO_NUM[cc]);
    if (!other && d <= tol) return;            // 해안·항만 수면
    const why = other ? `다른 나라(${other.name}) 안` : `${cc} 국경·해안에서 ${d === Infinity ? '>' + tol : d.toFixed(0)}km 떨어진 바다`;
    if (ex.country.has(key)) used.country.add(key); else err(`world ${label}: ${why}`);
  };
  for (const it of W.items) test(it.id, `항목 ${it.id} ${it.name}`, it.c, it.lat, it.lng, 10);
  for (const { it, p } of allPois) test(p.id, `POI ${p.id} ${p.name}`, it.c, p.lat, p.lng, TOL);
  info.push('world: 다른 나라·바다 검사 실행(Natural Earth 1:50m, 허용 30km)');
}
for (const k of Object.keys(ex)) checkExceptions('world.' + k, ex[k], used[k]);

// UN 도시 인구(un 필드)와 순위 배지
{
  let nUn = 0;
  for (const c of W.items) {
    if (c.un) {
      nUn++;
      const u = c.un;
      if (!u.n || !(u.p25 > 0) || !(u.p50 > 0) || !(Number.isInteger(u.r) && u.r > 0)) err(`world: ${c.id} un 필드 형식 오류 ${JSON.stringify(u)}`);
      if (u.p50 / u.p25 > 4 || u.p50 / u.p25 < 0.4) warn(`world: ${c.id} UN 2025→2050 변화가 큼(${u.p25}→${u.p50}천 명) — 대응 도시 확인`);
    }
    const m = /제(\d)도시/.exec(c.badge || '');
    if (m && (!c.un || c.un.r !== Number(m[1]))) err(`world: ${c.id} 배지 '${c.badge}' 가 UN 2025 나라 안 순위(${c.un ? c.un.r : '값 없음'})와 다름`);
    if (c.badge === '최대 도시' && c.un && c.un.r !== 1) err(`world: ${c.id} 배지 '최대 도시' 인데 UN 순위 ${c.un.r}`);
  }
  info.push(`world: UN 도시 인구 값 ${nUn}곳`);
}

/* ================= 2. 한국 시·군·구 지도 ================= */
const KDIR = path.join(ROOT, 'korea-city-skyview');
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(KDIR, 'korea-data.js'), 'utf8') + ';this.K=KOREA;', ctx);
vm.runInNewContext(fs.readFileSync(path.join(KDIR, 'korea-transit.js'), 'utf8') + ';this.T=KOREA_TRANSIT;', ctx);
const K = ctx.K, T = ctx.T;
const sggCodes = new Set(K.sgg.map((g) => g.code));
const sidoCodes = new Set(K.sido.map((s) => s.code));
for (const g of K.sgg) {
  for (const k of ['code', 'name', 'sido', 'si', 'kind', 'type', 'badge', 'cx', 'cy', 'rank', 'region']) if (g[k] === undefined || g[k] === '') err(`korea 시군구 ${g.code}: 필수 필드 ${k} 없음`);
  if (!sidoCodes.has(g.si)) err(`korea 시군구 ${g.code} ${g.name}: 시도 코드 ${g.si} 없음`);
  if (g.code.slice(0, 2) !== g.si) err(`korea 시군구 ${g.code}: 코드 앞 두 자리와 si(${g.si}) 불일치`);
}
const K_POI_REQ = ['id', 'code', 'cat', 'name', 'icon', 'lat', 'lng', 'note'];
const kIds = new Set();
let noSrc = 0, noAddr = 0;
const kex = { sgg: exSet(EXC.korea?.outsideSgg), dup: exSet(EXC.korea?.duplicateCoord) };
const kused = { sgg: new Set(), dup: new Set() };
const kpts = [];
for (const p of K.pois) {
  for (const k of K_POI_REQ) if (p[k] === undefined || p[k] === '') err(`korea POI ${p.id}: 필수 필드 ${k} 없음`);
  if (kIds.has(p.id)) err(`korea POI id 중복: ${p.id}`); kIds.add(p.id);
  if (!sggCodes.has(p.code)) err(`korea POI ${p.id} ${p.name}: code ${p.code} 가 시군구 목록에 없음`);
  if (p.addr === undefined) err(`korea POI ${p.id}: 필드 addr 없음`); else if (p.addr === '') noAddr++;
  if (!p.src) noSrc++;
  kpts.push({ key: p.id, layer: 'poi', port: p.icon === '⚓', label: `POI ${p.id} ${p.name}`, code: p.code, lat: p.lat, lng: p.lng });
}
if (noSrc) warn(`korea POI ${noSrc}곳에 src(출처) 필드가 없음 — 데이터 머리말의 출처 목록으로 갈음 중`);
if (noAddr) warn(`korea POI ${noAddr}곳의 addr(주소)가 비어 있음 — 화면에는 시·군·구 이름만 표시됨`);
for (const p of T.points) {
  for (const k of ['id', 'name', 'sub', 'icon', 'lat', 'lng', 'code', 'note', 'grade', 'src']) if (p[k] === undefined || p[k] === '') err(`korea 교통 ${p.id}: 필수 필드 ${k} 없음`);
  if (kIds.has(p.id)) err(`korea 교통 id 중복: ${p.id}`); kIds.add(p.id);
  if (!sggCodes.has(p.code)) err(`korea 교통 ${p.id} ${p.name}: code ${p.code} 가 시군구 목록에 없음`);
  if (!['hsr', 'station', 'airport', 'port'].includes(p.sub)) err(`korea 교통 ${p.id}: sub ${p.sub} 알 수 없음`);
  if (p.sub === 'hsr' && !/고속열차/.test(p.note)) err(`korea 교통 ${p.id} ${p.name}: hsr 인데 고속열차 정차 설명이 아님`);
  kpts.push({ key: p.id, layer: 'transit', port: p.sub === 'port', label: `교통 ${p.id} ${p.name}`, code: p.code, lat: p.lat, lng: p.lng });
}
// 좌표 중복: 같은 층(현장 포인트끼리, 교통끼리)만 오류. POI와 교통 지점이 같은 장소를 가리키는 것은 층이 달라 허용(개수만 알림)
const kgrid = new Map();
let crossLayer = 0;
for (const q of kpts) {
  const key = q.layer + ':' + q.lat.toFixed(5) + ',' + q.lng.toFixed(5);
  if (kgrid.has(key)) { const a = kgrid.get(key); const pair = a.key + '=' + q.key; if (kex.dup.has(pair)) kused.dup.add(pair); else err(`korea 좌표 중복: ${a.label} = ${q.label}`); }
  else kgrid.set(key, q);
}
{ const pk = new Set(kpts.filter((q) => q.layer === 'poi').map((q) => q.lat.toFixed(5) + ',' + q.lng.toFixed(5)));
  crossLayer = kpts.filter((q) => q.layer === 'transit' && pk.has(q.lat.toFixed(5) + ',' + q.lng.toFixed(5))).length; }
if (crossLayer) info.push(`korea: 현장 포인트와 교통 지점이 같은 좌표인 곳 ${crossLayer}곳(같은 역·항구를 두 층에서 표시 — 허용)`);
// 시군구 경계 안: 허용 1.5km, 항만은 바다 쪽 부두·정박지에 찍히므로 3.5km.
// 다른 시군구 폴리곤 안에 있거나 다른 시군구가 더 가까우면 코드 오류 가능성이 높으니 이름을 같이 알려 준다.
const sgeo = JSON.parse(fs.readFileSync(path.join(KDIR, 'korea-sgg.geojson'), 'utf8'));
const polyBy = new Map(sgeo.features.map((f) => [String(f.properties.code), geomPolys(f.geometry)]));
const sggName = new Map(K.sgg.map((g) => [g.code, g.name]));
for (const c of sggCodes) if (!polyBy.has(c)) err(`korea-sgg.geojson 에 시군구 ${c} 경계 없음`);
for (const q of kpts) {
  const polys = polyBy.get(q.code); if (!polys) continue;
  if (inPolys(q.lng, q.lat, polys)) continue;
  const tol = q.port ? 3.5 : 1.5;
  const d = distToPolys(q.lng, q.lat, polys, 6);
  let other = '';
  for (const [c, ps] of polyBy) {
    if (c === q.code) continue;
    if (inPolys(q.lng, q.lat, ps)) { other = `${sggName.get(c) || c}(${c}) 안`; break; }
    const od = distToPolys(q.lng, q.lat, ps, Math.min(d, 6));
    if (od < d && od <= tol) { other = `${sggName.get(c) || c}(${c})까지 ${od.toFixed(1)}km`; break; }
  }
  if (d <= tol && !other) continue;
  const msg = `korea ${q.label}: 소속 시군구 ${sggName.get(q.code)}(${q.code}) 경계 밖 ${d === Infinity ? '>6' : d.toFixed(1)}km` + (other ? ` — ${other}` : '');
  if (kex.sgg.has(q.key)) kused.sgg.add(q.key); else err(msg);
}
for (const k of Object.keys(kex)) checkExceptions('korea.' + k, kex[k], kused[k]);
info.push(`korea: 시도 ${K.sido.length} · 시군구 ${K.sgg.length} · POI ${K.pois.length} · 교통 ${T.points.length} (고속열차 정차역 ${T.points.filter((p) => p.sub === 'hsr').length})`);

/* ================= 3. 두 지도 연결(비교 쌍) ================= */
{
  const PF = path.join(ROOT, 'skyview-common', 'skyview-pairs.js');
  if (fs.existsSync(PF)) {
    const pc = {};
    vm.runInNewContext(fs.readFileSync(PF, 'utf8') + ';this.L=SKYVIEW_KR_LINKS;this.P=SKYVIEW_PAIRS;', pc);
    const worldIds = new Set(W.items.map((i) => i.id));
    const kOk = (c) => (c.length === 2 ? sidoCodes.has(c) : sggCodes.has(c));
    for (const [wid, code] of Object.entries(pc.L)) {
      if (!worldIds.has(wid)) err(`연결: SKYVIEW_KR_LINKS 의 세계 id ${wid} 없음`);
      else if (W.items.find((i) => i.id === wid).c !== 'KR') err(`연결: ${wid} 는 한국 도시가 아님`);
      if (!kOk(code)) err(`연결: SKYVIEW_KR_LINKS.${wid} 의 한국 코드 ${code} 없음`);
    }
    for (const w of W.items.filter((i) => i.c === 'KR')) if (!pc.L[w.id]) warn(`연결: 세계 지도 한국 도시 ${w.id} 에 한국 지도 링크 없음`);
    const seen = new Set();
    for (const p of pc.P) {
      for (const k of ['korea', 'kname', 'world', 'wname', 'theme', 'question']) if (!p[k]) err(`연결: 비교 쌍 ${p.korea}↔${p.world} 필드 ${k} 없음`);
      if (!kOk(p.korea)) err(`연결: 비교 쌍 한국 코드 ${p.korea} 없음`);
      const wi = W.items.find((i) => i.id === p.world);
      if (!wi) err(`연결: 비교 쌍 세계 id ${p.world} 없음`);
      else if (wi.name !== p.wname) err(`연결: 비교 쌍 ${p.world} 이름 불일치(${p.wname} ≠ ${wi.name})`);
      const key = p.korea + '↔' + p.world; if (seen.has(key)) err(`연결: 비교 쌍 중복 ${key}`); seen.add(key);
    }
    info.push(`연결: 한국 도시 링크 ${Object.keys(pc.L).length} · 비교 쌍 ${pc.P.length}`);
  }
}

/* ================= 3b. 위성 과거·현재 비교 시범(skyview-wayback.js) ================= */
{
  const WF = path.join(ROOT, 'skyview-common', 'skyview-wayback.js');
  if (fs.existsSync(WF)) {
    const wc = {};
    vm.runInNewContext(fs.readFileSync(WF, 'utf8') + ';this.B=SKYVIEW_WAYBACK;', wc);
    const km = (a, b, c, d) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r; return Math.hypot(x, y) * 6371; };
    const seen = new Set();
    for (const s of wc.B.sites) {
      for (const k of ['page', 'key', 'name', 'lat', 'lng', 'zoom', 'src', 'note', 'q']) if (s[k] === undefined || s[k] === '') err(`위성 비교: ${s.key} 필드 ${k} 없음`);
      if (!/OSM (node|way|relation)\/\d+/.test(s.src || '')) err(`위성 비교: ${s.key} src 에 OSM 객체 번호 없음`);
      if (s.zoom < 14) err(`위성 비교: ${s.key} 확대 ${s.zoom} — 2014년 판은 14 이상에서만 선명`);
      let base = null;
      if (s.page === 'world') { const w = W.items.find((i) => i.id === s.key); if (w) base = [w.lat, w.lng]; }
      else if (s.page === 'korea') { const g = K.sgg.find((u) => u.code === s.key); if (g) base = [g.cy, g.cx]; }
      if (!base) { err(`위성 비교: ${s.page} 에 ${s.key} 없음`); continue; }
      const d = km(base[0], base[1], s.lat, s.lng);
      if (d > 40) err(`위성 비교: ${s.key} 대상 좌표가 도시·시군구 중심에서 ${d.toFixed(1)}km`);
      const id = s.page + ':' + s.key; if (seen.has(id)) err(`위성 비교: 중복 ${id}`); seen.add(id);
    }
    for (const f of [path.join(ROOT, 'world-city-skyview', 'index.html'), path.join(KDIR, 'index.html')])
      if (!fs.readFileSync(f, 'utf8').includes('../skyview-common/skyview-wayback.js')) err(`위성 비교: ${path.relative(ROOT, f)} 가 skyview-wayback.js 를 불러오지 않음`);
    info.push(`위성 비교 시범: ${wc.B.sites.length}곳 (${wc.B.past.date} 판)`);
  }
}

/* ================= 3c. 세계 지도 경관 사진(world-photos.js) ================= */
{
  const PF = path.join(ROOT, 'world-city-skyview', 'world-photos.js');
  if (fs.existsSync(PF)) {
    const pc = {};
    vm.runInNewContext(fs.readFileSync(PF, 'utf8') + ';this.P=WORLD_PHOTOS;', pc);
    const ids = new Set(W.items.map((i) => i.id)), seen = new Set();
    for (const ph of pc.P) {
      for (const k of ['id', 'file', 'thumb', 'page', 'artist', 'license']) if (!ph[k]) err(`사진: ${ph.id} 필드 ${k} 없음`);
      if (!ids.has(ph.id)) err(`사진: 세계 지도에 ${ph.id} 없음`);
      if (!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//.test(ph.thumb || '')) err(`사진: ${ph.id} thumb 주소가 위키미디어 공용이 아님`);
      if (!/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(ph.page || '')) err(`사진: ${ph.id} 설명 페이지 주소가 위키미디어 공용이 아님`);
      if (!/^(Public domain|CC0)$/.test(ph.license || '') && !ph.licenseUrl && ph.license !== 'Attribution') warn(`사진: ${ph.id} 라이선스 주소 없음(${ph.license})`);
      if (seen.has(ph.id)) err(`사진: 중복 ${ph.id}`); seen.add(ph.id);
    }
    if (!fs.readFileSync(path.join(ROOT, 'world-city-skyview', 'index.html'), 'utf8').includes('<script src="world-photos.js"></script>')) err('사진: index.html 이 world-photos.js 를 불러오지 않음');
    info.push(`경관 사진: ${pc.P.length}장(위키미디어 공용)`);
  }
}

/* ================= 3d. 한국 지도 경관 사진(korea-photos.js) ================= */
{
  const PF = path.join(ROOT, 'korea-city-skyview', 'korea-photos.js');
  if (fs.existsSync(PF)) {
    const pc = {};
    vm.runInNewContext(fs.readFileSync(PF, 'utf8') + ';this.P=KOREA_PHOTOS;', pc);
    const poiById = new Map(K.pois.map((p) => [p.id, p])), seen = new Set();
    for (const ph of pc.P) {
      for (const k of ['id', 'caption', 'file', 'thumb', 'page', 'artist', 'license', 'wd']) if (!ph[k]) err(`한국 사진: ${ph.id} 필드 ${k} 없음`);
      if (!ph.poi && !(isFinite(ph.lat) && isFinite(ph.lng))) err(`한국 사진: ${ph.id} 명소 id 도 좌표도 없음`);
      if (!sggCodes.has(ph.id)) err(`한국 사진: 시·군·구 코드 ${ph.id} 없음`);
      const poi = ph.poi ? poiById.get(ph.poi) : null;
      if (!ph.poi) {
        const g = K.sgg.find((x) => x.code === ph.id);
        if (g && (Math.abs(g.cy - ph.lat) > 0.6 || Math.abs(g.cx - ph.lng) > 0.6)) err(`한국 사진: ${ph.id} 좌표가 시·군·구 중심에서 너무 멂`);
      } else if (!poi) err(`한국 사진: ${ph.id} 명소 ${ph.poi} 없음`);
      else {
        if (poi.code !== ph.id) err(`한국 사진: ${ph.id} 명소 ${ph.poi} 가 다른 시·군·구(${poi.code})`);
        if (poi.name !== ph.caption) warn(`한국 사진: ${ph.id} caption(${ph.caption})이 명소 이름(${poi.name})과 다름`);
      }
      if (!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//.test(ph.thumb || '')) err(`한국 사진: ${ph.id} thumb 주소가 위키미디어 공용이 아님`);
      if (!/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(ph.page || '')) err(`한국 사진: ${ph.id} 설명 페이지 주소가 위키미디어 공용이 아님`);
      if (!/^(Public domain|CC0)$/.test(ph.license || '') && !ph.licenseUrl && ph.license !== 'Attribution') warn(`한국 사진: ${ph.id} 라이선스 주소 없음(${ph.license})`);
      if (seen.has(ph.id)) err(`한국 사진: 중복 ${ph.id}`); seen.add(ph.id);
    }
    if (!fs.readFileSync(path.join(ROOT, 'korea-city-skyview', 'index.html'), 'utf8').includes('<script src="korea-photos.js"></script>')) err('한국 사진: index.html 이 korea-photos.js 를 불러오지 않음');
    info.push(`한국 경관 사진: ${pc.P.length}장(위키미디어 공용)`);
  }
}

/* ================= 3e. 버전 표시·주요 업데이트 기록(skyview-changelog.js) ================= */
{
  const CF = path.join(ROOT, 'skyview-common', 'skyview-changelog.js');
  if (!fs.existsSync(CF)) err('업데이트 기록: skyview-common/skyview-changelog.js 없음');
  else {
    const cc = {};
    vm.runInNewContext(fs.readFileSync(CF, 'utf8') + ';this.C=SKYVIEW_CHANGELOG;', cc);
    const C = cc.C, E = C.entries || [];
    if (!E.length) err('업데이트 기록: entries 가 비어 있음');
    else {
      if (E[0].v !== C.current) err(`업데이트 기록: current(${C.current}) 와 맨 앞 기록(v${E[0].v})이 다름`);
      if (E[0].date !== C.date) err(`업데이트 기록: date(${C.date}) 와 맨 앞 기록 날짜(${E[0].date})가 다름`);
    }
    const num = (v) => v.split('.').map(Number);
    const newer = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
    E.forEach((e, i) => {
      for (const k of ['v', 'date', 'title']) if (!e[k]) err(`업데이트 기록: ${i}번째 기록에 ${k} 없음`);
      if (e.title && typeof e.title === 'object') for (const st of ['world', 'korea']) if ((e[st] || []).length && !e.title[st]) err(`업데이트 기록: v${e.v} 에 ${st} 제목 없음`);
      if (!/^\d+\.\d+$/.test(e.v || '')) err(`업데이트 기록: 버전 형식이 다름 (${e.v})`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) err(`업데이트 기록: v${e.v} 날짜 형식이 다름 (${e.date})`);
      if (!(e.world || []).length && !(e.korea || []).length) err(`업데이트 기록: v${e.v} 에 내용이 없음`);
      if (i > 0) {
        const p = E[i - 1];
        if (!newer(p.v, e.v)) err(`업데이트 기록: v${p.v} 다음에 v${e.v} — 새 버전이 맨 앞에 와야 함`);
        if (p.date < e.date) err(`업데이트 기록: v${p.v}(${p.date}) 가 v${e.v}(${e.date}) 보다 날짜가 이름`);
      }
    });
    for (const [site, f] of [['world', path.join(ROOT, 'world-city-skyview', 'index.html')], ['korea', path.join(KDIR, 'index.html')]]) {
      const h = fs.readFileSync(f, 'utf8'), rel = path.relative(ROOT, f);
      if (!h.includes(`../skyview-common/skyview-changelog.js" data-site="${site}"`)) err(`업데이트 기록: ${rel} 가 skyview-changelog.js(data-site="${site}")를 불러오지 않음`);
      if (!h.includes('id="helpNewsList"')) err(`업데이트 기록: ${rel} 에 기록 목록(#helpNewsList) 없음`);
      if (!h.includes('data-sv-news')) err(`업데이트 기록: ${rel} 에 버전 버튼(data-sv-news) 없음`);
      /* 스크립트가 못 열릴 때 보이는 글자도 지금 버전과 같아야 한다 */
      const shown = [...h.matchAll(/data-sv-ver>v([\d.]+)</g)].map((m) => m[1]);
      if (!shown.length) err(`업데이트 기록: ${rel} 에 버전 글자(data-sv-ver) 없음`);
      for (const v of new Set(shown)) if (v !== C.current) err(`업데이트 기록: ${rel} 의 버전 글자 v${v} ≠ 기록의 v${C.current}`);
      const al = [...h.matchAll(/aria-label="v([\d.]+) 주요 업데이트/g)].map((m) => m[1]);
      for (const v of new Set(al)) if (v !== C.current) err(`업데이트 기록: ${rel} 의 버전 버튼 이름 v${v} ≠ 기록의 v${C.current}`);
      if (!E.some((e) => (e[site] || []).length)) err(`업데이트 기록: ${site} 지도에 보일 기록이 없음`);
      /* ? 창 출처 목록의 사진 수가 실제 사진 데이터와 같은지 */
      const PH = site === 'world' ? [path.join(ROOT, 'world-city-skyview', 'world-photos.js'), 'WORLD_PHOTOS'] : [path.join(KDIR, 'korea-photos.js'), 'KOREA_PHOTOS'];
      if (fs.existsSync(PH[0])) {
        const pc = {}; vm.runInNewContext(fs.readFileSync(PH[0], 'utf8') + ';this.P=' + PH[1] + ';', pc);
        const m = h.match(/<b>경관 사진<\/b>[^<]*?사진 (\d+)장/);
        if (!m) warn(`출처 목록: ${rel} 에서 경관 사진 수 문구를 찾지 못함`);
        else if (+m[1] !== pc.P.length) err(`출처 목록: ${rel} 의 경관 사진 ${m[1]}장 ≠ 데이터 ${pc.P.length}장`);
      }
    }
    info.push(`업데이트 기록: 지금 v${C.current} (${C.date}) · 기록 ${E.length}개`);
  }
}

/* ================= 4. 한국 통계 주제도(korea-stats-2026.js) ================= */
{
  const SF = path.join(KDIR, 'korea-stats-2026.js');
  const khtml = fs.readFileSync(path.join(KDIR, 'index.html'), 'utf8');
  if (!fs.existsSync(SF)) warn('통계: korea-stats-2026.js 없음');
  else {
    if (!/<script src="korea-stats-2026\.js"><\/script>/.test(khtml)) err('통계: index.html 이 korea-stats-2026.js 를 불러오지 않음');
    const sc = {}; vm.runInNewContext(fs.readFileSync(SF, 'utf8') + ';this.S=KOREA_STATS;', sc);
    const S = sc.S, ok = (v) => Array.isArray(v) && v.length === 3 && v[0] > 0 && v[1] > 0 && v[1] < 100 && Number.isFinite(v[2]);
    for (const k of ['date', 'base', 'src']) if (!S.meta || !S.meta[k]) err(`통계: meta.${k} 없음`);
    let sum = 0;
    const bySido = {};
    for (const u of K.sgg) {
      const v = S.sgg[u.code];
      if (!ok(v)) { err(`통계: 시·군·구 ${u.code} ${u.name} 값 없음/이상 ${JSON.stringify(v)}`); continue; }
      sum += v[0]; bySido[u.si] = (bySido[u.si] || 0) + v[0];
      if (Math.abs(v[2]) > 80) warn(`통계: ${u.code} ${u.name} 증감률 ${v[2]}% — 행정구역 변경 확인`);
    }
    for (const c of Object.keys(S.sgg)) if (!K.sgg.some((u) => u.code === c)) err(`통계: 지도에 없는 시·군·구 코드 ${c}`);
    for (const s of K.sido) {
      const v = S.sido[s.code];
      if (!ok(v)) err(`통계: 시·도 ${s.code} ${s.name} 값 없음/이상`);
      else if (v[0] !== bySido[s.code]) err(`통계: 시·도 ${s.name} 합계 불일치 ${v[0]} ≠ ${bySido[s.code]}`);
    }
    if (!ok(S.nat) || S.nat[0] !== sum) err(`통계: 전국 합계 불일치 ${S.nat && S.nat[0]} ≠ ${sum}`);
    info.push(`통계: 시·군·구 ${Object.keys(S.sgg).length} · 전국 ${sum.toLocaleString()}명 (${S.meta.date})`);
  }
}

/* ---------- 결과 ---------- */
for (const l of info) console.log('ℹ ' + l);
for (const w of warnings) console.log('⚠ ' + w);
for (const e of errors) console.log('✖ ' + e);
console.log(`\n검사 결과: 오류 ${errors.length} · 경고 ${warnings.length}`);
process.exit(errors.length ? 1 : 0);
