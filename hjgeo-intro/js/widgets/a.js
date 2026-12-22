/* 위젯 A. 사례 공개: 카드를 누르면 가려진 자료가 열린다. */
(function (WG) {
  const { h, figure } = WG.dom;
  const caption = w => w.caption && h('p', { class: 'caption' }, w.caption);
  const body = c => [
    figure(c.figure),
    h('dl', { class: 'facts' }, c.facts.map(f => h('div', {}, h('dt', {}, f.label), h('dd', {}, f.value))))
  ];
  WG.widgets.A = {
    name: '사례 공개',
    hook: w => figure(w.hookFigure),
    render(w, { opened, done }) {
      let left = opened ? 0 : w.data.length;
      const cards = w.data.map(c => {
        const card = h('section', { class: 'card', 'aria-label': '사례 ' + c.name });
        const open = () => {
          card.replaceChildren(h('h3', { tabindex: -1 }, c.name), ...body(c));
          card.classList.add('open');
        };
        if (opened) open();
        else card.append(h('button', {
          class: 'cover', type: 'button', onclick() {
            open(); card.querySelector('h3').focus({ preventScroll: true });
            if (--left === 0) done();
          }
        }, h('b', {}, c.name), h('span', {}, '눌러서 자료 열기')));
        return card;
      });
      return h('div', { class: 'widget' }, caption(w), h('div', { class: 'cards' }, cards));
    },
    sheet: w => h('div', { class: 'widget' }, caption(w), h('div', { class: 'cards' },
      w.data.map(c => h('section', { class: 'card open' }, h('h3', {}, c.name), body(c)))))
  };
})(window.WG);
