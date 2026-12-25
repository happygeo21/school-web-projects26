/* 지도 오류 찾기: 1판에 지도 1장, 8곳 가운데 오류 3곳. 세 번째를 고르면 바로 근거를 보여 준다. 판마다 100점. */
GG.start('map-error-10', data => {
  const { el, store, show, progress } = GG, answer = GeoSchema.answer, KEY = 'map-error-10';
  const all = data.items, head = document.getElementById('count');
  const scores = () => store.get(KEY) || {}, done = () => all.filter(m => m.id in scores()).length, sum = () => all.reduce((a, m) => a + (scores()[m.id] || 0), 0);
  const points = hits => Math.round(100 * hits / 3);

  function setup() {
    const s = scores(); head.textContent = '';
    const next = all.find(m => !(m.id in s));
    show(el('div', { class: 'stack' }, el('h1', null, `지도 오류 찾기 ${all.length}판`), el('p', null, '지도마다 번호가 8개 있어요. 틀린 곳 3곳을 고르면 바로 근거가 나와요. 한 판은 100점이에요.'), progress(done(), all.length),
      el('div', { class: 'actions' }, el('button', { class: 'main', id: 'go', onclick: () => next ? play(next) : finish() }, !next ? '결과 보기' : done() ? '이어서 하기' : '첫 판 시작')),
      el('ol', { class: 'boards' }, all.map((m, i) => el('li', null, el('button', { 'data-board': m.id, onclick: () => play(m) }, el('span', null, i + 1), el('span', null, m.title), el('span', null, m.id in s ? `${s[m.id]}점` : ''))))), GG.sample(data)));
  }

  function play(m) {
    const n = all.indexOf(m); let picked = [], open = true; head.textContent = `${n + 1} / ${all.length}`;
    const sheet = MapSheet.draw(m, data.shapes, pick), count = el('h2', { id: 'left', role: 'status' });
    const list = m.spots.map((p, i) => el('button', { 'data-pick': i, 'aria-pressed': 'false', onclick: () => pick(i) }, el('span', { class: 'num' }, i + 1), el('span', null, p.label)));
    const side = el('div', { class: 'stack' }, count, el('ol', { class: 'spots' }, list.map(b => el('li', null, b))));
    const tell = () => { count.textContent = picked.length ? `${3 - picked.length}곳 더 골라요` : '틀린 곳 3곳을 골라요'; };
    function pick(i) {
      if (!open) return;
      picked = picked.includes(i) ? picked.filter(k => k !== i) : [...picked, i];
      list.forEach((b, k) => b.setAttribute('aria-pressed', picked.includes(k))); sheet.paint(picked); tell();
      if (picked.length === 3) { open = false; judge(); }
    }
    const row = (i, note, cls) => el('li', { 'data-proof': i }, el('span', { class: `num ${m.spots[i].error ? 'bad' : 'ok'}` }, i + 1), el('div', null, el('p', null, el('b', null, m.spots[i].label), note && ' ', note && el('em', { class: cls }, note)), el('p', null, m.spots[i].why)));
    function judge() {
      const hits = picked.filter(i => m.spots[i].error).length, score = points(hits), ids = m.spots.map((_, i) => i);
      const wrong = ids.filter(i => m.spots[i].error), over = picked.filter(i => !m.spots[i].error), rest = ids.filter(i => !m.spots[i].error && !picked.includes(i));
      store.set(KEY, { ...scores(), [m.id]: Math.max(score, scores()[m.id] || 0) }); sheet.judge(picked);
      const title = el('h2', { id: 'score' }, `${score}점, 3곳 중 ${hits}곳을 찾았어요`), said = el('div', { role: 'status' });
      const choose = v => { const want = answer(m.trap.answer); tf.forEach(b => { b.disabled = true; }); said.replaceChildren(el('div', { class: v === want ? 'verdict' : 'verdict no' }, el('p', null, v === want ? `맞았어요. 답은 ${want}예요` : `아쉬워요. 답은 ${want}예요`), el('p', null, m.trap.why))); };
      const tf = ['O', 'X'].map(v => el('button', { 'data-trap': v, onclick: () => choose(v) }, v)), next = all.slice(n + 1).concat(all.slice(0, n)).find(b => !(b.id in scores()));
      side.replaceChildren(title, el('ol', { class: 'proof', id: 'errors' }, wrong.map(i => picked.includes(i) ? row(i, '찾았어요', 'found') : row(i, '놓쳤어요', 'lost'))),
        over.length ? el('div', { class: 'stack' }, el('h3', null, '골랐지만 맞는 내용이에요'), el('ol', { class: 'proof' }, over.map(i => row(i)))) : '',
        el('details', null, el('summary', null, `나머지 맞는 내용 ${rest.length}곳 보기`), el('ol', { class: 'proof' }, rest.map(i => row(i)))),
        el('div', { class: 'trap stack' }, el('h3', null, '한 문장 더'), el('p', null, m.trap.statement), el('div', { class: 'actions' }, tf), said),
        el('p', null, m.concept),
        el('div', { class: 'actions' }, el('button', { class: 'main', id: 'next', onclick: () => next ? play(next) : finish() }, next ? '다음 지도' : '결과 보기'), el('button', { onclick: setup }, '지도 목록')));
      GG.reveal(title);
    }
    tell();
    show(el('div', { class: 'stack' }, el('h1', null, m.title), el('div', { class: 'sheet' },
      el('figure', { class: 'map' }, sheet.node, el('figcaption', null, el('span', { class: 'tag' }, m.virtual ? GeoSchema.VIRTUAL : '모식도'), ' ', m.note, m.source && ` 근거: ${m.source}`)), side)));
  }

  function finish() {
    head.textContent = ''; const s = scores();
    show(el('div', { class: 'stack' }, el('h1', null, `${all.length}판을 모두 풀었어요`), el('p', { id: 'total' }, `${all.length * 100}점 만점에 ${sum()}점이에요.`), progress(all.filter(m => s[m.id] === 100).length, all.length), el('p', null, `세 곳을 모두 찾은 지도는 ${all.filter(m => s[m.id] === 100).length}장이에요. 놓친 지도는 다시 풀 수 있어요.`),
      el('ol', { class: 'boards' }, all.map((m, i) => el('li', null, el('button', { 'data-board': m.id, onclick: () => play(m) }, el('span', null, i + 1), el('span', null, m.title), el('span', null, `${s[m.id]}점`))))),
      el('div', { class: 'actions' }, el('button', { class: 'main', id: 'again', onclick: () => { store.set(KEY, {}); setup(); } }, '처음부터 다시'), el('a', { class: 'button', href: 'index.html' }, '게임 목록'))));
  }
  setup();
});
