/* 공통 도구: 화면 갈아 끼우기 · 저장 · 그림 조각. 모든 문구와 그림은 이 저장소에서 직접 만든 것이다. */
(function () {
  const WG = window.WG = window.WG || {}, INK = '#2b2147';
  const SVG = 'http://www.w3.org/2000/svg';
  const plain = t => String(t).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const attr = t => plain(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  /* 바뀐 곳만 고친다. 슬라이더를 끄는 중에도 초점과 움직임이 끊기지 않는다. */
  function patch(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.nodeType === 1 && a.getAttribute('data-key') !== b.getAttribute('data-key'))) return a.replaceWith(b);
    if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
    for (const n of [...a.attributes]) if (!b.hasAttribute(n.name)) a.removeAttribute(n.name);
    for (const n of [...b.attributes]) if (a.getAttribute(n.name) !== n.value) a.setAttribute(n.name, n.value);
    if (a.nodeName === 'INPUT' && a.value !== b.getAttribute('value')) a.value = b.getAttribute('value');
    const x = [...a.childNodes], y = [...b.childNodes];
    y.forEach((n, i) => x[i] ? patch(x[i], n) : a.appendChild(n));
    x.slice(y.length).forEach(n => n.remove());
  }
  WG.paint = (box, html) => { const t = document.createElement('template'); t.innerHTML = `<div>${html}</div>`; const next = t.content.firstChild, now = box.firstElementChild; if (now) patch(now, next); else box.replaceChildren(next); };

  /* 저장: 진행은 이 탭에만(sessionStorage), 도감에 모은 번호만 이 기기에(localStorage). 이름·반·답은 받지 않는다. */
  const pre = () => WG.SUBJECT.key + '.intro.', cur = () => pre() + 'v2.';
  const use = (kind, f) => { try { return f(window[kind]); } catch { return null; } };
  const wipe = (kind, head) => use(kind, s => Object.keys(s).filter(k => k.startsWith(head)).forEach(k => s.removeItem(k)));
  WG.store = {
    load: code => use('sessionStorage', s => JSON.parse(s.getItem(cur() + code))),
    save: (code, v) => use('sessionStorage', s => s.setItem(cur() + code, JSON.stringify(v))),
    clear: code => use('sessionStorage', s => s.removeItem(cur() + code)),
    dex: () => { const v = use('localStorage', s => JSON.parse(s.getItem(cur() + 'dex'))); return Array.isArray(v) ? v.filter(c => WG.APPS.some(a => a.code === c)) : []; },
    meet: code => use('localStorage', s => s.setItem(cur() + 'dex', JSON.stringify([...new Set([...WG.store.dex(), code])]))),
    clearAll: () => { wipe('sessionStorage', pre()); wipe('localStorage', pre()); }
  };
  WG.start = () => {
    wipe('localStorage', pre() + 'v1.');
    const q = new URLSearchParams(location.search);
    if (q.get('reset') === '1') { WG.store.clearAll(); q.delete('reset'); const r = q.toString(); history.replaceState(null, '', location.pathname + (r ? '?' + r : '')); }
  };
  /* 다음 반 초기화: 한 번 더 눌러야 지운다 */
  WG.resetButton = after => {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'reset'; b.className = 'reset'; let t;
    const off = () => { clearTimeout(t); b.classList.remove('armed'); b.textContent = '다음 반 초기화'; b.removeAttribute('aria-label'); };
    b.addEventListener('click', () => {
      if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = '정말 지우기'; b.setAttribute('aria-label', '정말 지우기. 한 번 더 누르면 이 기기의 진행과 도감이 지워집니다'); t = setTimeout(off, 5000); return; }
      off(); WG.store.clearAll(); after();
    });
    b.addEventListener('blur', off); b.addEventListener('keydown', e => { if (e.key === 'Escape') off(); }); off();
    return b;
  };

  /* 캐릭터 얼굴. 기분: idle 보통 · happy 신남 · wow 놀람 · hmm 갸우뚱 */
  const eye = (x, m) => m === 'happy' ? `<path d="M${x - 7} 2Q${x} -9 ${x + 7} 2" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`
    : `<g class="blink"><ellipse cx="${x}" cy="0" rx="${m === 'wow' ? 8 : 6.5}" ry="${m === 'wow' ? 9.5 : 8}" fill="${INK}"/><circle cx="${x + (m === 'hmm' ? 3 : 2.2)}" cy="-3.4" r="${m === 'wow' ? 3.2 : 2.7}" fill="#fff"/></g>`;
  const MOUTH = { idle: '<path d="M-7 11Q-3.5 16 0 11Q3.5 16 7 11" fill="none" stroke-width="3.6"/>', happy: '<path d="M-9 9Q0 12 9 9Q8 23 0 23Q-8 23 -9 9Z" fill="#d8405f" stroke-width="3.6"/>', wow: '<ellipse cx="0" cy="16" rx="5" ry="6.5" fill="#d8405f" stroke-width="3.6"/>', hmm: '<path d="M-7 15Q-3 9 1 13T8 12" fill="none" stroke-width="3.6"/>' };
  const face = (x, y, m = 'idle', { gap = 17, k = 1, cheek = '#ff9db0' } = {}) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="${-gap - 9}" cy="11" rx="7" ry="4.5" fill="${cheek}"/><ellipse cx="${gap + 9}" cy="11" rx="7" ry="4.5" fill="${cheek}"/>${eye(-gap, m)}${eye(gap, m)}<g stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">${MOUTH[m]}</g></g>`;
  WG.face = face; WG.INK = INK;
  WG.mon = (name, mood = 'idle', label) => {
    const m = WG.MON[name];
    return `<svg class="mon mood-${mood}" viewBox="0 0 200 200" ${label ? `role="img" aria-label="${attr(label)}"` : 'aria-hidden="true"'}><ellipse class="shade" cx="100" cy="189" rx="54" ry="7" fill="${INK}" opacity=".16"/><g class="body" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${m.draw((x, y, o) => face(x, y, mood, o), mood)}</g></svg>`;
  };

  /* 실험 화면에 쓰는 그림 조각. 원점은 바닥 가운데다. */
  const at = (x, y, k, inner, more = '') => `<g transform="translate(${x} ${y}) scale(${k})" ${more}>${inner}</g>`;
  const L = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const art = WG.art = {
    at, L, INK,
    scene: (w, hgt, alt, inner) => `<svg class="scene" viewBox="0 0 ${w} ${hgt}" role="img" aria-label="${attr(alt)}">${inner}</svg>`,
    text: (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 15.5}" text-anchor="${o.a || 'middle'}" fill="${o.c || INK}" ${o.w ? `font-weight="${o.w}"` : ''}>${t}</text>`,
    tag: (x, y, t, o = {}) => { const w = o.w || [...String(t)].reduce((n, c) => n + (/[ -~]/.test(c) ? 8.8 : 15), 14); return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-13" width="${w}" height="25" rx="8" fill="${o.bg || '#fff'}" ${L}/><text y="5" font-size="15.5" text-anchor="middle" fill="${o.c || INK}">${t}</text></g>`; },
    house: (x, y, o = {}) => at(x, y, o.k || 1, `<path d="M-13 0V-15H13V0Z" fill="${o.wall || '#fff6e4'}" ${L}/><path d="M-17 -14L0 -28L17 -14Z" fill="${o.roof || '#ff8a65'}" ${L}/><path d="M-4 0V-9H4V0Z" fill="${INK}"/>`),
    tree: (x, y, o = {}) => at(x, y, o.k || 1, `<path d="M0 0V-12" ${L} stroke-width="4"/><circle cx="0" cy="-22" r="13" fill="${o.c || '#57b368'}" ${L}/>`),
    grass: (x, y, k = 1, c = '#3f9a53') => at(x, y, k, `<path d="M-6 0Q-7 -8 -10 -12M0 0V-15M6 0Q7 -8 10 -12" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`),
    person: (x, y, o = {}) => at(x, y, o.k || 1, `<path d="M-7 0V-10Q-7 -17 0 -17Q7 -17 7 -10V0Z" fill="${o.c || '#6aa6ff'}" ${L}/><circle cx="0" cy="-22" r="6.5" fill="#ffe0c7" ${L}/>${o.hair ? `<path d="M-6.5 -23Q-5 -30 0 -30Q5 -30 6.5 -23Q0 -26 -6.5 -23Z" fill="${o.hair}" ${L}/>` : ''}`, o.more),
    shop: (x, y, o = {}) => at(x, y, o.k || 1, `<rect x="-18" y="-24" width="36" height="24" fill="${o.wall || '#fff'}" ${L}/><path d="M-21 -24H21L17 -34H-17Z" fill="${o.c || '#ff6f91'}" ${L}/><rect x="-12" y="-17" width="11" height="10" fill="#bfe6ff" ${L}/><path d="M4 0V-15H13V0Z" fill="${INK}"/>`),
    tower: (x, y, o = {}) => at(x, y, o.k || 1, `<rect x="-14" y="${-(o.h || 50)}" width="28" height="${o.h || 50}" rx="3" fill="${o.c || '#b9c7ff'}" ${L}/>${Array.from({ length: Math.floor(((o.h || 50) - 10) / 13) }, (_, i) => `<path d="M-7 ${-(o.h || 50) + 11 + i * 13}H-2M3 ${-(o.h || 50) + 11 + i * 13}H8" stroke="${o.lit || '#fff'}" stroke-width="5"/>`).join('')}`),
    factory: (x, y, o = {}) => at(x, y, o.k || 1, `<path d="M-26 0V-22L-12 -32V-22L2 -32V-22L16 -32V0Z" fill="${o.c || '#ffc56b'}" ${L}/><rect x="17" y="-46" width="11" height="46" fill="${o.pipe || '#ff8a65'}" ${L}/><path d="M-18 -10H-10M-3 -10H5" stroke="${INK}" stroke-width="5"/>`),
    puff: (x, y, r, c = '#8a86a0') => `<g transform="translate(${x} ${y})" fill="${c}" ${L}><circle cx="${-r * .8}" cy="0" r="${r * .7}"/><circle cx="${r * .8}" cy="0" r="${r * .7}"/><circle cx="0" cy="${-r * .4}" r="${r}"/></g>`,
    cloud: (x, y, k = 1, c = '#fff') => at(x, y, k, `<path d="M-30 8Q-42 8 -40 -4Q-38 -14 -26 -12Q-20 -28 -2 -25Q12 -23 16 -13Q34 -16 36 -3Q37 8 24 8Z" fill="${c}" ${L}/>`),
    sun: (x, y, r = 16) => `<g transform="translate(${x} ${y})"><g class="spin">${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${-r - 5}V${-r - 11}" transform="rotate(${i * 45})" stroke="#ffb300" stroke-width="4" stroke-linecap="round"/>`).join('')}</g><circle r="${r}" fill="#ffd23f" ${L}/></g>`,
    truck: (x, y, o = {}) => at(x, y, o.k || 1, `<rect x="-26" y="-28" width="34" height="22" rx="3" fill="${o.c || '#ff6f91'}" ${L}/><path d="M8 -6V-22H18L26 -13V-6Z" fill="#fff" ${L}/><circle cx="-15" cy="-4" r="6" fill="${INK}"/><circle cx="15" cy="-4" r="6" fill="${INK}"/><circle cx="-15" cy="-4" r="2" fill="#fff"/><circle cx="15" cy="-4" r="2" fill="#fff"/>`, o.more),
    fish: (x, y, k = 1, c = '#ff9d5c') => `<g transform="translate(${x} ${y})"><g class="swim"><g transform="scale(${k})"><path d="M-9 0L-17 -7V7Z" fill="${c}" ${L}/><ellipse cx="0" cy="0" rx="11" ry="7" fill="${c}" ${L}/><circle cx="5" cy="-1.5" r="1.8" fill="${INK}"/></g></g></g>`,
    rain: (n, w, hgt, c = '#3a8fd8') => `<g class="rain" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity=".7">${Array.from({ length: n }, (_, i) => `<path d="M${(i * 53) % w} ${(i * 37) % hgt}l-3 11"/>`).join('')}</g>`,
    pin: (x, y, t, on) => at(x, y, 1, `<path d="M0 0Q-15 -16 -15 -27A15 15 0 0 1 15 -27Q15 -16 0 0Z" fill="${on ? '#ff4d6d' : '#fff'}" ${L}/><text y="-21.5" font-size="15" text-anchor="middle" fill="${on ? '#fff' : INK}">${t}</text>`)
  };
  /* 누를 수 있는 그림. 글쇠로도 고를 수 있다. */
  art.hot = (act, label, on, inner) => `<g class="hot" role="button" tabindex="0" data-do="${act}" aria-pressed="${!!on}" aria-label="${attr(label)}">${inner}</g>`;

  /* 숫자판과 막대 */
  WG.nums = list => `<div class="nums n${list.length}">${list.map(([label, value, good]) => `<p class="${good === true ? 'good' : good === false ? 'bad' : ''}"><span>${label}</span><b>${value}</b></p>`).join('')}</div>`;
  WG.bars = (list, max, unit = '') => `<div class="bars">${list.map(b => `<div class="bar"><span>${b.t}</span><i><em style="width:${Math.max(0, b.v / max * 100)}%;background:${b.c || '#6c8cff'}"></em>${b.line != null ? `<u style="left:${b.line / max * 100}%"></u>` : ''}</i><b>${b.show != null ? b.show : b.v + unit}</b></div>`).join('')}</div>`;
  WG.table = (head, rows) => `<table><thead><tr>${head.map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((t, i) => i ? `<td>${t}</td>` : `<th scope="row">${t}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
  WG.plain = plain; WG.attr = attr;
  WG.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  WG.josa = (w, a, b) => { const c = plain(w).replace(/[^가-힣0-9]/g, '').slice(-1), has = /[0-9]/.test(c) ? /[013678]/.test(c) : (c.charCodeAt(0) - 44032) % 28 > 0; return w + (has ? a : b); };
})();
