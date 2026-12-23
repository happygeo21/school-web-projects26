/* 큰 도시의 전기는 멀리서 온다. 보내는 길, 가까이서 만들기, 덜 쓰기 */
(function () {
  const A = WG.art, got = s => s.line * 100 + s.roof * 20 + s.save * 20, need = s => Math.max(0, 220 - got(s)), towns = s => s.line * 3;
  WG.lab({
    hook: {
      say: '오늘 밤 콘서트! 조명도 응원봉도 반짝반짝. <strong>이 전기, 어디서 왔게?</strong>',
      ask: '큰 도시 콘서트장을 밝히는 전기는 주로 어디에서 만들까요?', choices: [{ t: '콘서트장 지하' }, { t: '바로 옆 동네 발전소' }, { t: '멀리 떨어진 바닷가의 큰 발전소', ok: true }],
      after: '큰 발전소는 바닷가에 많고, 전기는 <strong>송전선을 타고</strong> 여러 마을 위를 지나와요. 그 마을 사람들은 어떤 마음일까요?', go: '콘서트장 불 켜기'
    },
    lab: {
      say: s => need(s) > 100 ? '무대가 깜깜해! 전기가 모자라.' : need(s) ? '불이 반쯤 들어왔어. 조금만 더!' : s.line === 2 ? '켜졌다! 그런데 송전탑이 <strong>마을 여섯 곳</strong> 위를 지나가네…' : '켜졌다! 마을 위 송전탑도 줄었어.',
      win: '멀리서 보내는 것 말고도 <strong>가까이서 만들고 덜 쓰는</strong> 길이 있었네!', mood: s => need(s) ? 'wow' : 'happy',
      title: '모자란 전기 220을 채워 무대를 밝혀 보세요.', state: { line: 0, roof: 0, save: 0 },
      goals: [{ t: '전기 부족을 0으로 만들어 공연 열기', ok: s => !need(s) }, { t: '새 송전선은 1개만 놓고도 공연 열기', ok: s => !need(s) && s.line <= 1 }],
      controls: [{ type: 'step', k: 'line', label: '새 송전선 <small>+100</small>', min: 0, max: 2 }, { type: 'step', k: 'roof', label: '도시 지붕 태양광과 배터리 <small>+20</small>', min: 0, max: 5 }, { type: 'step', k: 'save', label: '도시에서 아껴 쓰기 <small>+20</small>', min: 0, max: 3 }],
      scene: s => {
        const on = !need(s), k = 1 - need(s) / 220;
        return A.scene(340, 180, `송전선 ${s.line}개, 지나는 마을 ${towns(s)}곳, 부족한 전기 ${need(s)}`, `<g transform="translate(0 -40)"><rect width="340" height="220" fill="#2f2a55"/>${[[30, 62], [84, 84], [150, 56], [206, 74], [330, 66]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('')}<path d="M0 176Q40 166 84 172H340V220H0Z" fill="#54487f"/><path d="M0 186Q22 178 44 186T84 186V220H0Z" fill="#3a8fd8"/>${A.factory(48, 176, { k: .9, c: '#ffc56b' })}
          ${[0, 1].slice(0, s.line).map(i => { const y = 118 - i * 40; return `<g fill="none" stroke="#ffe27a" stroke-width="3"><path d="M72 ${y + 18}Q100 ${y + 26} 118 ${y}Q146 ${y + 18} 172 ${y}Q198 ${y + 18} 236 ${y + 10}"/></g>${[118, 172].map(x => `<path d="M${x - 9} ${178 + i * 2}L${x} ${y - 8}L${x + 9} ${178 + i * 2}M${x - 12} ${y}H${x + 12}M${x - 7} ${y + 26}H${x + 7}" fill="none" stroke="#d9d3ee" stroke-width="3"/>`).join('')}`; }).join('')}${Array.from({ length: 6 }, (_, i) => A.house(98 + i * 20, 204, { k: .62, roof: i < towns(s) ? '#ff8496' : '#9be3b0' })).join('')}
          <g transform="translate(276 184)"><path d="M-46 0V-52H46V0Z" fill="${on ? '#fff3a8' : '#6d6399'}" ${A.L}/><path d="M-52 -50Q0 -92 52 -50Z" fill="#8f7bff" ${A.L}/>${[-26, 0, 26].map(x => `<path d="M${x} -48L${x - 13} 0H${x + 13}Z" fill="#fff" opacity="${(k * .85).toFixed(2)}"/>`).join('')}${A.person(-14, 0, { k: .85, c: '#ff8aa0', hair: '#ffd23f' })}${A.person(12, 0, { k: .85, c: '#6cc8ef', hair: '#c09bf0' })}</g>${Array.from({ length: s.roof }, (_, i) => `<g transform="translate(${236 + i * 19} 112)"><path d="M-8 0L-5 -10H9L6 0Z" fill="#5f8dff" ${A.L}/></g>`).join('')}${A.text(48, 212, '바닷가', { c: '#fff' })}${A.text(276, 212, '도시', { c: '#fff' })}</g>`) + WG.nums([['모자란 전기', need(s), !need(s)], ['송전선이 지나는 마을', towns(s) + '곳', towns(s) > 3 ? false : undefined]]);
      },
      note: () => '공연은 밤이라 태양광은 낮에 만든 전기를 배터리에 담아 써요.', hint: '송전선 1개로 100이 와요. 남은 120을 지붕 태양광과 아껴 쓰기로 나눠 채워 보세요.'
    },
    name: {
      say: '전기에도 길이 있고, 동네가 있어.', terms: [{ t: '송전', d: '발전소에서 만든 전기를 높은 전압으로 멀리 보내는 거예요. 송전탑과 송전선이 필요해요.' }, { t: '분산형 전원', d: '전기를 쓰는 곳 가까이에 흩어져 있는 작은 발전 시설이에요. 지붕 태양광이 한 예예요.' }],
      match: [{ q: '바닷가 발전소 전기를 산 넘고 마을 지나 도시로 보낸 것은?', a: 0, why: '전기를 쓰는 곳과 <strong>불편을 겪는 곳</strong>이 달라질 수 있어요.' }, { q: '도시 건물 지붕마다 태양광을 올린 것은?', a: 1, why: '가까이서 만들어 쓰면 먼 길을 덜 지나요. 대신 날씨와 자리의 영향을 받아요.' }]
    },
    check: {
      say: '다른 도시에서 연락이 왔어. 여긴 사정이 조금 달라.', ask: '이 도시에 가장 알맞은 방법은?', data: WG.table(['달섬시의 사정', ''], [['바닷가 발전소', '전기가 남아돎'], ['송전선', '이미 꽉 차서 더 못 보냄'], ['도시', '저녁마다 전기가 모자람']]),
      choices: [{ t: '바닷가에 발전소를 하나 더 짓는다', why: '지금도 남아돌아요. 만들어도 <strong>보낼 길</strong>이 없어요.' }, { t: '도시 안에서 만들고, 저녁에 덜 쓰게 한다', ok: true, why: '막힌 곳은 발전소가 아니라 <strong>길</strong>이에요. 길을 덜 쓰는 방법이 먼저 도움이 돼요.' }, { t: '발전소 가까운 마을에서 전기를 더 쓰게 한다', why: '남는 전기는 줄겠지만 저녁에 도시가 모자란 건 그대로예요.' }]
    },
    keep: '불을 켤 때 떠올린다. 이 전기는 어디에서, 누구 동네를 지나왔을까?', next: '탄소중립 전기, 무엇으로 어디서 만들까? 지역마다 해와 바람, 쓰는 양을 지도로 견줘 봐요.'
  });
})();
