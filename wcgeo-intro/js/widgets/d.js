/* 위젯 D. 구성 막대: split은 막대를 조각으로 나누고, regroup은 지표의 분모(합계형은 더하는 묶음)를 바꿔 색칠한다. */
(function (WG) {
  const { h, s, chart, paint, label, swatch, INK } = WG.dom;
  const caption = w => w.caption && h('p', { class: 'caption' }, w.caption);

  /* ── split ── */
  const WHOLE = ['solid', '#cce3fd'], PART = ['diag', '#f47230'];
  function splitBars(w, cut) {
    const W = 336, row = cut ? 104 : 66, L = w.labels;
    const svg = chart(340, w.data.length * row, w.data.map(d => `${d.name} ${L.whole} ${d.import}${w.unit}` + (cut ? `, ${L.part} 비중 ${d.topShare}${w.unit}, ${L.result} ${d.exposure}${w.unit}` : '')).join('. '));
    w.data.forEach((d, i) => {
      const y = i * row, wide = W * d.import / 100, part = W * d.exposure / 100;
      svg.append(label(2, y + 18, `${d.name} · ${L.whole} ${d.import}${w.unit}`, { 'text-anchor': 'start', class: 'strong' }),
        s('rect', { x: 2, y: y + 26, width: W, height: 34, fill: '#fff', stroke: '#8a8a8a', 'stroke-dasharray': '4 3' }),
        s('rect', { x: 2, y: y + 26, width: wide, height: 34, fill: paint(svg, ...WHOLE), stroke: INK, 'stroke-width': 1.5 }));
      if (!cut) return;
      svg.append(s('rect', { x: 2, y: y + 26, width: part, height: 34, fill: paint(svg, ...PART), stroke: INK, 'stroke-width': 3, class: 'peak' }),
        label(2 + part / 2, y + 49, d.exposure + w.unit, { class: 'halo strong' }),
        label(2, y + 81, `${d.import}${w.unit} × ${d.topShare}${w.unit} = ${L.result} ${d.exposure}${w.unit}`, { 'text-anchor': 'start' }));
    });
    return svg;
  }
  const splitLegend = (w, cut) => h('ul', { class: 'legend' },
    cut ? [h('li', {}, swatch(...PART), w.labels.part), h('li', {}, swatch(...WHOLE), w.labels.rest)] : h('li', {}, swatch(...WHOLE), w.labels.whole));
  const split = {
    hook: w => h('div', { class: 'widget' }, splitBars(w, false), splitLegend(w, false)),
    render(w, { opened, done }) {
      const view = h('div', { 'aria-live': 'polite' });
      const draw = cut => view.replaceChildren(splitBars(w, cut), splitLegend(w, cut));
      const button = h('button', { type: 'button', class: 'toggle', 'aria-pressed': String(opened), onclick() {
        const cut = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', String(cut)); draw(cut); done();
      } }, w.labels.action);
      draw(opened);
      return h('div', { class: 'widget' }, caption(w), h('div', { class: 'toggles' }, button), view);
    },
    sheet: w => h('div', { class: 'widget' }, caption(w), splitBars(w, true), splitLegend(w, true))
  };

  /* ── regroup ── */
  const HUES = [['dots', '#f2a600'], ['solid', '#84b9f3'], ['diag', '#00b894'], ['back', '#ee7fac']];
  const size = (w, d) => w.groups.reduce((n, g) => n + d[g.key], 0);
  // 분모에 드는 사람만 색칠한다. 분자이기만 하면 흰 바탕 빗금, 둘 다 아니면 흐린 점선
  function style(w, m, i) {
    const k = w.groups[i].key;
    // 합계형 지표(under 없음): 더하는 묶음만 색칠한다
    if (m && !m.under) return m.over.includes(k) ? { fill: HUES[i], note: '포함' } : { fill: ['solid', '#ffffff'], note: '계산에서 빠짐', out: true };
    if (!m || m.under.includes(k)) return { fill: HUES[i], note: m && (m.over.includes(k) ? '분모·분자' : '분모') };
    return m.over.includes(k) ? { fill: ['diag', '#ffffff'], note: '분자' } : { fill: ['solid', '#ffffff'], note: '계산에서 빠짐', out: true };
  }
  function people(w, m, sides) {
    const most = Math.max(size(w, w.data.before), size(w, w.data.after));
    const svg = chart(340, sides.length * 72, sides.map(k => w.labels[k] + ' ' + w.groups.map(g => `${g.label} ${w.data[k][g.key]}${w.labels.count}`).join(', ')).join('. '));
    sides.forEach((side, r) => {
      const d = w.data[side], y = r * 72; let x = 2;
      svg.append(label(2, y + 18, `${w.labels[side]} · 모두 ${size(w, d)}${w.labels.count}`, { 'text-anchor': 'start', class: 'strong' }));
      w.groups.forEach((g, i) => {
        const wide = 336 * d[g.key] / most, st = style(w, m, i);
        svg.append(s('rect', { x: x + 1, y: y + 26, width: Math.max(0, wide - 2), height: 36, fill: paint(svg, ...st.fill), stroke: st.out ? '#8a8a8a' : INK, 'stroke-width': st.out ? 1.2 : 1.8, 'stroke-dasharray': st.out ? '4 3' : null }),
          label(x + wide / 2, y + 50, d[g.key], { class: st.out ? 'faint' : 'halo strong' }));
        x += wide;
      });
    });
    return svg;
  }
  const groupLegend = (w, m) => h('ul', { class: 'legend' }, w.groups.map((g, i) => {
    const st = style(w, m, i);
    return h('li', {}, swatch(...st.fill), g.label + (st.note ? `(${st.note})` : ''));
  }));
  const measure = (w, m) => h('div', { class: 'result' },
    h('p', { class: 'big' }, m.label + ' ', h('b', {}, `${w.data.before[m.key]}${m.unit} → ${w.data.after[m.key]}${m.unit}`)),
    h('p', {}, m.formula));
  const regroup = {
    hook: w => h('div', { class: 'widget' }, people(w, null, ['before']), groupLegend(w, null)),
    render(w, { opened, done }) {
      let now = opened ? 1 : 0;
      const view = h('div', { 'aria-live': 'polite' });
      const buttons = w.measures.map((m, i) => h('button', { type: 'button', class: 'toggle', onclick() { now = i; draw(); if (i === 1) done(); } }, m.label));
      function draw() {
        const m = w.measures[now];
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === now)));
        view.replaceChildren(measure(w, m), people(w, m, ['before', 'after']), groupLegend(w, m));
      }
      draw();
      return h('div', { class: 'widget' }, caption(w), h('div', { class: 'toggles', role: 'group', 'aria-label': '지표 바꾸기' }, buttons), view);
    },
    sheet: w => h('div', { class: 'widget two' }, caption(w), w.measures.map(m => h('div', {}, measure(w, m), people(w, m, ['before', 'after']), groupLegend(w, m))))
  };

  const modes = { split, regroup };
  WG.widgets.D = {
    name: '구성 막대',
    hook: w => modes[w.mode].hook(w),
    render: (w, ctx) => modes[w.mode].render(w, ctx),
    sheet: w => modes[w.mode].sheet(w)
  };
})(window.WG);
