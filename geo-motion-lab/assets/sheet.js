/* 허브와 print-sheet.html이 같은 시트를 그린다. 정답은 싣지 않는다. */
(function () {
  const h = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
  const s = document.getElementById('sheet'), t = h('table'), cg = h('colgroup'), head = h('tr'), body = h('tbody');
  ['19%', '33%', '23%', '25%'].forEach(w => { const c = h('col'); c.style.width = w; cg.append(c); });
  ['영상 · 성취기준', '① 핵심 개념', '② 교과서 용어', '③ 시험 단골 선지'].forEach(x => { const th = h('th', x); th.scope = 'col'; head.append(th); });
  GML.videos.forEach((v, i) => {
    const r = h('tr'), th = h('th', `${i + 1}. ${v.title}`), term = h('td'), trap = h('td', v.trap.statement);
    th.scope = 'row'; th.append(h('span', `[${v.code}]`)); term.append(h('b', v.term), h('div', v.termText)); trap.append(h('span', '( O · X )', 'ox'));
    r.append(th, h('td', v.concept), term, trap); body.append(r);
  });
  const thead = h('thead'); thead.append(head); t.append(cg, thead, body);
  const list = h('ul', null, 'checks');
  GML.checklist.forEach(c => { const li = h('li'); li.append(h('b', '☐ ' + c.key), h('span', c.ask)); list.append(li); });
  s.append(h('h2', '지리 모션 랩 한 장 요약'), h('p', '영상을 보고 선지에 O·X를 표시한 뒤, 틀린 까닭을 옆 사람에게 설명해 보자.', 'sub'), t, h('h3', '지도 읽기 5점 체크리스트'), list,
    h('p', '영상 속 숫자는 가상 수치(단순화 모형)다. 영해·EEZ·DMZ의 거리만 실제 기준이다.', 'foot'));
  document.querySelectorAll('[data-print]').forEach(b => { b.onclick = () => window.print(); });
})();
