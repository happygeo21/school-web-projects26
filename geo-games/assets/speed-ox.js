/* 스피드 O/X: 10문제, 고르면 바로 해설. 시간은 기본 10초이고 교사가 15초나 무제한으로 바꿀 수 있다. */
GG.start('speed-ox', data => {
  const { el, store, shuffle, show, progress, virtual } = GG, answer = GeoSchema.answer;
  const PER = data.perRun || 10, LIMITS = [[10, '10초'], [15, '15초'], [0, '무제한']];
  const head = document.getElementById('count');
  let filter = '', limit = (store.get('speed-ox-time') || { limit: 10 }).limit, stop = () => {};
  const pool = () => { const [s, u] = filter.split('|'); return data.items.filter(q => (!s || q.subject === s) && (!u || q.unit === u)); };

  function setup() {
    stop(); head.textContent = '';
    const subjects = [...new Set(data.items.map(q => q.subject))], size = el('p', { id: 'size', role: 'status' });
    const count = () => { const n = pool().length; size.textContent = n < PER ? `이 단원에는 ${n}문제가 있어요. ${n}문제만 풀어요.` : `${n}문제 가운데 ${PER}문제가 나와요.`; };
    const select = el('select', { id: 'unit', onchange: e => { filter = e.target.value; count(); } }, el('option', { value: '' }, '전체 단원'),
      subjects.map(s => el('optgroup', { label: s }, el('option', { value: s }, `${s} 전체`), [...new Set(data.items.filter(q => q.subject === s).map(q => q.unit))].map(u => el('option', { value: `${s}|${u}` }, u)))));
    select.value = filter; count();
    show(el('div', { class: 'setup' }, el('h1', null, '스피드 O/X'), el('p', null, '문장이 맞으면 O, 틀리면 X를 골라요. 고르면 바로 해설이 나와요.'),
      el('div', null, el('label', { for: 'unit' }, '단원'), select, size),
      el('fieldset', null, el('legend', null, '한 문제에 쓰는 시간(교사용)'), el('div', { class: 'pick' }, LIMITS.map(([v, t]) => el('label', null, el('input', { type: 'radio', name: 'limit', value: v, checked: v === limit, onchange: () => { limit = v; store.set('speed-ox-time', { limit }); } }), el('span', null, t))))),
      el('div', { class: 'actions' }, el('button', { class: 'main', id: 'go', onclick: () => run(shuffle(pool()).slice(0, PER)) }, '시작하기')), GG.sample(data)));
  }

  function run(list) {
    const missed = []; let right = 0;
    const ask = n => {
      const q = list[n], want = answer(q.answer); let open = true; head.textContent = `${n + 1} / ${list.length}`;
      const result = el('div', { role: 'status', class: 'stack' }), bar = el('b'), left = el('span');
      const buttons = ['O', 'X'].map(v => el('button', { 'data-v': v, 'aria-label': v === 'O' ? 'O, 맞아요' : 'X, 틀려요', onclick: () => judge(v) }, v));
      const judge = v => {
        if (!open) return; open = false; stop();
        const good = v === want; if (good) right++; else missed.push(q);
        buttons.forEach(b => { b.disabled = true; const mark = b.dataset.v === want ? '정답' : b.dataset.v === v ? '내가 고른 답' : ''; if (b.dataset.v !== want) b.classList.add('off'); if (mark) b.append(el('small', null, mark)); b.setAttribute('aria-label', `${b.dataset.v} ${mark}`.trim()); });
        const next = el('button', { class: 'main', id: 'next', onclick: () => n + 1 < list.length ? ask(n + 1) : finish(list, right, missed) }, n + 1 < list.length ? '다음 문제' : '결과 보기');
        result.append(el('div', { class: good ? 'verdict' : 'verdict no' }, el('p', null, good ? '맞았어요' : v ? `아쉬워요. 정답은 ${want}예요` : `시간이 끝났어요. 정답은 ${want}예요`), el('p', null, virtual(q), q.why), q.source && el('p', { class: 'soft' }, `근거: ${q.source}`)), next);
        GG.reveal(result); next.focus({ preventScroll: true });
      };
      show(el('div', { class: 'stack' }, el('p', { class: 'soft' }, `${q.subject}, ${q.unit}`), el('h2', { class: 'question' }, virtual(q), q.q),
        limit ? el('div', null, el('div', { class: 'scale time', 'aria-hidden': 'true' }, bar), el('div', { class: 'ticks' }, el('span', { 'aria-hidden': 'true' }, '0'), left)) : el('p', { class: 'soft' }, '시간 제한 없이 생각해요.'),
        el('div', { class: 'ox' }, buttons), result));
      stop(); if (limit) stop = countdown(limit, (rest, sec) => { bar.style.width = `${rest * 100}%`; left.textContent = `${sec}초`; }, () => judge(null));
    };
    ask(0);
  }

  /* 화면이 가려진 동안에는 시간이 흐르지 않는다. */
  function countdown(sec, tick, end) {
    let rest = sec * 1000, last = performance.now(); tick(1, sec);
    const id = setInterval(() => { const now = performance.now(); if (!document.hidden) rest -= now - last; last = now; if (rest <= 0) { clearInterval(id); tick(0, 0); end(); } else tick(rest / sec / 1000, Math.ceil(rest / 1000)); }, 100);
    return () => clearInterval(id);
  }

  function finish(list, right, missed) {
    head.textContent = ''; store.set('speed-ox', { right, total: list.length });
    show(el('div', { class: 'stack' }, el('h1', null, `${list.length}문제 중 ${right}개 맞혔어요`), progress(right, list.length),
      missed.length ? el('h2', null, '다시 볼 문장') : el('p', null, '모든 문장을 바르게 판단했어요.'),
      missed.length > 0 && el('dl', { class: 'review' }, missed.map(q => el('div', null, el('dt', null, virtual(q), q.q), el('dd', null, `정답 ${answer(q.answer)}. ${q.why}`)))),
      el('div', { class: 'actions' }, missed.length > 0 && el('button', { class: 'main', id: 'retry', onclick: () => run(shuffle(missed)) }, '틀린 문제만 다시'), el('button', { id: 'again', onclick: setup }, '새로 하기'), el('a', { class: 'button', href: 'index.html' }, '게임 목록'))));
  }
  setup();
});
