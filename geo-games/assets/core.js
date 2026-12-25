/* 허브와 세 게임이 같이 쓰는 도구. 외부 주소를 부르지 않고 이름·반·번호를 받지 않는다. */
const GG = (() => {
  const PREFIX = 'geoGames.v1.', memory = {};
  const box = () => { try { return window.sessionStorage; } catch { return null; } };

  /* 기록은 이 브라우저 탭에만 남는다. 탭을 닫거나 「다음 반 초기화」를 누르면 사라진다. */
  const store = {
    get(name) { try { return JSON.parse(box().getItem(PREFIX + name)) || memory[name] || null; } catch { return memory[name] || null; } },
    set(name, value) { memory[name] = value; try { box().setItem(PREFIX + name, JSON.stringify(value)); } catch { /* 저장이 막힌 브라우저에서도 게임은 계속된다 */ } },
    clear() { for (const k of Object.keys(memory)) delete memory[k]; try { Object.keys(box()).filter(k => k.startsWith(PREFIX)).forEach(k => box().removeItem(k)); } catch { /* 위와 같음 */ } }
  };

  /* 글자는 언제나 textContent로 넣는다. 자료 파일에 태그가 있어도 실행되지 않는다. */
  const fill = (node, attrs, kids) => {
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v); else node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
    return node;
  };
  const el = (tag, attrs, ...kids) => fill(document.createElement(tag), attrs, kids);
  const svg = (tag, attrs, ...kids) => fill(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, kids);

  const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const progress = (done, total) => el('div', { class: 'scale', role: 'img', 'aria-label': `${total} 가운데 ${done}` }, Array.from({ length: total }, (_, i) => el('i', { class: i < done ? (i % 2 ? 'on alt' : 'on') : null })));
  const virtual = item => item.virtual ? el('span', { class: 'tag' }, GeoSchema.VIRTUAL + ' ') : null;

  /* 화면을 바꾸고 새 제목으로 초점을 옮긴다. */
  const show = (...kids) => {
    const stage = document.getElementById('stage'); stage.replaceChildren(...kids.flat().filter(Boolean));
    const h = stage.querySelector('h1, h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } window.scrollTo(0, 0);
  };
  const reveal = node => { node.tabIndex = -1; node.focus({ preventScroll: true }); node.scrollIntoView({ block: 'nearest' }); };

  const script = src => new Promise((ok, no) => document.head.append(el('script', { src, onload: ok, onerror: () => no(Error(`${src} 파일을 열지 못했어요.`)) })));
  /* 서버에서는 data/*.json을 바로 읽는다. 파일을 두 번 눌러 연 경우(file://)에는 브라우저가 JSON 읽기를 막으므로 같은 내용을 담은 data/offline.js를 쓴다. */
  async function load(name) {
    let data;
    if (location.protocol === 'file:') { await script('data/offline.js'); data = window.GEO_GAMES_OFFLINE[name]; }
    else { const r = await fetch(`data/${name}.json`, { cache: 'no-cache' }); if (!r.ok) throw Error(`data/${name}.json 파일을 열지 못했어요(${r.status}).`); data = await r.json(); }
    const problems = GeoSchema.check(name, data);
    if (problems.length) throw Object.assign(Error(`data/${name}.json의 형식을 확인해 주세요.`), { problems });
    return GeoSchema.read(name, data);
  }
  const start = (name, run) => load(name).then(run).catch(e => {
    show(el('div', { class: 'stack', role: 'alert' }, el('h1', null, '자료를 열지 못했어요'), el('p', null, e.message),
      e.problems && el('ul', { class: 'stack' }, e.problems.slice(0, 8).map(p => el('li', null, p))), el('p', { class: 'soft' }, '자료 파일을 고친 뒤 새로 고침하세요. 형식은 README.md에 있어요.')));
  });
  const sample = data => data.status === 'reviewed' ? null : el('p', { class: 'soft' }, '[교사 대조 필요] 교사 검토 전 초안이에요.');

  return { store, el, svg, shuffle, progress, virtual, show, reveal, start, sample };
})();
