/* 지도 세 장을 겹쳐야 급한 곳이 보인다 */
(function () {
  const A = WG.art, Z = { A: ['공장 단지', 41, 20, 0, 'M8 8H116V96L8 112Z'], B: ['오래된 골목', 39, 620, 0, 'M116 8H232V104L116 96Z'], C: ['큰 공원', 38, 180, 1, 'M232 8H332V120L232 104Z'], D: ['운동장', 37, 60, 0, 'M8 112L116 96L164 100V212H8Z'], E: ['강변 산책로', 36, 240, 2, 'M164 100L232 104L332 120V212H164Z'] }, P = { A: [60, 52], B: [174, 52], C: [282, 58], D: [84, 158], E: [250, 162] };
  const on = (s, k) => s.layer.includes(k), all = s => s.layer.length === 3, help = s => s.spot ? (Z[s.spot][3] ? 0 : Z[s.spot][2]) : 0;
  WG.lab({
    hook: {
      say: '나는 지도 팬케이크! 폭염 쉼터를 <strong>딱 하나</strong> 지을 수 있대. 제일 뜨거운 데가 좋겠지?',
      ask: '더위를 피하는 쉼터, 가장 더운 곳에 지으면 될까요?', choices: [{ t: '그렇다. 가장 더운 곳이 가장 급하다' }, { t: '아직 모른다. 누가 사는지도 봐야 한다', ok: true }],
      after: '온도 지도 한 장으로는 <strong>누가 더위에 힘든지</strong> 알 수 없어요. 다른 지도도 위에 얹어 볼까요?', go: '지도 겹쳐 보기'
    },
    lab: {
      say: s => s.spot && help(s) < 300 ? (s.spot === 'A' ? '여기가 41℃로 제일 뜨거워. 그런데 <strong>사는 사람이 거의 없네?</strong>' : Z[s.spot][3] ? '앗, 여기는 이미 쉼터가 있어.' : '도울 수 있는 어르신이 적어. 다른 지도도 볼까?') : help(s) >= 300 ? '620명이나 도울 수 있어!' : '지도를 한 장씩 얹고, 쉼터를 지을 곳을 눌러 봐.',
      win: '제일 뜨거운 곳은 아니었지만 <strong>제일 급한 곳</strong>이었어. 겹쳐 봐야 보이는 맛이지!', mood: s => s.spot ? (help(s) >= 300 ? 'happy' : 'hmm') : 'idle',
      title: '지도를 겹쳐 쉼터 자리를 찾아보세요.', state: { layer: ['heat'], spot: '' }, act: { put: (s, v) => { s.spot = v; } },
      goals: [{ t: '지도 세 장을 모두 겹치기', ok: all }, { t: '쉼터가 없는 곳에 지어 어르신 300명 이상 돕기', ok: s => all(s) && help(s) >= 300 }],
      controls: [{ type: 'many', k: 'layer', label: '겹칠 지도', options: [['heat', '더위'], ['old', '사는 어르신'], ['have', '이미 있는 쉼터']] }],
      scene: s => A.scene(340, 220, s.spot ? `${Z[s.spot][0]}에 쉼터를 지어 ${help(s)}명을 돕는다` : '다섯 구역 지도', `<rect width="340" height="220" fill="#fffdf4"/>${Object.entries(Z).map(([k, z]) => { const [x, y] = P[k], h = (z[1] - 35) / 6, dots = on(s, 'old') ? Math.round(z[2] / 30) : 0; return A.hot('act:put:' + k, `${z[0]}에 쉼터 짓기`, s.spot === k, `<path d="${z[4]}" fill="${on(s, 'heat') ? `rgb(255,${Math.round(236 - h * 150)},${Math.round(200 - h * 150)})` : '#f3f0e6'}" stroke="${A.INK}" stroke-width="${s.spot === k ? 5 : 2}"/>${Array.from({ length: dots }, (_, i) => `<circle cx="${x - 36 + (i % 7) * 12}" cy="${y - 32 + Math.floor(i / 7) * 11}" r="4.4" fill="#5b3df5" stroke="#fff" stroke-width="1.2"/>`).join('')}${on(s, 'have') ? Array.from({ length: z[3] }, (_, i) => A.at(x - 12 + i * 30, y + 4, .9, `<path d="M-14 0L0 -20L14 0Z" fill="#6cc8ef" ${A.L}/><path d="M-4 0L0 -8L4 0Z" fill="${A.INK}"/>`)).join('') : ''}${A.text(x, y + 22, z[0])}${on(s, 'heat') ? A.text(x, y + 40, z[1] + '℃', { size: 16 }) : ''}${s.spot === k ? A.pin(x + 38, y + 12, '★', true) : ''}`); }).join('')}`) + `<div class="legend">${on(s, 'heat') ? '<span><i style="background:#ff9050"></i>더운 곳</span>' : ''}${on(s, 'old') ? '<span><i style="background:#5b3df5"></i>어르신 30명</span>' : ''}${on(s, 'have') ? '<span><i style="background:#6cc8ef"></i>쉼터 있음</span>' : ''}</div>` + WG.nums([['새 쉼터가 도울 어르신', s.spot ? help(s) + '명' : '?', s.spot ? help(s) >= 300 : undefined]]),
      hint: '더위 지도만 보면 공장 단지가 가장 붉어요. 어르신 지도를 얹으면 점이 몰린 곳이 따로 있을 거예요.'
    },
    name: {
      say: '방금 한 일을 컴퓨터로 하면 멋진 이름이 붙어.', terms: [{ t: '지리 정보 시스템(GIS)', d: '위치가 있는 자료를 컴퓨터에 모아 지도로 만들고 분석하는 시스템이에요.' }, { t: '중첩 분석', d: '여러 지도를 겹쳐 조건에 모두 맞는 곳을 찾는 방법이에요.' }],
      match: [{ q: '더위, 어르신, 쉼터 지도를 겹쳐 알맞은 곳을 찾은 것은?', a: 1, why: '한 장에서는 안 보이던 곳이 <strong>겹치니</strong> 보였어요.' }, { q: '배달 앱이 가게와 손님 위치를 모아 지도로 보여 주고 빠른 길을 따지게 해 주는 것은?', a: 0, why: '위치 자료를 모으고, 그리고, 분석까지 하는 도구 전체를 가리켜요.' }]
    },
    check: {
      say: '이번엔 떡볶이 가게 자리를 찾아 줘!', ask: '지도 세 장을 겹쳐 표로 옮겼어요. 새 떡볶이 가게를 내기 가장 좋은 곳은?', data: WG.table(['', '학생 수', '떡볶이 가게', '임대료'], [['학교 앞', '900명', '8곳', '비쌈'], ['시장 옆', '600명', '0곳', '보통'], ['산 아래', '50명', '0곳', '쌈']]),
      choices: [{ t: '학교 앞. 학생이 가장 많으니까', why: '학생은 많지만 이미 8곳이 나눠 갖고 있어요. 다른 칸도 겹쳐 볼까요?' }, { t: '시장 옆. 학생이 많고 경쟁 가게가 없으니까', ok: true, why: '한 조건에서 1등은 아니어도 <strong>세 조건을 함께</strong> 보면 가장 알맞아요.' }, { t: '산 아래. 임대료가 가장 싸니까', why: '가게는 싸게 얻지만 떡볶이를 먹을 학생이 50명뿐이에요.' }]
    },
    keep: '지도 한 장은 한 가지만 말한다. 결정하기 전에 한 장 더 얹어 본다.', next: '지도에서 가장 진한 곳이 정말 가장 급한 곳일까? 실제 폭염 지도와 인구 지도를 겹쳐 봐요.'
  });
})();
