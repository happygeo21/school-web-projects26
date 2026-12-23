/* 무음 모션 영상 공통 재생기.
 * 장면은 시간의 함수다: scene.setup(svg 도구) → draw(s). 같은 시각이면 항상 같은 그림이라 일시정지·점프가 정확하다.
 * s.at(i)  = i번째 단계의 진행률 0~1 (이전 단계는 1, 이후 단계는 0)
 * s.step   = 현재 단계, s.t = 흐름 표현용 시각(초). 동작 줄이기 설정에서는 at이 0/1로만 바뀌고 t는 0이다. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = p => { p = clamp(p); return p * p * (3 - 2 * p); };
  const lerp = (a, b, p) => a + (b - a) * p;
  const seg = (p, a, b) => ease((p - a) / (b - a));
  const set = (n, o) => { for (const k in o) n.setAttribute(k, o[k]); return n; };
  function el(parent, name, attrs, text) {
    const n = set(document.createElementNS(NS, name), attrs || {});
    if (text != null) n.textContent = text;
    parent.appendChild(n); return n;
  }
  const show = (n, o) => { n.setAttribute('opacity', clamp(o).toFixed(3)); n.setAttribute('visibility', o > 0.004 ? 'visible' : 'hidden'); };
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  function start(scene) {
    const list = GML.videos, idx = list.findIndex(v => v.id === scene.id), v = list[idx], next = list[(idx + 1) % list.length];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const starts = []; let total = 0;
    scene.steps.forEach(s => { starts.push(total); total += s.dur; });

    const app = h('main', 'safe'); app.id = 'app';
    const bar = h('div', 'bar'), home = h('a', 'home', '← 허브'); home.href = '../index.html';
    bar.append(home, h('span', 'badge', v.badge));
    const title = h('div', 'title'); title.append(h('span', 'code', `[${v.code}]`), h('h1', '', v.title));
    const stage = h('div', 'stage'), svg = el(stage, 'svg', { viewBox: '0 0 360 350', role: 'img', 'aria-label': scene.alt });
    const cap = h('p', 'caption'); cap.setAttribute('aria-live', 'polite');
    const track = h('div', 'track'), fill = h('i'); track.append(fill);
    const chips = h('div', 'chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', '단계 바로 가기');
    const chip = scene.steps.map((s, i) => { const b = h('button', '', `${i + 1} ${s.label}`); b.type = 'button'; b.dataset.step = i; b.onclick = () => jump(i); chips.append(b); return b; });
    const controls = h('div', 'controls');
    const btn = (id, text, fn) => { const b = h('button', '', text); b.type = 'button'; b.id = id; b.onclick = fn; controls.append(b); return b; };
    const playB = btn('play', '▶ 재생', () => playing ? pause() : play()); playB.classList.add('primary');
    btn('replay', '↺ 다시보기', replay);
    const capB = btn('captions', '자막 끄기', () => { const off = cap.classList.toggle('off'); capB.textContent = off ? '자막 켜기' : '자막 끄기'; capB.setAttribute('aria-pressed', !off); });
    capB.setAttribute('aria-pressed', 'true');
    const result = h('section', 'result'); result.hidden = true;
    app.append(bar, title, stage, result, cap, track, chips, controls);
    document.body.append(app);

    const draw = scene.setup({ svg, el: (p, n, a, t) => el(p, n, a, t), set, show, lerp, ease, seg, clamp });
    let time = 0, playing = false, base = 0, raf = 0, last = '';

    function render() {
      let step = starts.length - 1; while (step > 0 && time < starts[step]) step--;
      const p = clamp((time - starts[step]) / scene.steps[step].dur), quiet = reduced.matches;
      draw({ step, t: quiet ? 0 : time, at: i => i < step ? 1 : i > step ? 0 : quiet ? 1 : p });
      const caps = scene.steps[step].caps, text = caps[Math.min(caps.length - 1, Math.floor(p * caps.length))];
      if (text !== last) { cap.textContent = last = text; }
      chip.forEach((b, i) => i === step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
      fill.style.transform = `scaleX(${time / total})`;
      app.dataset.time = time.toFixed(3); app.dataset.step = step; app.dataset.state = !result.hidden ? 'ended' : playing ? 'playing' : 'paused';
      playB.textContent = playing ? '일시정지' : '▶ 재생';
    }
    function frame() {
      time = Math.min(total, (performance.now() - base) / 1000);
      if (time >= total) return end();
      render(); raf = requestAnimationFrame(frame);
    }
    function play() { if (time >= total) time = 0; closeResult(); cancelAnimationFrame(raf); playing = true; base = performance.now() - time * 1000; render(); raf = requestAnimationFrame(frame); }
    function pause() { if (playing) time = Math.min(total, (performance.now() - base) / 1000); playing = false; cancelAnimationFrame(raf); render(); }
    function replay() { time = 0; play(); }
    // 재생 중이면 그 단계부터 이어서 재생하고, 멈춘 상태면 그 단계의 첫 장면에서 멈춰 있다.
    function jump(i) { time = starts[i]; base = performance.now() - time * 1000; closeResult(); render(); }
    function end() { playing = false; cancelAnimationFrame(raf); openResult(); render(); }
    function closeResult() { result.hidden = true; stage.hidden = cap.hidden = false; result.replaceChildren(); }
    function openResult() {
      const head = h('h2', '', '한눈에 정리'); head.tabIndex = -1;
      const dl = h('dl', 'facts');
      dl.append(h('dt', '', '핵심 개념'), h('dd', '', v.concept), h('dt', '', '교과서 용어'), h('dd', '', `${v.term} — ${v.termText}`));
      const trap = h('div', 'trap'); trap.append(h('strong', '', '시험 단골 선지, O일까 X일까?'), h('p', '', `“${v.trap.statement}”`));
      const a = h('button', '', '정답 보기'); a.type = 'button'; a.id = 'answer'; a.style.marginTop = '8px';
      a.onclick = () => { const p = h('p', 'answer', `정답 ${v.trap.answer ? 'O' : 'X'} — ${v.trap.why}`); p.tabIndex = -1; a.replaceWith(p); p.focus({ preventScroll: true }); p.scrollIntoView({ block: 'nearest' }); };
      trap.append(a);
      const links = h('div', 'links'), again = h('button', '', '다시보기'); again.type = 'button'; again.onclick = replay;
      const n = h('a', 'btn primary', '다음 영상'), hub = h('a', 'btn', '허브로'); n.href = next.file; hub.href = '../index.html';
      links.append(again, n, hub);
      result.replaceChildren(head, dl, trap, h('p', 'closing', v.closing), links);
      stage.hidden = cap.hidden = true; result.hidden = false; // 마지막 자막이 정답을 미리 알려 주지 않게 함께 숨긴다
      head.focus({ preventScroll: true }); scrollTo(0, 0);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
    reduced.addEventListener?.('change', render);
    render();
  }
  window.MotionLab = { start };
})();
