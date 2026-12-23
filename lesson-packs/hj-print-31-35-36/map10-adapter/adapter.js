/* map10.json(지도 범례 탐정) → geo-motion-lab 문제 슬롯 변환. 의존성 0, DOM 접근 없음.
   Node: require('./adapter.js') / 브라우저: window.Map10Adapter */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Map10Adapter = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var REGIONS = ['A', 'B', 'C', 'D']; // 왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래
  var PLACEHOLDER_WRONG = ['[교사 원고 필요] 오답 보기 1', '[교사 원고 필요] 오답 보기 2'];
  var DEFAULT_TIME = '2026년(가상)';
  var HOTSPOTS = {
    field: ['map-title', 'legend-title'],
    unit: ['legend-unit'],
    denominator: ['fact-denominator'],
    bands: ['class-0', 'class-1'],
    A: ['region-a'], B: ['region-b'], C: ['region-c'], D: ['region-d']
  };

  function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
  function isText(v) { return typeof v === 'string' && v.trim() !== ''; }
  function esc(v) {
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // 형식이 어긋나면 사유 문자열, 괜찮으면 ''
  function findProblem(item) {
    if (!item || !/^[A-Za-z0-9-]+$/.test(item.id || '')) return 'id 형식';
    if (!/^\[?\d{2}[가-힣]+\d{2}-\d{2}\]?$/.test(item.code || '')) return 'code 형식';
    if (!isText(item.title)) return 'title 없음';
    if (!Array.isArray(item.columns) || item.columns.length !== 2) return 'columns는 [분자, 분모] 2개';
    var s = item.shown;
    if (!s || !isText(s.field) || typeof s.unit !== 'string' || !isText(s.denominator)) return 'shown 형식';
    if (!Array.isArray(s.bands) || s.bands.length !== 4) return 'shown.bands는 4개';
    for (var i = 0; i < REGIONS.length; i++) {
      var r = REGIONS[i];
      if ([1, 2, 3, 4].indexOf(s[r]) < 0) return 'shown.' + r + '는 1~4단계';
      var row = item.source && item.source[r];
      if (!Array.isArray(row) || row.length !== 2 || !row.every(Number.isFinite)) return 'source.' + r + '는 숫자 2개';
    }
    if (!Array.isArray(item.errors) || item.errors.length !== 3) return 'errors는 정확히 3개';
    var seen = {};
    for (var j = 0; j < 3; j++) {
      var e = item.errors[j];
      if (!e || !has(HOTSPOTS, e.key)) return 'errors[' + j + '].key를 알 수 없음';
      if (seen[e.key]) return 'errors.key 중복: ' + e.key;
      seen[e.key] = true;
      if (!isText(e.where) || !isText(e.why) || e.fix === undefined || e.fix === null) return 'errors[' + j + '] 내용 없음';
    }
    var t = item.trap;
    if (!t || !isText(t.question) || !isText(t.why) || (t.answer !== 'O' && t.answer !== 'X')) return 'trap 형식(answer는 O 또는 X)';
    return '';
  }

  function fixText(error) {
    if (Array.isArray(error.fix)) return error.fix.join(' / ');
    return REGIONS.indexOf(error.key) >= 0 ? error.fix + '단계' : String(error.fix);
  }

  function inBand(value, band) {
    var m = /^([[(])\s*([\d.]+)\s*,\s*([\d.]+)\s*([\])])$/.exec(band);
    if (!m) return false;
    var lo = Number(m[2]), hi = Number(m[3]);
    return (m[1] === '[' ? value >= lo : value > lo) && (m[4] === ']' ? value <= hi : value < hi);
  }

  // 분자 ÷ 분모 × 100으로 다시 계산해, 오류 목록에 없는 색 단계 불일치를 찾는다.
  function checkClasses(item) {
    var bands = item.shown.bands, fixes = {}, warnings = [];
    item.errors.forEach(function (e) { fixes[e.key] = e.fix; });
    if (Array.isArray(fixes.bands)) bands = fixes.bands;
    REGIONS.forEach(function (r) {
      var ratio = item.source[r][0] / item.source[r][1] * 100;
      var claimed = has(fixes, r) ? fixes[r] : item.shown[r];
      var matched = bands.map(function (b, i) { return inBand(ratio, b) ? i + 1 : 0; }).filter(Boolean);
      if (matched.length !== 1 || matched[0] !== claimed) {
        warnings.push({ item: item.id, region: r, message: '계산값 ' + ratio + '% → 단계 [' + matched.join(',') + '], 자료의 단계 ' + claimed });
      }
    });
    return warnings;
  }

  function inkOn(hex) {
    var n = parseInt(hex.slice(1), 16);
    return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140 ? '#191919' : '#ffffff';
  }

  // HTML에 인라인으로 넣는 문자열이라 xmlns를 쓰지 않는다(URL 0 유지).
  // PR #168 geo-motion-lab 문제 슬롯 형식: 지도 SVG 안에는 누를 수 있는 구역(region-*)만
  // data-part·data-label 쌍으로 둔다. map-title·time·legend·class·fact 부분은 플레이어가
  // 문제 슬롯 값으로 지도 밖에 그리고, 지도 안에 같은 data-part를 겹쳐 두지 않는다.
  function buildMap(p, shown) {
    function region(r, x, y) {
      var name = 'region-' + r.toLowerCase();
      var color = p.legend.classes[shown[r] - 1].color, ink = inkOn(color);
      var label = r + ' 지역 ' + shown[r] + '단계';
      return '<g data-part="' + name + '" data-label="' + esc(label) + '" id="' + p.id + '-' + name + '">' +
        '<rect x="' + x + '" y="' + y + '" width="110" height="110" fill="' + color + '" stroke="#191919"/>' +
        '<text x="' + (x + 55) + '" y="' + (y + 50) + '" font-size="22" font-weight="700" text-anchor="middle" fill="' + ink + '">' + r + '</text>' +
        '<text x="' + (x + 55) + '" y="' + (y + 76) + '" font-size="14" text-anchor="middle" fill="' + ink + '">' + shown[r] + '단계</text>' +
        '</g>';
    }
    var out = ['<svg viewBox="0 0 244 244" role="group" aria-label="' + esc(p.mapTitle) + ' 가상 지도" font-family="system-ui, sans-serif">',
      '<title>' + esc(p.mapTitle) + ' 가상 지도</title>'];
    REGIONS.forEach(function (r, i) {
      out.push(region(r, 8 + (i % 2) * 118, 8 + Math.floor(i / 2) * 118));
    });
    return out.join('') + '</svg>';
  }

  /**
   * @param {object} map10  ChatGPT map10.json 전체 객체
   * @param {object} [options]
   *   time  : 시점 문구 (기본 "2026년(가상)")
   *   wrong : 교사가 쓴 오답 보기. { M01: { field: ["보기1", "보기2"] } }
   * @returns {{problems: object[], audit: {needsTeacher: object[], warnings: object[], rejected: object[]}}}
   */
  function toLegendProblems(map10, options) {
    var opt = options || {};
    if (!map10 || !Array.isArray(map10.items)) throw new TypeError('map10.items 배열이 필요합니다.');
    var palette = map10.palette;
    if (!Array.isArray(palette) || palette.length !== 4 || !palette.every(function (c) { return /^#[0-9a-f]{6}$/i.test(c); })) {
      throw new TypeError('map10.palette는 #rrggbb 4개여야 합니다.');
    }
    var audit = { needsTeacher: [], warnings: [], rejected: [] };
    var problems = [], ids = {};

    map10.items.forEach(function (item, index) {
      var reason = findProblem(item);
      if (!reason && ids[item.id.toLowerCase()]) reason = 'id 중복';
      if (reason) {
        audit.rejected.push({ item: (item && item.id) || 'items[' + index + ']', reason: reason });
        return;
      }
      var id = item.id.toLowerCase();
      ids[id] = true;
      audit.warnings = audit.warnings.concat(checkClasses(item));

      var num = item.columns[0], den = item.columns[1], unit = item.sourceUnit || '';
      var p = {
        id: id,
        standard: item.code.replace(/[[\]]/g, ''),
        title: item.title,
        concept: item.title + ' = ' + num + ' ÷ ' + den + ' × 100',
        term: item.title,
        mapTitle: item.title,
        time: opt.time || DEFAULT_TIME,
        map: '',
        facts: [
          { id: 'source', label: '자료', text: '가상 수치(단순화 모형)' },
          { id: 'denominator', label: '계산식의 분모', text: item.shown.denominator }
        ].concat(REGIONS.map(function (r) {
          return { id: 'data-' + r.toLowerCase(), label: r, text: num + ' ' + item.source[r][0] + unit + ', ' + den + ' ' + item.source[r][1] + unit };
        })),
        legend: {
          title: item.shown.field,
          unit: item.shown.unit,
          classes: item.shown.bands.map(function (b, i) { return { label: b, color: palette[i] }; })
        },
        errors: item.errors.map(function (e) {
          var given = opt.wrong && opt.wrong[item.id] && opt.wrong[item.id][e.key];
          var ready = Array.isArray(given) && given.length === 2 && given.every(isText);
          if (!ready) audit.needsTeacher.push({ item: item.id, error: e.key, need: 'wrong[2]' });
          return {
            id: id + '-' + e.key.toLowerCase(),
            type: REGIONS.indexOf(e.key) >= 0 ? 'region' : e.key,
            hotspot: HOTSPOTS[e.key].slice(),
            label: e.where + ' → 바르게 고치면: ' + fixText(e),
            why: e.why,
            wrong: (ready ? given : PLACEHOLDER_WRONG).slice()
          };
        }),
        trap: { statement: item.trap.question, answer: item.trap.answer === 'O', why: item.trap.why }
      };
      p.map = buildMap(p, item.shown);
      problems.push(p);
    });
    return { problems: problems, audit: audit };
  }

  return { toLegendProblems: toLegendProblems, PLACEHOLDER_WRONG: PLACEHOLDER_WRONG };
});
