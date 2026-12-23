/* 허브: 이번 반 기록과 두 번 눌러 지우는 초기화 */
(() => {
  const { store } = GG, HOLD = 4000;
  const words = {
    'speed-ox': r => `최근 ${r.total}문제 중 ${r.right}개 맞힘`,
    'map-error-10': r => { const v = Object.values(r); return `${v.length}판 풀어 ${v.reduce((a, b) => a + b, 0)}점`; },
    'cards-12': r => `${r.pairs}쌍 완주, 한 번에 맞힌 짝 ${r.first}쌍`
  };
  const paint = () => document.querySelectorAll('[data-score]').forEach(n => { const r = store.get(n.dataset.score); n.textContent = r ? words[n.dataset.score](r) : '아직 기록이 없어요'; });

  const button = document.getElementById('reset'), say = document.getElementById('reset-say'), label = button.textContent, info = say.textContent; let timer;
  const disarm = () => { clearTimeout(timer); delete button.dataset.armed; button.textContent = label; };
  button.addEventListener('click', () => {
    if (button.dataset.armed === undefined) {
      button.dataset.armed = ''; button.textContent = '한 번 더 누르면 지워요'; say.textContent = '세 게임의 기록과 시간 설정이 모두 지워져요.';
      timer = setTimeout(() => { disarm(); say.textContent = info; }, HOLD); return;
    }
    disarm(); store.clear(); paint(); say.textContent = '기록을 지웠어요. 다음 반이 바로 시작할 수 있어요.';
  });
  paint(); window.addEventListener('pageshow', paint);
})();
