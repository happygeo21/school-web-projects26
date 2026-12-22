/* 앱 목록 화면 */
(function (WG) {
  const { h } = WG.dom;
  WG.home = async function (list) {
    const items = await Promise.all(WG.apps.map(async code => {
      try {
        const app = await WG.read(code);
        return h('li', {}, h('a', { href: 'app.html?id=' + code }, h('span', { class: 'code' }, code), h('b', {}, app.title),
          h('span', { class: 'tags' }, h('span', { class: 'kind' }, WG.widgets[app.twist.widget.type].name), h('span', { class: 'badge' }, WG.badge(app.source)))));
      } catch (e) { console.warn(e.message); return h('li', { class: 'error' }, code + ' 자료를 열지 못했습니다'); }
    }));
    list.replaceChildren(...items);
  };
})(window.WG);
