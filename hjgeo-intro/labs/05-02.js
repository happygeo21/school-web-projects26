/* 바다의 규칙은 해안에서 떨어진 거리로 정해진다. 단위 해리, 해안선을 기선으로 단순화 */
(function () {
  const A = WG.art, d = s => [s.ship, s.gap - s.ship], zone = s => { const [a, b] = d(s); if (a <= 12) return 'ta'; if (b <= 12) return 'tb'; const x = a <= 200, y = b <= 200; return x && y ? 'both' : x ? 'ea' : y ? 'eb' : 'high'; };
  const Z = { ta: ['해 나라 영해', '해 나라만'], tb: ['달 나라 영해', '달 나라만'], ea: ['해 나라 경제 수역', '해 나라 허가 필요'], eb: ['달 나라 경제 수역', '달 나라 허가 필요'], both: ['두 수역이 겹친 곳', '두 나라가 함께 정해야 함'], high: ['공해', '어느 나라 허가도 필요 없음'] };
  WG.lab({
    hook: {
      say: '나는 겨울마다 국경 위를 날아와. <strong>여권 검사는 받아 본 적 없어.</strong> 배는 어때?',
      ask: '바다에도 나라마다 정해진 경계가 있을까요?', choices: [{ t: '없다. 바다는 모두의 것이니까' }, { t: '있다. 해안에서 떨어진 거리에 따라 규칙이 다르다', ok: true }, { t: '있다. 바다 전체를 반씩 나눈다' }],
      after: '물 위에 선은 안 보여도, 배는 <strong>해안에서 얼마나 떨어졌는지</strong>에 따라 할 수 있는 일이 달라져요.', go: '배 띄워 보기'
    },
    lab: {
      say: s => ({ ta: '해안 코앞이야. 해 나라 법을 따라야 해.', tb: '달 나라 해안 코앞이야. 조심!', ea: '지나가는 건 괜찮은데 <strong>물고기는 허락</strong>받아야 해.', eb: '지나가는 건 괜찮은데 <strong>물고기는 허락</strong>받아야 해.', both: '어라, 두 나라가 다 <strong>우리 바다</strong>라고 하네?', high: '드디어 어느 나라 바다도 아닌 곳!' })[zone(s)],
      win: '우리나라와 이웃 나라 사이 바다는 좁아서 <strong>겹치는 곳</strong>이 많대. 그래서 이야기를 나눠 정해야 해.', mood: s => zone(s) === 'both' ? 'hmm' : zone(s) === 'high' ? 'happy' : 'idle',
      title: '다른 나라에서 온 고깃배를 움직여 보세요.', state: { ship: 6, gap: 500 },
      goals: [{ t: '어느 나라 허가도 없이 고기잡이할 수 있는 바다 찾기', ok: s => zone(s) === 'high' }, { t: '두 나라를 가깝게 옮긴 뒤, 두 수역이 겹친 곳에 배 두기', ok: s => zone(s) === 'both' }],
      controls: [{ type: 'range', k: 'ship', label: '해 나라에서 배까지', min: 0, max: 300, step: 2, unit: '해리' }, { type: 'range', k: 'gap', label: '두 나라 사이 거리', min: 300, max: 500, step: 20, unit: '해리' }],
      scene: s => {
        const k = 276 / 500, L0 = 32, R0 = L0 + s.gap * k, X = v => L0 + v * k, z = zone(s), x = X(s.ship);
        return A.scene(340, 220, `배는 ${Z[z][0]}에 있다. 해 나라에서 ${s.ship}해리, 달 나라에서 ${s.gap - s.ship}해리`, `<rect width="340" height="220" fill="#e4f6ff"/><rect x="${L0}" width="${200 * k}" height="164" fill="#ff9fb2" opacity=".5"/><rect x="${R0 - 200 * k}" width="${200 * k}" height="164" fill="#ffd23f" opacity=".5"/><rect x="${L0}" width="${12 * k + 3}" height="164" fill="#ff5d73"/><rect x="${R0 - 12 * k - 3}" width="${12 * k + 3}" height="164" fill="#e0a300"/><path d="M0 0H${L0 - 4}Q${L0 + 5} 40 ${L0 - 2} 80T${L0} 164H0Z" fill="#9be3b0" ${A.L}/><path d="M340 0H${R0 + 4}Q${R0 - 5} 40 ${R0 + 2} 80T${R0} 164H340Z" fill="#9be3b0" ${A.L}/>${A.text(15, 86, '해', { size: 20 })}${A.text((R0 + 346) / 2, 86, '달', { size: 20 })}
          <path d="M80 34Q88 22 96 34Q104 22 112 34" fill="none" stroke="${A.INK}" stroke-width="3.5" stroke-linecap="round"/><g transform="translate(${x} 96)"><path d="M-17 0H17L11 13H-11Z" fill="#fff" ${A.L}/><path d="M0 0V-24L14 -8H0" fill="#5f8dff" ${A.L}/></g><path d="M${x} 112V140" stroke="${A.INK}" stroke-width="2" stroke-dasharray="4 4"/>${A.tag(WG.clamp(x, 92, 248), 150, Z[z][0], { bg: '#fff' })}<path d="M0 164H340V220H0Z" fill="#fff"/><path d="M0 164H340" ${A.L}/><rect x="14" y="176" width="14" height="14" rx="4" fill="#ff5d73" ${A.L}/>${A.text(34, 189, '영해 12해리까지', { a: 'start' })}<rect x="172" y="176" width="14" height="14" rx="4" fill="#ffcfd8" ${A.L}/>${A.text(192, 189, '경제 수역 200해리', { a: 'start' })}${A.text(170, 212, '1해리는 1,852m')}`) + WG.table(['배가 할 일', '규칙'], [['그냥 지나가기', z[0] === 't' ? '평화롭게 지나가면 됨' : '할 수 있음'], ['물고기 잡기', Z[z][1]]]);
      },
      note: () => '실제 바다에서는 여러 나라의 협정과 물고기를 보호하는 규칙도 함께 지켜야 해요.', hint: '어느 해안에서든 200해리보다 멀어야 공해예요. 두 나라 거리가 400해리보다 짧으면 공해가 사라지고 두 수역이 겹쳐요.'
    },
    name: {
      say: '안 보이는 선에도 이름이 있어.', terms: [{ t: '영해', d: '해안의 기준선에서 12해리까지 둘 수 있는 바다예요. 그 나라의 주권이 미쳐요.' }, { t: '배타적 경제 수역', d: '기준선에서 200해리까지 가운데 영해를 뺀 바다예요. 물고기나 자원을 그 나라가 먼저 쓸 권리가 있어요.' }],
      match: [{ q: '다른 나라 배가 지나갈 수는 있지만 물고기는 허가받아야 잡는 곳은?', a: 1, why: '나라의 땅처럼 다 막는 게 아니라 <strong>경제 활동의 권리</strong>를 갖는 곳이에요.' }, { q: '해안에서 5해리 떨어져 그 나라 주권이 미치는 바다는?', a: 0, why: '12해리 안쪽이에요.' }]
    },
    check: {
      say: '내 겨울 집 이야기야. 나는 두 지역을 오가며 살거든.', ask: '두루미를 지키려면 어떻게 하는 것이 좋을까요?', data: WG.table(['', '5년 전', '지금'], [['동쪽 지역 습지', '100ha', '100ha'], ['서쪽 지역 습지', '100ha', '40ha'], ['찾아온 두루미', '800마리', '450마리']]),
      choices: [{ t: '동쪽 지역은 잘 지켰으니 지금처럼만 하면 된다', why: '동쪽 지역 습지는 그대로인데 두루미는 줄었어요. 두루미가 동쪽 지역에만 사나요?' }, { t: '두 지역이 함께 조사하고 습지를 같이 돌본다', ok: true, why: '두루미의 집은 <strong>두 지역에 걸쳐</strong> 있어요. 한쪽만 지켜서는 돌아오지 않아요.' }, { t: '두루미를 동쪽 지역에 가두어 기른다', why: '철새는 계절마다 옮겨 다녀야 살 수 있어요.' }]
    },
    keep: '선은 사람이 긋지만 바다와 새는 이어져 있다. 그래서 함께 정해야 한다.', next: '접경지역과 동아시아의 공존에 무엇이 필요할까? 지도에서 여러 나라가 함께 쓰는 곳을 찾아봐요.',
    source: '영해 12해리와 배타적 경제 수역 200해리는 유엔 해양법 협약의 기준이에요. 나라, 습지, 두루미 숫자는 수업용 가상 자료예요.'
  });
})();
