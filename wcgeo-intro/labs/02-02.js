/* 모래언덕은 태풍 때 모래를 내주고, 풀이 있으면 다시 모은다 */
(function () {
  const A = WG.art, wall = s => s.wall === 'yes', back = s => Math.min(9, s.dune * (1 + s.grass)), wide = (s, w = s.when) => w === 'now' ? 40 : w === 'storm' ? 30 - (wall(s) ? 8 : 0) : 30 - (wall(s) ? 8 : 0) + back(s), safe = s => wall(s) || s.dune >= 2;
  WG.lab({
    hook: {
      say: '내 가시는 풀이야. 콘크리트 벽 친구가 그러더라. <strong>“나처럼 단단해야 해변을 지키지!”</strong>',
      ask: '태풍이 지나고 1년, 어느 해변이 원래 넓이에 더 가까워졌을까요?', choices: [{ t: '콘크리트 벽을 세운 해변' }, { t: '모래언덕을 그대로 둔 해변', ok: true }],
      after: '벽은 마을 앞에서 파도를 막지만 모래를 돌려주지는 않아요. <strong>모래언덕은 어떤 일</strong>을 했을까요?', go: '해변 꾸며 보기'
    },
    lab: {
      say: s => s.when === 'now' ? '해변을 꾸미고 태풍을 불러 봐. 준비됐어?' : !safe(s) ? '으악, 마을까지 물이 들어왔어!' : s.when === 'storm' ? (wall(s) ? '마을은 무사해. 그런데 벽에 부딪힌 파도가 <strong>모래를 더 파 갔어.</strong>' : '내 모래를 내줘서 파도를 달랬어. 조금 홀쭉해졌지만!') : wide(s) >= 35 ? '풀이 바람에 날리는 모래를 붙잡아서 다시 통통해졌어!' : '1년이 지났는데 해변이 아직 좁아.',
      win: '단단하게 버티는 것보다 <strong>내주고 다시 모으는</strong> 게 내 방식이야.', mood: s => s.when === 'now' ? 'idle' : !safe(s) ? 'wow' : s.when === 'year' && wide(s) >= 35 ? 'happy' : 'hmm',
      title: '마을도 지키고 해변도 되찾아 보세요.', state: { dune: 0, grass: 0, wall: 'no', when: 'now' },
      goals: [{ t: '태풍이 와도 마을이 물에 잠기지 않기', ok: s => s.when === 'storm' && safe(s) }, { t: '1년 뒤 해변 너비 35m 이상, 마을도 무사하기', ok: s => s.when === 'year' && safe(s) && wide(s) >= 35 }],
      controls: [{ type: 'one', k: 'when', label: '언제', options: [['now', '평소'], ['storm', '태풍 직후'], ['year', '1년 뒤']] }, { type: 'range', k: 'dune', label: '모래언덕', min: 0, max: 3, show: v => ['없음', '낮게', '높게', '아주 높게'][v] }, { type: 'range', k: 'grass', label: '언덕에 심은 풀', min: 0, max: 3, show: v => ['없음', '조금', '제법', '빽빽이'][v] }, { type: 'one', k: 'wall', label: '콘크리트 벽', options: [['no', '세우지 않기'], ['yes', '세우기']] }],
      scene: s => {
        const st = s.when === 'storm', w = wide(s), edge = 128 + w * 3.4, up = !safe(s) && s.when !== 'now', dh = s.dune * 17 * (st ? .6 : 1);
        return A.scene(340, 208, `해변 너비 ${w}m, 마을 ${up ? '침수' : '무사'}`, `<rect width="340" height="208" fill="${st ? '#a9b4d2' : '#dff1ff'}"/>${st ? A.cloud(90, 36, 1, '#747da3') + A.cloud(200, 28, 1.3, '#747da3') + A.rain(34, 340, 140) : A.sun(300, 32, 14)}<path d="M0 146H74Q84 146 96 150L${edge} 168L340 208H0Z" fill="#f6d28a" ${A.L}/>${s.dune ? `<path d="M70 147C84 ${146 - dh * .4} 88 ${146 - dh * 1.25} 104 ${147 - dh * 1.25}C124 ${148 - dh * 1.2} 128 ${156 - dh * .2} 148 157Z" fill="#eec06a" ${A.L}/>${Array.from({ length: s.grass * 2 }, (_, i) => A.grass(92 + i * 6.4, 150 - dh * [.98, 1.18, 1.22, 1.14, .92, .64][i], .9)).join('')}` : ''}
          <path d="M${edge - 12} ${st ? 158 : 168}Q${edge + 10} ${st ? 142 : 162} ${edge + 26} ${st ? 156 : 168}T${edge + 66} ${st ? 154 : 168}T${edge + 106} 168T360 168V208H${edge - 12}Z" fill="#3a8fd8" opacity=".85"/>${wall(s) ? `<rect x="66" y="104" width="13" height="48" fill="#a9a2bd" ${A.L}/>` : ''}${A.house(20, 146, { k: .95 })}${A.house(50, 146, { k: .95, roof: '#6cc8ef' })}${up ? '<rect x="0" y="126" width="74" height="26" fill="#3a8fd8" opacity=".62"/>' : ''}<path d="M130 188H${edge - 4}M130 182V194M${edge - 4} 182V194" stroke="${A.INK}" stroke-width="2.5"/>${A.tag((126 + edge) / 2, 188, `${w}m`, { bg: w >= 35 ? '#dff6e4' : '#ffe6ea' })}`) + WG.nums([['해변 너비', w + 'm', s.when === 'year' ? w >= 35 : undefined], ['마을', up ? '잠김' : '무사', s.when === 'now' ? undefined : !up]]);
      },
      note: () => '실제 해변은 파도 방향, 강이 나르는 모래, 방파제의 영향도 받아요.', hint: '벽은 마을을 지키지만 모래를 더 잃게 해요. 벽 없이 언덕을 높게 쌓고 풀을 심어 보세요.'
    },
    name: {
      say: '모래가 왔다 갔다 하는 일에도 이름이 있지.', terms: [{ t: '해안 사구', d: '바람에 날린 모래가 해변 뒤에 쌓여 만들어진 언덕이에요.' }, { t: '침식', d: '파도나 바람, 강물이 땅을 깎아 내는 거예요.' }, { t: '퇴적', d: '옮겨 온 모래나 흙이 내려앉아 쌓이는 거예요.' }],
      match: [{ q: '태풍 파도가 해변의 모래를 깎아 간 것은?', a: 1, why: '너비가 40m에서 30m로 줄었어요.' }, { q: '1년 동안 모래가 돌아와 다시 쌓인 것은?', a: 2, why: '깎이고 쌓이는 일이 되풀이되며 해변이 살아 있어요.' }, { q: '태풍 때 모래를 내주고 평소에 다시 모아 두는 모래 창고는?', a: 0, why: '그래서 사구를 해변의 <strong>모래 저장고</strong>라고 불러요.' }]
    },
    check: {
      say: '내 위에서 노을을 보겠다고 사람들이 몰려왔어!', ask: '모래언덕도 지키고 구경도 하려면?',
      choices: [{ t: '언덕을 깎아 넓은 주차장을 만든다', why: '구경하러 온 풍경이 사라지고 모래 창고도 없어져요.' }, { t: '땅에서 띄운 나무 길을 놓고, 주차장은 마을 쪽에 둔다', ok: true, why: '사람은 구경하고, <strong>모래와 풀은 그 밑에서</strong> 계속 움직일 수 있어요.' }, { t: '벽을 세워 언덕을 가둔다', why: '모래가 오가지 못하면 언덕은 차츰 야위어요.' }]
    },
    keep: '단단한 것만 튼튼한 게 아니다. 자연은 내주고 되찾으며 버틴다.', next: '절경에 전망대를 세우면 누가 웃고 누가 울까? 실제 해안 관광지의 앞뒤 사진을 견줘 봐요.'
  });
})();
