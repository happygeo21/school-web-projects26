/* 위젯 C. 시간 변화: 시점을 하나씩 열어 같은 축 위에서 견준다. */
(function (WG) {
  const { h, s, chart, paint, label, swatch, INK } = WG.dom;
  const LOOK = [['dots', '#f2a600'], ['diag', '#84b9f3'], ['solid', '#c2c2c2'], ['back', '#00b894']];
  const total = b => b.parts.reduce((n, p) => n + p.value, 0);
  const names = w => [...new Set(w.data.flatMap(t => t.bars.flatMap(b => b.parts.map(p => p.label))))];
  const look = (w, name) => LOOK[names(w).indexOf(name) % LOOK.length];
  const gap = (w, t) => {
    if (!w.compare) return null;
    const d = total(t.bars[0]) - total(t.bars[1]);
    return d === 0 ? null : { d, text: (d > 0 ? w.compare.over : w.compare.under) + ' ' + Math.abs(d) };
  };
  const legend = w => h('ul', { class: 'legend' }, names(w).map(n => h('li', {}, swatch(...look(w, n)), n)));

  function sums(w) {
    const bars = w.data[0].bars.map((b, i) => ({ label: b.label, value: w.data.reduce((n, t) => n + total(t.bars[i]), 0) }));
    const top = Math.max(...bars.map(b => b.value));
    const svg = chart(340, bars.length * 52 + 4, bars.map(b => `${b.label} 합계 ${b.value}`).join(', '));
    bars.forEach((b, i) => {
      const y = i * 52 + 8, wide = 230 * b.value / top;
      svg.append(label(4, y + 25, b.label, { 'text-anchor': 'start', class: 'strong' }),
        s('rect', { x: 50, y, width: wide, height: 36, rx: 4, fill: paint(svg, i ? 'solid' : 'back', i ? '#c2c2c2' : '#cce3fd'), stroke: INK, 'stroke-width': 1.5 }),
        label(50 + wide + 8, y + 25, b.value, { 'text-anchor': 'start', class: 'strong' }));
    });
    return h('div', { class: 'widget' }, svg);
  }

  function plot(w, shown) {
    const H = 220, T = 14, y = v => T + H - v / w.axisMax * H, slot = 304 / w.data.length;
    const svg = chart(340, T + H + 50, w.data.filter((t, i) => shown[i]).map(t => line(w, t)).join('. ') || '시점을 고르면 막대가 나타나는 빈 그래프');
    [0, .5, 1].forEach(f => {
      const v = w.axisMax * f;
      svg.append(s('path', { d: `M34 ${y(v)}H340`, stroke: f ? '#e7e7e7' : INK, 'stroke-width': f ? 1 : 2 }), label(29, y(v) + 5, v, { 'text-anchor': 'end', class: 'tick' }));
    });
    w.data.forEach((t, i) => {
      const x0 = 36 + slot * i, n = t.bars.length, bw = Math.min(72, (slot - 6) / n - 2), left = x0 + (slot - n * (bw + 2)) / 2;
      svg.append(label(x0 + slot / 2, T + H + 44, t.name, { class: 'strong' }));
      if (!shown[i]) { svg.append(label(x0 + slot / 2, T + H / 2, '?', { class: 'blank' })); return; }
      t.bars.forEach((b, j) => {
        const x = left + j * (bw + 2); let base = 0;
        b.parts.forEach(p => {
          if (!p.value) return;
          const yy = y(base + p.value), hh = y(base) - yy; base += p.value;
          svg.append(s('rect', { x, y: yy, width: bw, height: hh, fill: paint(svg, ...look(w, p.label)), stroke: INK, 'stroke-width': 1.5 }));
          if (hh > 18 && bw > 40) svg.append(label(x + bw / 2, yy + hh / 2 + 5, p.value, { class: 'halo strong' }));
        });
        svg.append(label(x + bw / 2, T + H + 20, b.label));
      });
      const g = gap(w, t);
      if (g) { // 원인 구간: 두 막대의 높이 차이를 점선으로 강조
        const [a, b] = t.bars.map(total), x = left + (g.d > 0 ? 1 : 0) * (bw + 2), hi = Math.max(a, b), lo = Math.min(a, b);
        svg.append(s('rect', { x: x + 2, y: y(hi), width: bw - 4, height: y(lo) - y(hi) - 1, fill: g.d > 0 ? '#fff' : '#ffe9e6', stroke: '#b3261e', 'stroke-width': 2.5, 'stroke-dasharray': '6 4', class: 'peak' }),
          label(x + bw / 2, (y(hi) + y(lo)) / 2 + 5, g.text, { class: 'strong' }));
      }
    });
    return svg;
  }
  // 단위(unit)가 있으면 요약 숫자 뒤에 붙인다. 없으면 숫자만 쓴다.
  const withUnit = (w, n) => w.unit ? `${n}${w.unit}` : `${n}`;
  const line = (w, t) => t.name + ' ' + t.bars.map(b => b.parts.length > 1 ? `${b.label} ${withUnit(w, total(b))}(${b.parts.map(p => p.label + ' ' + p.value).join(' + ')})` : `${b.label} ${withUnit(w, total(b))}`).join(' · ');
  const lines = (w, shown) => h('div', { class: 'result' }, w.data.filter((t, i) => shown[i]).map(t => {
    const g = gap(w, t);
    return h('p', {}, line(w, t), g && ' → ', g && h('b', {}, g.text));
  }));
  const caption = w => w.caption && h('p', { class: 'caption' }, w.caption);

  WG.widgets.C = {
    name: '시간 변화',
    hook: w => w.hookMode === 'sum' ? sums(w) : h('div', { class: 'widget' }, plot(w, [true]), legend(w)),
    render(w, { opened, done }) {
      const shown = w.data.map((t, i) => opened || i < w.data.length - 2), view = h('div', {}), live = h('div', { 'aria-live': 'polite' });
      const buttons = w.data.map((t, i) => h('button', { type: 'button', class: 'toggle', onclick() { shown[i] = true; draw(); if (shown.every(Boolean)) done(); } }, t.name));
      function draw() {
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(shown[i])));
        view.replaceChildren(plot(w, shown), legend(w));
        live.replaceChildren(...(shown.some(Boolean) ? [lines(w, shown)] : []));
      }
      draw();
      return h('div', { class: 'widget' }, caption(w), h('div', { class: 'toggles', role: 'group', 'aria-label': '시점 열기' }, buttons), view, live);
    },
    sheet: w => { const all = w.data.map(() => true); return h('div', { class: 'widget' }, caption(w), plot(w, all), legend(w), lines(w, all)); }
  };
})(window.WG);
