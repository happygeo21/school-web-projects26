/* 간판은 같게, 메뉴는 마을에 맞게 */
(function () {
  const A = WG.art, P = { beef: ['소고기', '#8a4b32'], bean: ['콩', '#c79a4e'], fish: ['생선', '#f0dcb8'] }, S = { mild: ['순한 맛', '#fff2c9'], spicy: ['매운맛', '#e23c3c'], sweet: ['단맛', '#ff9db0'] };
  const T = { sun: ['햇빛 마을', 'bean', 'mild'], wind: ['바람 마을', 'fish', 'spicy'] }, like = (s, t) => 40 + (s.sign === 'one' ? 20 : 0) + (s[t + 'P'] === T[t][1] ? 20 : 0) + (s[t + 'S'] === T[t][2] ? 20 : 0);
  const pick = (t, k, label, o) => ({ type: 'one', k: t + k, label: `${T[t][0]} ${label}`, when: s => s.town === t, options: Object.entries(o).map(([a, b]) => [a, b[0]]) });
  WG.lab({
    hook: {
      say: '본사에서 두 마을에 <strong>똑같은 버거</strong>를 보내래. 어디서나 같은 맛이 최고 아니야?',
      ask: '세계 곳곳에 있는 햄버거 가게, 메뉴도 어디서나 똑같을까요?', choices: [{ t: '똑같다. 같은 회사니까' }, { t: '간판은 같아도 메뉴는 조금씩 다르다', ok: true }],
      after: '나라마다 즐기는 재료와 맛이 달라요. 새우버거가 인기인 곳도, 콩버거가 인기인 곳도 있죠. <strong>무엇은 같게, 무엇은 다르게</strong> 할까요?', go: '두 마을에 가게 열기'
    },
    lab: {
      say: s => like(s, 'sun') >= 90 && like(s, 'wind') < 90 ? '햇빛 마을은 줄을 섰어! 이 버거를 <strong>바람 마을에 그대로</strong> 보내면 될까?' : s.sign === 'own' ? '여행 온 손님이 우리 가게인 줄 모르고 지나갔어.' : '마을 소개를 읽고 재료를 골라 봐.',
      win: '간판 덕에 어디서나 알아보고, 속 재료 덕에 <strong>동네 가게</strong>가 됐어!', mood: s => like(s, s.town) >= 90 ? 'happy' : like(s, s.town) < 60 ? 'hmm' : 'idle',
      title: '두 마을 손님을 모두 웃게 해 보세요.', state: { town: 'sun', sign: 'own', sunP: 'beef', sunS: 'sweet', windP: 'beef', windS: 'sweet' },
      goals: [{ t: '한 마을에서 만족 90점 넘기', ok: s => ['sun', 'wind'].some(t => like(s, t) >= 90) }, { t: '두 마을 모두 90점 넘기', ok: s => ['sun', 'wind'].every(t => like(s, t) >= 90) }],
      controls: [{ type: 'one', k: 'sign', label: '간판과 상자', options: [['own', '마을마다 다르게'], ['one', '어디서나 같게']] }, { type: 'one', k: 'town', label: '어느 마을 메뉴를 바꿀까', options: [['sun', '햇빛 마을'], ['wind', '바람 마을']] }, pick('sun', 'P', '패티', P), pick('sun', 'S', '소스', S), pick('wind', 'P', '패티', P), pick('wind', 'S', '소스', S)],
      scene: s => A.scene(340, 214, ['sun', 'wind'].map(t => `${T[t][0]} 만족 ${like(s, t)}점`).join(', '), ['sun', 'wind'].map((t, i) => { const v = like(s, t), c = s.sign === 'one' ? '#ff5d73' : i ? '#7bd88f' : '#8f7bff'; return `<g transform="translate(${i * 170} 0)"><rect width="170" height="214" fill="${i ? '#d9f1ff' : '#fff0c9'}"/>${i ? `<path d="M0 62Q21 50 42 62T84 62T126 62T170 62V96H0Z" fill="#6cc8ef"/>` : A.sun(24, 26, 10)}<path d="M0 96H170V214H0Z" fill="${i ? '#f3dfa8' : '#f5cf86'}"/><path d="M0 96H170" ${A.L}/>
        <rect x="44" y="50" width="82" height="46" fill="#fff" ${A.L}/><path d="M76 96V68H94V96Z" fill="#7a5cc9" ${A.L}/><path d="M52 66H68V82H52ZM102 66H118V82H102Z" fill="#bfe8ff" ${A.L}/><path d="M36 52H134L124 32H46Z" fill="${c}" ${A.L}/><circle cx="85" cy="42" r="8" fill="#ffd23f" ${A.L}/><g transform="translate(85 156)"><path d="M-36 14H36Q36 26 26 26H-26Q-36 26 -36 14Z" fill="#f0ad5e" ${A.L}/><rect x="-38" y="2" width="76" height="12" rx="5" fill="${P[s[t + 'P']][1]}" ${A.L}/><path d="M-38 2Q-30 -8 -20 1Q-10 -9 0 1Q10 -9 20 1Q30 -8 38 2Z" fill="${S[s[t + 'S']][1]}" ${A.L}/><path d="M-36 -4Q-34 -34 0 -34Q34 -34 36 -4Z" fill="#f5b767" ${A.L}/></g>${[-52, 52].map((d, j) => A.person(85 + d, 184, { k: 1.05, c: ['#6aa6ff', '#ff8aa0'][j] })).join('')}${A.text(85, 205, `${T[t][0]} ${v}점`, { size: 17, c: v >= 90 ? '#14783a' : A.INK })}</g>`; }).join('') + `<path d="M170 0V214" ${A.L}/>`),
      read: s => `<p class="note">${s.town === 'sun' ? '<b>햇빛 마을</b> 고기를 안 먹는 집이 많고 순한 맛을 즐겨요.' : '<b>바람 마을</b> 바닷가라 생선이 흔하고 매운맛을 즐겨요.'}</p>`, hint: '간판은 여행자도 알아보게 똑같이, 패티와 소스는 마을 소개에 맞춰 골라 보세요.'
    },
    name: {
      say: '똑같아지는 것과 달라지는 것, 둘 다 진짜야.', terms: [{ t: '세계화', d: '사람과 물건, 문화가 국경을 넘어 이어지면서 세계가 서로 가까워지는 현상이에요.' }, { t: '현지화', d: '세계로 나간 상품이나 문화를 그 지역의 환경과 입맛에 맞게 바꾸는 거예요.' }],
      match: [{ q: '같은 간판을 단 가게가 바다 건너 두 마을에 모두 생긴 것은?', a: 0, why: '한 회사의 이름과 방식이 <strong>국경을 넘어</strong> 퍼졌어요.' }, { q: '바람 마을에서만 매운 생선버거를 내놓은 것은?', a: 1, why: '그 지역에 맞게 바꿨어요. 세계화와 현지화는 함께 일어나요.' }]
    },
    check: {
      say: '좋아하는 아이돌이 해외판 앨범을 냈대!', ask: '이 표에서 현지화에 해당하는 것만 묶은 것은?', data: WG.table(['', '해외판에서'], [['멜로디', '그대로'], ['그룹 로고', '그대로'], ['가사', '그 나라 말로'], ['영상 배경', '그 나라 축제로']]),
      choices: [{ t: '멜로디와 그룹 로고', why: '이 둘은 어디서나 같게 둔 것이에요.' }, { t: '가사와 영상 배경', ok: true, why: '그곳 팬들이 <strong>더 가깝게 느끼도록</strong> 바꾼 부분이에요.' }, { t: '네 가지 모두', why: '그대로 둔 것이 두 가지 있어요.' }]
    },
    keep: '세계를 돌아다니는 물건을 보면 묻는다. 무엇이 같고, 무엇을 바꿨을까?', next: '지역의 이름은 어떻게 세계에서 통하는 가치가 될까? 우리 지역의 이름을 단 상품을 찾아봐요.'
  });
})();
