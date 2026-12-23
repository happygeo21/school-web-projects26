/* 이어진 선 위에도 여러 문이 있다. 가상의 두 지역을 잇는 구호 열차 */
(function () {
  const A = WG.art, has = (s, k) => s.do.includes(k), GATE = s => [['tree', '산비탈', s.rain === 'dry' || has(s, 'tree')], ['bridge', '철교', has(s, 'bridge')], ['signal', '신호·전기', has(s, 'signal')], ['pass', '통행 약속', has(s, 'pass')]], stop = s => { const i = GATE(s).findIndex(g => !g[2]); return i < 0 ? 4 : i; };
  WG.lab({
    hook: {
      say: '칙칙폭폭! 이웃 지역에 <strong>약과 담요</strong>를 싣고 갈 거야. 지도에 철길이 끝까지 있네. 출발!',
      ask: '지도에서 철길이 이어져 있어요. 열차는 바로 갈 수 있을까요?', choices: [{ t: '갈 수 있다. 선이 이어졌으니까' }, { t: '못 갈 수도 있다', ok: true }],
      after: '지도의 선은 <strong>길이 있다는 것</strong>만 알려 줘요. 다리가 버틸지, 문을 열어 줄지는 안 나와요.', go: '열차 출발시키기'
    },
    lab: {
      say: s => ['비에 산이 무너졌어! 민둥산이라 <strong>흙이 쏟아져</strong>.', '끼익! 철교가 낡아서 무거운 짐을 못 버틴대.', '어? 신호가 달라. <strong>빨간불인지 초록불인지</strong> 모르겠어.', '문이 닫혀 있어. 서로 지나가도 된다는 <strong>약속</strong>이 없대.', '도착! 약이 무사히 왔어!'][stop(s)],
      win: '선 하나를 잇는 데 <strong>시설, 약속, 자연</strong>이 다 필요했네.', mood: s => stop(s) === 4 ? 'happy' : 'wow',
      title: '열차가 왜 멈췄는지 보고 하나씩 풀어 보세요.', state: { do: [], rain: 'dry' },
      goals: [{ t: '비가 안 오는 철에 구호 열차 도착시키기', ok: s => s.rain === 'dry' && stop(s) === 4 }, { t: '장마철에도 구호 열차 도착시키기', ok: s => s.rain === 'wet' && stop(s) === 4 }],
      controls: [{ type: 'one', k: 'rain', label: '계절', options: [['dry', '비 안 오는 철'], ['wet', '장마철']] }, { type: 'many', k: 'do', max: 4, wide: true, label: '함께 할 일', options: [['bridge', '철교 고치기'], ['signal', '신호·전기 맞추기'], ['pass', '통행 약속 맺기'], ['tree', '민둥산에 나무 심기'], ['fast', '더 빠른 열차 사기'], ['sign', '역 간판 바꾸기']] }],
      scene: s => {
        const x = [44, 102, 170, 236, 300], at = stop(s), g = GATE(s), wet = s.rain === 'wet';
        return A.scene(340, 208, at === 4 ? '열차가 도착했다' : g[at][1] + ' 앞에서 열차가 멈췄다', `<g transform="translate(0 -34)"><rect width="340" height="214" fill="${wet ? '#c3cde4' : '#dff1ff'}"/><path d="M52 138L92 62L134 138Z" fill="${has(s, 'tree') ? '#8ccf7e' : '#d8b98a'}" ${A.L}/>${has(s, 'tree') ? [[78, 124], [94, 100], [110, 126]].map(([a, b]) => A.tree(a, b, { k: .72 })).join('') : ''}<path d="M0 138H142L150 214H0ZM196 138H340V214H190Z" fill="#a8d982" ${A.L}/><path d="M142 158H196L192 214H148Z" fill="#6cc8ef"/><path d="M0 138H340" stroke="${A.INK}" stroke-width="5"/><path d="M0 138H340" stroke="#fff" stroke-width="2" stroke-dasharray="6 5"/><path d="${has(s, 'bridge') ? 'M142 138L156 164L169 138L182 164L196 138' : 'M144 138L152 156M190 138L184 154'}" fill="none" stroke="#a5532e" stroke-width="4.5"/>
          <path d="M226 138V98" ${A.L}/><rect x="216" y="76" width="20" height="32" rx="6" fill="#2b2147"/><circle cx="226" cy="${has(s, 'signal') ? 100 : 84}" r="6" fill="${has(s, 'signal') ? '#4cc26c' : '#ff4d6d'}"/><path d="M286 138V100" ${A.L}/><path d="${has(s, 'pass') ? 'M286 104L304 70' : 'M286 106H254'}" stroke="#ff4d6d" stroke-width="7"/>${A.house(324, 136, { k: .8 })}${wet ? A.rain(34, 340, 130) + (has(s, 'tree') ? '' : `<path d="M88 138Q100 100 122 128L132 138Z" fill="#a5713f" ${A.L}/>`) : ''}
          <g transform="translate(${x[at] - 26} 134)"><rect x="-24" y="-24" width="24" height="22" rx="7" fill="#ffd66b" ${A.L}/><rect x="0" y="-30" width="28" height="28" rx="9" fill="#6bcf9d" ${A.L}/><circle cx="12" cy="-18" r="2.4"/><circle cx="21" cy="-18" r="2.4"/><circle cx="-14" cy="0" r="4.5"/><circle cx="8" cy="0" r="4.5"/><circle cx="21" cy="0" r="4.5"/></g></g><path d="M0 146H340V208H0Z" fill="#fff"/><path d="M0 146H340" ${A.L}/>${g.map((v, i) => A.text(i % 2 ? 188 : 24, 171 + Math.floor(i / 2) * 25, (v[2] ? '✓ ' : '✕ ') + v[1], { a: 'start', size: 16.5, c: v[2] ? '#14783a' : '#b3163a' })).join('')}`);
      },
      note: () => '한 번에 네 가지까지 할 수 있어요. 다시 누르면 빠져요.', hint: '열차가 멈춘 곳의 문제부터 풀면 돼요. 장마철에는 앞에서 안 보이던 문제가 하나 더 생겨요.'
    },
    name: {
      say: '열차를 멈춘 문들을 세 묶음으로 나눠 보자.', terms: [{ t: '기반 시설', d: '철도, 다리, 전기처럼 여러 활동을 떠받치는 시설이에요.' }, { t: '제도와 약속', d: '누가 언제 어떻게 다닐지 서로 정해 둔 규칙이에요.' }, { t: '자연환경', d: '지형, 비, 숲처럼 사람이 만들지 않은 조건이에요. 사람이 돌보는 방식에 따라 위험이 달라져요.' }],
      match: [{ q: '두 지역의 신호와 전기 방식을 똑같이 맞춘 것은?', a: 0, why: '철길이 있어도 시설이 서로 맞아야 달릴 수 있어요.' }, { q: '서로 지나가도 된다고 정한 것은?', a: 1, why: '시설이 멀쩡해도 약속이 없으면 문이 열리지 않아요.' }, { q: '산에 나무를 심어 흙이 쏟아지지 않게 한 것은?', a: 2, why: '숲이 있으면 비가 와도 흙을 붙잡아 줘요.' }]
    },
    check: {
      say: '강 건너 마을에서 약을 기다리고 있대!', ask: '약을 제때 보내려면 무엇부터 해야 할까요?', data: WG.table(['살펴본 것', '지금 모습'], [['거리', '40km'], ['통행 약속', '맺음'], ['길', '여름마다 물에 잠김'], ['약 창고', '냉장고 없음']]),
      choices: [{ t: '통행 약속을 다시 맺는다', why: '약속은 이미 되어 있어요. 아직 안 풀린 칸을 찾아보세요.' }, { t: '잠기지 않는 길과 약 냉장고를 마련한다', ok: true, why: '40km는 멀지 않아요. 막고 있는 것은 <strong>거리가 아니라 시설과 자연환경</strong>이에요.' }, { t: '거리가 머니까 포기한다', why: '40km면 차로 한 시간 안팎이에요. 정말 거리 때문일까요?' }]
    },
    keep: '지도에 선이 있어도 묻는다. 지금 이 길로 정말 갈 수 있을까?', next: '북한의 자연과 지역 특성은 협력에 어떤 영향을 줄까? 지형도와 기후 자료를 보고 함께 풀 문제를 찾아봐요.',
    source: '이 노선과 상황은 수업용으로 만든 가상 자료예요. 실제 북한 철도의 상태를 나타내지 않아요.'
  });
})();
