/* 화면 조각을 만드는 공용 도구. 글자는 모두 textContent로 넣는다. */
(function (WG) {
  const NS = 'http://www.w3.org/2000/svg';
  let uid = 0;

  function fill(el, attrs, kids) {
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === undefined || v === null || v === false) return;
      if (k === 'onclick') el.addEventListener('click', v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach(c => { if (c !== null && c !== undefined && c !== false) el.append(c); });
    return el;
  }
  const h = (tag, attrs, ...kids) => fill(document.createElement(tag), attrs, kids);
  const s = (tag, attrs, ...kids) => fill(document.createElementNS(NS, tag), attrs, kids);

  // 색과 무늬를 함께 쓰는 채움. 같은 그림이 화면·인쇄에 겹쳐 있어도 id가 충돌하지 않는다.
  const INK = '#191919';
  function paint(svg, kind, color) {
    if (kind === 'solid') return color;
    const id = 'wg-p' + (++uid);
    const lines = {
      diag: 'M-2 2L2 -2M0 10L10 0M8 12L12 8',
      back: 'M-2 8L2 12M0 0L10 10M8 -2L12 2',
      vert: 'M5 0V10',
      dots: ''
    }[kind];
    svg.prepend(s('defs', {}, s('pattern', { id, width: 10, height: 10, patternUnits: 'userSpaceOnUse' },
      s('rect', { width: 10, height: 10, fill: color }),
      kind === 'dots' ? s('circle', { cx: 5, cy: 5, r: 1.8, fill: INK, 'fill-opacity': .55 }) : s('path', { d: lines, stroke: INK, 'stroke-opacity': .5, 'stroke-width': 1.6 }))));
    return 'url(#' + id + ')';
  }
  const chart = (w, height, label) => s('svg', { viewBox: `0 0 ${w} ${height}`, class: 'chart', role: 'img', 'aria-label': label });
  const label = (x, y, str, attrs) => s('text', Object.assign({ x, y, 'text-anchor': 'middle' }, attrs), str);

  // 자체 SVG 파일. 시작할 때 읽어 두므로 인쇄할 때도 바로 그려진다.
  const cache = {};
  async function loadFigures(app) {
    const found = new Set();
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      if (typeof o.src === 'string') found.add(o.src);
      Object.values(o).forEach(walk);
    })(app.twist.widget);
    await Promise.all([...found].map(async src => {
      const res = await fetch(src + '?v=' + WG.APP_VERSION);
      if (!res.ok) throw new Error(src);
      cache[src] = new DOMParser().parseFromString(await res.text(), 'image/svg+xml').documentElement;
    }));
  }
  function figure(f) {
    const el = document.importNode(cache[f.src], true);
    fill(el, { class: 'figure', role: 'img', 'aria-label': f.alt }, []);
    return el;
  }
  const swatch = (kind, color) => {
    const el = s('svg', { viewBox: '0 0 22 22', class: 'swatch', 'aria-hidden': 'true' });
    el.append(s('rect', { x: 1, y: 1, width: 20, height: 20, rx: 3, fill: paint(el, kind, color), stroke: INK, 'stroke-width': 1.5 }));
    return el;
  };
  WG.dom = { h, s, paint, chart, label, figure, loadFigures, swatch, INK };
  WG.widgets = {};
})(window.WG = window.WG || {});
