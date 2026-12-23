/* 물이 맑아지는 속도와 생물이 돌아오는 속도는 다르다 */
(function () {
  const A = WG.art, has = (s, k) => s.do.includes(k), clean = s => has(s, 'pipe') ? Math.min(1, s.year / 2) : 0, bod = s => 8 - 6 * clean(s);
  const kinds = s => Math.round(3 + 2 * clean(s) + clean(s) * Math.min(1, s.year / 6) * (5 * has(s, 'bank') + 5 * has(s, 'way') + 3 * has(s, 'stone')) + (has(s, 'free') ? Math.max(0, 4 - 2 * s.year) : 0));
  WG.lab({
    hook: {
      say: '킁킁, 우리 하천이 <strong>5년 만에 맑아졌어!</strong> 그런데 물고기 친구들은… 다 어디 갔지?',
      ask: '냄새나던 하천이 맑아졌어요. 물고기도 예전만큼 돌아왔을까요?', choices: [{ t: '돌아왔다. 물이 맑으니까' }, { t: '아직 아닐 수 있다', ok: true }],
      after: '물은 맑아졌는데 바닥은 콘크리트이고, 높은 보가 길을 막고 있대요. 물고기 처지에서 하천을 볼까요?', go: '하천 되살리기'
    },
    lab: {
      say: s => has(s, 'free') && s.year < 2 ? '물고기를 풀었더니 금방 많아졌어! <strong>몇 해 뒤에도</strong> 있을까?' : has(s, 'free') ? '어? 풀어 준 친구들이 사라졌어. 숨을 곳이 없었나 봐.' : bod(s) <= 2 && kinds(s) < 15 ? '물은 맑은데 <strong>심심해.</strong> 친구들이 왜 안 오지?' : '세 가지를 고르고 시간을 흘려 보내 봐.',
      win: '친구들이 돌아왔어! 맑은 물에 <strong>집과 길</strong>까지 있어야 했던 거야.', mood: s => kinds(s) >= 15 ? 'happy' : bod(s) <= 2 ? 'hmm' : 'idle',
      title: '세 가지 공사를 고르고 10년을 지켜보세요.', state: { do: [], year: 0 },
      goals: [{ t: '물의 오염도(BOD)를 2 이하로', ok: s => bod(s) <= 2 }, { t: '물고기를 15종 이상으로', ok: s => kinds(s) >= 15 }],
      controls: [{ type: 'range', k: 'year', label: '흐른 시간', min: 0, max: 10, unit: '년' }, { type: 'many', k: 'do', max: 3, wide: true, label: '공사', options: [['pipe', '더러운 물 걸러 내기'], ['bank', '콘크리트 걷고 풀 심기'], ['way', '보에 물고기길 내기'], ['stone', '자갈 여울 만들기'], ['free', '물고기 사다 풀기'], ['lamp', '산책로 조명 달기']] }],
      scene: s => {
        const c = clean(s), k = kinds(s), P = ['#ff9d5c', '#ffd23f', '#ff8aa0', '#c09bf0', '#7bd88f'], mix = (a, b) => Math.round(a + (b - a) * c), g = has(s, 'bank');
        return A.scene(340, 212, `${s.year}년 뒤, 오염도 ${bod(s)}, 물고기 ${k}종`, `<rect width="340" height="60" fill="#dff1ff"/><path d="M0 52H340V74H0Z" fill="${g ? '#7ccf7f' : '#c5c2d1'}" ${A.L}/><rect y="72" width="340" height="140" fill="rgb(${mix(138, 128)},${mix(134, 210)},${mix(104, 240)})"/>${g ? [14, 50, 84, 250, 290, 326].map(x => A.grass(x, 74, 1.5)).join('') : Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40 + 10} 54V72" stroke="#8f8aa8" stroke-width="2"/>`).join('')}<rect x="164" y="60" width="16" height="${has(s, 'way') ? 62 : 152}" fill="#a9a2bd" ${A.L}/>${has(s, 'way') ? `<path d="M150 212L194 130" stroke="#fff" stroke-width="14"/><path d="M150 212L194 130" stroke="${A.INK}" stroke-width="2" stroke-dasharray="6 6"/>` : ''}${has(s, 'stone') ? [16, 46, 76, 108, 214, 246, 280, 314].map((x, i) => `<ellipse cx="${x}" cy="205" rx="17" ry="9" fill="${i % 2 ? '#e8d9b8' : '#cdbb94'}" ${A.L}/>`).join('') : `<path d="M0 206H340" stroke="#8f8aa8" stroke-width="12"/>`}${has(s, 'lamp') ? [120, 224].map(x => `<path d="M${x} 58V26" ${A.L}/><circle cx="${x}" cy="22" r="8" fill="#ffd23f" ${A.L}/>`).join('') : ''}
          ${Array.from({ length: k }, (_, i) => { const right = has(s, 'way') && i % 2, col = Math.floor(i / 2) % 4, row = has(s, 'way') ? Math.floor(i / 8) : Math.floor(i / 4); return A.fish((right ? 216 : 26) + (has(s, 'way') ? col : i % 4) * 34 + (row % 2) * 8, 100 + row * 30, .86, P[i % 5]); }).join('')}`) + WG.nums([['오염도(BOD)', bod(s).toFixed(0), bod(s) <= 2], ['물고기', k + '종', k >= 15 || undefined]]);
      },
      note: () => 'BOD는 물속 더러운 것을 미생물이 분해할 때 쓰는 산소의 양이에요. 낮을수록 물이 깨끗해요.', hint: '물고기에게는 깨끗한 물, 숨고 알 낳을 곳, 오르내릴 길이 필요해요. 시간도 6년쯤은 흘려 보세요.'
    },
    name: {
      say: '맑아진 것과 되살아난 것은 달라.', terms: [{ t: '수질 개선', d: '물속 오염 물질을 줄여 물을 깨끗하게 만드는 거예요.' }, { t: '생태 복원', d: '망가진 환경에서 여러 생물이 다시 살고 이어지도록 되돌리는 거예요.' }],
      match: [{ q: '하수를 걸러 BOD를 8에서 2로 낮춘 것은?', a: 0, why: '꼭 필요한 첫걸음이지만 <strong>물고기는 5종</strong>에 그쳤어요.' }, { q: '풀숲과 물고기길을 만들어 여러 생물이 다시 살게 한 것은?', a: 1, why: '사는 곳과 다니는 길이 이어져야 생물이 스스로 늘어나요.' }]
    },
    check: {
      say: '이번엔 바닷가 모래언덕이야. 여기도 회복됐을까?', ask: '모래언덕은 되살아났다고 할 수 있을까요?', data: WG.table(['', '30년 전', '공사 뒤', '지금'], [['언덕 높이', '5m', '2m', '4.5m'], ['식물 종류', '12종', '3종', '6종'], ['하루 방문객', '60명', '280명', '180명']]),
      choices: [{ t: '그렇다. 높이가 거의 돌아왔다', why: '모양은 돌아왔어요. 그곳에 사는 것들도 돌아왔나요?' }, { t: '아직이다. 식물은 절반만 돌아왔다', ok: true, why: '높이는 90%, 식물은 <strong>50%</strong>예요. 어떤 잣대를 고르느냐에 따라 답이 달라지니 여러 자료를 함께 봐야 해요.' }, { t: '그렇다. 방문객이 옛날보다 많다', why: '방문객 수는 인기를 보여 줄 뿐, 자연이 회복됐는지는 알려 주지 않아요.' }]
    },
    keep: '눈에 맑아 보여도 묻는다. 그곳에 살던 것들도 돌아왔을까?', next: '갯벌 개발과 보전은 함께 갈 수 있을까? 되살린 뒤의 자료를 여러 잣대로 살펴봐요.'
  });
})();
