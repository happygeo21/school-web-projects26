/* 규칙을 하나씩 더하면 경제 블록의 단계가 올라간다 */
(function () {
  const A = WG.art, has = (s, k) => s.rule.includes(k), cheese = s => has(s, 'free'), shoe = s => has(s, 'free') && has(s, 'wall'), work = s => has(s, 'people');
  WG.lab({
    hook: {
      say: '킁킁! 해 나라와 달 나라는 <strong>서로 관세를 없앴어.</strong> 그런데 트럭 두 대 중 하나는 내가 세웠지!',
      fact: '<ul class="cards"><li>해 나라에서 만든 <b>치즈 트럭</b></li><li>먼 별 나라에서 만들어 해 나라를 거쳐 온 <b>운동화 트럭</b></li></ul>',
      ask: '달 나라 국경에서 더 오래 걸리는 트럭은?', choices: [{ t: '치즈 트럭' }, { t: '운동화 트럭', ok: true }, { t: '둘 다 그냥 지나간다' }],
      after: '관세를 없앤 약속은 <strong>두 나라에서 만든 물건</strong>에만 통해요. 운동화는 바깥 나라 물건이라 어디서 왔는지 확인해야 하죠.', go: '국경 규칙 바꿔 보기'
    },
    lab: {
      say: s => shoe(s) && work(s) ? '이제 물건도 사람도 쓱쓱 지나가. 난 낮잠이나 잘까?' : shoe(s) ? '운동화도 그냥 보내도 돼. 어느 나라로 들어오든 <strong>세금이 같으니까</strong>!' : cheese(s) ? '치즈 통과! 운동화는 잠깐, 넌 세금이 싼 해 나라로 돌아온 거 아니야?' : has(s, 'wall') ? '바깥 관세만 맞추면 뭐 해. 둘 사이 관세가 그대로인걸.' : '멈춰! 치즈도 운동화도 세금 내고 가.',
      win: '규칙을 하나 더할 때마다 내 일이 줄었어. 대신 두 나라가 <strong>함께 정할 일</strong>은 늘었지.', mood: s => shoe(s) ? 'happy' : cheese(s) ? 'hmm' : 'wow',
      title: '국경 규칙을 더해 트럭과 사람을 보내 주세요.', state: { rule: [] },
      goals: [{ t: '치즈 트럭이 관세 없이 지나가기', ok: cheese }, { t: '운동화 트럭도 검사 없이 지나가기', ok: shoe }, { t: '옆 나라로 일하러 가는 사람까지 자유롭게', ok: s => shoe(s) && work(s) }],
      controls: [{ type: 'many', k: 'rule', wide: true, label: '두 나라가 정할 규칙', options: [['free', '서로 관세 없애기'], ['wall', '바깥 나라에 똑같은 관세 매기기'], ['people', '사람도 자유롭게 일하기']] }],
      scene: s => {
        const row = (y, ok, art, t, wait) => `<path d="M14 ${y}H326" stroke="#fff" stroke-width="22"/><g transform="translate(${ok ? 262 : 122} ${y + 6})">${art}</g><path d="${ok ? `M176 ${y - 17}L197 ${y - 34}` : `M176 ${y - 18}V${y + 10}`}" stroke="${ok ? '#4cc26c' : '#ff4d6d'}" stroke-width="8" stroke-linecap="round"/><circle cx="176" cy="${y - 17}" r="5.5" fill="${A.INK}"/>${A.text(ok ? 68 : 262, y + 5, t + (ok ? ' 통과' : wait), { c: ok ? '#14783a' : '#b3163a' })}`;
        return A.scene(340, 216, `치즈 ${cheese(s) ? '통과' : '멈춤'}, 운동화 ${shoe(s) ? '통과' : '멈춤'}, 사람 ${work(s) ? '통과' : '멈춤'}`, `<rect width="176" height="216" fill="#ffe7b0"/><rect x="176" width="164" height="216" fill="#c9ecd2"/>${shoe(s) ? '<rect x="5" y="5" width="330" height="206" rx="14" fill="none" stroke="#5b3df5" stroke-width="5"/>' : ''}<path d="M176 0V216" stroke="${A.INK}" stroke-width="2.5" stroke-dasharray="7 6"/>${A.text(88, 28, '해 나라', { size: 18 })}${A.text(258, 28, '달 나라', { size: 18 })}
          ${row(74, cheese(s), A.truck(0, 0, { c: '#ffd23f' }), '치즈', ' 관세')}${row(130, shoe(s), A.truck(0, 0, { c: '#8f7bff' }), '운동화', cheese(s) ? ' 검사' : ' 관세')}${row(186, work(s), A.person(-8, 4, { c: '#ff8aa0', k: 1.1 }) + A.person(12, 4, { c: '#6aa6ff', k: 1.1 }), '일할 사람', ' 멈춤')}`);
      },
      note: () => '관세는 다른 나라 물건이 들어올 때 매기는 세금이에요. 별 나라 운동화에 해 나라는 2%, 달 나라는 10%를 매겨요.', hint: '운동화를 세운 까닭은 두 나라가 바깥 물건에 매기는 관세가 달라서예요. 그 차이를 없애면 검사할 까닭도 사라져요.'
    },
    name: {
      say: '규칙이 하나씩 늘 때마다 이름도 바뀌어.', terms: [{ t: '자유 무역 협정', d: '회원국끼리 관세를 없애거나 낮춰요. 바깥 나라에 매기는 관세는 저마다 달라요. FTA라고도 해요.' }, { t: '관세 동맹', d: '회원국끼리 관세를 없애고, 바깥 나라에는 똑같은 관세를 매겨요.' }, { t: '공동 시장', d: '관세 동맹에 더해 사람과 돈도 회원국 사이를 자유롭게 오가요.' }],
      match: [{ q: '치즈는 지나갔지만 운동화는 검사를 받던 때는?', a: 0, why: '바깥 관세가 서로 달라서 <strong>어디서 만든 물건인지</strong> 확인해야 했어요.' }, { q: '운동화까지 검사 없이 지나갔지만 일하러 가는 사람은 멈춰 있던 때는?', a: 1, why: '물건의 벽은 사라졌지만 사람은 아직 자유롭지 않았어요.' }]
    },
    check: {
      say: '학교 매점에서도 비슷한 일이 벌어졌대. 킁킁.', ask: '햇살고와 구름고가 맺은 약속은 어느 단계와 가장 비슷할까요?', data: WG.table(['', '햇살고 매점', '구름고 매점'], [['서로의 빵', '세금 없음', '세금 없음'], ['다른 학교 빵', '100원', '500원']]),
      choices: [{ t: '자유 무역 협정', ok: true, why: '서로는 세금이 없지만 <strong>바깥 빵에 매기는 세금이 달라요.</strong> 다른 학교 빵이 햇살고를 거쳐 구름고로 갈 수도 있으니 검사가 필요해요.' }, { t: '관세 동맹', why: '바깥 빵에 매기는 세금이 두 학교에서 같은가요?' }, { t: '공동 시장', why: '사람이 자유롭게 오가며 일한다는 말은 표에 없어요.' }]
    },
    keep: '한 팀이 되면 안쪽 벽은 낮아진다. 그럼 팀 밖의 나라에는 벽이 어떻게 보일까?', next: '우리끼리 관세를 없애면 팀 밖의 나라는 어떻게 될까? 실제 경제 블록의 지도를 펴고 안과 밖을 견줘 봐요.'
  });
})();
