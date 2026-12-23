/* 유통 단계마다 일이 있고, 그 일을 줄이면 누군가 대신해야 한다 */
(function () {
  const A = WG.art, STEP = [['pick', '밭에서 모으기', 100, 1, '#ffcf7a'], ['wash', '씻고 포장하기', 150, 2, '#8fd3ff'], ['market', '도매 시장', 150, 1, '#ffa3b5'], ['cold', '냉장차', 100, 3, '#a9b8ff'], ['send', '학교에 배달', 100, 1, '#9be3b0']];
  const off = s => STEP.filter(x => s.off.includes(x[0])), lost = s => s.off.includes('cold') ? 200 : 0, farm = s => 400 + off(s).reduce((n, x) => n + x[2], 0) - lost(s), work = s => off(s).reduce((n, x) => n + x[3], 0);
  WG.lab({
    hook: {
      say: '난 강원도 밭에서 왔어. 급식 감자조림이 되기까지 <strong>몇 사람 손</strong>을 거쳤게?',
      ask: '급식실이 감자 1kg에 1,000원을 냈어요. 농부에게 남는 돈은 얼마쯤일까요?', choices: [{ t: '1,000원 그대로' }, { t: '800원쯤' }, { t: '절반이 안 되는 400원쯤', ok: true }],
      after: '나머지 600원은 누가 몰래 가져간 게 아니에요. 모으고, 씻고, 나른 <strong>일의 값</strong>이에요. 그럼 그 일을 농부가 직접 하면?', go: '단계를 줄여 보기'
    },
    lab: {
      say: s => s.off.includes('cold') ? '으, 더워… 냉장차가 없으니 우리 중 몇은 <strong>상해 버렸어</strong>.' : work(s) > 2 ? '돈은 늘었는데 농부가 녹초가 됐어. 밭은 누가 돌보지?' : s.off.length ? '그 일은 없어진 게 아니라 농부가 하는 거야.' : '농부가 직접 할 일을 골라 봐. 그만큼 돈이 농부에게 남아.',
      win: '무조건 단계를 없앤다고 좋은 게 아니구나. <strong>누가 그 일을 대신할지</strong>까지 정해야 해.', mood: s => s.off.includes('cold') ? 'wow' : work(s) > 2 ? 'hmm' : 'idle',
      title: '농부의 몫을 늘릴 방법을 찾아보세요.', state: { off: [] },
      goals: [{ t: '농부 몫을 750원 이상으로', ok: s => farm(s) >= 750 }, { t: '하루 일은 2시간까지만 늘리면서 농부 몫을 600원 이상으로', ok: s => farm(s) >= 600 && work(s) <= 2 }],
      controls: [{ type: 'many', k: 'off', label: '농부가 직접 할 일', wide: true, options: STEP.map(x => [x[0], `${x[1]}<small>+${x[3]}시간</small>`]) }],
      scene: s => {
        const on = STEP.filter(x => !s.off.includes(x[0])); let x0 = 14 + farm(s) * .312;
        return A.scene(340, 190, `밭에서 급식실까지 남은 단계 ${on.length}개, 농부 몫 ${farm(s)}원`, `<g transform="translate(0 -36)"><path d="M0 104H340V226H0Z" fill="#fff"/><path d="M0 104H340" ${A.L}/><path d="M0 104Q36 74 74 104Z" fill="#a5713f" ${A.L}/>${A.grass(22, 92, .8)}${A.grass(40, 86, .8)}${A.person(58, 104, { c: '#7bd88f', hair: '#ffcf7a', k: 1.15 })}${on.map((x, i) => `<g data-key="${x[0]}">${A.shop(94 + (i + .5) * 176 / on.length, 104, { c: x[4], k: .78 })}</g>`).join('')}${A.at(304, 104, 1, `<rect x="-26" y="-40" width="52" height="40" fill="#ffe2a8" ${A.L}/><path d="M-30 -40H30L22 -54H-22Z" fill="#ff8a65" ${A.L}/><path d="M-16 -28h10M6 -28h10" stroke="#5f8dff" stroke-width="8"/>`)}${A.text(36, 126, '밭')}${A.text(304, 126, '급식실')}
          <rect x="14" y="146" width="312" height="36" rx="8" fill="#e8e4f0" ${A.L}/><rect x="14" y="146" width="${farm(s) * .312}" height="36" rx="8" fill="#ffd23f" ${A.L}/>${on.map(x => { const w = x[2] * .312, r = `<rect x="${x0}" y="146" width="${w}" height="36" fill="${x[4]}" ${A.L}/>`; x0 += w; return r; }).join('')}${lost(s) ? `${A.text(x0 + 28, 169, '버림')}` : ''}${A.text(20 + farm(s) * .156, 170, '농부 ' + farm(s) + '원', { size: 17 })}${A.text(326, 206, '감자 1kg 1,000원', { a: 'end' })}</g>`) + WG.nums([['농부 몫', farm(s) + '원', farm(s) >= 600], ['더 하는 일', work(s) + '시간', work(s) > 2 ? false : undefined]]);
      },
      hint: '돈이 많이 남는데 시간은 적게 드는 일이 있어요. 냉장차를 빼면 상하는 감자가 생기니 조심하세요.'
    },
    name: {
      say: '내가 지나온 길에도 이름이 있대.', terms: [{ t: '상품 사슬', d: '물건이 만들어져 우리에게 오기까지 고리처럼 이어지는 단계예요. 단계마다 일과 값이 더해져요.' }, { t: '직거래', d: '중간 단계를 줄이고 생산자와 소비자가 바로 사고파는 방식이에요.' }],
      match: [{ q: '밭, 포장, 도매 시장, 급식실로 이어진 길 전체는?', a: 0, why: '고리 하나하나마다 누군가의 일이 있었어요.' }, { q: '도매 시장을 거치지 않고 학교와 바로 약속해 판 것은?', a: 1, why: '농부 몫이 늘었지만 주문받고 나르는 일도 농부 몫이 됐어요.' }]
    },
    check: {
      say: '이번에는 내 친구 카카오야. 초콜릿이 됐대.', ask: '초콜릿 한 개 값을 나눈 표예요. 바르게 읽은 것은?', data: WG.table(['누구에게', '1,500원 가운데'], [['카카오 농민', '90원'], ['만드는 회사', '560원'], ['운송과 광고', '350원'], ['파는 가게', '500원']]),
      choices: [{ t: '초콜릿값이 오르면 농민 몫도 꼭 오른다', why: '이 표는 지금 나뉜 모습만 보여 줘요. 값이 올라도 누구 몫이 늘지는 알 수 없어요.' }, { t: '농민 몫은 100원 가운데 6원꼴이다', ok: true, why: '90 ÷ 1,500은 <strong>6%</strong>예요. 사슬이 길고 가공이 많을수록 처음 기른 사람의 몫은 작아 보이곤 해요.' }, { t: '만드는 회사가 없으면 1,500원이 모두 농민 몫이 된다', why: '카카오 열매만으로는 초콜릿이 안 돼요. 그 일을 누군가는 해야 해요.' }]
    },
    keep: '밥상에 온 물건마다 긴 길이 있다. 단계를 줄이면 그 일은 누가 할까?', next: '우리 급식 식재료는 어디에서 어떻게 왔을까? 오늘 급식표에서 재료 하나를 골라 지나온 길을 지도에 그려 봐요.'
  });
})();
