/* 한 나라가 문을 닫을 때 얼마나 버티는지는 의존도·국내 생산·비축이 함께 정한다 */
(function () {
  const A = WG.art, used = s => s.home + s.lands + s.stock, own = s => 10 + 10 * s.home, n = s => 1 + s.lands, left = s => Math.min(100, Math.round(own(s) + (100 - own(s)) * (n(s) - 1) / n(s) + s.stock * 6)), eat = s => s.shut ? left(s) : 100;
  WG.lab({
    hook: {
      say: '냐옹, 해 나라는 밀의 <strong>90%</strong>를, 달 나라는 <strong>95%</strong>를 사 온대. 밀을 팔던 나라 하나가 문을 닫으면?',
      ask: '두 나라 가운데 식탁이 더 흔들릴 곳은?', choices: [{ t: '달 나라. 더 많이 사 오니까' }, { t: '아직 모른다. 몇 나라에서 사 오는지 봐야 한다', ok: true }, { t: '두 나라 모두 똑같다' }],
      after: '많이 사 와도 <strong>여러 나라에서 나눠</strong> 사 오면 한 곳이 막혀도 버틸 수 있어요.', go: '빵집 지켜 보기'
    },
    lab: {
      say: s => !s.shut ? '빵이 가득해! 그런데 갑자기 문을 닫으면? 단추를 눌러 봐.' : eat(s) < 60 ? '텅텅… 빵이 거의 없어. <strong>한 나라만 믿었더니!</strong>' : eat(s) < 85 ? '조금은 버텼어. 그래도 줄 선 사람 몫이 모자라.' : '거의 그대로야! 다들 빵을 샀어.',
      win: '한 바구니에 다 담지 않았더니 <strong>하나가 깨져도</strong> 괜찮아!', mood: s => !s.shut ? 'idle' : eat(s) >= 85 ? 'happy' : 'wow',
      title: '동전 5개로 빵집을 튼튼하게 만들어 보세요.', state: { home: 0, lands: 0, stock: 0, shut: false }, act: { shut: s => { s.shut = !s.shut; } },
      goals: [{ t: '한 나라가 문을 닫아도 빵 60% 이상 지키기', ok: s => s.shut && left(s) >= 60 }, { t: '한 나라가 문을 닫아도 빵 85% 이상 지키기', ok: s => s.shut && left(s) >= 85 }],
      controls: [{ type: 'act', k: 'shut', label: s => s.shut ? '다시 문 열게 하기' : '밀 파는 나라가 문을 닫는다!' }, { type: 'step', k: 'lands', label: '밀을 사 올 나라 늘리기', min: 0, max: 4, full: s => used(s) >= 5 }, { type: 'step', k: 'home', label: '우리 땅에서 더 기르기', min: 0, max: 4, full: s => used(s) >= 5 }, { type: 'step', k: 'stock', label: '창고에 쌓아 두기', min: 0, max: 3, full: s => used(s) >= 5 }],
      scene: s => {
        const b = Math.round(eat(s) / 5), k = n(s);
        return A.scene(340, 222, `밀을 사 오는 나라 ${k}곳, ${s.shut ? '한 곳이 문을 닫음, ' : ''}빵 ${eat(s)}%`, `<rect width="340" height="222" fill="#cfeaff"/>${Array.from({ length: k }, (_, i) => { const x = 340 / k * (i + .5), no = s.shut && !i; return `<path d="M${x} 42Q${x} 72 170 88" fill="none" stroke="${no ? '#b8b3c8' : '#e0a82e'}" stroke-width="${no ? 3 : 7 - k}" ${no ? 'stroke-dasharray="4 7"' : ''}/><ellipse cx="${x}" cy="26" rx="29" ry="18" fill="${no ? '#b8b3c8' : '#9be3b0'}" ${A.L}/>${no ? `<path d="M${x - 10} 16L${x + 10} 36M${x + 10} 16L${x - 10} 36" stroke="#cf2347" stroke-width="6" stroke-linecap="round"/>` : A.text(x, 32, '밀', { size: 17 })}`; }).join('')}
          <path d="M0 196H340V222H0Z" fill="#f5cf86" ${A.L}/><rect x="52" y="94" width="236" height="102" fill="#fff6e4" ${A.L}/><path d="M42 96H298L284 74H56Z" fill="#e39a4a" ${A.L}/>${A.text(170, 91, '모닝냥 빵집', { c: '#fff', size: 16.5 })}${Array.from({ length: 20 }, (_, i) => { const x = 74 + (i % 10) * 21.4, y = 134 + Math.floor(i / 10) * 38; return `<path d="M${x - 9} ${y + 8}V${y - 3}Q${x - 12} ${y - 11} ${x} ${y - 11}Q${x + 12} ${y - 11} ${x + 9} ${y - 3}V${y + 8}Z" fill="${i < b ? '#f0ad5e' : 'none'}" stroke="${i < b ? A.INK : '#cfc6b4'}" stroke-width="2" ${i < b ? '' : 'stroke-dasharray="3 3"'}/>`; }).join('')}<path d="M52 146H288M52 184H288" ${A.L}/>${Array.from({ length: s.home }, (_, i) => A.grass(12 + i * 11, 196, 1.2, '#dd9f1f')).join('')}${Array.from({ length: s.stock }, (_, i) => `<path d="M${304} ${196 - i * 17}h28v-15h-28z" fill="#dba765" ${A.L}/>`).join('')}`) + WG.nums([['빵', eat(s) + '%', s.shut ? eat(s) >= 85 : undefined], ['남은 동전', 5 - used(s) + '개']]);
      },
      note: s => `우리 땅에서 ${own(s)}%를 기르고, 나머지는 ${n(s)}개 나라에서 똑같이 나눠 사 와요.`, hint: '사 오는 나라를 먼저 늘려 보세요. 남은 동전은 창고에 써도 좋아요.'
    },
    name: {
      say: '빵 하나 지키는 데도 작전이 여러 개야.', terms: [{ t: '식량 자급률', d: '먹는 식량 가운데 자기 나라에서 기른 것이 차지하는 비율이에요.' }, { t: '수입선 다변화', d: '한 나라에만 기대지 않고 여러 나라에서 나눠 사 오는 거예요.' }, { t: '비축', d: '모자랄 때를 대비해 미리 쌓아 두는 거예요.' }],
      match: [{ q: '밀을 사 올 나라를 하나에서 넷으로 늘린 것은?', a: 1, why: '한 곳이 막혀도 <strong>4분의 1만</strong> 흔들려요.' }, { q: '우리 땅에 밀을 더 심어 높인 것은?', a: 0, why: '바깥 사정에 덜 흔들리지만 땅과 일손이 필요해요.' }]
    },
    check: {
      say: '커피 원두가 자라는 한 나라에 가뭄이 들었대.', ask: '새 원두를 구하는 데 8주가 걸려요. 어느 카페가 더 잘 버틸까요?', data: WG.table(['', '별 카페', '달 카페'], [['원두를 사 오는 나라', '1곳', '4곳'], ['가뭄 든 나라에서 오는 양', '모두', '4분의 1'], ['창고에 쌓아 둔 양', '2주치', '1주치']]),
      choices: [{ t: '별 카페. 창고에 더 많이 있으니까', why: '2주는 버텨요. 그다음 6주는 어떻게 하죠?' }, { t: '달 카페. 다른 세 나라에서 계속 들어오니까', ok: true, why: '창고는 작아도 <strong>4분의 3은 끊기지 않아요.</strong> 비축은 시간을 벌고, 다변화는 끊기지 않게 해요.' }, { t: '두 카페 모두 바로 문을 닫는다', why: '두 카페에 계속 들어오는 원두가 얼마인지 견줘 보세요.' }]
    },
    keep: '얼마나 사 오는지만큼, 어디에 기대고 있는지도 본다.', next: '밀을 팔던 나라가 갑자기 문을 닫으면 무엇으로 버틸까? 실제 식량 수입 자료에서 가장 크게 기댄 나라를 찾아봐요.'
  });
})();
