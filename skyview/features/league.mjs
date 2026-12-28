/* 교실 리그 — 3단계 진행 바(1. 준비 → 2. 문제 → 3. 채점).
   1. 준비: 모둠 수(2~6팀) · 모둠 이름 편집 · 제한 시간(30초/60초/무제한) · 점수 0으로 초기화 · 문제 시작
   2. 문제: 큰 타이머(시작/일시정지/되돌리기) · 라운드 −/+ · 다음 도시 문제(이름 숨기기 자동) · 무작위 문제 · 정답 공개 & 채점
   3. 채점: 정답 도시 · 모둠별 +1 / −1 / 근거 보너스 +1 · 다음 라운드
   발표 모드·접기·닫기는 ⚙ 설정 안에 모은다.
   점수·라운드는 이 화면(탭)에서만 기억한다. 이름·개인 정보는 저장하지 않는다. */

const MIN_TEAMS = 2;
const MAX_TEAMS = 6;
const DEFAULT_NAMES = ['A팀', 'B팀', 'C팀', 'D팀', 'E팀', 'F팀'];
const STEP_LABELS = ['', '준비', '문제', '채점'];
const SVG_NS = 'http://www.w3.org/2000/svg';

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
/* 옛 ⛶(U+26F6) 글자가 글꼴에 없어 깨지던 자리 — 인라인 SVG 발표 화면 아이콘 */
function iconScreen () {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '17');
  svg.setAttribute('height', '17');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'lgIco');
  const frame = document.createElementNS(SVG_NS, 'path');
  frame.setAttribute('d', 'M3 4.5h18v10.5H3z');
  frame.setAttribute('fill', 'none');
  frame.setAttribute('stroke', 'currentColor');
  frame.setAttribute('stroke-width', '2');
  frame.setAttribute('stroke-linejoin', 'round');
  const stand = document.createElementNS(SVG_NS, 'path');
  stand.setAttribute('d', 'M12 15v4.5M8 19.5h8');
  stand.setAttribute('fill', 'none');
  stand.setAttribute('stroke', 'currentColor');
  stand.setAttribute('stroke-width', '2');
  stand.setAttribute('stroke-linecap', 'round');
  svg.append(frame, stand);
  return svg;
}

export function createLeague ({ bar, onChange = () => {}, onNext = () => {}, onRandom = () => {}, onReveal = () => {}, getAnswer = () => null, onPresent = () => {}, toast = () => {} }) {
  const teams = DEFAULT_NAMES.map((name, i) => ({ id: String.fromCharCode(65 + i), name, score: 0 }));
  const st = { open: false, collapsed: false, presenting: false, step: 1, round: 1, limit: 60, remaining: 60, running: false, endAt: 0, count: 4 };
  let tickT = 0;
  const active = () => teams.slice(0, st.count);
  const label = t => (t.name || '').trim() || DEFAULT_NAMES[teams.indexOf(t)];

  /* ---- 머리: 단계 진행 바 + 설정 ---- */
  const head = el('div', 'lgHead');
  const title = el('b', 'lgTitle', '🏆 교실 리그');
  const steps = el('div', 'lgSteps');
  steps.setAttribute('role', 'tablist');
  steps.setAttribute('aria-label', '교실 리그 단계');
  const stepButtons = [];
  for (let n = 1; n <= 3; n++) {
    if (n > 1) { const a = el('span', 'lgArrow', '→'); a.setAttribute('aria-hidden', 'true'); steps.append(a); }
    const b = el('button', 'lgStep');
    b.type = 'button'; b.dataset.step = String(n);
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'lgPane' + n);
    b.setAttribute('aria-label', `${n}단계 ${STEP_LABELS[n]}`);
    b.append(el('span', 'lgStepNum', n + '.'), el('span', 'lgStepLab', STEP_LABELS[n]));
    b.addEventListener('click', () => { setSettingsOpen(false); goStep(n); });
    steps.append(b); stepButtons.push(b);
  }
  const gear = el('button', 'lgGear');
  gear.type = 'button'; gear.setAttribute('aria-haspopup', 'true'); gear.setAttribute('aria-expanded', 'false'); gear.setAttribute('aria-controls', 'lgSettings');
  gear.setAttribute('aria-label', '리그 설정 (발표 모드·접기·닫기)');
  gear.append(el('span', '', '⚙'), el('span', 'lgGearTxt', '설정'));
  const presentExit = el('button', 'lgPresentExit');
  presentExit.type = 'button'; presentExit.hidden = true;
  presentExit.append(iconScreen(), el('span', '', '발표 끝내기'));
  presentExit.setAttribute('aria-label', '발표 모드 끝내기');
  head.append(title, steps, gear, presentExit);

  const settings = el('div', 'lgSettings');
  settings.id = 'lgSettings'; settings.hidden = true;
  const presentBtn = el('button', 'lgSetBtn lgPresentBtn');
  presentBtn.type = 'button'; presentBtn.title = '전체 화면 발표 모드 — 불필요한 화면을 숨깁니다';
  presentBtn.append(iconScreen(), el('span', '', '발표 모드 시작'));
  const foldBtn = el('button', 'lgSetBtn', '접기'); foldBtn.type = 'button'; foldBtn.title = '점수 요약만 남기고 접습니다';
  const closeBtn = el('button', 'lgSetBtn', '닫기'); closeBtn.type = 'button'; closeBtn.title = '교실 리그를 닫습니다';
  settings.append(presentBtn, foldBtn, closeBtn);

  /* ---- 1. 준비 ---- */
  function makePane (n) {
    const s = el('section', 'lgPane');
    s.id = 'lgPane' + n; s.dataset.step = String(n);
    s.setAttribute('role', 'tabpanel'); s.setAttribute('aria-label', `${n}단계 ${STEP_LABELS[n]}`);
    s.hidden = true;
    return s;
  }
  const pane1 = makePane(1);
  const p1scroll = el('div', 'lgPaneScroll');
  const p1foot = el('div', 'lgPaneFoot');

  const countGroup = el('div', 'lgGroup');
  countGroup.append(el('span', 'lgLab', '모둠 수'));
  const countSeg = el('div', 'lgSeg'); countSeg.setAttribute('role', 'group'); countSeg.setAttribute('aria-label', '모둠 수 고르기');
  const countBtns = [];
  for (let n = MIN_TEAMS; n <= MAX_TEAMS; n++) {
    const b = el('button', 'lgSegBtn', n + '팀'); b.type = 'button'; b.dataset.count = String(n);
    b.setAttribute('aria-pressed', String(n === st.count));
    b.addEventListener('click', () => setCount(n));
    countSeg.append(b); countBtns.push(b);
  }
  countGroup.append(countSeg);

  const nameGroup = el('div', 'lgGroup lgGroupNames');
  nameGroup.append(el('span', 'lgLab', '모둠 이름'));
  const nameGrid = el('div', 'lgNameGrid'); nameGrid.setAttribute('role', 'group'); nameGrid.setAttribute('aria-label', '모둠 이름 편집');
  nameGroup.append(nameGrid);

  const limitGroup = el('div', 'lgGroup');
  limitGroup.append(el('span', 'lgLab', '제한 시간'));
  const limitSeg = el('div', 'lgSeg'); limitSeg.setAttribute('role', 'group'); limitSeg.setAttribute('aria-label', '제한 시간 고르기');
  const limitBtns = [];
  for (const [v, t] of [[30, '30초'], [60, '60초'], [0, '무제한']]) {
    const b = el('button', 'lgSegBtn', t); b.type = 'button'; b.dataset.limit = String(v);
    b.setAttribute('aria-pressed', String(v === st.limit));
    b.addEventListener('click', () => setLimit(v));
    limitSeg.append(b); limitBtns.push(b);
  }
  limitGroup.append(limitSeg);

  p1scroll.append(countGroup, nameGroup, limitGroup);

  const resetScores = el('button', 'lgBtn lgResetScores', '점수 0으로 초기화');
  resetScores.type = 'button'; resetScores.title = '모든 모둠의 점수를 0으로 돌립니다';
  const startQuiz = el('button', 'lgPrimary lgStartQuiz', '문제 시작 ▶');
  startQuiz.type = 'button'; startQuiz.title = '2. 문제 단계로 가서 첫 도시 문제를 냅니다 (이름 숨기기 자동)';
  p1foot.append(resetScores, startQuiz);
  pane1.append(p1scroll, p1foot);

  /* ---- 2. 문제 ---- */
  const pane2 = makePane(2);
  const p2scroll = el('div', 'lgPaneScroll');
  const p2foot = el('div', 'lgPaneFoot');

  const timerRow = el('div', 'lgTimerRow');
  const time = el('span', 'lgTime'); time.setAttribute('role', 'timer'); time.setAttribute('aria-live', 'off');
  const startStop = el('button', 'lgTimerBtn'); startStop.type = 'button';
  const resetTimer = el('button', 'lgBtn lgResetTimer', '타이머 되돌리기'); resetTimer.type = 'button'; resetTimer.title = '타이머를 제한 시간으로 되돌리고 멈춥니다';
  timerRow.append(time, startStop, resetTimer);

  const quizRow = el('div', 'lgQuizRow');
  const roundCtl = el('div', 'lgRoundCtl');
  const rMinus = el('button', 'lgBtn lgRoundBtn', '라운드 −'); rMinus.type = 'button'; rMinus.setAttribute('aria-label', '이전 라운드 (라운드 −)');
  const round = el('b', 'lgRound'); round.setAttribute('role', 'status');
  const rPlus = el('button', 'lgBtn lgRoundBtn', '라운드 +'); rPlus.type = 'button'; rPlus.setAttribute('aria-label', '다음 라운드 (라운드 +)');
  roundCtl.append(rMinus, round, rPlus);
  const nextBtn = el('button', 'lgBtn lgNextQ', '다음 도시 문제'); nextBtn.type = 'button'; nextBtn.title = '이름 숨기기를 켜고 다음 도시 문제를 냅니다';
  const randBtn = el('button', 'lgBtn lgRandQ', '🎲 무작위 문제'); randBtn.type = 'button'; randBtn.title = '무작위로 도시 문제를 냅니다 (이름 숨기기 자동)';
  quizRow.append(roundCtl, nextBtn, randBtn);
  const hint2 = el('p', 'lgHint', '도시 문제를 내면 이름 숨기기가 자동으로 켜져요.');
  p2scroll.append(timerRow, quizRow, hint2);

  const revealBtn = el('button', 'lgPrimary lgReveal', '정답 공개 & 채점 ▶');
  revealBtn.type = 'button'; revealBtn.title = '도시 이름을 보여 주고 3. 채점 단계로 넘어갑니다';
  p2foot.append(revealBtn);
  pane2.append(p2scroll, p2foot);

  /* ---- 3. 채점 ---- */
  const pane3 = makePane(3);
  const p3scroll = el('div', 'lgPaneScroll');
  const p3foot = el('div', 'lgPaneFoot');
  const answerBox = el('div', 'lgAnswer'); answerBox.setAttribute('role', 'status');
  const teamsBox = el('div', 'lgTeams');
  p3scroll.append(answerBox, teamsBox);
  const nextRound = el('button', 'lgPrimary lgNextRound', '다음 라운드 ▶');
  nextRound.type = 'button'; nextRound.title = '라운드를 하나 올리고 다음 도시 문제를 냅니다';
  p3foot.append(nextRound);
  pane3.append(p3scroll, p3foot);

  /* ---- 접은 미니 바 ---- */
  const mini = el('div', 'lgMini');
  const miniText = el('span', 'lgMiniText');
  const expandBtn = el('button', '', '펼치기'); expandBtn.type = 'button';
  const miniClose = el('button', '', '닫기'); miniClose.type = 'button';
  mini.append(miniText, expandBtn, miniClose);

  bar.replaceChildren(head, settings, pane1, pane2, pane3, mini);

  /* ---- 그리기 ---- */
  function buildNames () {
    nameGrid.style.setProperty('--lg-n', String(st.count));
    nameGrid.replaceChildren(...active().map((t, i) => {
      const inp = el('input', 'lgNameIn');
      inp.type = 'text'; inp.maxLength = 12; inp.value = t.name;
      inp.placeholder = DEFAULT_NAMES[teams.indexOf(t)];
      inp.autocomplete = 'off'; inp.spellcheck = false;
      inp.setAttribute('aria-label', `${i + 1}번 모둠 이름`);
      inp.title = '모둠 이름 (최대 12자, 이 화면에서만 기억)';
      inp.addEventListener('input', () => { t.name = inp.value; syncTeamLabels(); renderMini(); });
      nameGrid.append(inp);
      return inp;
    }));
  }
  function buildTeams () {
    teamsBox.style.setProperty('--lg-n', String(st.count));
    const cards = active().map(t => {
      const card = el('div', 'lgTeam'); card.dataset.team = t.id;
      const top = el('div', 'lgTeamTop');
      const name = el('b', 'lgTeamName', label(t));
      const score = el('span', 'lgScore', String(t.score)); score.setAttribute('aria-label', label(t) + ' 점수');
      top.append(name, score);
      const btns = el('div', 'lgTeamBtns');
      const add = el('button', 'lgAdd', '+1'); add.type = 'button'; add.dataset.d = '1';
      add.setAttribute('aria-label', label(t) + ' 정답 +1점');
      const sub = el('button', 'lgSub', '−1'); sub.type = 'button'; sub.dataset.d = '-1';
      sub.setAttribute('aria-label', label(t) + ' 오답 −1점');
      btns.append(add, sub);
      const bonus = el('button', 'lgBonus', '근거 보너스 +1'); bonus.type = 'button'; bonus.dataset.d = 'bonus';
      bonus.title = '근거를 설명하면 +1점'; bonus.setAttribute('aria-label', label(t) + ' 근거 보너스 +1점');
      card.append(top, btns, bonus);
      card.addEventListener('click', e => {
        const b = e.target.closest('button[data-d]'); if (b) hitTeam(t.id, b.dataset.d);
      });
      t._ui = { card, name, score, add, sub, bonus };
      return card;
    });
    teamsBox.replaceChildren(...cards);
    syncTeamLabels();
  }
  function syncTeamLabels () {
    for (const t of active()) {
      const u = t._ui; if (!u) continue;
      const n = label(t);
      u.name.textContent = n;
      u.score.setAttribute('aria-label', n + ' 점수');
      u.add.setAttribute('aria-label', n + ' 정답 +1점');
      u.sub.setAttribute('aria-label', n + ' 오답 −1점');
      u.bonus.setAttribute('aria-label', n + ' 근거 보너스 +1점');
    }
  }
  function renderMini () {
    miniText.textContent = `🏆 라운드 ${st.round} · ` + active().map(t => `${label(t)} ${t.score}`).join(' · ')
      + ` · ⏱ ${st.limit === 0 ? '무제한' : fmt(st.remaining)}`;
  }
  function renderAnswer () {
    const a = getAnswer ? getAnswer() : null;
    answerBox.replaceChildren();
    answerBox.classList.toggle('none', !a);
    if (!a) { answerBox.append(el('span', '', '아직 문제가 없어요 — 2. 문제에서 도시 문제를 내 주세요.')); return; }
    answerBox.append(el('span', 'lgAnsLab', '정답 · '), el('b', 'lgAnsName', a.name), el('span', 'lgAnsSub', a.country || ''));
  }
  function renderTime () {
    time.textContent = st.limit === 0 ? '무제한' : fmt(st.remaining);
    time.classList.toggle('low', st.limit > 0 && st.remaining <= 10 && st.running);
    time.classList.toggle('unlimited', st.limit === 0);
  }
  function render () {
    bar.hidden = !st.open;
    bar.classList.toggle('collapsed', st.collapsed);
    bar.dataset.step = String(st.step);
    bar.classList.toggle('presenting-lg', st.presenting);
    for (const b of stepButtons) {
      const on = Number(b.dataset.step) === st.step;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    for (const p of [pane1, pane2, pane3]) p.hidden = Number(p.dataset.step) !== st.step;
    gear.hidden = st.presenting;
    presentExit.hidden = !st.presenting;
    for (const b of countBtns) b.setAttribute('aria-pressed', String(Number(b.dataset.count) === st.count));
    for (const b of limitBtns) b.setAttribute('aria-pressed', String(Number(b.dataset.limit) === st.limit));
    round.textContent = '라운드 ' + st.round;
    startStop.textContent = st.running ? '⏸ 일시정지' : '▶ 시작';
    startStop.disabled = st.limit === 0;
    resetTimer.disabled = st.limit === 0;
    startStop.setAttribute('aria-pressed', String(st.running));
    for (const t of active()) if (t._ui) t._ui.score.textContent = String(t.score);
    renderTime();
    renderMini();
    if (st.step === 3) renderAnswer();
  }

  /* ---- 동작 ---- */
  function setSettingsOpen (on) {
    settings.hidden = !on;
    gear.setAttribute('aria-expanded', String(!!on));
  }
  function stopTimer () { if (tickT) { clearInterval(tickT); tickT = 0; } st.running = false; }
  function tick () {
    const rem = Math.max(0, Math.ceil((st.endAt - Date.now()) / 1000));
    if (rem !== st.remaining) { st.remaining = rem; renderTime(); renderMini(); }
    if (rem <= 0) finishRound();
  }
  function finishRound () {
    /* 라운드는 [다음 라운드]에서만 올린다. 여기서도 올리면 한 문제에 두 번 오른다 */
    stopTimer();
    st.remaining = 0;
    toast('⏰ 시간 종료! [정답 공개 & 채점]을 눌러 주세요.');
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
  function resetTimerFn () { stopTimer(); st.remaining = st.limit; render(); }
  function setLimit (v) {
    stopTimer();
    st.limit = Number(v) || 0;
    st.remaining = st.limit;
    render();
  }
  function setCount (n) {
    n = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Number(n) || MIN_TEAMS));
    if (n === st.count) return;
    st.count = n;
    buildNames(); buildTeams(); render(); onChange();
  }
  function changeRound (d) { st.round = Math.max(1, st.round + d); render(); }
  function hitTeam (teamId, kind) {
    const t = teams.find(x => x.id === teamId && active().includes(x)); if (!t) return;
    t.score += kind === '-1' ? -1 : 1;   /* +1(정답) · 근거 보너스 +1 · −1(오답) */
    render();
  }
  function resetAllScores () {
    let any = false;
    for (const t of active()) { if (t.score !== 0) any = true; t.score = 0; }
    render();
    toast(any ? '점수를 모두 0으로 돌렸어요.' : '이미 모든 점수가 0이에요.');
  }
  function goStep (n) {
    n = Math.max(1, Math.min(3, Number(n) || 1));
    if (n === 3) pauseTimer();
    const changed = st.step !== n;
    st.step = n;
    setSettingsOpen(false);
    render();
    if (changed) onChange();
    if (n === 3) onReveal();   /* 채점 창이 다 커진 뒤에 지도를 맞춰야 문제 지점이 창에 가리지 않는다 */
  }
  function startQuizFlow () {
    resetTimerFn();
    goStep(2);
    onRandom();   /* 보던 도시나 목록 첫 도시가 늘 첫 문제가 되지 않게 한다 */
    render();
  }
  function nextRoundFlow () {
    st.round += 1;
    resetTimerFn();
    goStep(2);
    onNext();
    render();
    toast(`라운드 ${st.round} — 다음 도시 문제를 냈어요.`);
  }
  function show () { st.open = true; st.collapsed = false; setSettingsOpen(false); render(); onChange(); }
  function hide () { st.open = false; st.collapsed = false; stopTimer(); setSettingsOpen(false); render(); onChange(); }
  function toggle () { if (st.open) hide(); else show(); }
  function collapse (on = !st.collapsed) {
    if (st.presenting && on) return;   /* 발표 중에는 발표 끝내기 단추를 숨기지 않도록 접지 않는다 */
    st.collapsed = !!on; render(); onChange();
  }

  gear.addEventListener('click', () => setSettingsOpen(settings.hidden));
  presentExit.addEventListener('click', () => onPresent());
  presentBtn.addEventListener('click', () => { setSettingsOpen(false); onPresent(); });
  foldBtn.addEventListener('click', () => { setSettingsOpen(false); collapse(true); });
  closeBtn.addEventListener('click', () => { setSettingsOpen(false); hide(); });
  expandBtn.addEventListener('click', () => collapse(false));
  miniClose.addEventListener('click', hide);
  countSeg.addEventListener('click', e => { const b = e.target.closest('button[data-count]'); if (b) setCount(b.dataset.count); });
  limitSeg.addEventListener('click', e => { const b = e.target.closest('button[data-limit]'); if (b) setLimit(b.dataset.limit); });
  resetScores.addEventListener('click', resetAllScores);
  startQuiz.addEventListener('click', startQuizFlow);
  startStop.addEventListener('click', toggleTimer);
  resetTimer.addEventListener('click', resetTimerFn);
  rMinus.addEventListener('click', () => changeRound(-1));
  rPlus.addEventListener('click', () => changeRound(1));
  nextBtn.addEventListener('click', () => { resetTimerFn(); onNext(); render(); });
  randBtn.addEventListener('click', () => { resetTimerFn(); onRandom(); render(); });
  revealBtn.addEventListener('click', () => goStep(3));
  nextRound.addEventListener('click', nextRoundFlow);
  document.addEventListener('pointerdown', e => { if (!settings.hidden && !bar.contains(e.target)) setSettingsOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !settings.hidden) { setSettingsOpen(false); e.stopPropagation(); } });

  buildNames();
  buildTeams();
  render();

  return {
    show, hide, toggle, isOpen: () => st.open, collapse,
    setPresenting (on) {
      st.presenting = !!on;
      if (st.presenting) { st.collapsed = false; setSettingsOpen(false); }
      render();
    },
    syncAnswer () { if (st.open && st.step === 3) renderAnswer(); },
    state: () => ({ open: st.open, collapsed: st.collapsed, presenting: st.presenting, step: st.step, round: st.round,
      limit: st.limit, remaining: st.remaining, running: st.running, teamCount: st.count,
      scores: Object.fromEntries(active().map(t => [t.id, t.score])),
      teams: active().map(t => ({ id: t.id, name: label(t), score: t.score })) }),
    add (teamId, n) { const t = teams.find(x => x.id === teamId && active().includes(x)); if (t) { t.score += n; render(); } }
  };
}
