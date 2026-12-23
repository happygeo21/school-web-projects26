/* IntroShell: 모든 앱이 함께 쓰는 4박자 화면. 앱마다 다른 것은 data/<code>.json 뿐이다. */
(function (WG) {
  const { h, loadFigures } = WG.dom;
  const STEPS = ['직관', '반전', '개념', '전이'];
  const CLOSING = '처음 생각을 바꾸거나 확신하게 만든 자료는?';
  const badge = s => s.status === '실측' ? `실측 | ${s.org}·${s.year}` : s.status === '모형' ? '단순화 모형' : '가상';
  WG.badge = badge;
  const badgeEl = app => h('span', { class: 'badge', 'data-badge': '' }, badge(app.source));
  const rows = text => text.split(' / ').map(t => h('li', {}, t));

  function start(app, root) {
    const code = app.code, widget = WG.widgets[app.twist.widget.type], w = app.twist.widget;
    const has = (list, id) => list.some(c => c.id === id);
    let state;

    // 저장값은 범위를 확인한 뒤에만 쓴다. 첫 선택이 없으면 무조건 ①에서 시작
    function restore() {
      const old = WG.store.load(code);
      state = { pick: null, item: null, step: 1, reach: 1 };
      if (!has(app.hook.choices, old.pick)) return;
      const int = (v, lo, hi) => Number.isInteger(v) ? Math.min(hi, Math.max(lo, v)) : lo;
      state.pick = old.pick;
      state.reach = int(old.reach, 1, 4);
      state.step = int(old.step, 1, state.reach);
      if (has(app.transfer.item.choices, old.item)) state.item = old.item;
    }
    const save = () => WG.store.save(code, state);

    const progress = h('ol', { class: 'progress', 'aria-label': '진행 단계' });
    const pinned = h('p', { class: 'pinned', 'aria-live': 'polite' });
    const stage = h('main', { id: 'stage' });
    const next = h('button', { type: 'button', class: 'next', id: 'next', onclick: () => go(state.step === 4 ? 3 : state.step + 1) });

    // 다음 반 초기화: 한 번 누르면 확인 상태가 되고, 한 번 더 누르면 모든 앱의 기록을 지운다.
    const RESET_LABEL = '다음 반 초기화';
    let armed = null;
    const reset = h('button', { type: 'button', class: 'reset', id: 'reset', onclick() {
      if (armed === null) {
        armed = setTimeout(disarm, 5000);
        reset.textContent = '정말 지우기';
        reset.classList.add('armed');
        reset.setAttribute('aria-label', '정말 지우기, 한 번 더 누르면 이 태블릿의 모든 앱 기록을 지웁니다');
        return;
      }
      WG.store.clearAll();
      disarm();
      restore();
      draw(true);
    } }, RESET_LABEL);
    function disarm() {
      if (armed !== null) { clearTimeout(armed); armed = null; }
      reset.textContent = RESET_LABEL;
      reset.classList.remove('armed');
      reset.removeAttribute('aria-label');
    }
    root.replaceChildren(
      h('header', {},
        h('div', { class: 'bar' },
          h('a', { href: 'index.html', class: 'home' }, '목록'),
          h('h1', {}, app.title),
          reset),
        progress, pinned),
      stage, h('footer', {}, next));
    // 초기화 확인 중에 다른 곳을 누르거나 Esc를 누르면 취소한다.
    root.addEventListener('click', e => { if (armed !== null && e.target !== reset) disarm(); });
    root.addEventListener('keydown', e => { if (e.key === 'Escape' && armed !== null) disarm(); });

    function go(step) {
      state.step = step; state.reach = Math.max(state.reach, step);
      save(); draw(true);
    }
    const heading = text => h('h2', { tabindex: -1 }, text);
    const box = (n, ...kids) => h('section', { class: 'stage', 'data-stage': n }, kids);

    const screens = {
      1: () => box(1, heading(app.hook.question), h('p', { class: 'given' }, badgeEl(app), ' ', app.hook.given), widget.hook(w),
        h('div', { class: 'choices' + (app.hook.choices.length > 3 ? ' many' : ''), role: 'group', 'aria-label': '첫 선택' },
          app.hook.choices.map(c => h('button', {
            type: 'button', class: 'choice', 'data-choice': c.id, disabled: state.pick !== null, 'aria-pressed': String(state.pick === c.id),
            onclick() { state.pick = c.id; save(); draw(); next.focus({ preventScroll: true }); }
          }, c.label)))),
      2: () => box(2, heading(app.twist.line), badgeEl(app),
        widget.render(w, { opened: state.reach > 2, pick: state.pick, done() { if (state.reach < 3) { state.reach = 3; save(); frame(); } } }),
        note()),
      3: () => box(3, heading('왜 그럴까?'), badgeEl(app), h('p', { class: 'cause' }, app.twist.cause),
        h('ul', { class: 'terms', 'aria-label': '핵심 개념' }, app.concept.terms.map(t => h('li', {}, t))),
        h('p', { class: 'concept' }, app.concept.text), note()),
      4: () => box(4, h('p', { class: 'eyebrow' }, '오늘의 질문'), heading(app.transfer.today), badgeEl(app),
        h('div', { class: 'fresh' }, h('h3', {}, '새 자료'), h('ul', {}, rows(app.transfer.item.data))),
        h('p', { class: 'prompt', id: 'prompt' }, app.transfer.item.prompt),
        h('div', { class: 'choices stack', role: 'group', 'aria-labelledby': 'prompt' }, app.transfer.item.choices.map(c => h('button', {
          type: 'button', class: 'choice', 'data-item': c.id, 'aria-pressed': String(state.item === c.id),
          onclick(e) {
            state.item = c.id; save();
            stage.querySelectorAll('[data-item]').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
          }
        }, c.label))),
        h('p', { class: 'closing' }, h('span', {}, '말해 보기'), CLOSING), note())
    };
    // 첫 선택 전에 읽으면 뒤 내용이 드러나는 문구라 ②부터 보여 준다
    const note = () => h('p', { class: 'note', 'data-source': '' }, `자료: ${badge(app.source)} · ${app.source.note}`);

    // 진행 칸·예측·하단 버튼
    function frame() {
      progress.replaceChildren(...STEPS.map((name, i) => {
        const n = i + 1, open = state.pick !== null && n <= state.reach;
        return h('li', {}, h('button', { type: 'button', disabled: !open && n !== 1, class: n < state.step ? 'past' : null, 'aria-current': n === state.step ? 'step' : null, onclick: () => go(n) }, `${n} ${name}`));
      }));
      const mine = app.hook.choices.find(c => c.id === state.pick);
      pinned.textContent = mine ? '내 예측: ' + mine.label : '';
      const wait = state.step === 1 ? state.pick === null : state.step === 2 && state.reach < 3;
      next.disabled = wait;
      next.textContent = wait ? (state.step === 1 ? '먼저 하나를 고르세요' : '위 자료를 열어 보세요') : state.step === 4 ? '이전' : '다음';
    }
    function draw(move) {
      frame();
      stage.replaceChildren(screens[state.step]());
      if (move) { window.scrollTo(0, 0); stage.querySelector('h2').focus({ preventScroll: true }); }
    }

    /* 인쇄할 때만 4박자를 한 장으로 펼치고, 끝나면 지운다. 학생의 선택은 찍지 않는다. */
    const boxes = list => h('ul', { class: 'boxes' }, list.map(c => h('li', {}, '□ ' + c.label)));
    const part = (n, title, ...kids) => h('section', { class: 'part p' + n }, h('h2', {}, `${n} ${STEPS[n - 1]} · ${title}`), kids);
    let sheet = null;
    window.addEventListener('beforeprint', () => {
      if (sheet) sheet.remove();
      sheet = h('div', { id: 'print-sheet', class: 'type-' + w.type }, h('h1', {}, app.title, ' ', badgeEl(app)),
        part(1, app.hook.question, h('div', { class: 'cols' }, h('div', {}, h('p', {}, app.hook.given), boxes(app.hook.choices)), widget.hook(w))),
        h('p', { class: 'fold' }, '여기를 접고, 먼저 하나를 고른 뒤 펼치기'),
        part(2, app.twist.line, widget.sheet(w)),
        part(3, app.concept.terms.join(' · '), h('p', {}, app.twist.cause), h('p', {}, h('b', {}, app.concept.text))),
        part(4, app.transfer.today, h('ul', {}, rows(app.transfer.item.data)), h('p', {}, h('b', {}, app.transfer.item.prompt)), boxes(app.transfer.item.choices), h('p', {}, '말해 보기: ' + CLOSING)),
        note());
      document.body.append(sheet);
      // :has()를 지원하지 않는 브라우저에서도 인쇄 시트만 보이게 하는 폴백(인쇄 미디어에서만 적용)
      document.body.classList.add('printing');
    });
    window.addEventListener('afterprint', () => { if (sheet) sheet.remove(); sheet = null; document.body.classList.remove('printing'); });

    restore(); draw();
  }

  async function read(code) {
    if (!WG.apps.includes(code)) throw new Error('목록에 없는 앱: ' + code);
    const res = await fetch(`data/${code}.json?v=${WG.APP_VERSION}`);
    if (!res.ok) throw new Error('자료 파일을 읽지 못함');
    const app = await res.json(), errors = WG.validate(app, code);
    if (errors.length) throw new Error('자료 형식 오류: ' + errors.join(', '));
    return app;
  }
  WG.read = read;
  WG.boot = async function (root) {
    try {
      const app = await read(new URLSearchParams(location.search).get('id'));
      await loadFigures(app);
      document.title = app.title + ' · 세계시민과 지리';
      start(app, root);
    } catch (e) {
      root.replaceChildren(h('main', { class: 'error', role: 'alert' }, h('h1', {}, '자료를 열지 못했습니다'), h('p', {}, '인터넷 연결을 확인하고 새로고침하세요. 계속되면 선생님께 알려 주세요.'), h('p', {}, h('a', { href: 'index.html' }, '목록으로'))));
      console.warn(e.message);
    }
  };
})(window.WG);
