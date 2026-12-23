/* 같은 뜬 집이라도 툰드라와 열대에서 까닭이 다르다 */
(function () {
  const A = WG.art, tilt = s => Math.max(0, 8 - 3 * s.high), warm = s => 22 - 3 * s.win, wet = s => 95 - 8 * s.high - 8 * s.win, W = ['아주 작게', '작게', '크게', '아주 크게'], ok = { cold: s => tilt(s) <= 2 && warm(s) >= 18, hot: s => wet(s) <= 70 };
  WG.lab({
    hook: {
      say: '내 다리가 왜 이렇게 기냐고? 추운 북쪽에도, 더운 적도에도 <strong>나처럼 떠 있는 집</strong>이 있거든.',
      ask: '툰드라의 집과 열대의 집은 둘 다 바닥이 떠 있어요. 까닭도 같을까요?', choices: [{ t: '같다. 둘 다 벌레를 피하려고' }, { t: '다르다. 땅과 날씨가 다르니까', ok: true }, { t: '멋있어 보이려고' }],
      after: '모양은 같은데 <strong>까닭은 다르대요.</strong> 두 곳에 집을 지어 보면 알 수 있어요.', go: '집 지어 보기'
    },
    lab: {
      say: s => s.at === 'cold' ? (tilt(s) > 2 ? '어어, 집이 기운다! 난로 열기에 <strong>언 땅이 녹고</strong> 있어.' : warm(s) < 18 ? '집은 똑바른데 덜덜, 너무 추워. 창이 너무 큰가?' : '똑바르고 따뜻해! 이대로 적도에 지어도 될까?') : wet(s) > 70 ? '푹푹 찐다. 빗물도 튀고 <strong>눅눅해.</strong> 바람이 지나가면 좋겠어.' : '바람이 솔솔! 보송보송해.',
      win: '둘 다 떴는데 까닭은 반대야. 북쪽은 <strong>땅을 차갑게</strong>, 적도는 <strong>집을 시원하게</strong>!', mood: s => ok[s.at](s) ? 'happy' : 'wow',
      title: '두 곳에서 살기 좋은 집을 지어 보세요.', state: { at: 'cold', high: 0, win: 2 },
      goals: [{ t: '툰드라: 기울기 2도 이하, 실내 18℃ 이상', ok: s => s.at === 'cold' && ok.cold(s) }, { t: '열대: 집 안 습도 70% 이하', ok: s => s.at === 'hot' && ok.hot(s) }],
      controls: [{ type: 'one', k: 'at', label: '집 지을 곳', options: [['cold', '툰드라'], ['hot', '열대 우림']] }, { type: 'range', k: 'high', label: '바닥 높이', min: 0, max: 3, show: v => ['땅에 붙임', '50cm', '1m', '1.5m'][v] }, { type: 'range', k: 'win', label: '창문', min: 0, max: 3, show: v => W[v] }],
      scene: s => {
        const c = s.at === 'cold', h = s.high * 15, w = 12 + s.win * 9, t = c ? tilt(s) : 0;
        return A.scene(340, 214, c ? `툰드라, 기울기 ${tilt(s)}도, 실내 ${warm(s)}도` : `열대, 습도 ${wet(s)}%`, `<rect width="340" height="214" fill="${c ? '#dcebfa' : '#c9efd6'}"/>${c ? A.cloud(60, 40, .8) + A.cloud(280, 34, .9) + [30, 90, 140, 210, 260, 310].map((x, i) => `<circle cx="${x}" cy="${60 + (i % 3) * 22}" r="3" fill="#fff"/>`).join('') : [22, 62, 284, 322].map((x, i) => A.tree(x, 160, { k: 1.7 + i % 2 * .4, c: '#2f9e5b' })).join('') + A.rain(26, 340, 150)}
          <path d="M0 158H340V214H0Z" fill="${c ? '#f4f8ff' : '#a5713f'}" ${A.L}/>${c ? `<path d="M0 172H340V214H0Z" fill="#a9c8ea" ${A.L}/><ellipse cx="170" cy="172" rx="${Math.max(0, t * 11)}" ry="${t * 3.2}" fill="#8a6a4e"/>${A.text(52, 202, '언 땅')}${t > 0 ? A.text(170, 206, '녹은 땅') : ''}` : ''}
          <g transform="translate(170 158) rotate(${t * 1.6})">${h ? [-52, -18, 18, 52].map(x => `<path d="M${x} 4V${-h}" stroke="${A.INK}" stroke-width="6"/>`).join('') : ''}<g transform="translate(0 ${-h})"><rect x="-62" y="-62" width="124" height="62" fill="${c ? '#ff8a65' : '#e8c27a'}" ${A.L}/><path d="${c ? 'M-72 -60L0 -92L72 -60Z' : 'M-80 -56L0 -108L80 -56Z'}" fill="${c ? '#7a5cc9' : '#7fae4e'}" ${A.L}/>${[-34, 34].map(x => `<rect x="${x - w / 2}" y="${-34 - w / 2}" width="${w}" height="${w}" rx="3" fill="${c ? '#ffd23f' : '#dff6ff'}" ${A.L}/>`).join('')}<path d="M-8 0V-30H8V0Z" fill="${A.INK}"/></g></g>`) + WG.nums(c ? [['10년 뒤 기울기', tilt(s) + '도', tilt(s) <= 2], ['실내 온도', warm(s) + '℃', warm(s) >= 18]] : [['집 안 습도', wet(s) + '%', wet(s) <= 70]]);
      },
      note: s => s.at === 'cold' ? '툰드라 땅속은 1년 내내 얼어 있어요. 집의 열이 닿으면 녹아서 내려앉아요.' : '열대 우림은 늘 덥고 비가 많아요.', hint: '툰드라에서는 바닥을 높이고 창을 작게, 열대에서는 바닥도 높이고 창도 크게 해 보세요.'
    },
    name: {
      say: '발밑과 집에 붙은 이름을 알려 줄게.', terms: [{ t: '영구 동토층', d: '여름에도 녹지 않고 여러 해 동안 얼어 있는 땅이에요.' }, { t: '고상 가옥', d: '바닥을 땅에서 띄워 지은 집이에요. 열대에서는 습기와 빗물, 벌레를 피하고 바람이 통하게 해요.' }],
      match: [{ q: '툰드라에서 집이 기운 것은 무엇이 녹았기 때문일까요?', a: 0, why: '집을 띄우면 찬 바람이 바닥 밑을 지나며 <strong>언 땅을 지켜</strong> 줘요.' }, { q: '바닥을 높이고 창을 크게 내어 습기를 날린 열대의 집은?', a: 1, why: '바닥 밑과 창으로 <strong>바람이 지나가요.</strong>' }]
    },
    check: {
      say: '이번엔 사막이래! 나도 처음이야.', ask: '이곳 날씨에 가장 알맞은 집은?', data: WG.nums([['한낮', '45℃'], ['한밤', '12℃'], ['1년 비', '30mm']]),
      choices: [{ t: '바닥을 높이 띄우고 창을 크게 낸 집', why: '비가 거의 없으니 습기를 피할 까닭이 적어요. 큰 창으로는 한낮의 열기가 들어와요.' }, { t: '흙벽이 두껍고 창이 작은 집', ok: true, why: '두꺼운 벽이 <strong>낮의 열을 늦춰</strong> 밤낮 온도 차를 줄여 줘요.' }, { t: '지붕을 아주 뾰족하게 세운 집', why: '뾰족한 지붕은 비나 눈이 많은 곳에서 빛나요. 여기는 1년에 30mm뿐이에요.' }]
    },
    keep: '낯선 집을 보면 이상하다고 하기 전에 묻는다. 이곳의 땅과 하늘은 어떨까?', next: '까다로운 기후에서 사람들은 무엇을 바꾸며 살까? 집, 옷, 음식 가운데 하나를 골라 까닭을 찾아봐요.'
  });
})();
