/* 위젯 B. 지도 중첩: 첫 번째 층 위에 다른 층을 켜서 겹쳐 본다.
   층 순서가 표현을 정한다. 1층 = 색 원과 값, 2층 = 넓이가 값에 비례하는 원, 3층 = 개수 표지. */
(function (WG) {
  const { h, s, chart, paint, label, figure, swatch, INK } = WG.dom;
  const WARM = ['#ffe3cc', '#ffc79b', '#ffa866', '#f47230'], COOL = '#84b9f3';
  const max = (w, k) => w.data.reduce((a, b) => b[k] > a[k] ? b : a);
  const val = (p, l) => p[l.key].toLocaleString('ko-KR') + l.unit;

  function map(w, on, pick) {
    const [first, second, third] = w.layers;
    const svg = chart(340, 296, w.base.alt + '. ' + w.data.map(p => p.name + ' ' + w.layers.filter((l, i) => on[i]).map(l => l.label + ' ' + val(p, l)).join(', ')).join('. '));
    const base = figure(w.base);
    ['role', 'aria-label', 'class'].forEach(a => base.removeAttribute(a));
    fillSize(base); svg.append(base);
    const vals = w.data.map(p => p[first.key]), lo = Math.min(...vals), hi = Math.max(...vals);
    const top = max(w, second.key), topVal = top[second.key] || 1;
    w.data.forEach(p => {
      const g = s('g', {});
      const r2 = 50 * Math.sqrt(p[second.key] / topVal);
      if (on[1]) g.append(s('circle', { cx: p.x, cy: p.y, r: r2, fill: paint(svg, 'vert', COOL), 'fill-opacity': .8, stroke: '#0f4a96', 'stroke-width': p === top ? 4 : 1.5, class: p === top ? 'peak' : null }));
      const tone = Math.round((p[first.key] - lo) / ((hi - lo) || 1) * 3);
      g.append(s('circle', { cx: p.x, cy: p.y, r: 21, fill: paint(svg, tone > 1 ? 'dots' : 'solid', WARM[tone]), stroke: INK, 'stroke-width': 1.5 }));
      if (p.id === pick) g.append(s('circle', { cx: p.x, cy: p.y, r: 26, fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '6 4' }));
      g.append(label(p.x, p.y + 6, val(p, first), { class: 'halo strong' }));
      g.append(label(p.x, p.y - Math.max(33, on[1] ? r2 + 7 : 0), p.name, { class: 'halo strong' }));
      if (on[1]) g.append(label(p.x, p.y + Math.max(42, r2 + 17), val(p, second), { class: 'halo' + (p === top ? ' strong' : '') }));
      if (on[2]) {
        const n = p[third.key], x = p.x + 40, y = p.y - 2;
        g.append(s('path', { d: `M${x - 15} ${y - 3}L${x} ${y - 17}L${x + 15} ${y - 3}V${y + 14}H${x - 15}Z`, fill: n ? '#fff' : '#e7e7e7', stroke: INK, 'stroke-width': 2, 'stroke-dasharray': n ? null : '4 3' }), label(x, y + 10, n, { class: 'strong' }));
      }
      svg.append(g);
    });
    return svg;
  }
  function fillSize(el) { Object.entries({ x: 0, y: 0, width: 340, height: 296 }).forEach(([k, v]) => el.setAttribute(k, v)); }

  // 지도에 표시할 지점이 있을 때만 '내 선택'을 범례에 넣는다(고른 선택지가 지도 밖이면 숨김)
  const marked = (w, pick) => w.data.some(p => p.id === pick);
  const legend = (w, on, pick) => h('ul', { class: 'legend' },
    h('li', {}, swatch('dots', WARM[3]), w.layers[0].label + '(진할수록 큼)'),
    on[1] && h('li', {}, swatch('vert', COOL), w.layers[1].label + '(원이 클수록 많음)'),
    on[2] && h('li', {}, h('b', { class: 'house', 'aria-hidden': 'true' }, '⌂'), w.layers[2].label + ' 수(점선은 0)'),
    marked(w, pick) && h('li', {}, h('i', { class: 'mine', 'aria-hidden': 'true' }), '내 선택'));

  // 1층과 2층에서 값이 가장 큰 곳을 나란히 놓아 어긋남을 드러낸다
  function contrast(w) {
    const [a, b] = w.layers, pa = max(w, a.key), pb = max(w, b.key);
    const row = (l, p, other) => h('p', {}, `${l.label} 1위 `, h('b', {}, `${p.name} ${val(p, l)}`), ` · ${other.label} ${val(p, other)}`);
    return h('div', { class: 'result' }, row(a, pa, b), row(b, pb, a));
  }
  const table = (w, on) => {
    const ls = w.layers.filter((l, i) => on[i]);
    return h('details', {}, h('summary', {}, '표로 보기'), h('table', {},
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, '지점'), ls.map(l => h('th', { scope: 'col' }, l.label)))),
      h('tbody', {}, w.data.map(p => h('tr', {}, h('th', { scope: 'row' }, p.name), ls.map(l => h('td', {}, val(p, l))))))));
  };

  WG.widgets.B = {
    name: '지도 중첩',
    hook: w => h('div', { class: 'widget' }, map(w, [true])),
    render(w, { opened, done, pick }) {
      const on = [true, opened, false], view = h('div', {}), live = h('div', { 'aria-live': 'polite' });
      const buttons = w.layers.slice(1).map((l, i) => h('button', {
        type: 'button', class: 'toggle', onclick() { on[i + 1] = !on[i + 1]; draw(); if (i === 0) done(); }
      }, l.label + ' 층'));
      function draw() {
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(on[i + 1])));
        view.replaceChildren(map(w, on, pick), legend(w, on, pick), table(w, on));
        live.replaceChildren(...(on[1] ? [contrast(w)] : []));
      }
      draw();
      return h('div', { class: 'widget' }, h('div', { class: 'toggles', role: 'group', 'aria-label': '겹칠 층 고르기' }, buttons), live, view);
    },
    sheet: w => h('div', { class: 'widget' }, map(w, w.layers.map(() => true)), legend(w, w.layers.map(() => true)), contrast(w))
  };
})(window.WG);
