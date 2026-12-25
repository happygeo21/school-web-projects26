/* map10 전용 렌더러: 자료(JSON)만 보고 SVG 지도 한 장과 표시 8개를 그린다.
   그림 파일, 외부 주소, HTML 문자열을 쓰지 않는다. 자료 형식은 README.md의 「지도 오류 찾기」. */
const MapSheet = (() => {
  const { svg } = GG, DARK = ['t3', 't4'];
  const words = (x, y, text, cls, anchor = 'middle') => svg('text', { x, y, class: cls, 'text-anchor': anchor }, text);

  function ratio(m, shape) {
    const s = m.stats, unit = s.unit.length < 3 ? s.unit : '';
    return [
      words(48, 30, m.mapTitle, 'head', 'start'), words(350, 30, m.year || '(\u00a0\u00a0\u00a0\u00a0\u00a0)년', 'head', 'end'),
      ...s.rows.flatMap(r => {
        const g = shape.regions[r.name], ink = DARK.includes(r.tone) ? 'on-dark' : '';
        return [svg('path', { d: g.d, class: `region a-${r.tone}`, 'data-region': r.name }), words(g.at[0], g.at[1], `${r.name} ${r.shown}${unit}`, `big ${ink}`), words(g.at[0], g.at[1] + 19, `${r.raw} ÷ ${r.base}`, ink)];
      }),
      words(44, 262, `${s.ratioName}(${s.legendUnit})`, 'head', 'start'),
      ...s.classes.flatMap((c, i) => { const x = 44 + i % 2 * 158, y = 270 + (i >> 1) * 20; return [svg('rect', { x, y, width: 18, height: 14, class: `region a-${c.tone}` }), words(x + 23, y + 12, c.label, null, 'start')]; })
    ];
  }

  /* 원본 map10 문항: 색칠 기준, 계산식, 네 구역, 단위, 계급을 위에서 아래로 놓는다. */
  function sheet(m) {
    /* 이름이 긴 자료(예: 태양광 발전량 ÷ 전체 설비 용량)는 글자를 줄여 한 줄에 넣는다. */
    const s = m.sheet, line = (y, text) => { const n = words(46, y, text, 'head', 'start'), em = [...text].reduce((a, c) => a + (c > '\u2e80' ? 0.95 : 0.45), 0); n.style.fontSize = `${Math.min(16, 300 / em).toFixed(1)}px`; return n; };
    return [
      words(180, 28, s.title, 'big'), line(59, s.field), line(107, s.formula),
      ...s.regions.flatMap((r, i) => {
        const x = 14 + i % 2 * 166, y = 128 + (i >> 1) * 84, ink = r.step > 2 ? 'on-dark' : '';
        return [svg('rect', { x, y, width: 166, height: 84, class: `region a-t${r.step}`, 'data-region': r.name }), words(x + 98, y + 36, `${r.name} ${r.step}단계`, `big ${ink}`), words(x + 98, y + 60, r.text, ink)];
      }),
      line(323, s.unit),
      ...s.bands.flatMap((b, i) => { const x = 46 + i % 2 * 156, y = 342 + (i >> 1) * 24; return [svg('rect', { x, y, width: 24, height: 19, class: `region a-t${i + 1}` }), words(x + 12, y + 15, i + 1, i > 1 ? 'on-dark' : ''), words(x + 30, y + 15, b, null, 'start')]; })
    ];
  }

  const scene = m => m.scene.map(p => {
    if (p.type === 'area') return svg('path', { d: p.d, class: `a-${p.tone}` });
    if (p.type === 'line') return svg('path', { d: p.d, class: `l-${p.tone}${p.arrow ? ' arrow' : ''}`, 'marker-end': p.arrow ? 'url(#tip)' : null });
    if (p.type === 'peak') return svg('path', { d: `M${p.x} ${p.y - 7} l7 12 h-14 Z`, fill: 'currentColor' });
    return words(p.x, p.y, p.text, 'halo', p.anchor);
  });

  /* onPick(번호)는 지도의 표시를 눌렀을 때 부른다. 키보드와 읽어 주기는 옆의 단추 목록이 맡는다. */
  function draw(m, shapes, onPick) {
    const shape = shapes && shapes[m.shape], [w, h] = (shape || m).size;
    const marks = m.spots.map((p, i) => svg('g', { class: 'spot', 'data-spot': i, transform: `translate(${p.at[0]} ${p.at[1]})`, onclick: () => onPick(i) }, svg('circle', { r: 23, class: 'hit' }), svg('circle', { r: 14.5, class: 'dot' }), words(0, 5.5, i + 1)));
    const node = svg('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': m.alt },
      svg('defs', null, svg('marker', { id: 'tip', viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 13, markerHeight: 13, markerUnits: 'userSpaceOnUse', orient: 'auto' }, svg('path', { d: 'M0 0 L10 5 L0 10 Z', fill: 'context-stroke' }))),
      m.sheet ? sheet(m) : m.stats ? ratio(m, shape) : scene(m), marks);
    return {
      node,
      paint: picked => marks.forEach((g, i) => g.classList.toggle('picked', picked.includes(i))),
      judge: picked => { node.classList.add('done'); marks.forEach((g, i) => { const bad = m.spots[i].error; g.classList.remove('picked'); g.classList.add(bad ? 'bad' : 'ok'); if (bad && picked.includes(i)) g.append(svg('circle', { r: 18.5, class: 'ring' })); }); }
    };
  }
  return { draw };
})();
