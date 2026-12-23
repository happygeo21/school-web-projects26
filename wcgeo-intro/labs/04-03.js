/* 반듯한 선은 계절마다 움직이는 생활권을 자를 수 있다 */
(function () {
  const A = WG.art, W = [[48, 40, 1], [120, 28, 0], [206, 46, 0], [292, 30, 0], [80, 84, 0], [250, 88, 0], [160, 70, 0], [40, 126, 0], [300, 122, 1], [60, 172, 1], [128, 156, 1], [200, 180, 1], [276, 164, 1], [150, 200, 0], [312, 196, 0]], H = [[30, 66], [84, 54], [150, 40], [176, 96], [226, 66], [270, 56], [318, 74], [110, 104], [60, 146], [22, 190], [98, 184], [160, 134], [168, 176], [230, 150], [244, 194], [310, 146], [280, 134], [204, 92], [130, 128], [78, 100]];
  const line = (s, x) => s.y + (x - 170) / 170 * s.tilt, up = (s, p) => p[1] < line(s, p[0]), wells = s => W.filter(w => s.dry === 'no' || w[2]), cnt = s => { const w = wells(s), a = w.filter(p => up(s, p)).length, h = H.filter(p => up(s, p)).length * 10; return { wn: a, ws: w.length - a, hn: h, hs: 200 - h }; }, fair = s => { const c = cnt(s); return Math.abs(c.hn - c.hs) <= 20; };
  WG.lab({
    hook: {
      say: '사막 마을을 자로 대고 <strong>반듯하게 둘로</strong> 나눴대. 넓이도 똑같고 사람 수도 똑같아. 공평하지?',
      ask: '넓이도 사람 수도 똑같이 나눈 국경, 모두 만족할까요?', choices: [{ t: '만족한다. 똑같이 나눴으니까' }, { t: '아닐 수 있다', ok: true }],
      after: '비가 오는 철에는 괜찮아 보였어요. 그런데 <strong>비가 그치면</strong> 물이 있는 곳이 달라져요.', go: '국경 다시 그려 보기'
    },
    lab: {
      say: s => { const c = cnt(s); return s.dry === 'no' ? '비 오는 철이라 물터가 많아. 이번엔 <strong>비 안 오는 철</strong>로 바꿔 봐.' : c.wn < 2 || c.ws < 2 ? '헉, 한쪽에 물터가 거의 없어! 우리 낙타들은 어디로 가?' : s.pact === 'no' ? '물은 나눴는데 <strong>늘 다니던 길</strong>이 국경에 막혔어.' : '선은 있어도 물길은 열려 있어!'; },
      win: '선을 잘 긋는 것만으로는 모자랐어. <strong>함께 쓰자는 약속</strong>이 물을 이어 줬지.', mood: s => { const c = cnt(s); return s.dry === 'no' ? 'idle' : c.wn < 2 || c.ws < 2 ? 'wow' : s.pact === 'yes' ? 'happy' : 'hmm'; },
      title: '비가 안 오는 철에도 살 수 있게 국경을 정해 보세요.', state: { y: 110, tilt: 0, dry: 'no', pact: 'no' },
      goals: [{ t: '비 안 오는 철, 양쪽 모두 물터 2곳 이상이고 사람 수 차이는 20명 이하', ok: s => { const c = cnt(s); return s.dry === 'yes' && c.wn >= 2 && c.ws >= 2 && fair(s); } }, { t: '낙타 떼가 국경을 넘어 물터까지 가게 하기', ok: s => { const c = cnt(s); return s.dry === 'yes' && s.pact === 'yes' && c.wn >= 2 && c.ws >= 2; } }],
      controls: [{ type: 'one', k: 'dry', label: '계절', options: [['no', '비 오는 철'], ['yes', '비 안 오는 철']] }, { type: 'range', k: 'y', label: '국경 위치', min: 50, max: 170, step: 5, show: v => v < 105 ? '북쪽으로' : v > 115 ? '남쪽으로' : '한가운데' }, { type: 'range', k: 'tilt', label: '국경 기울기', min: -60, max: 60, step: 10, show: v => v < 0 ? '왼쪽이 아래로' : v > 0 ? '오른쪽이 아래로' : '반듯하게' }, { type: 'one', k: 'pact', label: '두 나라의 약속', options: [['no', '국경 닫기'], ['yes', '물터 함께 쓰기']] }],
      scene: s => {
        const L = line(s, 0), R = line(s, 340), c = cnt(s), open = s.pact === 'yes', dry = s.dry === 'yes';
        return A.scene(340, 222, `북쪽 물터 ${c.wn}곳 ${c.hn}명, 남쪽 물터 ${c.ws}곳 ${c.hs}명`, `<rect width="340" height="222" fill="${dry ? '#f3cf8f' : '#d4e8a0'}"/><path d="M0 0H340V${R}L0 ${L}Z" fill="#ff8a65" opacity=".28"/><path d="M0 222H340V${R}L0 ${L}Z" fill="#8f7bff" opacity=".22"/>${W.map(w => { const on = !dry || w[2]; return on ? `<path d="M${w[0] - 14} ${w[1]}Q${w[0]} ${w[1] - 12} ${w[0] + 14} ${w[1]}Q${w[0]} ${w[1] + 12} ${w[0] - 14} ${w[1]}Z" fill="#3a9fe0" ${A.L}/>` : `<path d="M${w[0] - 9} ${w[1]}l6 -4 5 7 7 -5" fill="none" stroke="#b98a45" stroke-width="2"/>`; }).join('')}${H.map(p => A.person(p[0], p[1] + 9, { k: .62, c: up(s, p) ? '#ff6b4a' : '#6a55e0' })).join('')}
          <path d="M0 ${L}L340 ${R}" stroke="${A.INK}" stroke-width="5" ${open ? 'stroke-dasharray="14 10"' : ''}/>${dry ? `<path d="M174 86Q168 124 136 148" fill="none" stroke="#a5532e" stroke-width="4" stroke-dasharray="${open ? '0' : '6 6'}"/>${open ? '<path d="M136 150l3 -14 9 10z" fill="#a5532e"/>' : ''}<g transform="translate(${open ? 146 : 176} ${open ? 132 : 78})"><path d="M-13 8V20M-5 8V20M7 8V20M13 8V20" stroke="${A.INK}" stroke-width="4"/><path d="M-18 10V0Q-14 -5 -9 -4Q-2 -20 6 -4Q13 -4 15 -14L16 -22Q24 -27 30 -20L29 -15L22 -14Q23 2 15 10Z" fill="#ffb06b" ${A.L}/></g>` : ''}${A.tag(34, 16, '북쪽', { bg: '#ffd9cc' })}${A.tag(34, 208, '남쪽', { bg: '#ded7ff' })}`) + WG.table(['', '북쪽', '남쪽'], [['물터', c.wn + '곳', c.ws + '곳'], ['사람', c.hn + '명', c.hs + '명']]);
      },
      note: () => '사람 그림 하나는 10명이에요. 갈색 선은 낙타 떼가 물을 찾아 늘 다니던 길이에요.', hint: '비 안 오는 철로 바꾸면 북쪽 물터가 한 곳뿐이에요. 국경의 오른쪽을 아래로 내려 동쪽 물터를 북쪽에 넣어 보세요.'
    },
    name: {
      say: '지도에 그은 선과 우리가 다니는 길은 달라.', terms: [{ t: '국경', d: '나라와 나라의 땅을 나누는 경계예요.' }, { t: '생활권', d: '사람들이 물을 긷고, 일하고, 장을 보러 오가는 범위예요. 계절에 따라 움직이기도 해요.' }],
      match: [{ q: '자로 대고 반듯하게 그어 두 나라 땅을 나눈 것은?', a: 0, why: '지도에서는 공평해 보였지만 <strong>물의 자리</strong>는 담지 못했어요.' }, { q: '비 안 오는 철에 낙타 떼가 물을 찾아 오가던 범위는?', a: 1, why: '국경이 생활권을 자르면 갈등이 생기기 쉬워요. 갈등에는 역사, 정치 같은 다른 까닭도 얽혀 있어요.' }]
    },
    check: {
      say: '두 나라가 호수 하나를 나눠 쓴대. 물고기가 줄고 있어!', ask: '표를 보고 두 나라가 할 일로 가장 알맞은 것은?', data: WG.table(['', '10년 전', '5년 전', '지금'], [['호수 물고기', '100', '60', '25'], ['해 나라 배', '20척', '40척', '60척'], ['달 나라 배', '20척', '40척', '60척']]),
      choices: [{ t: '호수 한가운데에 벽을 세운다', why: '물고기는 벽을 몰라요. 벽을 세워도 양쪽에서 계속 많이 잡으면 줄어들어요.' }, { t: '잡을 양을 함께 정하고 서로 확인한다', ok: true, why: '한 나라만 줄이면 다른 나라가 더 잡을 수 있어요. <strong>같이 정해야</strong> 물고기가 다시 늘 시간이 생겨요.' }, { t: '먼저 많이 잡는 나라가 갖는다', why: '지금까지 그렇게 해서 100에서 25로 줄었어요.' }]
    },
    keep: '선을 긋기 전에 묻는다. 물과 사람은 어디로 오가고 있을까?', next: '상류의 댐은 누구에게 희망이고 누구에게 걱정일까? 여러 나라를 지나는 강의 지도를 펴고 이야기해 봐요.'
  });
})();
