/* 도감: 활동을 끝내면 그림자가 제 모습으로 바뀐다 */
(function () {
  const WG = window.WG;
  WG.home = root => {
    WG.start();
    const draw = () => {
      const met = WG.store.dex(), n = met.length, all = WG.APPS.length;
      root.innerHTML = `<header class="cover"><div class="crew">${WG.SUBJECT.cover.map(m => WG.mon(m, 'happy')).join('')}</div><p>${WG.SUBJECT.name}</p><h1>${WG.SUBJECT.dex}</h1><p class="lead">질문을 하나 풀 때마다 한 마리가 모습을 드러내요. 5~8분이면 만날 수 있어요.</p><p class="count"><b>${n}</b> / ${all}마리 만남</p></header>
        <main>${WG.SUBJECT.units.map((u, i) => `<section data-tone="${i + 1}"><h2><i>${'ⅠⅡⅢⅣⅤ'[i]}</i>${u}</h2><ul>${WG.APPS.filter(a => a.unit === i + 1).map(a => { const on = met.includes(a.code); return `<li><a href="app.html?id=${a.code}" class="${on ? 'met' : ''}">${WG.mon(a.mon, on ? 'happy' : 'idle')}<span class="nm">${on ? WG.MON[a.mon].name : '???'}</span><b>${a.title}</b></a></li>`; }).join('')}</ul></section>`).join('')}</main>
        <footer class="end"><p>캐릭터는 모두 이 수업을 위해 새로 그렸어요.</p></footer>`;
      root.querySelector('.end').append(WG.resetButton(draw));
    };
    draw();
  };
})();
