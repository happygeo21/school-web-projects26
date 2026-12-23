/* 시간마다 사람이 모이는 곳이 달라진다. 떡볶이 트럭을 옮겨 본다 */
(function () {
  const A = WG.art, T = ['낮 12시', '오후 4시', '밤 10시'];
  const S = { stop: ['정류장', 66, 74, [40, 50, 55]], school: ['학교 앞', 256, 70, [10, 95, 0]], room: ['원룸촌', 62, 206, [20, 25, 85]], park: ['공원', 170, 142, [45, 60, 15]], office: ['회사 거리', 272, 204, [90, 30, 10]] };
  const sold = (s, t) => s.at[t] ? S[s.at[t]][3][t] : 0, C = ['#6aa6ff', '#ff8aa0', '#ffd23f', '#7bd88f'];
  WG.lab({
    hook: {
      say: '떡볶이 트럭이 <strong>온종일 정류장 앞</strong>에만 서 있었어. 지나가는 사람은 많은데 왜 다 안 팔리지?',
      ask: '하루 내내 떡볶이가 가장 잘 팔리는 자리는?', choices: [{ t: '학교 앞' }, { t: '회사 거리' }, { t: '시간마다 다르다', ok: true }],
      after: '학교 앞이 늘 잘 팔린다면 한밤중에도 줄을 서야겠죠? <strong>같은 자리도 시간에 따라</strong> 달라져요. 트럭을 몰아 볼까요?', go: '트럭 몰아 보기'
    },
    lab: {
      say: s => s.at[s.time] ? (sold(s, s.time) >= 80 ? '줄 선 것 좀 봐! 왜 <strong>지금 여기</strong>에 사람이 모였을까?' : '음, 자리가 아쉬워. 지금 사람들이 어디에 모여 있어?') : '지도에서 사람이 모인 곳을 찾아 트럭을 세워 봐.',
      win: '하루에 세 번 옮겼더니 매번 북적였어. 정답은 자리 하나가 아니라 <strong>자리와 시간의 짝</strong>이었네.',
      mood: s => sold(s, s.time) >= 80 ? 'happy' : s.at[s.time] ? 'hmm' : 'idle',
      title: '시간을 바꿔 가며 트럭을 세워 보세요.',
      state: { time: 0, at: ['', '', ''] },
      act: { park: (s, v) => { s.at[s.time] = v; }, time: (s, v) => { s.time = +v; } },
      goals: [{ t: '낮 12시에 80그릇 넘게 팔기', ok: s => sold(s, 0) >= 80 }, { t: '낮·오후·밤 모두 80그릇 넘게 팔기', ok: s => [0, 1, 2].every(t => sold(s, t) >= 80) }],
      controls: [],
      scene: s => A.scene(340, 250, `${T[s.time]} 동네 지도. ` + Object.values(S).map(v => `${v[0]} 사람 ${Math.round(v[3][s.time] / 10)}명`).join(', '), `<rect width="340" height="250" fill="${['#e9f7d8', '#fff0c9', '#c9cdf0'][s.time]}"/><path d="M0 108H340M170 0V108M118 108V250M222 108V250" stroke="#fff" stroke-width="15" fill="none"/>${s.time === 2 ? '<circle cx="312" cy="24" r="12" fill="#fff3a8" stroke="#2b2147" stroke-width="2"/>' : A.sun(s.time ? 312 : 170, 26, 11)}
        ${A.at(66, 60, .9, `<path d="M-22 0V-26H22V0M-22 -26H22" fill="#bfe6ff" ${A.L}/><circle cx="0" cy="-34" r="7" fill="#5f8dff" ${A.L}/>`)}${A.at(256, 56, .95, `<rect x="-32" y="-28" width="64" height="28" fill="#ffe2a8" ${A.L}/><path d="M-10 -28L0 -40L10 -28Z" fill="#ff8a65" ${A.L}/><path d="M-22 -18h8M-4 -18h8M14 -18h8M-22 -8h8M14 -8h8" stroke="#5f8dff" stroke-width="5"/>`)}
        ${[-26, 0, 26].map((d, i) => A.tower(62 + d, 188, { h: 40 + i % 2 * 14, k: .8, c: '#ffcbb0', lit: s.time === 2 ? '#ffd23f' : '#fff' })).join('')}${A.tree(150, 128, { k: .85 })}${A.tree(190, 128, { k: .85 })}${[-24, 6].map((d, i) => A.tower(268 + d, 186, { h: 60 - i * 14, k: .9, lit: s.time === 0 ? '#ffd23f' : '#fff' })).join('')}
        ${Object.entries(S).map(([k, v]) => { const n = Math.round(v[3][s.time] / 10), on = s.at[s.time] === k; return A.hot('act:park:' + k, `${v[0]}에 트럭 세우기`, on, `<rect x="${v[1] - 58}" y="${v[2] - 62}" width="116" height="104" rx="12" fill="${on ? '#fff' : 'transparent'}" opacity="${on ? .55 : 0}"/>${Array.from({ length: n }, (_, i) => A.person(v[1] - 40 + (i % 5) * 12, v[2] + (i > 4 ? 10 : 0), { k: .52, c: C[i % 4] })).join('')}${A.tag(v[1], v[2] + 28, v[0], { bg: on ? '#ffd23f' : '#fff' })}${on ? A.truck(v[1] + 34, v[2] + 12, { k: .82 }) : ''}`); }).join('')}`)
        + `<div class="row">${T.map((t, i) => `<button type="button" class="chip" data-do="act:time:${i}" aria-pressed="${s.time === i}">${t}<small>${s.at[i] ? sold(s, i) + '그릇' : '아직'}</small></button>`).join('')}</div>`,
      note: () => '지도 위 장소를 누르면 트럭이 옮겨 가요. 아래 단추로 시간을 바꿔요.',
      hint: '점심에는 일하는 사람들이, 오후 4시에는 수업을 마친 사람들이, 밤에는 집에 돌아온 사람들이 배가 고파요.'
    },
    name: {
      say: '방금 너는 지리학자가 하는 일을 했어. 진짜야.',
      terms: [{ t: '공간 분포', d: '사람이나 가게가 땅 위 어디에 모이고 어디에 드문지 나타난 모습이에요.' }, { t: '지리적 질문', d: '왜 여기에 있을까, 왜 지금 그럴까처럼 장소와 까닭을 함께 묻는 질문이에요.' }],
      match: [{ q: '지도에서 사람이 어디에 몰려 있는지 살핀 것은?', a: 0, why: '사람이 모인 곳과 드문 곳을 한눈에 본 거예요.' }, { q: '“왜 오후 4시에는 학교 앞일까?” 하고 물은 것은?', a: 1, why: '자리와 시간, 까닭을 한꺼번에 물었어요. 자료로 답을 찾아갈 수 있는 질문이에요.' }]
    },
    check: {
      say: '아이돌 팝업 스토어가 우리 동네에 열린대! 뭘 물어볼까?', ask: '지도와 자료로 탐구하기 좋은 지리적 질문은?',
      choices: [{ t: '이 그룹의 새 노래는 정말 좋을까?', why: '사람마다 답이 다른 취향 질문이에요. 지도로 알아보기는 어려워요.' }, { t: '팝업 스토어는 왜 지하철역 가까운 골목에 몰려 있을까?', ok: true, why: '<strong>어디에</strong> 있는지 지도로 찍고, <strong>왜 거기인지</strong> 유동 인구나 임대료로 따져 볼 수 있어요.' }, { t: '응원봉은 무슨 색이 가장 예쁠까?', why: '재미있는 질문이지만 장소와는 이어지지 않아요.' }]
    },
    keep: '장소를 볼 때는 두 번 묻는다. 왜 여기일까? 왜 지금일까?',
    next: '왜 같은 해변인데 사진과 실제 모습이 다를까? 해변 사진을 놓고 “왜 여기일까, 왜 지금일까”를 물어봐요.'
  });
})();
