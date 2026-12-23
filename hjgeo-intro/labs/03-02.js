/* 한 가지에 몰면 잘될 때 크게 벌지만 값이 떨어진 해에 휘청인다. 단위 100만 원 */
(function () {
  const A = WG.art, W = { none: [0, 0], snack: [8, 8], direct: [0, 0], visit: [10, 12] };
  const pay = (s, r, b) => { const rice = 10 - s.berry; return rice * (4 * r + (s.way === 'direct' ? 1.5 : 0)) + s.berry * 6 * b + W[s.way][0]; }, years = s => [pay(s, 1, 1), pay(s, .7, 1), pay(s, 1, .5)], low = s => Math.min(...years(s)), work = s => (10 - s.berry) * (s.way === 'direct' ? 2 : 1) + s.berry * 4 + W[s.way][1], won = v => (Math.round(v * 10) * 10).toLocaleString() + '만';
  WG.lab({
    hook: {
      say: '요즘 다들 빵이랑 면을 먹어. 나를 찾는 사람이 줄었어. <strong>나를 기른 농부님은 괜찮을까?</strong>',
      ask: '쌀을 덜 먹게 되면 농가 소득은 어떻게 될까요?', choices: [{ t: '반드시 줄어든다' }, { t: '무엇을 어떻게 파느냐에 따라 다르다', ok: true }, { t: '아무 영향이 없다' }],
      after: '밥으로 덜 먹어도 떡볶이 떡, 쌀과자, 쌀빵으로 갈 수 있어요. <strong>밭에 다른 것을 섞는</strong> 방법도 있고요.', go: '농사 계획 세우기'
    },
    lab: {
      say: s => work(s) > 30 ? '일손이 모자라. 농부님이 쓰러지겠어!' : low(s) < 32 ? '좋은 해에는 괜찮은데, <strong>값이 떨어진 해</strong>를 봐. 휘청하지?' : low(s) >= 40 ? '어떤 해가 와도 끄떡없어!' : '벼만 심을까, 딸기도 심을까?',
      win: '하나가 흔들려도 <strong>다른 하나가 받쳐 줘</strong>. 그래서 여러 갈래로 나누는구나.', mood: s => work(s) > 30 ? 'wow' : low(s) >= 40 ? 'happy' : low(s) < 32 ? 'hmm' : 'idle',
      title: '값이 떨어진 해에도 버틸 농사를 지어 보세요.', state: { berry: 0, way: 'none' },
      goals: [{ t: '보통 해 소득을 5,000만 원 이상으로', ok: s => years(s)[0] >= 50 }, { t: '세 가지 해 모두 4,000만 원 이상, 일손은 30 이하', ok: s => low(s) >= 40 && work(s) <= 30 }],
      controls: [{ type: 'range', k: 'berry', label: '밭 10칸 가운데 딸기', min: 0, max: 10, unit: '칸' }, { type: 'one', k: 'way', wide: true, label: '더 해 볼 일', options: [['none', '하지 않기'], ['snack', '쌀과자 만들기'], ['direct', '쌀 직접 팔기'], ['visit', '농장 체험']] }],
      scene: s => { const y = years(s); return A.scene(340, 128, `벼 ${10 - s.berry}칸, 딸기 ${s.berry}칸`, Array.from({ length: 10 }, (_, i) => { const x = 8 + (i % 5) * 65, yy = 8 + Math.floor(i / 5) * 58, b = i >= 10 - s.berry; return `<rect x="${x}" y="${yy}" width="61" height="54" rx="7" fill="${b ? '#ffd9df' : '#fff0b8'}" ${A.L}/>` + [0, 1, 2].map(j => b ? `<g transform="translate(${x + 14 + j * 17} ${yy + 30})"><path d="M0 10Q-8 2 -6 -4Q0 -8 6 -4Q8 2 0 10Z" fill="#ff4d6d" ${A.L}/><path d="M-5 -6Q0 -12 5 -6Z" fill="#57b368" ${A.L}/></g>` : `<g transform="translate(${x + 14 + j * 17} ${yy + 44})"><path d="M-3 2V-20Q-3 -32 5 -30" fill="none" stroke="#5aa84f" stroke-width="3"/><path d="M4 -30Q10 -28 7 -14" fill="none" stroke="#dd9f1f" stroke-width="5.5" stroke-linecap="round" stroke-dasharray=".5 6"/></g>`).join(''); }).join('')) + WG.bars([{ t: '보통 해', v: y[0], show: won(y[0]), c: '#7bd88f' }, { t: '쌀값이 떨어진 해', v: y[1], show: won(y[1]), line: 40, c: y[1] >= 40 ? '#7bd88f' : '#ff8496' }, { t: '딸기값이 떨어진 해', v: y[2], show: won(y[2]), line: 40, c: y[2] >= 40 ? '#7bd88f' : '#ff8496' }], 70) + WG.nums([['필요한 일손', work(s) + ' / 30', work(s) <= 30]]); },
      note: () => '세로줄이 4,000만 원이에요. 딸기는 벼보다 많이 벌지만 손이 네 배쯤 가요.', hint: '딸기만 심으면 딸기값이 떨어진 해가 무서워요. 딸기는 두세 칸만 심고 다른 일을 하나 더해 보세요.'
    },
    name: {
      say: '쌀 한 톨도 갈 길이 여러 갈래야.', terms: [{ t: '소득원 다각화', d: '돈 버는 길을 하나에 몰지 않고 여러 갈래로 나누는 거예요.' }, { t: '판로', d: '만든 것을 팔 수 있는 길이에요. 시장, 마트, 급식, 온라인 가게가 모두 판로예요.' }],
      match: [{ q: '벼만 심던 밭에 딸기를 섞고 쌀과자도 만든 것은?', a: 0, why: '쌀값이 떨어져도 딸기와 과자가 받쳐 줘요.' }, { q: '기른 쌀을 온라인 가게와 학교 급식에도 팔기 시작한 것은?', a: 1, why: '기르는 것은 그대로인데 <strong>파는 길</strong>이 넓어졌어요.' }]
    },
    check: {
      say: '내 친구 딸기네 두 집 이야기야. 올해 딸기값이 반 토막 났대.', ask: '두 농가에 벌어진 일을 바르게 설명한 것은?', data: WG.table(['', '보통 해', '딸기값이 떨어진 해'], [['가: 딸기만', '6,000만 원', '3,000만 원'], ['나: 딸기 반, 벼 반', '5,000만 원', '3,500만 원']]),
      choices: [{ t: '나 농가는 원래 더 많이 벌어서 덜 흔들렸다', why: '보통 해에는 가 농가가 더 벌었어요.' }, { t: '나 농가는 벼에서 번 돈이 받쳐 주어 덜 흔들렸다', ok: true, why: '가는 절반이 줄고 나는 <strong>30%만</strong> 줄었어요. 대신 좋은 해에는 가가 더 벌어요. 안전과 큰 벌이 사이의 선택이에요.' }, { t: '딸기를 심은 집은 모두 똑같이 줄었다', why: '줄어든 돈은 3,000만 원과 1,500만 원이에요.' }]
    },
    keep: '식탁이 바뀌면 밭도 바뀐다. 갈래가 여럿이면 덜 흔들린다.', next: '식탁이 바뀌면 농촌은 어떻게 달라질까? 어제 먹은 것을 적고, 그 재료를 기르는 곳의 변화를 찾아봐요.'
  });
})();
