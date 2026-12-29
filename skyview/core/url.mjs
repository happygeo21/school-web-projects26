/* SkyView 통합 화면 주소 규칙 — 화면·데이터에 의존하지 않는다.
   1단계 route(): 글자 모양만 보고 세계/한국을 정한다. 그래서 필요한 쪽 데이터만 받으면 된다.
   2단계 resolveWorld()/resolveKorea(): 그 모드의 데이터를 받은 뒤 ID가 실제로 있는지 확인한다. */

export const BASEMAPS = ['satlabel', 'sat', 'topo', 'terrain', 'osm', 'dark'];
export const DEFAULTS = Object.freeze({ mode: 'world', base: 'sat', view: '2d' });
const POI_CATS = ['tour', 'food', 'film', 'ind', 'transit'];
const STATS = ['pop', 'aged', 'chg'];
const REGIONS = ['sudogwon', 'gangwon', 'chungcheong', 'honam', 'yeongnam'];
const KOREA_KEYS = ['r', 'rg', 'cat', 'st'];
export const KNOWN_KEYS = ['q', 'mode', 'city', 'r', 'poi', 'rg', 'cat', 'base', 'view', 'wb', 'st', 'pin', 'memo', 'tag', 'league', 'globe'];

const isMode = m => m === 'world' || m === 'korea';
const oneOf = (list, v) => (list.includes(v) ? v : '');

/* 깨진 % 기호가 있어도 멈추지 않는다 */
export function safeDecode (s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

/* 학생 핀 메모: 한 줄로 눌러 길이를 제한한다 */
const cleanText = (v, n) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/* pin=위도,경도,확대 — 범위를 벗어나거나 깨진 값은 무시한다 */
export function parsePin (raw) {
  const m = String(raw == null ? '' : raw).match(/^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?),(\d{1,2}(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]), zoom = Number(m[3]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(zoom)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180 || zoom < 0 || zoom > 20) return null;
  return { lat, lng, zoom };
}

/* q=이름 숨기기 코드(core/question.mjs). 코드만 있고 도시가 없으면 'w'·'k' 한 글자 */
const Q_CODE = /^[wk]([0-9a-z]{7})?$/;
const modeFromQ = p => (p.has('q') ? (/^k/i.test(p.get('q')) ? 'korea' : 'world') : '');
/* 메신저에서 잘리거나 깨진 코드는 이름을 드러내지 않도록 '도시 없는 숨기기'로 연다 */
const readQ = p => (Q_CODE.test(p.get('q')) ? { q: p.get('q') } : { q: modeFromQ(p)[0], badQ: true });

function modeFromKeys (p) {
  if (modeFromQ(p)) return modeFromQ(p);
  const korea = KOREA_KEYS.some(k => p.get(k));
  const world = !!p.get('city');
  if (korea && world) return isMode(p.get('mode')) ? p.get('mode') : 'world';
  if (world) return 'world';
  if (korea) return 'korea';
  return '';
}

/* #paris → 세계, #12760·#u-12760·#화순군 → 한국 */
function modeFromBare (raw) {
  if (/^(\d{2}|\d{5}|sido-\d{2}|u-\d{5})$/.test(raw) || /[가-힣]/.test(raw)) return 'korea';
  return /^[a-z][a-z0-9-]*$/.test(raw) ? 'world' : '';
}

function common (p) {
  const wb = p.get('wb');
  return {
    poi: p.get('poi') || '',
    base: oneOf(BASEMAPS, p.get('base')),
    view: oneOf(['2d', '3d'], p.get('view')),
    globe: p.get('globe') === '1',
    wb: wb !== null && /^\d{1,3}$/.test(wb) && Number(wb) <= 100 ? Number(wb) : null
  };
}
/* 학생 핀은 pin 좌표가 있을 때만 메모·별명을 읽는다 */
function pinState (p) {
  const pin = parsePin(p.get('pin'));
  return pin ? { pin, memo: cleanText(p.get('memo'), 80), tag: cleanText(p.get('tag'), 16) } : { pin: null, memo: '', tag: '' };
}

export function route (hash, search = '') {
  /* 해시 값(memo 등)에 %26·%3D가 있어도 끊기지 않도록 원문을 URLSearchParams에 그대로 넘긴다.
     이름만 있는 짧은 해시(#화순군)는 safeDecode한 결과를 쓴다 */
  const rawHash = String(hash || '').replace(/^#/, '');
  const raw = safeDecode(rawHash);
  const query = new URLSearchParams(search);
  let p = new URLSearchParams(rawHash.includes('=') ? rawHash : '');
  const league = p.get('league') === '1';
  let source = 'default', bare = '', mode = modeFromKeys(p);
  if (mode) source = 'hash';
  else if (raw && !rawHash.includes('=') && (mode = modeFromBare(raw.trim()))) { bare = raw.trim(); source = 'bare'; }
  else if (isMode(p.get('mode'))) { mode = p.get('mode'); source = 'hash'; }
  else {
    const qMode = modeFromKeys(query) || (isMode(query.get('mode')) ? query.get('mode') : '');
    if (qMode) {
      /* 해시에 base·view만 있으면 그 값은 살리고, 어느 지도인지는 query를 따른다 */
      const merged = new URLSearchParams(query);
      p.forEach((v, k) => merged.set(k, v));
      p = merged; mode = qMode; source = 'query';
    } else mode = DEFAULTS.mode;
  }
  const out = { mode, source, league, ...(p.has('q') ? readQ(p) : { q: '' }), ...common(p), ...pinState(p) };
  /* 숨기기 주소에 도시 이름이 섞여 있어도 코드만 따르고, 학생 핀 메모도 싣지 않는다 */
  if (out.q) return { ...out, key: '', poi: '', wb: null, pin: null, memo: '', tag: '', ...(mode === 'korea' ? { rg: '', cat: '', st: '' } : {}) };
  if (mode === 'world') out.key = bare || p.get('city') || '';
  else Object.assign(out, {
    key: bare || p.get('r') || '', rg: oneOf(REGIONS, p.get('rg')),
    cat: oneOf(POI_CATS, p.get('cat')), st: oneOf(STATS, p.get('st'))
  });
  return out;
}

const miss = (status, extra = {}) => ({ id: '', poi: '', status, candidates: [], ...extra });

export function resolveWorld (req, items) {
  if (!req.key) return miss('none');
  const city = items.find(c => c.id === req.key);
  if (!city) return miss('not-found');
  const poi = (city.pois || []).some(x => x.id === req.poi) ? req.poi : '';
  return { id: city.id, poi, status: 'ok', candidates: [] };
}

/* pois 에는 교통 지점까지 합쳐 넘긴다. id 는 화면 공통으로 코드(2·5자리)를 쓴다 */
export function resolveKorea (req, { sido, sgg, pois }) {
  const key = String(req.key || '').trim();
  if (!key) return miss('none');
  const code = key.replace(/^(sido|u)-/, '');
  let hit = null;
  if (/^\d+$/.test(code)) hit = (code.length === 2 ? sido : sgg).find(x => x.code === code);
  else {
    const same = [...sido.filter(s => s.name === key || s.short === key), ...sgg.filter(u => u.name === key)];
    if (same.length > 1) return miss('ambiguous', { candidates: same.map(x => ({ code: x.code, name: x.name, sido: x.sido || '' })) });
    hit = same[0];
  }
  if (!hit) return miss('not-found');
  const poi = hit.code.length === 5 && pois.some(x => x.id === req.poi && x.code === hit.code) ? req.poi : '';
  return { id: hit.code, poi, status: 'ok', candidates: [] };
}

/* 기존 두 앱과 같은 항목·순서로 쓴다. 어느 지도인지 드러나지 않을 때만 mode 를 붙인다 */
export function buildHash (s) {
  const p = new URLSearchParams();
  if (s.q) {
    p.set('q', s.q);
    if (s.base && s.base !== DEFAULTS.base) p.set('base', s.base);
    if (s.view && s.view !== DEFAULTS.view) p.set('view', s.view);
    if (s.globe) p.set('globe', '1');
    return p.toString();
  }
  const korea = s.mode === 'korea';
  if (s.id) p.set(korea ? 'r' : 'city', s.id);
  if (s.id && s.poi) p.set('poi', s.poi);
  if (korea && !s.id && s.rg) p.set('rg', s.rg);
  if (korea && s.cat) p.set('cat', s.cat);
  if (s.base && s.base !== DEFAULTS.base) p.set('base', s.base);
  if (s.view && s.view !== DEFAULTS.view) p.set('view', s.view);
  if (s.wb !== null && s.wb !== undefined) p.set('wb', String(s.wb));
  if (korea && s.st) p.set('st', s.st);
  /* 지구본 보기는 켤 때만 붙인다. 기존 주소에는 영향이 없다 */
  if (s.globe) p.set('globe', '1');
  /* 학생 핀: 좌표·현재 확대·1줄 메모·모둠 별명(선택). 숨기기(q) 주소에는 넣지 않는다 */
  if (!s.q && s.pin && Number.isFinite(s.pin.lat) && Number.isFinite(s.pin.lng)) {
    const z = Number.isFinite(s.pin.zoom) ? Math.max(0, Math.min(19, s.pin.zoom)) : 10;
    p.set('pin', [s.pin.lat.toFixed(5), s.pin.lng.toFixed(5), z.toFixed(2)].join(','));
    const memo = cleanText(s.pin.memo, 80), tag = cleanText(s.pin.tag, 16);
    if (memo) p.set('memo', memo);
    if (tag) p.set('tag', tag);
  }
  if (korea && !KOREA_KEYS.some(k => p.has(k))) return ['mode=korea', p.toString()].filter(Boolean).join('&');
  return p.toString();
}

/* 주소창: 읽은 항목은 해시로 옮기고 모르는 query 는 남긴다 */
export function addressBar (pathname, search, state) {
  const q = new URLSearchParams(search);
  KNOWN_KEYS.forEach(k => q.delete(k));
  const h = buildHash(state), rest = q.toString();
  return pathname + (rest ? '?' + rest : '') + (h ? '#' + h : '');
}

/* 공유 링크: query 를 모두 뺀다 */
export function shareUrl (origin, pathname, state) {
  const h = buildHash(state);
  return origin + pathname.replace(/index\.html$/, '') + (h ? '#' + h : '');
}
