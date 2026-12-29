/* 앱 한 개의 화면 틀: ① 예상 → ② 실험 → ③ 이름 붙이기 → ④ 확인.
   실험의 규칙과 그림은 각 교과 폴더의 labs/<코드>.js 가 정한다. */
(function () {
  const WG = window.WG, STEPS = ['예상', '실험', '이름', '확인'];
  let lab, info, st, box, bar, last = '';
  const fresh = () => ({ step: 1, reach: 1, pick: null, lab: structuredClone(lab.lab.state), won: lab.lab.goals.map(() => false), names: {}, item: null, hint: false, done: false });
  const same = (a, b) => typeof a === typeof b && Array.isArray(a) === Array.isArray(b);
  function restore(v) {
    const f = fresh();
    if (!v || typeof v !== 'object' || !(v.pick === null || lab.hook.choices[v.pick])) return f;
    const whole = (n, max) => Number.isInteger(n) && n >= 1 && n <= max;
    if (!whole(v.reach, 4) || !whole(v.step, v.reach) || (v.reach > 1 && v.pick === null)) return f;
    for (const k in f.lab) if (v.lab && same(f.lab[k], v.lab[k])) f.lab[k] = v.lab[k];
    f.won = f.won.map((_, i) => !!(v.won && v.won[i]));
    if (v.reach > 2 && !f.won.every(Boolean)) return fresh();
    lab.name.match.forEach((m, i) => { if (v.names && lab.name.terms[v.names[i]]) f.names[i] = v.names[i]; });
    if (lab.check.choices[v.item]) f.item = v.item;
    return Object.assign(f, { step: v.step, reach: v.reach, pick: v.pick, hint: !!v.hint, done: !!v.done });
  }
  const btn = (act, t, cls = '', more = '') => `<button type="button" class="${cls}" data-do="${act}" ${more}>${t}</button>`;
  const say = (ok, t, b) => `<div class="say ${ok ? 'yes' : 'no'}" role="status"><b>${t}</b><p>${b}</p></div>`;
  const choice = (act, i, t, on, state) => btn(`${act}:${i}`, `<i>${'가나다라마'[i]}</i><span>${t}</span>`, 'choice ' + (state || ''), `aria-pressed="${on}"`);
  const talk = (text, mood, small) => `<header class="hero ${small ? 'small' : ''}"><div class="who">${WG.mon(info.mon, mood)}<b>${WG.MON[info.mon].name}</b></div><p class="talk">${text}</p></header>`;
  const named = i => st.names[i] === lab.name.match[i].a;

  const V = {
    1() {
      const h = lab.hook, p = st.pick, c = p === null ? null : h.choices[p];
      return talk(h.say, c ? (c.ok ? 'happy' : 'wow') : 'hmm') + `<h1>${info.title}</h1>${h.fact || ''}<h2>${h.ask}</h2><div class="choices">${h.choices.map((x, i) => choice('pick', i, x.t, p === i, p === null ? '' : x.ok ? 'right' : p === i ? 'miss' : 'dim')).join('')}</div>${c ? say(c.ok, h.open ? h.open : c.ok ? '예상이 맞았어요' : '예상과 달랐죠?', h.after) : ''}`;
    },
    2() {
      const L = lab.lab, x = st.lab, all = st.won.every(Boolean), now = L.goals.map(g => !!g.ok(x));
      const text = all && L.win ? (typeof L.win === 'function' ? L.win(x) : L.win) : typeof L.say === 'function' ? L.say(x, now) : L.say;
      return talk(text, all ? 'happy' : (L.mood && L.mood(x)) || 'idle', true) + `<h2>${L.title}</h2><ul class="goals">${L.goals.map((g, i) => `<li class="${st.won[i] ? 'won' : ''}"><i>${st.won[i] ? '✓' : i + 1}</i><span>${g.t}</span></li>`).join('')}</ul>
        <div class="play"><div class="see">${L.scene(x)}${L.read ? L.read(x) : ''}</div><div class="hands">${L.controls.filter(c => !c.when || c.when(x)).map(c => ctl(c, x)).join('')}${L.note ? `<p class="note">${L.note(x)}</p>` : ''}
        ${st.hint ? `<p class="hint"><b>힌트</b> ${L.hint}</p>` : all ? '' : btn('hint', '힌트 보기', 'text')}</div></div>`;
    },
    3() {
      const n = lab.name;
      return talk(n.say, n.match.every((_, i) => named(i)) ? 'happy' : 'idle', true) + `<h2>방금 한 일에 이름을 붙이면</h2><dl class="terms">${n.terms.map(t => `<div><dt>${t.t}</dt><dd>${t.d}</dd></div>`).join('')}</dl>
        ${n.match.map((m, i) => `<div class="match"><p>${m.q}</p><div class="row">${n.terms.map((t, k) => btn(`name:${i}:${k}`, t.t, 'chip ' + (st.names[i] === k ? (k === m.a ? 'right' : 'miss') : ''), `aria-pressed="${st.names[i] === k}"`)).join('')}</div>${st.names[i] == null ? '' : named(i) ? say(true, '맞아요', m.why) : say(false, '다시 볼까요?', '위의 뜻을 한 번 더 읽고 골라 보세요.')}</div>`).join('')}`;
    },
    4() {
      const c = lab.check, i = st.item, x = i === null ? null : c.choices[i];
      return talk(c.say, x ? (x.ok ? 'happy' : 'hmm') : 'idle', true) + `<h2>${c.ask}</h2>${c.data || ''}<div class="choices">${c.choices.map((q, k) => choice('item', k, q.t, i === k, i === k ? (q.ok ? 'right' : 'miss') : '')).join('')}</div>${x ? say(x.ok, x.ok ? '맞아요' : '다시 볼까요?', x.why) : ''}
        ${st.done ? `<section class="card" data-key="card"><p class="new">도감에 등록했어요</p>${WG.mon(info.mon, 'happy')}<h3>${WG.MON[info.mon].name}</h3><p>${WG.MON[info.mon].about}</p><p class="keep">${lab.keep}</p></section>
        <section class="next-class"><h3>이제 수업에서</h3><p>${lab.next}</p></section>` : ''}`;
    }
  };
  function ctl(c, x) {
    const v = x[c.k];
    if (c.type === 'range') return `<label class="range" data-key="${c.k}"><span>${c.label}<output>${c.show ? c.show(v, x) : v + (c.unit || '')}</output></span><input type="range" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${v}" aria-valuetext="${WG.attr(c.show ? c.show(v, x) : v + (c.unit || ''))}"></label>`;
    if (c.type === 'step') return `<div class="stepper" data-key="${c.k}"><span>${c.label}</span>${btn(`add:${c.k}:-1`, '−', '', `aria-label="${WG.attr(c.label)} 줄이기" ${v <= c.min ? 'disabled' : ''}`)}<output>${c.show ? c.show(v, x) : v}</output>${btn(`add:${c.k}:1`, '+', '', `aria-label="${WG.attr(c.label)} 늘리기" ${v >= c.max || (c.full && c.full(x)) ? 'disabled' : ''}`)}</div>`;
    if (c.type === 'act') return `<div class="act" data-key="${c.k}">${btn('act:' + c.k, typeof c.label === 'function' ? c.label(x) : c.label, 'strong', c.off && c.off(x) ? 'disabled' : '')}</div>`;
    const many = c.type === 'many', full = many && c.max && v.length >= c.max;
    return `<fieldset data-key="${c.k}"><legend>${c.label}${many && c.max ? `<small>${v.length}/${c.max}</small>` : ''}</legend><div class="row ${c.wide ? 'wide' : ''}">${c.options.map(([id, t]) => { const on = many ? v.includes(id) : v === id; return btn(`${c.type}:${c.k}:${id}`, t, 'chip', `aria-pressed="${on}" ${!on && full ? 'disabled' : ''}`); }).join('')}</div></fieldset>`;
  }

  const ready = () => ({ 1: st.pick !== null, 2: st.won.every(Boolean), 3: lab.name.match.every((_, i) => named(i)), 4: st.done })[st.step];
  function foot() {
    if (st.step === 4) return st.done ? `<div class="two"><a class="button" href="index.html">도감 보기</a>${btn('again', '처음부터 다시', 'ghost')}</div>` : '<p>맞는 답을 찾으면 도감에 등록돼요</p>';
    if (!ready()) return `<p>${['', '예상을 하나 골라 보세요', `목표 ${st.won.filter(Boolean).length}/${st.won.length} — 모두 이루면 다음으로`, '알맞은 이름을 모두 골라 보세요'][st.step]}</p>`;
    return btn('next', ['', lab.hook.go || '왜 그런지 실험하기', '방금 한 일에 이름 붙이기', '새로운 상황에서 확인하기'][st.step], 'go', 'id="next"');
  }
  function draw(move) {
    if (st.step === 2) lab.lab.goals.forEach((g, i) => { if (!st.won[i] && (!g.after || st.won[i - 1]) && g.ok(st.lab)) st.won[i] = true; });
    if (st.step === 4 && !st.done && st.item !== null && lab.check.choices[st.item].ok) { st.done = true; WG.store.meet(info.code); }
    WG.store.save(info.code, st);
    WG.paint(box, V[st.step]()); box.dataset.stage = st.step; WG.paint(bar, foot()); bar.classList.toggle('open', ready());
    document.querySelectorAll('.steps button').forEach((b, i) => { b.disabled = i + 1 > st.reach; b.toggleAttribute('aria-current', i + 1 === st.step); });
    if (move) { scrollTo(0, 0); const h = box.querySelector('h1,h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
    const key = [st.step, st.pick, st.item, st.won.every(Boolean), JSON.stringify(st.names)].join();
    if (!move && key !== last) { const e = box.querySelector(st.step === 4 && st.done ? '.card' : '.choices ~ .say'); if (e) e.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    last = key;
  }
  const DO = {
    pick: i => { if (st.pick === null) st.pick = +i; }, item: i => { if (!st.done) st.item = +i; }, hint: () => { st.hint = true; },
    name: (i, k) => { if (!named(i)) st.names[i] = +k; },
    one: (k, v) => { st.lab[k] = v; }, many: (k, v) => { const a = st.lab[k]; st.lab[k] = a.includes(v) ? a.filter(o => o !== v) : [...a, v]; },
    add: (k, d) => { st.lab[k] += +d; }, act: (k, v) => lab.lab.act[k](st.lab, v), next: () => { st.step++; st.reach = Math.max(st.reach, st.step); return true; },
    step: n => { st.step = +n; return true; }, again: () => { WG.store.clear(info.code); st = fresh(); return true; }
  };
  function run(e) {
    const b = e.target.closest('[data-do]'); if (!b || b.disabled || (st.step === 1 && st.pick !== null && b.classList.contains('choice'))) return;
    const [f, ...v] = b.dataset.do.split(':'); draw(DO[f](...v) === true);
  }

  /* 인쇄: 기기가 없는 반을 위한 활동지 한 장 */
  function sheet() {
    document.getElementById('sheet')?.remove();
    const o = document.createElement('section'); o.id = 'sheet';
    const pick = list => `<ol>${list.map(c => `<li>${c.t}</li>`).join('')}</ol>`;
    o.innerHTML = `<p class="top">${WG.SUBJECT.name} ${info.code} · 수업 열기</p><div class="head">${WG.mon(info.mon, 'idle')}<div><h1>${info.title}</h1><p>${lab.hook.say}</p></div></div>
      <h2>1. 예상하기</h2>${lab.hook.fact || ''}<p>${lab.hook.ask}</p>${pick(lab.hook.choices)}<h2>2. 바꿔 보기</h2><p>${lab.lab.title} 어떻게 하면 될지 쓰거나 그려 보세요.</p><ul>${lab.lab.goals.map(g => `<li>${g.t}</li>`).join('')}</ul><div class="do"><div class="pic">${lab.lab.scene(structuredClone(lab.lab.state))}</div><div class="lines"></div></div>
      <h2>3. 이름 붙이기</h2>${lab.name.terms.map(t => `<p><b>${t.t}</b> ${t.d}</p>`).join('')}<h2>4. 확인하기</h2><p>${lab.check.ask}</p>${lab.check.data || ''}${pick(lab.check.choices)}<h2>이제 수업에서</h2><p>${lab.next}</p>`;
    o.querySelectorAll('button').forEach(b => b.remove());
    document.body.append(o); document.body.classList.add('printing');
  }
  addEventListener('beforeprint', () => { if (lab) sheet(); });
  addEventListener('afterprint', () => { document.getElementById('sheet')?.remove(); document.body.classList.remove('printing'); });

  WG.lab = def => { WG.def = lab = def; };
  WG.boot = root => {
    WG.start();
    const id = new URLSearchParams(location.search).get('id'); info = WG.APPS.find(a => a.code === id);
    const lost = t => { root.innerHTML = `<main class="lost"><p>${t}</p><a class="button" href="index.html">도감으로 가기</a></main>`; };
    if (!info) return lost('여기에는 아무도 살지 않아요.');
    const tag = document.createElement('script'); tag.src = `labs/${id}.js?v=${WG.APP_VERSION}`;
    tag.onerror = () => lost('불러오지 못했어요. 잠시 뒤 다시 열어 주세요.');
    tag.onload = () => {
      document.title = info.title + ' · ' + WG.SUBJECT.name; document.body.dataset.tone = info.unit;
      root.innerHTML = `<nav class="top-bar"><a href="index.html" aria-label="도감으로 돌아가기">← 도감</a><div class="steps" role="group" aria-label="진행">${STEPS.map((t, i) => `<button type="button" data-step="${i + 1}">${t}</button>`).join('')}</div></nav><main id="stage"></main><footer class="end"><p>${lab.source || '이 활동의 장소와 숫자는 수업용으로 만든 가상 자료예요.'}</p></footer><div class="dock" id="dock"></div>`;
      box = root.querySelector('#stage'); bar = root.querySelector('#dock');
      root.querySelector('.end').append(WG.resetButton(() => { st = fresh(); draw(true); }));
      root.querySelector('.steps').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { DO.step(b.dataset.step); draw(true); } });
      st = restore(WG.store.load(id));
      root.addEventListener('click', run);
      root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.hot')) { e.preventDefault(); run(e); } });
      root.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { st.lab[k] = Number(e.target.value); draw(); } });
      draw(); if (!root.contains(document.activeElement)) scrollTo(0, 0);
    };
    document.head.append(tag);
  };
  /* 공용 모듈을 늦게 불러온 실험 화면이 다시 그릴 때 쓴다 */
  WG.repaint = () => { if (box) draw(); };
})();
