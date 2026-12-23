/* 노인 비율과 노령화 지수는 분모가 다르다 */
(function () {
  const A = WG.art, OLD = 30, all = s => s.kid + s.adult + OLD, rate = s => Math.round(OLD / all(s) * 1000) / 10, idx = s => Math.round(OLD / s.kid * 100), C = ['#ffd23f', '#6aa6ff', '#ff8aa0'];
  WG.lab({
    hook: {
      say: '우리 꼬투리 마을에 <strong>청년 20명</strong>이 이사 왔어! 이제 젊은 마을이 된 거지?',
      fact: WG.nums([['아이', '10명'], ['어른', '60명'], ['어르신', '30명']]), ask: '청년 20명이 더 왔어요. 고령화를 나타내는 숫자는 모두 낮아질까요?',
      choices: [{ t: '모두 낮아진다' }, { t: '낮아지는 것도, 꿈쩍 않는 것도 있다', ok: true }, { t: '모두 그대로다' }],
      after: '고령화를 재는 숫자는 하나가 아니에요. <strong>무엇과 견주느냐</strong>에 따라 다르게 움직여요.', go: '마을 사람 바꿔 보기'
    },
    lab: {
      say: s => s.adult > 60 && s.kid === 10 ? '어른이 늘었더니 비율은 내려갔어. 그런데 <strong>노령화 지수는 꿈쩍도 안 하네?</strong>' : s.kid > 10 ? '아이가 늘자 노령화 지수가 뚝 떨어졌어!' : '어르신은 늘 30명이야. 아이와 어른 수를 움직여 봐.',
      win: '비율은 <strong>전체</strong>와, 지수는 <strong>아이</strong>와 견주는 숫자였어. 그래서 따로 놀았구나.', mood: s => idx(s) <= 200 ? 'happy' : s.adult > 60 ? 'hmm' : 'idle',
      title: '두 숫자를 하나씩 낮춰 보세요.', state: { kid: 10, adult: 60 },
      goals: [{ t: '아이는 10명 그대로 두고 노인 비율을 25% 이하로', ok: s => s.kid === 10 && rate(s) <= 25 }, { t: '노령화 지수를 200 이하로', ok: s => idx(s) <= 200 }],
      controls: [{ type: 'range', k: 'kid', label: '아이 (0~14세)', min: 5, max: 30, step: 5, unit: '명' }, { type: 'range', k: 'adult', label: '어른 (15~64세)', min: 40, max: 100, step: 10, unit: '명' }],
      scene: s => { const list = [...Array(s.kid).fill(0), ...Array(s.adult).fill(1), ...Array(OLD).fill(2)]; return A.scene(340, 226, `아이 ${s.kid}명, 어른 ${s.adult}명, 어르신 30명`, `<rect width="340" height="226" fill="#e4f8d4"/>${list.map((g, i) => A.person(17 + (i % 18) * 18, 32 + Math.floor(i / 18) * 26, { c: C[g], k: g ? .84 : .66, hair: g === 2 ? '#fff' : g ? '#544a78' : '' })).join('')}`) + `<div class="legend"><span><i style="background:${C[0]}"></i>아이</span><span><i style="background:${C[1]}"></i>어른</span><span><i style="background:${C[2]}"></i>어르신</span></div>` + WG.nums([['노인 비율', rate(s) + '%', rate(s) <= 25 || undefined], ['노령화 지수', idx(s), idx(s) <= 200 || undefined]]); },
      note: s => `노인 비율은 전체 ${all(s)}명 가운데 30명, 노령화 지수는 아이 ${s.kid}명에 견준 어르신 30명이에요.`, hint: '노령화 지수에는 어른 수가 들어가지 않아요. 아이 수를 움직여 보세요.'
    },
    name: {
      say: '비슷해 보이지만 견주는 상대가 달라.', terms: [{ t: '노인 비율', d: '전체 인구 100명 가운데 65세 이상이 몇 명인지 나타내요.' }, { t: '노령화 지수', d: '0~14세 유소년 100명에 견주어 65세 이상이 몇 명인지 나타내요.' }],
      match: [{ q: '청년이 이사 오자 바로 낮아진 숫자는?', a: 0, why: '전체 인구가 늘어 30명이 차지하는 <strong>몫</strong>이 작아졌어요.' }, { q: '청년이 아무리 와도 꿈쩍하지 않은 숫자는?', a: 1, why: '아이와 어르신만 견주니까요. 그렇다고 마을이 하나도 안 변한 건 아니에요.' }]
    },
    check: {
      say: '두 나라 인구표야. 나처럼 셋으로 나눠서 봐!', ask: '표를 바르게 읽은 것은?', data: WG.table(['100명 가운데', '해 나라', '달 나라'], [['유소년', '20명', '10명'], ['청장년', '60명', '75명'], ['노년', '20명', '15명']]),
      choices: [{ t: '두 숫자 모두 해 나라가 높다', why: '노인 비율은 해 나라가 높아요. 노령화 지수는 20÷20, 15÷10으로 구해 볼까요?' }, { t: '노인 비율은 해 나라가, 노령화 지수는 달 나라가 높다', ok: true, why: '비율은 20%와 15%, 지수는 <strong>100과 150</strong>이에요. 어떤 숫자를 고르느냐에 따라 순위가 뒤집혀요.' }, { t: '두 숫자 모두 달 나라가 높다', why: '달 나라의 노년은 100명 가운데 15명이에요. 비율은 해 나라보다 낮죠.' }]
    },
    keep: '숫자를 만나면 묻는다. 무엇을 무엇과 견준 걸까?', next: '예산이 한 번뿐이라면 학교와 병원 중 어디에 먼저 쓸까? 나라마다 다른 인구 구조를 보고 정해 봐요.'
  });
})();
