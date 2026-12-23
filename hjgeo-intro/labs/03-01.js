/* 인구가 줄어도 한 집에 사는 사람이 더 빨리 줄면 가구는 늘어난다 */
(function () {
  const A = WG.art, homes = s => Math.ceil(s.people / s.size), C = ['#ff8aa0', '#6aa6ff', '#ffd23f', '#7bd88f', '#c09bf0'];
  WG.lab({
    hook: {
      say: '내 등에 집 보이지? 우리 동네 사람이 <strong>12명에서 10명</strong>으로 줄었어. 빈집이 생기겠네?',
      ask: '사람이 줄었어요. 필요한 집은 어떻게 될까요?', choices: [{ t: '반드시 줄어든다' }, { t: '늘어날 수도 있다', ok: true }, { t: '늘 그대로다' }],
      after: '형이 독립하고, 할머니가 혼자 사시고… 사람은 줄어도 <strong>따로 사는 집</strong>은 많아질 수 있어요.', go: '동네 바꿔 보기'
    },
    lab: {
      say: s => s.size === 1 ? '모두 혼자 살아! 치킨 한 마리는 누구랑 먹지?' : s.people <= 10 && homes(s) >= 5 ? '사람은 줄었는데 집은 늘었어. 어떻게 된 거야?' : '사람 수와 한 집에 사는 사람 수, 둘 다 움직여 봐.',
      win: '집이 몇 채 필요한지는 사람 수만으로 알 수 없네. <strong>몇 명씩 사는지</strong>도 봐야 해!', mood: s => homes(s) > 4 ? 'wow' : 'idle',
      title: '사람은 줄이고, 집은 늘려 보세요.', state: { people: 12, size: 3 },
      goals: [{ t: '사람은 10명으로 줄었는데 집은 5채 이상', ok: s => s.people === 10 && homes(s) >= 5 }, { t: '사람은 10명인데 집도 10채', ok: s => s.people === 10 && homes(s) === 10 }],
      controls: [{ type: 'range', k: 'people', label: '동네 사람', min: 8, max: 12, unit: '명' }, { type: 'range', k: 'size', label: '한 집에 사는 사람', min: 1, max: 4, unit: '명까지' }],
      scene: s => {
        const n = homes(s); let p = 0;
        return A.scene(340, 232, `사람 ${s.people}명이 집 ${n}채에 나누어 산다`, `<rect width="340" height="232" fill="#dff1ff"/><path d="M0 220H340V232H0Z" fill="#a8d982" ${A.L}/>${n > 4 ? `<path d="M0 114H340V124H0Z" fill="#a8d982" ${A.L}/>` : A.cloud(82, 56, .95) + A.cloud(196, 84, .7) + A.sun(286, 50, 18)}${Array.from({ length: n }, (_, i) => { const row = n > 6 ? (i < Math.ceil(n / 2) ? 0 : 1) : (n > 4 ? (i < 3 ? 0 : 1) : 0), per = n > 6 ? Math.ceil(n / 2) : n > 4 ? 3 : n, col = i - row * per, cnt = row ? n - per : per, w = 340 / cnt, x = w * (col + .5), y = n > 4 ? (row ? 220 : 114) : 220, k = n > 4 ? (n > 6 ? .98 : 1.35) : n > 3 ? 1.32 : 1.55, who = Math.min(s.size, s.people - p); const out = `<g data-key="h${i}">${A.at(x, y, k, `<path d="M-24 0V-34H24V0Z" fill="#fff6e4" ${A.L}/><path d="M-30 -32L0 -58L30 -32Z" fill="${['#ff8a65', '#6cc8ef', '#9be3b0'][i % 3]}" ${A.L}/>`)}${Array.from({ length: who }, (_, j) => A.person(x + (j - (who - 1) / 2) * 11.5 * k, y - 1, { k: k * .8, c: C[(p + j) % 5] })).join('')}</g>`; p += who; return out; }).join('')}`) + WG.nums([['사람', s.people + '명'], ['집', n + '채', n > 4 || undefined], ['필요한 냉장고', n + '대']]);
      },
      note: s => `${s.people}명이 ${s.size}명까지 함께 살면 집은 ${homes(s)}채가 필요해요.`, hint: '한 집에 사는 사람 수를 줄이면 같은 사람 수라도 집이 더 필요해요.'
    },
    name: {
      say: '사람을 세는 것과 집을 세는 건 다른 일이야.', terms: [{ t: '인구', d: '그곳에 사는 사람의 수예요.' }, { t: '가구', d: '한집에서 살림을 함께하는 단위예요. 혼자 살아도 한 가구예요.' }, { t: '평균 가구원&nbsp;수', d: '한 가구에 사는 사람 수의 평균이에요.' }],
      match: [{ q: '사람은 12명에서 10명으로 줄었는데 늘어난 것은?', a: 1, why: '따로 사는 사람이 많아져 <strong>가구</strong>가 늘었어요.' }, { q: '세 명이 살던 집에 이제 한 명만 살아요. 작아진 것은?', a: 2, why: '평균 가구원 수가 줄면 인구가 줄어도 가구는 늘 수 있어요.' }]
    },
    check: {
      say: '옆 동네 표를 가져왔어. 여기도 나처럼 집이 필요할까?', ask: '이 지역에 지금 더 필요해진 집은 어떤 집일까요?', data: WG.table(['', '10년 전', '지금'], [['인구', '5,000명', '4,600명'], ['가구', '2,000가구', '2,300가구']]),
      choices: [{ t: '필요 없다. 인구가 줄었으니까', why: '인구는 줄었지만 가구는 300가구나 늘었어요.' }, { t: '방이 네 개인 큰 집', why: '한 집에 사는 사람은 2.5명에서 몇 명이 됐나요?' }, { t: '한두 명이 살기 좋은 집', ok: true, why: '평균 가구원 수가 2.5명에서 <strong>2명</strong>으로 줄었어요. 혼자나 둘이 사는 집이 많아졌다는 뜻이에요.' }]
    },
    keep: '인구가 줄었다는 뉴스를 보면 가구는 어떤지도 함께 본다.', next: '인구가 준 두 지역에 같은 정책이 통할까? 두 지역의 인구와 가구 자료를 견줘 봐요.'
  });
})();
