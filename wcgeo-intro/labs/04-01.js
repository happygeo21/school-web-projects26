/* 하루 합계가 남아도 저녁 7시에 모자랄 수 있다. 하루 24시간을 이틀 돌려 둘째 날을 본다 */
(function () {
  const A = WG.art, H = [...Array(24).keys()], USE = [38, 34, 32, 32, 34, 40, 52, 64, 66, 62, 60, 60, 62, 60, 60, 62, 70, 84, 98, 100, 92, 78, 60, 46], sun = h => Math.max(0, Math.sin((h - 5.5) / 13 * Math.PI)) * (h > 5 && h < 19 ? 40 : 0), air = h => 16 + 4 * Math.cos((h - 1) / 24 * 2 * Math.PI), COST = s => s.sun + 2 * s.wind + 2 * s.bat;
  const run = s => { let box = s.bat * 40, out; for (let d = 0; d < 4; d++) out = H.map(h => { const p = s.sun * sun(h), w = s.wind * air(h), gap = USE[h] - p - w; let give = 0; if (gap > 0) { give = Math.min(gap, box); box -= give; } else box = Math.min(s.bat * 100, box - gap); return { p, w, give, lack: Math.max(0, gap - give) }; }); return out; };
  const dark = r => r.filter(x => x.lack > .5).length;
  WG.lab({
    hook: {
      say: '낮엔 내가 최고야! 섬에서 쓰는 것보다 <strong>전기를 더 많이</strong> 만들었거든. 그럼 저녁 7시도 걱정 없지?',
      fact: WG.nums([['하루에 만든 전기', '1,660'], ['하루에 쓴 전기', '1,446']]), ask: '섬에는 전기를 담아 둘 곳이 없어요. 저녁 7시, 섬은 어떨까요?',
      choices: [{ t: '전기가 남는다' }, { t: '깜깜해질 수 있다', ok: true }, { t: '꼭 맞는다' }],
      after: '하루를 <strong>통째로 더하면</strong> 남아 보여요. 그런데 낮에 남은 전기는 담아 두지 않으면 저녁에 쓸 수 없어요.', go: '섬에 불 켜기'
    },
    lab: {
      say: s => { const r = run(s); return r[19].lack > .5 ? '하암… 해가 졌어. 난 이제 못 일어나. <strong>저녁 7시가 깜깜해.</strong>' : dark(r) ? '저녁은 넘겼는데 아직 깜깜한 시간이 있어.' : COST(s) > 13 ? '밤새 환해! 그런데 돈을 너무 많이 썼어.' : '밤새 환해!'; },
      win: '해가 자면 바람이, 바람이 약하면 배터리가! <strong>짝꿍이 있어야</strong> 밤이 안 무서워.', mood: s => dark(run(s)) ? (run(s)[19].lack > .5 ? 'hmm' : 'idle') : 'happy',
      title: '섬의 하루를 끝까지 밝혀 보세요.', state: { sun: 5, wind: 0, bat: 0 },
      goals: [{ t: '저녁 7시에 정전 없애기', ok: s => run(s)[19].lack <= .5 }, { t: '하루 내내 정전 없이, 비용은 13칸 이하로', ok: s => !dark(run(s)) && COST(s) <= 13 }],
      controls: [{ type: 'step', k: 'sun', label: '태양광 <small>1칸</small>', min: 0, max: 7 }, { type: 'step', k: 'wind', label: '풍력 <small>2칸</small>', min: 0, max: 5 }, { type: 'step', k: 'bat', label: '배터리 <small>2칸</small>', min: 0, max: 5 }],
      scene: s => {
        const r = run(s), W = 13, X = h => 14 + h * W, Y = v => 186 - Math.min(170, v) * .88;
        return A.scene(340, 230, `저녁 7시 ${r[19].lack > .5 ? '정전' : '불 켜짐'}, 깜깜한 시간 ${dark(r)}시간`, `<rect width="340" height="186" fill="#dff1ff"/><rect width="${X(6)}" height="186" fill="#c5cbe9"/><rect x="${X(19)}" width="${340 - X(19)}" height="186" fill="#c5cbe9"/>${r.map((x, h) => { let y = 186; const bar = (v, c) => { const hh = Math.min(v * .88, y - 6); y -= hh; return hh > .3 ? `<rect x="${X(h)}" y="${y}" width="${W - 1.5}" height="${hh}" fill="${c}"/>` : ''; }; return (x.lack > .5 ? `<rect x="${X(h) - .7}" y="${Y(USE[h])}" width="${W}" height="${186 - Y(USE[h])}" fill="#2b2147"/>` : '') + bar(x.w, '#46b5a6') + bar(x.p, '#ffc21f') + bar(x.give, '#8f7bff'); }).join('')}<path d="M${USE.map((v, h) => `${X(h) + 6} ${Y(v)}`).join('L')}" fill="none" stroke="#cf2347" stroke-width="3.5" stroke-linejoin="round"/><path d="M0 186H340" ${A.L}/>${[0, 6, 12, 19].map(h => A.text(X(h) + 6, 204, h + '시')).join('')}${A.text(X(19) + 6, 224, '▲ 저녁 7시', { c: '#cf2347' })}`) + `<div class="legend"><span><i style="background:#ffc21f"></i>태양광</span><span><i style="background:#46b5a6"></i>바람</span><span><i style="background:#8f7bff"></i>배터리</span><span><i style="background:#cf2347"></i>쓰는 양</span><span><i style="background:#2b2147"></i>정전</span></div>` + WG.nums([['깜깜한 시간', dark(r) + '시간', !dark(r)], ['비용', COST(s) + ' / 13칸', COST(s) <= 13]]);
      },
      hint: '태양광만 늘리면 낮에만 남아돌아요. 바람을 섞고 배터리를 두세 개 놓아 보세요.'
    },
    name: {
      say: '내가 밤에 자는 건 게을러서가 아니야!', terms: [{ t: '변동성', d: '해와 바람에 따라 만들어지는 전기의 양이 들쭉날쭉한 성질이에요.' }, { t: '에너지 저장 장치', d: '남는 전기를 담아 두었다가 모자랄 때 꺼내 쓰는 큰 배터리예요. ESS라고도 해요.' }],
      match: [{ q: '낮에는 전기가 남다가 해가 지자 뚝 떨어진 것은 어떤 성질 때문일까요?', a: 0, why: '날씨와 시간에 따라 바뀌니 <strong>언제</strong> 만들어지는지도 봐야 해요.' }, { q: '낮에 남은 전기를 저녁 7시로 옮겨 준 것은?', a: 1, why: '전기를 <strong>시간 여행</strong>시켜 준 셈이에요.' }]
    },
    check: {
      say: '섬에서 야외 영화제를 연대! 팝콘 준비됐어?', ask: '영화는 밤 8시에 시작해요. 태양광만 있는 영화제에 가장 필요한 것은?', data: WG.table(['', '낮 12시', '밤 8시'], [['태양광이 만드는 전기', '100', '0'], ['영사기와 스피커', '0', '30']]),
      choices: [{ t: '태양광 판을 두 배로 늘리기', why: '0을 두 배로 늘려도 밤 8시에는 0이에요.' }, { t: '낮에 만든 전기를 담아 둘 배터리', ok: true, why: '모자란 것은 양이 아니라 <strong>시간</strong>이에요. 낮의 100 가운데 일부만 담아도 충분해요.' }, { t: '더 밝은 영사기', why: '전기를 더 쓰게 되니 밤에 더 모자라요.' }]
    },
    keep: '합계가 넉넉해도 묻는다. 필요한 그 시간에도 넉넉할까?', next: '인기 1위 발전원 하나로 1년을 버틸 수 있을까? 계절별 해와 바람 자료로 발전원을 섞어 봐요.'
  });
})();
