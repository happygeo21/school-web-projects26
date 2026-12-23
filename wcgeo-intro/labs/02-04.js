/* 공연이 커져도 배울 시간과 돈이 없으면 이어지지 않는다 */
(function () {
  const A = WG.art, teach = s => 6 - s.show, tour = s => 100 + 40 * s.show, kids = s => Math.round(teach(s) * (3 + s.share * .2 * tour(s) / 200));
  WG.lab({
    hook: {
      say: '둥둥! 우리 마을 북춤 영상이 <strong>1억 뷰</strong>를 찍었어! 이제 배우겠다는 사람이 줄을 서겠지?',
      ask: '북춤을 배우던 청소년은 40명이었어요. 영상이 뜨고 5년 뒤에는?', choices: [{ t: '크게 늘었다' }, { t: '오히려 줄었다', ok: true }, { t: '그대로다' }],
      after: '공연이 많아지자 바깥 공연단이 무대를 맡고, 마을 사람들이 <strong>모여서 연습할 시간</strong>은 사라졌대요.', go: '축제 다시 꾸미기'
    },
    lab: {
      say: s => teach(s) === 0 ? '무대는 화려한데 가르칠 시간이 하나도 없어. <strong>다음 북은 누가 치지?</strong>' : kids(s) >= 30 ? '둥둥 둥둥! 어린 북소리가 들려!' : tour(s) >= 200 ? '손님은 많은데 배우는 아이가 적어. 번 돈은 어디로 갔을까?' : '하루 6시간을 공연과 북춤 수업에 나눠 봐.',
      win: '손님도 오고 <strong>배우는 사람도</strong> 늘었어. 이러면 내가 할아버지가 돼도 걱정 없지!', mood: s => kids(s) >= 30 ? 'happy' : teach(s) === 0 ? 'wow' : 'idle',
      title: '손님도 부르고 북소리도 이어 보세요.', state: { show: 1, share: 0 },
      goals: [{ t: '관광객을 200명 이상으로', ok: s => tour(s) >= 200 }, { t: '관광객 200명 이상, 배우는 청소년 30명 이상', ok: s => tour(s) >= 200 && kids(s) >= 30 }],
      controls: [{ type: 'range', k: 'show', label: '하루 6시간 나누기', min: 0, max: 6, show: v => `공연 ${v} · 수업 ${6 - v}` }, { type: 'range', k: 'share', label: '번 돈에서 배움터에 쓰는 몫', min: 0, max: 50, step: 10, unit: '%' }],
      scene: s => {
        const k = Math.min(18, Math.round(kids(s) / 2.5)), t = Math.round(tour(s) / 20);
        return A.scene(340, 214, `관광객 ${tour(s)}명, 배우는 청소년 ${kids(s)}명`, `<rect width="188" height="214" fill="#3b2f6b"/><rect x="188" width="152" height="214" fill="#fff0c9"/><path d="M188 0V214" ${A.L}/><path d="M20 0L60 104H-10ZM168 0L128 104H198Z" fill="#fff3a8" opacity="${.15 + s.show * .08}"/><path d="M8 104H180V126H8Z" fill="#c98b5a" ${A.L}/>${Array.from({ length: Math.min(5, s.show) }, (_, i) => { const x = 30 + i * 32; return `${A.person(x, 104, { c: '#ff6b6b', hair: '#ffd23f', k: 1.05 })}<ellipse cx="${x}" cy="96" rx="9" ry="6" fill="#fff6e2" ${A.L}/>`; }).join('')}${Array.from({ length: t }, (_, i) => A.person(14 + (i % 9) * 20, 160 + Math.floor(i / 9) * 24, { k: .85, c: ['#6aa6ff', '#ff8aa0', '#7bd88f'][i % 3] })).join('')}
          ${A.at(264, 66, 1.15, `<path d="M-46 0V-26H46V0Z" fill="#fff" ${A.L}/><path d="M-56 -24Q0 -40 56 -24L46 -38Q0 -50 -46 -38Z" fill="#544a78" ${A.L}/><path d="M-30 -18h14v12h-14zM16 -18h14v12H16z" fill="#ffd23f" ${A.L}/>`)}${Array.from({ length: k }, (_, i) => A.person(206 + (i % 6) * 24, 104 + Math.floor(i / 6) * 34, { k: .92, c: '#ffb547' })).join('')}${A.text(96, 208, '무대와 관광객', { c: '#fff' })}${A.text(264, 208, '북춤 배움터')}`) + WG.nums([['하루 관광객', tour(s) + '명', tour(s) >= 200 || undefined], ['5년 뒤 배우는 청소년', kids(s) + '명', kids(s) >= 30 || undefined]]);
      },
      hint: '공연 시간을 다 쓰면 가르칠 시간이 없어요. 시간을 반반쯤 나누고, 번 돈의 몫을 크게 늘려 보세요.'
    },
    name: {
      say: '1억 뷰도 좋지만, 이 두 가지를 구분해 줘.', terms: [{ t: '문화의 상품화', d: '문화를 공연이나 물건처럼 사고팔 수 있게 만드는 거예요. 돈을 벌고 널리 알릴 수 있지만 본래 뜻이 옅어지기도 해요.' }, { t: '문화 전승', d: '다음 세대가 배우고 이어 가는 거예요.' }],
      match: [{ q: '북춤을 하루 몇 번씩 관광객에게 돈을 받고 보여 준 것은?', a: 0, why: '나쁜 일만은 아니에요. 번 돈을 <strong>어디에 쓰는지</strong>가 중요했죠.' }, { q: '번 돈으로 배움터를 열어 청소년이 북을 배우게 한 것은?', a: 1, why: '사람이 이어져야 문화도 이어져요.' }]
    },
    check: {
      say: '인기 그룹이 탈춤 동작을 안무에 넣어서 난리가 났대!', ask: '탈춤이 오래 이어지는 데 가장 도움이 될 의견은?',
      choices: [{ t: '“영상 조회 수를 더 올리자!”', why: '알려지는 데는 좋아요. 그런데 조회 수가 1억이어도 배우는 사람이 줄 수 있었죠?' }, { t: '“동작의 뜻을 함께 알리고 배울 자리를 만들자.”', ok: true, why: '관심을 <strong>배우는 사람</strong>으로 이어 주는 의견이에요.' }, { t: '“요즘 춤과 절대 섞지 못하게 막자.”', why: '문화는 섞이고 바뀌며 살아가기도 해요. 막기만 하면 만날 기회도 줄어요.' }]
    },
    keep: '유명해진 것과 이어지는 것은 다르다. 다음 북은 누가 칠까?', next: '축제가 바뀌어도 ‘우리 문화’일까? 바뀐 축제를 놓고 지킬 것과 바꿀 것을 나눠 봐요.'
  });
})();
