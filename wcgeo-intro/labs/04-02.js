/* 공장을 옮기면 우리 굴뚝은 줄지만 지구 전체는 늘 수 있다 */
(function () {
  const A = WG.art, buy = s => (1 - .05 * s.long) * 100, k = s => 1 - .05 * s.clean, home = s => Math.round(buy(s) * (1 - s.move / 100) * k(s)), away = s => Math.round(buy(s) * s.move / 100 * 1.3 * k(s)), all = s => home(s) + away(s);
  WG.lab({
    hook: {
      say: '에헴, 우리 동네 연기가 <strong>절반으로</strong> 줄었지롱. 지구야, 고맙지? …왜 대답이 없지?',
      ask: '한 나라의 공장 연기가 절반으로 줄었어요. 지구 전체 연기도 줄었을까요?', choices: [{ t: '그만큼 줄었다' }, { t: '줄지 않았을 수도 있다', ok: true }],
      after: '공장이 문을 닫은 게 아니라 <strong>다른 나라로 이사</strong>했다면요? 물건은 여전히 우리가 사 쓰고 있고요.', go: '굴뚝 옮겨 보기'
    },
    lab: {
      say: s => s.move >= 50 && all(s) > 100 ? '우리 하늘은 맑아졌는데… 어라, <strong>지구 전체는 더 뿌옇잖아?</strong>' : all(s) <= 80 ? '와, 이번엔 진짜로 줄었어!' : '공장을 옮길까, 깨끗하게 만들까, 오래 쓸까?',
      win: '옮기는 건 줄이는 게 아니었어. <strong>깨끗하게 만들고 오래 쓰니까</strong> 지구가 숨을 쉬네.', mood: s => all(s) <= 80 ? 'happy' : all(s) > 100 ? 'wow' : 'idle',
      title: '굴뚝 연기를 두 가지 방법으로 줄여 보세요.', state: { move: 0, clean: 0, long: 0 },
      goals: [{ t: '우리나라 굴뚝 연기를 50 이하로', ok: s => home(s) <= 50 }, { t: '지구 전체 연기를 80 이하로', ok: s => all(s) <= 80 }],
      controls: [{ type: 'range', k: 'move', label: '다른 나라로 옮긴 공장', min: 0, max: 100, step: 10, unit: '%' }, { type: 'range', k: 'clean', label: '깨끗한 기술', min: 0, max: 3, show: v => ['안 씀', '조금', '많이', '아주 많이'][v] }, { type: 'range', k: 'long', label: '물건 오래 쓰기', min: 0, max: 3, show: v => ['바로 버림', '1년 더', '2년 더', '3년 더'][v] }],
      scene: s => {
        const f = Math.round(s.move / 34), puffs = (x, v) => Array.from({ length: Math.ceil(v / 12) }, (_, i) => A.puff(x + ((i * 37) % 96) - 48, 88 - Math.floor(i / 3) * 21 + (i % 2) * 8, 8 + (i % 3) * 2, '#8a86a0')).join('');
        return A.scene(340, 208, `우리나라 ${home(s)}, 다른 나라 ${away(s)}, 지구 전체 ${all(s)}`, `<rect width="166" height="208" fill="#d7efff"/><rect x="166" width="174" height="208" fill="#ffeccc"/><path d="M0 156H146Q160 156 160 166V208H0Z" fill="#9be3b0" ${A.L}/><path d="M340 156H198Q184 156 184 166V208H340Z" fill="#f0cf8a" ${A.L}/><path d="M160 178H184V208H160Z" fill="#6cc8ef"/>${puffs(74, home(s))}${puffs(266, away(s))}${Array.from({ length: 3 - f }, (_, i) => A.factory(30 + i * 46, 156, { k: .82, c: '#c9d4ff' })).join('')}${Array.from({ length: f }, (_, i) => A.factory(222 + i * 46, 156, { k: .82 })).join('')}${s.move ? A.at(172, 190, .62, `<path d="M-26 0H26L18 14H-18Z" fill="#ff6f91" ${A.L}/><path d="M-14 0V-14H4V0M4 0V-10H16V0" fill="#ffd23f" ${A.L}/>`) : ''}${A.text(74, 192, `우리나라 ${home(s)}`, { size: 17 })}${A.text(264, 192, `다른 나라 ${away(s)}`, { size: 17 })}`) + WG.bars([{ t: '우리나라', v: home(s), c: '#6aa6ff' }, { t: '다른 나라', v: away(s), c: '#ffb547' }, { t: '지구 전체', v: all(s), line: 100, c: all(s) <= 80 ? '#4cc26c' : '#ff8496' }], 135);
      },
      note: () => '세로줄이 처음의 100이에요. 이 활동에서는 옮겨 간 공장이 배로 실어 나르는 것까지 더해 연기를 30% 더 낸다고 정했어요.', hint: '첫 목표는 공장을 옮기면 이룰 수 있어요. 둘째 목표는 공장을 되돌리고 깨끗한 기술과 오래 쓰기를 함께 써 보세요.'
    },
    name: {
      say: '연기를 세는 방법이 두 가지래. 나 딱 걸렸네.', terms: [{ t: '생산 기준 배출량', d: '그 나라 땅에 있는 공장과 발전소에서 나온 배출량이에요.' }, { t: '소비 기준 배출량', d: '어디에서 만들었든, 그 나라 사람들이 쓰는 물건 때문에 나온 배출량이에요.' }],
      match: [{ q: '공장을 옮기자 절반으로 뚝 떨어진 우리나라 숫자는?', a: 0, why: '우리 땅의 <strong>굴뚝만</strong> 세었으니까요.' }, { q: '공장을 옮겨도 우리가 사 쓰는 물건 몫으로 남아 있는 숫자는?', a: 1, why: '굴뚝이 바다 건너에 있어도 <strong>쓰는 사람</strong>은 우리예요.' }]
    },
    check: {
      say: '콘서트 굿즈 티셔츠 이야기야. 귀엽지?', ask: '이 티셔츠를 모두 우리나라 팬이 샀어요. 소비 기준으로 세면 우리나라 배출량은?', data: WG.table(['어디에서', '배출량'], [['우리나라: 그림 디자인', '10'], ['다른 나라: 천 짜기와 바느질', '90']]),
      choices: [{ t: '10', why: '우리 땅에서 나온 것만 센 생산 기준이에요.' }, { t: '90', why: '우리나라에서 나온 것도 우리가 쓴 티셔츠 때문이에요.' }, { t: '100', ok: true, why: '어디에서 나왔든 <strong>쓴 사람 쪽에</strong> 모두 더해요. 세는 방법이 달라지면 책임을 나누는 이야기도 달라져요.' }]
    },
    keep: '연기가 사라졌다면 묻는다. 줄어든 걸까, 옮겨 간 걸까?', next: '버린 곳과 피해 본 곳이 다르면 누가 책임질까? 국경을 넘는 환경 문제의 지도를 보고 이야기해 봐요.'
  });
})();
