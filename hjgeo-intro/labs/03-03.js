/* 공장 생산이 늘어도 일자리와 이웃 가게는 다르게 움직인다 */
(function () {
  const A = WG.art, make = s => 100 + s.robot * .5, inside = s => 80 - s.robot * .5, near = s => 20 + s.local * .6, jobs = s => inside(s) + near(s);
  WG.lab({
    hook: {
      say: '삐빅. 내가 공장에 들어온 뒤로 물건이 <strong>1.3배</strong>나 나와. 동네 분식집도 대박이겠지?',
      ask: '공장이 더 많이 만들어요. 앞 골목 분식집 손님은?', choices: [{ t: '당연히 늘어난다' }, { t: '오히려 줄 수도 있다', ok: true }, { t: '공장과는 상관없다' }],
      after: '로봇은 <strong>점심을 안 먹거든요.</strong> 생산이 늘어도 일하는 사람이 줄면 동네는 조용해질 수 있어요.', go: '공장 돌려 보기'
    },
    lab: {
      say: s => jobs(s) < 100 ? '물건은 쌓이는데 골목이 조용해. 분식집 사장님이 나를 노려봐.' : jobs(s) >= 120 ? '골목에 떡볶이 냄새가 가득해!' : '나를 늘리면 생산이 늘어. 그럼 사람은?',
      win: '동네에서 <strong>재료를 사니까</strong> 공장 밖에도 일자리가 생겼어. 나랑 분식집이 친구가 됐어!', mood: s => jobs(s) < 100 ? 'hmm' : jobs(s) >= 120 ? 'happy' : 'idle',
      title: '생산도 늘리고 동네도 살려 보세요.', state: { robot: 0, local: 20 },
      goals: [{ t: '생산액을 130억 원 이상으로', ok: s => make(s) >= 130 }, { t: '생산액 130억 원 이상, 동네 일자리 모두 1,200명 이상', ok: s => make(s) >= 130 && jobs(s) >= 120 }],
      controls: [{ type: 'range', k: 'robot', label: '로봇이 하는 일', min: 0, max: 100, step: 10, unit: '%' }, { type: 'range', k: 'local', label: '동네에서 사는 재료', min: 0, max: 100, step: 10, unit: '%' }],
      scene: s => {
        const r = Math.round(s.robot / 20), p = Math.round(inside(s) / 10), sh = Math.round(near(s) / 16);
        return A.scene(340, 220, `공장 안 사람 ${inside(s) * 10}명, 이웃 가게와 회사 ${near(s) * 10}명`, `<rect width="340" height="220" fill="#e6f5ff"/><rect x="12" y="34" width="150" height="150" fill="#ffe2a8" ${A.L}/><path d="M12 34L50 12V34L88 12V34L126 12V34L162 14V34Z" fill="#ffb547" ${A.L}/>${Array.from({ length: r }, (_, i) => A.at(34 + i * 26, 96, .95, `<rect x="-9" y="-20" width="18" height="20" rx="5" fill="#9fb0ff" ${A.L}/><rect x="-7" y="-34" width="14" height="12" rx="4" fill="#fff" ${A.L}/><circle cx="-3" cy="-28" r="1.6"/><circle cx="3" cy="-28" r="1.6"/>`)).join('')}${Array.from({ length: p }, (_, i) => A.person(28 + (i % 4) * 34, i < 4 ? 142 : 178, { k: 1, c: '#6aa6ff' })).join('')}<path d="M0 184H340V220H0Z" fill="#c9c4d8" ${A.L}/>
          ${Array.from({ length: 5 }, (_, i) => { const on = i < sh, x = 198 + (i % 3) * 54, y = i < 3 ? 96 : 184; return `<g data-key="g${i}" opacity="${on ? 1 : .38}">${A.shop(x + (i > 2 ? 26 : 0), y, { c: on ? ['#ff6f91', '#7bd88f', '#ffd23f', '#6cc8ef', '#c09bf0'][i] : '#b8b3c8', k: 1.15 })}</g>`; }).join('')}<path d="M176 96H340" ${A.L}/>${A.text(88, 206, '공장')}${A.text(258, 206, '분식집·부품 가게')}`) + WG.nums([['생산액', make(s) + '억', make(s) >= 130 || undefined], ['공장 안', inside(s) * 10 + '명'], ['공장 밖', near(s) * 10 + '명'], ['모두', (jobs(s) * 10).toLocaleString() + '명', jobs(s) >= 120 || undefined]]);
      },
      note: () => '동네 재료를 살수록 부품 가게, 트럭 기사, 식당에 일이 생겨요.', hint: '로봇이 늘어 줄어든 일자리를 공장 밖에서 채울 수 있어요. 동네에서 사는 재료를 크게 늘려 보세요.'
    },
    name: {
      say: '공장 문 하나가 열리면 골목 전체가 움직여.', terms: [{ t: '파급 효과', d: '한 곳에서 생긴 변화가 이웃 가게와 회사로 번져 나가는 거예요.' }, { t: '산업 구조 변화', d: '지역이 무엇으로 먹고사는지, 누가 어떤 일을 하는지 그 짜임이 바뀌는 거예요.' }],
      match: [{ q: '공장이 동네 부품을 사자 부품 가게와 식당 손님이 늘어난 것은?', a: 0, why: '공장에서 시작된 돈과 일이 골목으로 <strong>번져</strong> 나갔어요.' }, { q: '사람이 하던 조립을 로봇이 맡고, 로봇을 돌보는 일이 새로 생긴 것은?', a: 1, why: '일의 종류와 필요한 사람이 달라졌어요.' }]
    },
    check: {
      say: '두 도시에 영화 촬영소가 생겼어. 삐빅, 자료를 읽어 봐.', ask: '촬영소 덕을 동네 가게들이 더 많이 볼 도시는?', data: WG.table(['', '별 도시', '달 도시'], [['1년에 찍은 영화', '20편', '8편'], ['제작진이 자는 곳', '다른 도시', '동네 숙소'], ['동네에서 쓴 돈', '2억 원', '9억 원']]),
      choices: [{ t: '별 도시. 영화를 더 많이 찍으니까', why: '편수는 많지만 제작진이 동네에서 거의 돈을 쓰지 않았어요.' }, { t: '달 도시. 동네에서 쓰는 돈이 많으니까', ok: true, why: '편수보다 <strong>동네와 얼마나 이어져 있는지</strong>가 파급 효과를 정해요.' }, { t: '둘 다 같다', why: '동네에서 쓴 돈을 견줘 보세요.' }]
    },
    keep: '공장이 커졌다는 소식을 들으면 묻는다. 동네와는 얼마나 이어져 있을까?', next: '산업이 바뀌면 지역은 어떻게 달라질까? 실제 산업 도시의 생산액과 일자리 자료를 나란히 놓고 봐요.'
  });
})();
