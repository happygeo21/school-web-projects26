/* 유명해질수록 임대료와 소음이 오른다. 규칙 두 개로 균형을 찾는다 */
(function () {
  const A = WG.art, has = (s, r) => s.rule.includes(r), visit = s => 100 + 50 * s.fame, rent = s => Math.max(100, 100 + 15 * s.fame - (has(s, 'cap') ? 30 : 0));
  const craft = s => Math.min(20, Math.round(20 - (rent(s) - 100) / 5 + (has(s, 'lend') ? 3 : 0))), noise = s => Math.max(0, 15 * s.fame - (has(s, 'quiet') ? 25 : 0)), live = s => 80 - noise(s) - (20 - craft(s));
  WG.lab({
    hook: {
      say: '찰칵! 오래된 공방 골목이 내 사진 한 장으로 <strong>핫플레이스</strong>가 됐어. 다들 좋아하겠지?',
      ask: '1년 뒤, 원래 있던 공방 20곳은 어떻게 됐을까요?', choices: [{ t: '손님이 늘어 모두 그대로 있다' }, { t: '몇 곳은 골목을 떠났다', ok: true }, { t: '두 배로 늘었다' }],
      after: '손님이 늘자 <strong>가게 빌리는 값</strong>도 올랐거든요. 사진을 찍으러 온 바로 그 풍경이 사라질 수도 있어요.', go: '골목 살려 보기'
    },
    lab: {
      say: s => craft(s) < 16 ? '어? 망치 소리가 안 들려. 공방이 <strong>카페로 바뀌고</strong> 있어.' : live(s) < 60 ? '주민들이 창문을 꼭 닫았어. 밤에도 찰칵 소리가 나거든.' : s.fame ? '사람도 오고 골목도 살아 있네!' : '조용한 골목이야. 먼저 소문을 좀 내 볼까?',
      win: '사진에 안 찍힌 <strong>공방과 주민</strong>을 지켰더니 골목다움이 남았어.', mood: s => craft(s) < 16 || live(s) < 60 ? 'wow' : 'happy',
      title: '사람은 부르고, 골목다움은 지켜 보세요.', state: { fame: 0, rule: [] },
      goals: [{ t: '하루 방문객을 200명 이상으로', ok: s => visit(s) >= 200 }, { t: '방문객 200명 이상, 공방 16곳 이상, 주민 만족 60점 이상', ok: s => visit(s) >= 200 && craft(s) >= 16 && live(s) >= 60 }],
      controls: [{ type: 'range', k: 'fame', label: '골목 알리기', min: 0, max: 4, show: v => ['안 함', '조금', '제법', '많이', '온 세상에'][v] }, { type: 'many', k: 'rule', max: 2, wide: true, label: '골목 약속', options: [['cap', '임대료 천천히 올리기'], ['quiet', '밤에는 조용히'], ['lend', '빈집을 공방에 빌려주기'], ['photo', '포토존 더 만들기']] }],
      scene: s => {
        const n = Math.round(craft(s) / 2), cam = Math.min(12, s.fame * 3);
        return A.scene(340, 218, `방문객 ${visit(s)}명, 공방 ${craft(s)}곳, 주민 만족 ${live(s)}점`, `<rect width="340" height="218" fill="#fff0e2"/><path d="M0 156H340V218H0Z" fill="#e5d3f0"/><path d="M0 84H340" ${A.L}/><path d="M0 156H340" ${A.L}/>${Array.from({ length: 10 }, (_, i) => { const x = 36 + (i % 5) * 67, y = i < 5 ? 84 : 156, on = i < n; return `<g data-key="s${i}">${A.shop(x, y, { c: on ? '#c98b5a' : '#8f8aa8', wall: on ? '#fff' : '#e9e7f0', k: 1.12 })}${A.text(x, y - 43, on ? '공방' : '카페', { size: 15, c: on ? A.INK : '#6b6485' })}</g>`; }).join('')}${Array.from({ length: cam }, (_, i) => A.person(18 + i * 28, 186 + (i % 3) * 13, { k: .82, c: ['#ff8aa0', '#6aa6ff', '#ffd23f'][i % 3] })).join('')}${has(s, 'photo') ? A.at(300, 210, .9, `<path d="M-18 0V-34H18V0" fill="none" stroke="#ff4d6d" stroke-width="6"/>`) : ''}`) + WG.nums([['방문객', visit(s) + '명', visit(s) >= 200 || undefined], ['공방', craft(s) + '곳', craft(s) >= 16], ['주민 만족', live(s) + '점', live(s) >= 60]]);
      },
      note: () => '가게 그림 하나는 두 곳이에요.', hint: '두 가지 문제가 한꺼번에 생겨요. 공방이 떠나는 문제와 밤이 시끄러운 문제에 약속을 하나씩 써 보세요.'
    },
    name: {
      say: '찰칵 한 장이 하는 일, 그리고 못 하는 일.', terms: [{ t: '장소 정체성', d: '그곳에서 살고 일한 사람들이 쌓아 온, 그곳만의 느낌과 이야기예요.' }, { t: '장소 마케팅', d: '그 느낌과 이야기를 널리 알려 사람과 돈을 끌어오는 일이에요.' }],
      match: [{ q: '망치 소리와 오래된 간판이 만든 골목의 분위기는?', a: 0, why: '하루아침에 만들 수 없는 그 골목만의 색깔이에요.' }, { q: '사진과 영상으로 골목을 소문낸 것은?', a: 1, why: '잘 쓰면 골목이 살아나지만, 지나치면 알리려던 <strong>정체성이 사라질</strong> 수 있어요.' }]
    },
    check: {
      say: '바닷가 마을 ‘달포’가 드라마에 나왔대!', ask: '이 마을이 오래 사랑받으려면 무엇부터 해야 할까요?', data: WG.table(['', '드라마 전', '3년 뒤'], [['하루 방문객', '200명', '600명'], ['어부가 하는 식당', '12곳', '4곳'], ['똑같은 기념품 가게', '1곳', '11곳']]),
      choices: [{ t: '촬영지 간판을 더 크게 세운다', why: '방문객은 이미 세 배예요. 줄어든 것은 무엇인가요?' }, { t: '어부 식당이 왜 떠났는지 찾고, 남을 방법을 주민과 정한다', ok: true, why: '사라진 것은 방문객이 아니라 <strong>달포다움</strong>이에요. 주민이 버틸 수 있어야 이야기도 이어져요.' }, { t: '방문객을 아예 막는다', why: '방문객이 주는 수입도 함께 끊겨요. 지키면서 맞이할 길을 먼저 찾아봐요.' }]
    },
    keep: '사진에 찍힌 것만큼 안 찍힌 것도 본다. 이 풍경을 만든 사람은 지금 어디 있을까?', next: '사람들은 왜 같은 골목에서 사진을 찍을까? 골목 사진에서 찍힌 것과 안 찍힌 것을 나눠 봐요.'
  });
})();
