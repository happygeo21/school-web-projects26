/* 공통 데이터 모델: 원본을 고치지 않고 읽을 때만 바꾼다.
   값이 없으면 0 이 아니라 missing 사유를 남긴다. */

export const MISSING = ['미포함', '미공개', '미확인', '해당 없음'];
const none = (missing = '미포함') => ({ value: null, missing });
const val = (value, unit, asOf, scope, definition, source, more = {}) => ({ value, unit, asOf, scope, definition, source, ...more });

const UN_SRC = 'UN DESA, World Urbanization Prospects 2025, File 21';
const AREA_SRC = '통계청 SGIS 행정구역 경계 기반 vuski/admdongkor (CC BY 4.0) 가공';

function unMetrics (un) {
  if (!un) return { unPop2025: none(), unPop2050: none(), unChange: none() };
  const def = 'UN 도시 인구';
  return {
    unPop2025: val(un.p25 * 1000, '명', '2025', '인구 밀집 시가지', def, UN_SRC),
    unPop2050: val(un.p50 * 1000, '명', '2050', '인구 밀집 시가지', def + ' 전망', UN_SRC),
    unChange: val((un.p50 / un.p25 - 1) * 100, '%', '2025→2050', '인구 밀집 시가지', 'UN 도시 인구 전망 증감률', UN_SRC, { derived: true })
  };
}

export function worldRecord (city, country) {
  return {
    uid: 'world:' + city.id, sourceId: city.id, mode: 'world', level: 'city',
    name: city.name, nameEn: city.en, parent: country ? country.name : '',
    lat: city.lat, lng: city.lng, note: city.note || '',
    metrics: { resPop: none(), aged: none(), resChange: none(), area: none(), density: none(), ...unMetrics(city.un) }
  };
}

/* unCity: skyview-pairs.js 의 SKYVIEW_KR_LINKS 로 이어진 세계 데이터의 같은 도시(없으면 생략) */
export function koreaRecord (unit, stats, unCity) {
  const sido = unit.code.length === 2;
  const v = stats && (sido ? stats.sido : stats.sgg)[unit.code];
  const src = stats ? stats.meta.src : '', day = stats ? stats.meta.date : '';
  const S = '행정구역';
  return {
    uid: 'korea:' + unit.code, sourceId: unit.code, mode: 'korea', level: sido ? 'sido' : 'sgg',
    name: unit.name, nameEn: '', parent: unit.sido || '',
    lat: unit.cy, lng: unit.cx, note: '',
    metrics: {
      resPop: v ? val(v[0], '명', day, S, '주민등록인구', src) : none(),
      aged: v ? val(v[1], '%', day, S, '65세 이상 비율', src) : none(),
      resChange: v ? val(v[2], '%', stats.meta.base + '→' + day, S, '주민등록인구 증감률', src) : none(),
      area: Number.isFinite(unit.area) ? val(unit.area, '㎢', '2026-10-01', S, '면적', AREA_SRC) : none(),
      density: v && unit.area > 0
        ? val(v[0] / unit.area, '명/㎢', day, S, '인구밀도(주민등록인구÷면적)', src + ' · ' + AREA_SRC, { derived: true }) : none(),
      ...unMetrics(unCity && unCity.un)
    }
  };
}

const same = (a, b) => ['unit', 'asOf', 'scope', 'definition'].filter(k => a[k] !== b[k]);
const LABEL = { unit: '단위', asOf: '기준 시점', scope: '공간 범위', definition: '정의' };

export function compareMetric (a, b) {
  if (a.value === null || b.value === null) return { status: 'missing', text: a.value === null ? a.missing : b.missing };
  const diff = same(a, b);
  if (diff.length) return { status: 'not-comparable', text: '직접 비교 어려움: ' + diff.map(k => LABEL[k]).join('·') + ' 다름' };
  return { status: 'ok', text: '' };
}

const POP = { korea: 'resPop', world: 'unPop2025' };
const ROWS = {
  world: ['unPop2025', 'unPop2050', 'unChange'],
  korea: ['resPop', 'aged', 'resChange', 'area', 'density']
};

/* 두 곳의 비교 줄. 세계↔한국은 양쪽에 UN 값이 있을 때만 숫자를 나란히 놓는다 */
export function comparePlaces (a, b) {
  const rows = [], warnings = [];
  if (a.uid === b.uid) warnings.push('같은 곳입니다');
  const add = (key, x, y) => rows.push({ key, a: x, b: y, ...compareMetric(x, y) });
  if (a.mode === b.mode) ROWS[a.mode].forEach(k => add(k, a.metrics[k], b.metrics[k]));
  else if (a.metrics.unPop2025.value !== null && b.metrics.unPop2025.value !== null) ROWS.world.forEach(k => add(k, a.metrics[k], b.metrics[k]));
  else add('population', a.metrics[POP[a.mode]], b.metrics[POP[b.mode]]);
  if (a.mode === 'korea' && b.mode === 'korea' && a.level !== b.level) {
    warnings.push('행정 단위가 다릅니다(시·도와 시·군·구)');
    if (a.sourceId.slice(0, 2) === b.sourceId.slice(0, 2)) warnings.push('한 곳이 다른 곳 안에 포함됩니다');
  }
  return { rows, warnings };
}
