/* 자료 파일 형식 검사. 게임 화면과 tests/schema.test.cjs가 같이 쓴다.
   문제가 있으면 사람이 읽을 수 있는 문장 배열을, 없으면 빈 배열을 돌려준다. */
(root => {
  const text = v => typeof v === 'string' && v.trim() !== '';
  const TONES = ['t1', 't2', 't3', 't4'];
  const AREA = ['sea', 'deep', 'land', 'high', 'sand', 'wet', 'cold'];
  const LINE = ['river', 'contour', 'dash', 'ink', 'coast'];
  const PATH = /^[MLHVCSQTAZmlhvcsqtaz0-9 .,-]+$/;
  const VIRTUAL = '[가상 자료]';

  /* O/X 답은 "O"·"X"·true·false를 모두 받는다. */
  const answer = v => v === true || v === 'O' || v === 'o' ? 'O' : v === false || v === 'X' || v === 'x' ? 'X' : null;

  const list = (data, out) => {
    if (!data || !Array.isArray(data.items) || !data.items.length) { out.push('items 배열이 비어 있거나 없습니다.'); return []; }
    const ids = data.items.map(i => i && i.id);
    ids.forEach((id, n) => { if (!text(id)) out.push(`${n + 1}번째 항목에 id가 없습니다.`); else if (ids.indexOf(id) !== n) out.push(`id가 겹칩니다: ${id}`); });
    return data.items.filter(i => i && text(i.id));
  };
  const need = (o, keys, at, out) => keys.forEach(k => { if (!text(o && o[k])) out.push(`${at}: ${k} 값이 없습니다.`); });
  /* 숫자가 든 문장은 가상 자료라고 밝히거나 근거를 적어야 한다. */
  const digits = (item, words, at, out) => {
    if (/\d/.test(words) && item.virtual !== true && !text(item.source)) out.push(`${at}: 숫자가 있으면 virtual: true 또는 source(근거)가 필요합니다.`);
  };

  function speedOx(data) {
    const out = [];
    for (const q of list(data, out)) {
      need(q, ['subject', 'unit', 'q', 'why'], q.id, out);
      if (!answer(q.answer)) out.push(`${q.id}: answer는 "O" 또는 "X"여야 합니다.`);
      digits(q, `${q.q} ${q.why}`, q.id, out);
    }
    return out;
  }

  function cards(data) {
    const out = [], items = list(data, out);
    for (const c of items) { need(c, ['subject', 'term', 'meaning', 'tip'], c.id, out); digits(c, `${c.term} ${c.meaning} ${c.tip}`, c.id, out); }
    for (const k of ['term', 'meaning']) if (new Set(items.map(c => c[k])).size !== items.length) out.push(`${k}이(가) 같은 카드가 있습니다. 짝이 하나로 정해지지 않습니다.`);
    if (items.length && items.length < 4) out.push('카드는 4쌍 이상이어야 합니다.');
    return out;
  }

  const inClass = (c, v) => (c.min === null || v >= c.min) && (c.max === null || v < c.max);
  const top = (rows, f) => { const m = Math.max(...rows.map(f)), hit = rows.filter(r => f(r) === m); return hit.length === 1 ? hit[0].name : null; };

  /* 비율 지도: 값을 다시 계산해 "오류로 표시한 곳만" 틀렸는지 확인한다. */
  function stats(m, shape, out) {
    const s = m.stats, wrong = new Set(m.spots.filter(p => p.error).map(p => p.id));
    if (!shape) return out.push(`${m.id}: shape "${m.shape}"가 shapes에 없습니다.`);
    if (!Array.isArray(s.rows) || !Array.isArray(s.classes) || !(s.per > 0)) return out.push(`${m.id}: stats에 rows, classes, per가 필요합니다.`);
    for (const r of s.rows) {
      const at = `${m.id} ${r.name}`;
      if (!shape.regions[r.name]) { out.push(`${at}: 지도에 없는 구역입니다.`); continue; }
      if (!(r.base > 0) || !(r.raw >= 0) || !TONES.includes(r.tone)) { out.push(`${at}: raw, base, tone 값을 확인하세요.`); continue; }
      const calc = Math.abs(r.raw / r.base * s.per - r.shown) < 0.51, cls = s.classes.find(c => inClass(c, r.shown)), tone = !!cls && cls.tone === r.tone;
      if ((calc && tone) === wrong.has(r.spot)) out.push(calc && tone ? `${at}: 오류로 표시했지만 계산과 색이 모두 맞습니다.` : `${at}: 오류가 아니라고 했지만 ${calc ? '색이 범례와' : '계산값이'} 다릅니다.`);
    }
    const chain = s.classes.every((c, i) => TONES.includes(c.tone) && text(c.label) && c.min === (i ? s.classes[i - 1].max : null)) && s.classes[s.classes.length - 1].max === null;
    if ((chain && s.legendUnit === s.unit) === wrong.has(s.legendSpot)) out.push(`${m.id}: 범례의 오류 표시와 실제 범례(계급 순서·단위)가 맞지 않습니다.`);
    /* 원수치 1위와 비율 1위를 묻는 선지: 답과 수치가 서로 어긋나면 안 된다. */
    if (m.trap && m.trap.compare === 'max') {
      const raw = top(s.rows, r => r.raw), ratio = top(s.rows, r => r.raw / r.base);
      if (!raw || !ratio) out.push(`${m.id}: 1위가 둘 이상이라 선지의 답이 정해지지 않습니다.`);
      else {
        if (!m.trap.statement.includes(raw)) out.push(`${m.id}: 선지에 원수치 1위(${raw})가 나오지 않습니다.`);
        if ((answer(m.trap.answer) === 'O') !== (raw === ratio)) out.push(`${m.id}: 선지의 답이 수치와 모순됩니다(원수치 1위 ${raw}, 비율 1위 ${ratio}).`);
      }
    }
  }

  function scene(m, out) {
    if (!Array.isArray(m.scene) || !m.scene.length) return out.push(`${m.id}: scene 또는 stats가 필요합니다.`);
    m.scene.forEach((p, i) => {
      const at = `${m.id} scene ${i + 1}번째`;
      if (p.type === 'area') { if (!AREA.includes(p.tone) || !PATH.test(p.d || '')) out.push(`${at}: tone 또는 d를 확인하세요.`); }
      else if (p.type === 'line') { if (!LINE.includes(p.tone) || !PATH.test(p.d || '')) out.push(`${at}: tone 또는 d를 확인하세요.`); }
      else if (p.type === 'text') { if (!text(p.text) || !Number.isFinite(p.x) || !Number.isFinite(p.y)) out.push(`${at}: text, x, y가 필요합니다.`); }
      else if (p.type === 'peak') { if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) out.push(`${at}: x, y가 필요합니다.`); }
      else out.push(`${at}: 쓸 수 없는 type입니다(${p.type}).`);
    });
  }

  function maps(data) {
    const out = [], shapes = (data && data.shapes) || {};
    for (const s of Object.values(shapes)) for (const [name, r] of Object.entries(s.regions || {})) if (!PATH.test(r.d || '') || !Array.isArray(r.at)) out.push(`shapes ${name}: d와 at을 확인하세요.`);
    for (const m of list(data, out)) {
      need(m, ['subject', 'unit', 'title', 'concept', 'alt'], m.id, out);
      if (!Array.isArray(m.spots) || m.spots.length !== 8) { out.push(`${m.id}: 살펴볼 곳(spots)은 8곳이어야 합니다.`); continue; }
      if (m.spots.filter(p => p.error === true).length !== 3) out.push(`${m.id}: 오류(error: true)는 3곳이어야 합니다.`);
      if (new Set(m.spots.map(p => p.id)).size !== 8) out.push(`${m.id}: spots의 id가 겹칩니다.`);
      const size = (shapes[m.shape] || m).size;
      if (!Array.isArray(size) || size.length !== 2) { out.push(`${m.id}: size [너비, 높이]가 필요합니다.`); continue; }
      m.spots.forEach((p, i) => {
        need(p, ['id', 'label', 'why'], `${m.id} ${i + 1}번`, out);
        if (typeof p.error !== 'boolean') out.push(`${m.id} ${i + 1}번: error는 true 또는 false여야 합니다.`);
        if (!Array.isArray(p.at) || p.at.length !== 2 || p.at[0] < 16 || p.at[1] < 16 || p.at[0] > size[0] - 16 || p.at[1] > size[1] - 16) return out.push(`${m.id} ${i + 1}번: at [x, y]가 지도 밖입니다.`);
        m.spots.slice(i + 1).forEach((o, j) => { if (Array.isArray(o.at) && Math.hypot(p.at[0] - o.at[0], p.at[1] - o.at[1]) < 46) out.push(`${m.id}: ${i + 1}번과 ${i + j + 2}번 표시가 너무 가깝습니다(46 이상).`); });
      });
      if (!m.trap || !text(m.trap.statement) || !text(m.trap.why) || !answer(m.trap.answer)) out.push(`${m.id}: trap에 statement, answer, why가 필요합니다.`);
      if (m.stats) stats(m, shapes[m.shape], out); else scene(m, out);
      if (m.stats && m.virtual !== true && !text(m.source)) out.push(`${m.id}: 통계 지도는 virtual: true 또는 source가 필요합니다.`);
      digits(m, m.spots.map(p => p.label + p.why).join(' '), m.id, out);
    }
    return out;
  }

  const api = { VIRTUAL, answer, check: (name, data) => ({ 'speed-ox': speedOx, 'map-error-10': maps, 'cards-12': cards })[name](data) };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.GeoSchema = api;
})(typeof window === 'undefined' ? globalThis : window);
