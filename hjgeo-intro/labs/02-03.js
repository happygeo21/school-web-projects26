/* 지도의 8분에는 걷기와 기다림이 빠져 있다. 7시 40분을 0으로 센다 */
(function () {
  const A = WG.art, clock = m => { const t = 460 + m; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }, C = { 걷기: '#ffb547', 기다림: '#ff7a8a', 버스: '#6cc8ef', 자전거: '#7bd88f', 신호: '#ff7a8a', '돌아가기': '#c09bf0' };
  const plan = s => {
    if (s.go === 'walk') return s.pal === 'yes' ? [['걷기', 26], ['돌아가기', 10]] : [['걷기', 26]];
    if (s.go === 'bike') return s.pal === 'yes' ? null : [['자전거', 8], ['신호', 3], ['걷기', 2]];
    const at = s.at + 5, bus = (s.pal === 'yes' ? [12, 24, 60] : [0, 12, 24, 36, 48, 60]).find(b => b >= at);
    return [['걷기', 5], ['기다림', bus - at], ['버스', 8], ['걷기', 3]];
  }, took = s => { const p = plan(s); return p ? p.reduce((n, x) => n + x[1], 0) : null; }, end = s => took(s) === null ? null : s.at + took(s), good = s => end(s) !== null && end(s) <= 50;
  WG.lab({
    hook: {
      say: '지도 앱에 <strong>학교까지 8분</strong>이라고 떴어. 그럼 8시 22분에 나가면 8시 30분 도착! 맞지?',
      ask: '버스로 8분 거리예요. 집을 나서 교실 앞까지 실제로는 얼마나 걸릴까요?', choices: [{ t: '딱 8분' }, { t: '8분보다 길고, 나가는 시각마다 다르다', ok: true }, { t: '8분보다 짧다' }],
      after: '8분은 <strong>버스가 달리는 시간</strong>일 뿐이에요. 정류장까지 걷고, 기다리고, 내려서 또 걷죠.', go: '등굣길 달려 보기'
    },
    lab: {
      say: s => plan(s) === null ? '자전거로는 휠체어를 타는 친구와 <strong>함께 갈 수 없어</strong>.' : good(s) ? `${clock(end(s))} 도착! ${s.pal === 'yes' ? '둘이 같이 와서 더 좋다.' : '종 치기 전이야.'}` : `으악, ${clock(end(s))} 도착이라니! 어디서 시간이 샜지?`,
      win: '똑같은 길인데 <strong>누가, 언제, 무엇으로</strong> 가느냐에 따라 거리가 늘었다 줄었다 해.', mood: s => good(s) ? 'happy' : 'wow',
      title: '8시 30분 종이 치기 전에 도착해 보세요.', state: { at: 42, go: 'bus', pal: 'no' },
      goals: [{ t: '8시 10분이 지나서 나가고도 8시 30분까지 도착하기', ok: s => s.pal === 'no' && s.at >= 30 && good(s) }, { t: '휠체어를 타는 친구와 함께 8시 30분까지 도착하기', ok: s => s.pal === 'yes' && good(s) }],
      controls: [{ type: 'range', k: 'at', label: '집에서 나가는 시각', min: 0, max: 45, show: clock }, { type: 'one', k: 'go', label: '가는 방법', options: [['bus', '버스'], ['bike', '자전거'], ['walk', '걷기']] }, { type: 'one', k: 'pal', label: '누구와', options: [['no', '혼자'], ['yes', '휠체어 친구와']] }],
      scene: s => {
        const p = plan(s) || [], X = m => 24 + m * 3.75; let t = s.at;
        return A.scene(340, 214, p.length ? `${clock(s.at)} 출발, ${clock(end(s))} 도착. ${p.map(x => x[0] + ' ' + x[1] + '분').join(', ')}` : '함께 갈 수 없는 방법', `<rect width="340" height="112" fill="#dff1ff"/><path d="M0 96H340V112H0Z" fill="#8f8aa8" ${A.L}/>${A.house(34, 96, { k: 1.25 })}${A.at(112, 96, 1, `<path d="M0 0V-34" ${A.L} stroke-width="4"/><circle cy="-40" r="10" fill="#5f8dff" ${A.L}/>`)}${A.at(292, 96, 1, `<rect x="-32" y="-38" width="64" height="38" fill="#ffe2a8" ${A.L}/><path d="M-10 -38L0 -52L10 -38Z" fill="#ff8a65" ${A.L}/><path d="M-20 -24h10M10 -24h10" stroke="#5f8dff" stroke-width="8"/>`)}
          ${s.go === 'bus' ? A.at(200, 100, 1, `<rect x="-36" y="-36" width="72" height="30" rx="7" fill="#7bd88f" ${A.L}/><path d="M-28 -28h12v10h-12zM-10 -28h12v10h-12zM8 -28h12v10H8z" fill="#fff" ${A.L}/><circle cx="-20" cy="-4" r="7" fill="${A.INK}"/><circle cx="20" cy="-4" r="7" fill="${A.INK}"/>`) : s.go === 'bike' ? A.at(200, 100, 1, `<circle cx="-16" cy="-10" r="11" fill="none" ${A.L} stroke-width="3"/><circle cx="16" cy="-10" r="11" fill="none" ${A.L} stroke-width="3"/><path d="M-16 -10L-4 -26H10L16 -10M-4 -26L2 -10H-16M10 -26V-32H16" fill="none" stroke="#ff4d6d" stroke-width="3.5"/>`) : A.person(200, 97, { k: 1.4, c: '#ffb547' })}${s.pal === 'yes' ? A.at(240, 97, 1.2, `<circle cx="0" cy="-8" r="9" fill="none" ${A.L} stroke-width="3"/><path d="M-6 -10V-22Q0 -28 6 -22V-10H12V-2" fill="#c09bf0" ${A.L}/><circle cy="-31" r="6.5" fill="#ffe0c7" ${A.L}/>`) : ''}
          <path d="M24 170H326" ${A.L}/>${[0, 20, 50, 70].map(m => `<path d="M${X(m)} 170v7" ${A.L}/>${A.text(X(m), 194, clock(m))}`).join('')}<path d="M${X(50)} 122V177" stroke="#ff4d6d" stroke-width="4" stroke-dasharray="6 4"/>${p.map((x, i) => { const w = x[1] * 3.75, r = w ? `<rect x="${X(t)}" y="134" width="${w}" height="30" fill="${C[x[0]]}" ${A.L}/>` : ''; t += x[1]; return r; }).join('')}`) + `<div class="legend">${p.filter(x => x[1]).map(x => `<span><i style="background:${C[x[0]]}"></i>${x[0]} ${x[1]}분</span>`).join('')}</div>` + WG.nums([['지도 앱', '8분'], ['실제로', p.length ? took(s) + '분' : '못 가요'], ['도착', p.length ? clock(end(s)) : '-', good(s)]]);
      },
      note: s => s.go === 'bus' ? '버스는 12분마다 와요. 휠체어가 탈 수 있는 버스는 7:52와 8:04에 있어요.' : s.pal === 'yes' && s.go === 'walk' ? '지름길에 계단이 있어 10분을 돌아가요.' : '빨간 점선이 8시 30분이에요.',
      hint: '버스는 1분 차이로 12분을 기다리기도 해요. 친구와 갈 때는 휠체어가 탈 수 있는 버스 시각에 맞춰 나가 보세요.'
    },
    name: {
      say: '거리는 자로만 재는 게 아니야. 시계로도 재.', terms: [{ t: '시간 거리', d: '두 곳 사이를 가는 데 걸리는 시간으로 나타낸 거리예요.' }, { t: '접근성', d: '원하는 곳에 얼마나 쉽게 닿을 수 있는지예요. 같은 곳이라도 사람과 교통에 따라 달라져요.' }],
      match: [{ q: '버스를 1분 차이로 놓쳐 학교가 12분 더 멀어졌어요. 늘어난 것은?', a: 0, why: '킬로미터는 그대로인데 <strong>걸리는 시간</strong>이 늘었어요.' }, { q: '계단이 있는 지름길을 친구는 쓸 수 없었어요. 두 사람에게 달랐던 것은?', a: 1, why: '길은 하나여도 닿을 수 있는 정도는 사람마다 달라요.' }]
    },
    check: {
      say: '주말에 영화 보러 가자! 두 영화관 중 어디로 갈까?', ask: '영화 시작 40분 전, 차편을 확인하지 않고 바로 나섰어요. 늦지 않을 곳은?', data: WG.table(['', '별 영화관', '달 영화관'], [['거리', '2km', '5km'], ['차편', '버스 60분마다', '지하철 5분마다'], ['타는 시간', '10분', '14분']]),
      choices: [{ t: '별 영화관. 더 가까우니까', why: '운이 나쁘면 버스를 거의 60분 기다려요. 기다리는 시간도 더해 볼까요?' }, { t: '달 영화관. 오래 기다려도 20분이면 닿으니까', ok: true, why: '길게 잡아도 5분 + 14분 = <strong>19분</strong>이에요. 더 멀지만 시간 거리는 더 짧아요.' }, { t: '어느 쪽이든 같다', why: '가장 오래 기다리는 경우를 각각 더해 보세요.' }]
    },
    keep: '가깝다는 말을 들으면 묻는다. 누구에게, 몇 시에, 무엇을 타고?', next: '교통기술이 발달하면 거리는 사라질까? 고속 철도가 가까워지게 한 곳과 그대로 둔 곳을 지도에서 찾아봐요.'
  });
})();
