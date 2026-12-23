/* 빗물이 배수 한도를 넘으면 낮은 곳의 집부터 잠긴다 */
(function () {
  const A = WG.art, over = s => Math.max(0, s.rain - 30 - 20 * s.pump), flood = s => Math.round(s.low * Math.min(1, over(s) / 60));
  WG.lab({
    hook: {
      say: '난 어젯밤 두 마을에 <strong>똑같이 90mm</strong>를 내렸어. 그런데 왜 한 마을에서만 난리가 났지?',
      ask: '두 마을의 피해가 달랐던 까닭은?',
      choices: [{ t: '뉴스가 비의 양을 잘못 전했을 것이다' }, { t: '집이 있는 자리와 준비가 달랐을 것이다', ok: true }, { t: '한 마을이 운이 나빴을 뿐이다' }],
      after: '비의 양은 같아요. 그렇다면 <strong>비 말고 무엇이</strong> 달랐을까요? 마을을 직접 바꿔 보면 보여요.'
    },
    lab: {
      say: s => flood(s) > 60 ? '으악, 집이 이렇게 많이 잠겼어. 내 탓만은 아니라고!' : flood(s) > 20 ? '조금 나아졌는데 아직 물이 고여.' : '이 정도면 나도 마음이 놓여.',
      win: '비는 <strong>그대로 쏟아졌는데</strong> 피해가 줄었어. 네가 바꾼 건 비가 아니라 마을이야!',
      mood: s => flood(s) > 60 ? 'wow' : flood(s) > 20 ? 'hmm' : 'happy',
      title: '비를 막을 수는 없어요. 마을을 바꿔 보세요.',
      state: { rain: 90, low: 100, pump: 0 },
      goals: [{ t: '비 90mm가 와도 잠긴 집을 20채 이하로', ok: s => s.rain >= 90 && flood(s) <= 20 }, { t: '비 150mm가 와도 잠긴 집을 20채 이하로', ok: s => s.rain >= 150 && flood(s) <= 20 }],
      controls: [
        { type: 'range', k: 'rain', label: '비', min: 0, max: 150, step: 10, unit: 'mm' },
        { type: 'range', k: 'low', label: '하천 옆 낮은 땅의 집', min: 0, max: 100, step: 10, unit: '채' },
        { type: 'range', k: 'pump', label: '빗물 펌프장', min: 0, max: 3, unit: '곳' }],
      scene: s => {
        const lv = Math.min(1, over(s) / 60), low = s.low / 10, wet = Math.round(flood(s) / 10), y = 196 - lv * 30;
        return A.scene(340, 220, `비 ${s.rain}mm, 낮은 땅의 집 ${s.low}채, 잠긴 집 ${flood(s)}채`, `<rect width="340" height="220" fill="${s.rain > 80 ? '#b9c3dd' : '#dff1ff'}"/>${A.cloud(70, 34, 1, s.rain > 80 ? '#8790b3' : '#fff')}${A.cloud(170, 28, 1.2, s.rain > 80 ? '#747da3' : '#fff')}${A.cloud(275, 36, 1, s.rain > 80 ? '#8790b3' : '#fff')}
          <path d="M0 112L150 112Q176 112 190 150L204 196H340V220H0Z" fill="#a8d982" ${A.L}/>${A.rain(Math.round(s.rain / 3), 340, 180)}
          ${Array.from({ length: 10 }, (_, i) => i < 10 - low ? A.house(20 + (i % 5) * 30, i < 5 ? 112 : 146, { k: .78 }) : '').join('')}
          ${Array.from({ length: low }, (_, i) => A.house(220 + (i % 5) * 25, i < 5 ? 197 : 172, { k: .72, roof: i < wet ? '#7d8bb0' : '#ffb74d' })).join('')}
          <rect x="196" y="${y}" width="144" height="${220 - y}" fill="#3a8fd8" opacity=".62"/>${Array.from({ length: s.pump }, (_, i) => `<g transform="translate(${184 - i * 24} 212)"><circle r="10" fill="#ffd23f" ${A.L}/><g class="spin"><path d="M0 -6V6M-6 0H6" stroke="${A.INK}" stroke-width="3"/></g></g>`).join('')}`) + WG.nums([['잠긴 집', flood(s) + '채', flood(s) <= 20], ['빠지지 못한 비', over(s) + 'mm']]);
      },
      note: () => '집 그림 하나는 10채예요. 옮긴 집은 언덕 위에 다시 지어요.',
      hint: '비가 아주 많이 오면 펌프장만으로는 모자라요. 낮은 땅의 집 수도 함께 줄여 보세요.'
    },
    name: {
      say: '내가 내린 비만으로는 재해가 안 돼. 세 가지가 만나야 해.',
      terms: [{ t: '위해 요인', d: '피해를 일으킬 수 있는 자연 현상. 큰비, 태풍, 지진 같은 것이에요.' }, { t: '노출', d: '그 현상이 미치는 자리에 사람과 건물이 놓여 있는 정도예요.' }, { t: '취약성', d: '대비가 모자라 같은 일을 겪어도 더 크게 다치기 쉬운 정도예요.' }],
      match: [{ q: '‘하천 옆 낮은 땅의 집’을 줄인 것은 무엇을 줄인 걸까요?', a: 1, why: '물이 차는 자리에서 집을 뺐으니 <strong>노출</strong>이 줄었어요.' }, { q: '‘빗물 펌프장’을 늘린 것은 무엇을 줄인 걸까요?', a: 2, why: '같은 비에도 버틸 준비를 갖췄으니 <strong>취약성</strong>이 줄었어요.' }]
    },
    check: {
      say: '이번엔 다른 두 동네야. 나는 둘 다 120mm를 내렸어.', ask: '두 동네에서 다친 사람 수가 크게 달랐던 까닭을 가장 잘 설명한 것은?',
      data: WG.table(['', '햇살동', '노을동'], [['비', '120mm', '120mm'], ['물길 옆에 사는 사람', '600명', '600명'], ['대피 문자를 받고 피한 사람', '540명', '90명']]),
      choices: [{ t: '노을동은 위해 요인이 더 컸다', why: '비는 두 동네 모두 120mm예요. 위해 요인은 같아요.' }, { t: '노을동은 물길 옆에 사는 사람이 더 많았다', why: '물길 옆에 사는 사람은 두 동네 모두 600명이에요. 노출은 같아요.' }, { t: '노을동은 대피가 어려워 취약성이 더 컸다', ok: true, why: '비도 노출도 같은데 <strong>피한 사람 수</strong>가 540명과 90명으로 달라요. 문자, 대피소, 돕는 사람 같은 준비의 차이예요.' }]
    },
    keep: '자연 현상이 곧 재해는 아니다. 누가 어디에 살고 얼마나 준비했는지가 피해를 가른다.',
    next: '같은 비에도 피해가 다른 이유는? 실제 지역의 지형도와 침수 자료를 놓고 노출과 취약성을 찾아봐요.'
  });
})();
