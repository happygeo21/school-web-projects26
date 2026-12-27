/* 교실 리그 — A/B/C/D 팀 점수판(+1 · −1 · 근거 보너스 +1), 60초/30초/무제한 타이머,
   라운드 표시(시간이 끝나면 다음 라운드로 자동 전환), 접기/닫기, 발표 모드 단추.
   점수·라운드는 이 화면(탭)에서만 기억한다. 이름·개인 정보는 저장하지 않는다. */

const TEAM_IDS = ['A', 'B', 'C', 'D'];
const fmt = s => {
  s = Math.max(0, Math.round(s));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};
function el (tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function createLeague ({ bar, onChange = () => {}, onNext = () => {}, onRandom = () => {}, onPresent = () => {}, toast = () => {} }) {
  const teams = TEAM_IDS.map(id => ({ id, score: 0 }));
  const st = { open: false, collapsed: false, round: 1, limit: 60, remaining: 60, running: false, endAt: 0 };
  let tickT = 0;
  const refs = {};

  /* ---- 화면 만들기 ---- */
  const head = el('div', 'lgHead');
  const title = el('b', 'lgTitle', '🏆 교실 리그');
  const round = el('span', 'lgRound'); round.setAttribute('role', 'status');
  const rPrev = el('button', '', '◀'); rPrev.type = 'button'; rPrev.setAttribute('aria-label', '이전 라운드'); rPrev.title = '이전 라운드';
  const rNext = el('button', '', '▶'); rNext.type = 'button'; rNext.setAttribute('aria-label', '다음 라운드'); rNext.title = '다음 라운드';
  const limit = el('select', 'lgLimit'); limit.setAttribute('aria-label', '제한 시간 고르기');
  [[60, '60초'], [30, '30초'], [0, '무제한']].forEach(([v, t]) => limit.append(new Option(t, String(v))));
  const time = el('span', 'lgTime'); time.setAttribute('role', 'timer'); time.setAttribute('aria-live', 'off');
  const start = el('button', 'lgStart'); start.type = 'button';
  const reset = el('button', 'lgReset', '초기화'); reset.type = 'button'; reset.title = '타이머를 처음 값으로 되돌립니다';
  const nextBtn = el('button', '', '다음 문제'); nextBtn.type = 'button'; nextBtn.title = '이름 숨기기 문제를 내고 다음 곳으로 이동합니다';
  const randBtn = el('button', '', '🎲 무작위'); randBtn.type = 'button'; randBtn.title = '무작위로 다음 문제를 냅니다';
  const present = el('button', 'lgPresent', '⛶ 발표'); present.type = 'button'; present.setAttribute('aria-pressed', 'false'); present.title = '전체화면 발표 모드(불필요한 화면을 숨깁니다)';
  const foldBtn = el('button', '', '접기'); foldBtn.type = 'button';
  const closeBtn = el('button', '', '닫기'); closeBtn.type = 'button';
  const timerBox = el('span', 'lgTimer');
  timerBox.append(limit, time, start, reset);
  head.append(title, round, rPrev, rNext, timerBox, nextBtn, randBtn, present, foldBtn, closeBtn);

  const teamsBox = el('div', 'lgTeams');
  for (const t of teams) {
    const card = el('div', 'lgTeam'); card.dataset.team = t.id;
    const name = el('b', '', t.id + '팀');
    const score = el('span', 'lgScore', '0'); score.setAttribute('aria-label', t.id + '팀 점수');
    const add = el('button', 'lgAdd', '+1'); add.type = 'button'; add.dataset.d = '1'; add.setAttribute('aria-label', t.id + '팀 정답 +1점');
    const sub = el('button', 'lgSub', '−1'); sub.type = 'button'; sub.dataset.d = '-1'; sub.setAttribute('aria-label', t.id + '팀 오답 −1점');
    const bonus = el('button', 'lgBonus', '근거+1'); bonus.type = 'button'; bonus.dataset.d = 'bonus'; bonus.title = '근거를 설명하면 +1점'; bonus.setAttribute('aria-label', t.id + '팀 근거 보너스 +1점');
    card.append(name, score, add, sub, bonus);
    teamsBox.append(card);
    t.ref = score;
  }

  const mini = el('div', 'lgMini');
  const miniText = el('span', 'lgMiniText');
  const expand = el('button', '', '펼치기'); expand.type = 'button';
  const miniClose = el('button', '', '닫기'); miniClose.type = 'button';
  mini.append(miniText, expand, miniClose);

  bar.replaceChildren(head, teamsBox, mini);

  /* ---- 동작 ---- */
  function stopTimer () { if (tickT) { clearInterval(tickT); tickT = 0; } st.running = false; }
  function renderTime () {
    time.textContent = st.limit === 0 ? '무제한' : fmt(st.limit === 0 ? 0 : st.remaining);
    time.classList.toggle('low', st.limit > 0 && st.remaining <= 10 && st.running);
  }
  function render () {
    bar.hidden = !st.open;
    bar.classList.toggle('collapsed', st.collapsed);
    round.textContent = '라운드 ' + st.round;
    limit.value = String(st.limit);
    start.textContent = st.running ? '⏸ 일시정지' : '▶ 시작';
    start.disabled = st.limit === 0;
    reset.disabled = st.limit === 0;
    start.setAttribute('aria-pressed', String(st.running));
    for (const t of teams) t.ref.textContent = String(t.score);
    renderTime();
    miniText.textContent = `🏆 교실 리그 · 라운드 ${st.round} · A ${teams[0].score} · B ${teams[1].score} · C ${teams[2].score} · D ${teams[3].score} · ⏱ ${st.limit === 0 ? '무제한' : fmt(st.remaining)}`;
    foldBtn.textContent = st.collapsed ? '펼치기' : '접기';
  }
  function tick () {
    const rem = Math.max(0, Math.ceil((st.endAt - Date.now()) / 1000));
    if (rem !== st.remaining) { st.remaining = rem; renderTime(); }
    if (rem <= 0) finishRound();
  }
  function finishRound () {
    stopTimer();
    st.round += 1;
    st.remaining = st.limit;
    toast(`⏰ 시간 종료! 라운드 ${st.round}로 넘어갔어요.`);
    render();
  }
  function startTimer () {
    if (st.limit === 0 || st.running) return;
    if (st.remaining <= 0) st.remaining = st.limit;
    st.endAt = Date.now() + st.remaining * 1000;
    st.running = true;
    tickT = setInterval(tick, 200);
    render();
  }
  function pauseTimer () {
    if (!st.running) return;
    st.remaining = Math.max(0, Math.ceil((st.endAt - Date.now()) / 1000));
    stopTimer();
    render();
  }
  function toggleTimer () { if (st.running) pauseTimer(); else startTimer(); }
  function resetTimer () { stopTimer(); st.remaining = st.limit; render(); }
  function setLimit (v) { stopTimer(); st.limit = Number(v) || 0; st.remaining = st.limit; render(); onChange(); }
  function changeRound (d) { st.round = Math.max(1, st.round + d); render(); }
  function hitTeam (teamId, kind) {
    const t = teams.find(x => x.id === teamId); if (!t) return;
    t.score += kind === '-1' ? -1 : 1;   // +1(정답) · 근거 보너스 +1 · −1(오답)
    render();
  }
  function show () { st.open = true; render(); onChange(); }
  function hide () { st.open = false; stopTimer(); render(); onChange(); }
  function toggle () { if (st.open) hide(); else show(); }
  function collapse (on = !st.collapsed) { st.collapsed = on; render(); onChange(); }

  limit.addEventListener('change', () => setLimit(limit.value));
  start.addEventListener('click', toggleTimer);
  reset.addEventListener('click', resetTimer);
  rPrev.addEventListener('click', () => changeRound(-1));
  rNext.addEventListener('click', () => changeRound(1));
  nextBtn.addEventListener('click', () => onNext());
  randBtn.addEventListener('click', () => onRandom());
  present.addEventListener('click', () => onPresent());
  foldBtn.addEventListener('click', () => collapse(!st.collapsed));
  closeBtn.addEventListener('click', hide);
  miniClose.addEventListener('click', hide);
  expand.addEventListener('click', () => collapse(false));
  teamsBox.addEventListener('click', e => {
    const b = e.target.closest('button[data-d]'); if (!b) return;
    const card = b.closest('.lgTeam'); if (card) hitTeam(card.dataset.team, b.dataset.d);
  });

  render();

  return {
    show, hide, toggle, isOpen: () => st.open, collapse,
    setPresenting (on) { present.setAttribute('aria-pressed', String(!!on)); present.textContent = on ? '⛶ 발표 끝내기' : '⛶ 발표'; },
    state: () => ({ open: st.open, collapsed: st.collapsed, round: st.round, limit: st.limit, remaining: st.remaining, running: st.running,
      scores: Object.fromEntries(teams.map(t => [t.id, t.score])) }),
    add (teamId, n) { const t = teams.find(x => x.id === teamId); if (t) { t.score += n; render(); } }
  };
}
