/* 개념 카드: 12쌍을 6쌍씩 두 묶음으로 맞춘다. 판마다 섞고, 틀리면 그 자리에서 다시 고른다. */
GG.start('cards-12', data => {
  const { el, store, shuffle, show, progress, virtual } = GG, PER = data.perRun || 12, ROUND = data.perRound || 6, head = document.getElementById('count');

  function setup() {
    head.textContent = '';
    show(el('div', { class: 'setup' }, el('h1', null, `개념 카드 ${Math.min(PER, data.items.length)}쌍`), el('p', null, `개념 하나와 뜻 하나를 차례로 눌러 짝을 지어요. 한 번에 ${ROUND}쌍씩 나오고, 틀리면 바로 다시 고를 수 있어요.`),
      el('div', { class: 'actions' }, el('button', { class: 'main', id: 'go', onclick: () => run(shuffle(data.items).slice(0, PER)) }, '카드 섞고 시작')), GG.sample(data)));
  }

  function run(deck, again) {
    const misses = new Map(deck.map(c => [c.id, 0])); let tries = 0, done = 0;
    const round = from => {
      const set = deck.slice(from, from + ROUND), pick = {}; let left = set.length;
      const say = el('div', { class: 'say', role: 'status' }, el('p', { class: 'soft' }, '개념을 먼저 눌러도, 뜻을 먼저 눌러도 돼요.')), track = el('div');
      const paint = () => { head.textContent = `${done} / ${deck.length}쌍`; track.replaceChildren(progress(done, deck.length)); };
      const card = (c, side) => el('button', { 'data-card': c.id, 'data-side': side, 'aria-pressed': 'false', onclick: e => choose(e.currentTarget, c, side) }, c[side]);
      const clear = () => { for (const k of ['term', 'meaning']) { if (pick[k]) pick[k].node.setAttribute('aria-pressed', 'false'); delete pick[k]; } };
      const box = el('div', { class: 'match' }, el('div', { class: 'terms' }, shuffle(set).map(c => card(c, 'term'))), el('div', { class: 'meanings' }, shuffle(set).map(c => card(c, 'meaning'))));
      function choose(node, c, side) {
        box.querySelectorAll('.miss').forEach(n => n.classList.remove('miss'));
        const same = pick[side] && pick[side].node === node; if (pick[side]) pick[side].node.setAttribute('aria-pressed', 'false');
        if (same) { delete pick[side]; return; }
        pick[side] = { node, c }; node.setAttribute('aria-pressed', 'true');
        if (!pick.term || !pick.meaning) return;
        const t = pick.term, m = pick.meaning; tries++; clear();
        if (t.c.id === m.c.id) {
          done++; left--; for (const n of [t.node, m.node]) { n.classList.add('pair'); n.disabled = true; n.removeAttribute('aria-pressed'); }
          paint(); say.replaceChildren(el('div', { class: 'verdict' }, el('p', null, `${t.c.term}, 맞았어요`), el('p', null, virtual(t.c), t.c.tip)));
          if (!left) { const last = from + ROUND >= deck.length, next = el('button', { class: 'main', id: 'next', onclick: () => last ? finish(deck, misses, tries, again) : round(from + ROUND) }, last ? '결과 보기' : '다음 카드'); say.append(el('p', { class: 'actions', style: 'margin-top:12px' }, next)); GG.reveal(say); next.focus({ preventScroll: true }); }
        } else {
          misses.set(t.c.id, misses.get(t.c.id) + 1); for (const n of [t.node, m.node]) n.classList.add('miss');
          say.replaceChildren(el('div', { class: 'verdict no' }, el('p', null, '짝이 아니에요. 다시 골라 보세요'), el('p', null, `‘${t.c.term}’의 뜻을 떠올려 보세요.`)));
        }
      }
      paint(); show(el('div', { class: 'stack' }, el('h1', null, deck.length > ROUND ? `카드 묶음 ${from / ROUND + 1}` : '카드 묶음'), track, say, box));
    };
    round(0);
  }

  function finish(deck, misses, tries, again) {
    const missed = deck.filter(c => misses.get(c.id)), first = deck.length - missed.length; head.textContent = '';
    if (!again) store.set('cards-12', { pairs: deck.length, first, tries });
    show(el('div', { class: 'stack' }, el('h1', null, `${deck.length}쌍을 모두 맞췄어요`), el('p', { id: 'summary' }, `${tries}번 시도했고, 한 번에 맞힌 짝은 ${first}쌍이에요.`),
      el('div', { class: 'actions' }, missed.length > 0 && el('button', { class: 'main', id: 'retry', onclick: () => run(shuffle(missed), true) }, `틀렸던 ${missed.length}쌍만 다시`), el('button', { id: 'again', class: missed.length ? null : 'main', onclick: () => run(shuffle(data.items).slice(0, PER)) }, '새로 섞기'), el('a', { class: 'button', href: 'index.html' }, '게임 목록')),
      el('dl', { class: 'review' }, [...missed, ...deck.filter(c => !misses.get(c.id))].map(c => el('div', null, el('dt', null, c.term, misses.get(c.id) ? ` (${misses.get(c.id)}번 틀림)` : ''), el('dd', null, virtual(c), c.meaning), el('dd', { class: 'soft' }, c.tip, c.source && ` 근거: ${c.source}`))))));
  }
  setup();
});
