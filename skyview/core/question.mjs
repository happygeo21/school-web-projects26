/* 이름 숨기기 — 화면에 그리기 전에 카드 내용을 걸러낸다.
   단계: 0 모두 숨김 → 1 국가 → 2 설명 → 3 이름(전부 공개)
   화면에서 가리는 기능이며 보안 기능이 아니다(페이지가 읽은 데이터에는 이름이 있다). */

export const LAST_STEP = 3;
export const STEP_LABEL = ['모두 숨김', '국가', '설명', '이름'];
/* 지명이 그려져 있지 않은 배경지도만 */
export const SAFE_BASEMAPS = ['sat', 'terrain'];
export const MASK = '○○';

/* 주소에 쓰는 코드: 세계 w…, 한국 k… */
export function placeCode (mode, id) {
  const s = `skyview:${mode}:${id}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (mode === 'korea' ? 'k' : 'w') + h.toString(36).padStart(7, '0');
}
export function idFromCode (code, mode, ids) { return ids.find(id => placeCode(mode, id) === code) || ''; }

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const JOSA = '은|는|이|가|을|를|의|에|와|과|도|로|만|항|시|강|섬|산|호';

const COMMON = new Set(['폭포', '운하', '협곡', '사막', '바자르', '호수', '국립공원', '제도', '산맥', '고원', '빙하', '기지', '시티', '삼각주']);

/* 이름과 그 변형: 괄호·가운뎃점으로 나눈 조각, '화순군'→'화순', 영문명 */
export function nameTerms ({ name = '', en = '', aliases = [] }) {
  const out = new Set();
  const add = t => { t = String(t || '').trim(); if (t.length >= 2) out.add(t); };
  for (const n of [name, en, ...aliases]) {
    add(n); add(n.replace(/\s+/g, ''));
    n.split(/[()·,/]/).forEach(add);
    /* '이구아수 폭포'·'닝보-저우산항'처럼 붙은 일반 낱말은 빼고 고유한 부분만 */
    if (/[가-힣]/.test(n)) n.split(/[\s\-()·,/]+/).filter(w => !COMMON.has(w)).forEach(add);
  }
  for (const t of [...out]) {
    const m = t.match(/^([가-힣]{2,}?)(특별자치시|특별자치도|통합특별시|특별시|광역시|특례시|시티|시|군|구|도|섬|산|강|항|만|호|호수|폭포|사막|운하|협곡|고원|빙하|기지)$/);
    if (m) add(m[1]);
  }
  return [...out].sort((a, b) => b.length - a.length);
}

export function redact (text, terms) {
  let s = String(text || '');
  for (const t of terms) {
    /* 띄어쓰기가 달라도 찾는다. 한글 이름은 어절 시작에서만 찾아 '관광명소' 속 '광명'처럼 낱말 가운데를 건드리지 않는다 */
    const body = [...t.replace(/\s+/g, '')].map(esc).join('\\s*');
    s = s.replace(new RegExp(/^[^가-힣]+$/.test(t) ? `(?<![a-z])${body}(?![a-z])` : `(?<![가-힣])${body}`, 'gi'), MASK);
    /* 긴 한글 이름은 줄여 부르는 앞부분도 가린다(리우데자네이루 → '리우의') */
    if (/^[가-힣]{4,}$/.test(t)) {
      for (let n = t.length - 1; n >= 2; n--) {
        const tail = n >= 3 ? '' : `(?=$|[^가-힣]|(?:${JOSA})(?:$|[^가-힣]))`;
        s = s.replace(new RegExp('(?<![가-힣])' + esc(t.slice(0, n)) + tail, 'g'), MASK);
      }
    }
  }
  return s;
}

/* 국가·권역 문구는 ' · '로 나눈 토큰 중 하나라도 가려지면 그 토큰 전체를 ○○로 바꾼다.
   '포르투갈'→'○○갈', '○○특별자치시', '호남권(○○ 포함)'처럼 일부만 가려 답이 드러나는 것을 막는다.
   권역 이름의 '(제주 포함)' 부기도 숨김 중에는 뺀다 */
function hideCountry (text, terms) {
  let masked = false;
  const out = String(text || '').replace(/\s*\(제주 포함\)/g, '').split(' · ').map(tok => {
    const t = tok.trim();
    if (redact(t, terms) === t) return t;
    masked = true; return MASK;
  }).join(' · ');
  return { text: out, masked };
}

/* card → 단계에 맞는 카드. 3단계 전에는 이름·영문명·현장·사진·링크·구글 지도를 아예 넘기지 않는다 */
export function veil (card, step) {
  if (step >= LAST_STEP) return card;
  const terms = nameTerms(card), R = t => redact(t, terms);
  const out = { mode: card.mode, veiled: true, step, name: '어디일까요?', en: '', flag: '', country: '', badge: '',
    note: '', facts: [], extra: '', questions: [], sources: [], pois: [], photo: null, links: [], gmap: null, wayback: '' };
  if (step >= 1) {
    const hidden = hideCountry(card.country, terms);
    out.country = hidden.text;
    if (!hidden.masked) out.flag = card.flag;   /* 도시국가는 국기가 곧 답이다 */
  }
  if (step >= 2) {
    out.badge = R(card.badge);
    out.note = [card.short, card.note].filter(Boolean).map(R).join(' — ');
    out.facts = card.facts.filter(f => !f.names).map(f => ({ ...f, value: R(f.value) }));
    out.extra = R(card.extra);
    out.questions = card.questions.map(R);
    out.sources = card.sources.map(R);
  }
  return out;
}
