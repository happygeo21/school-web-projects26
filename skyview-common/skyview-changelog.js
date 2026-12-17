/* 주요 업데이트 기록과 버전 (두 지도가 함께 읽음)
   - 세계 도시 지도와 한국 시·군·구 지도는 같은 뼈대를 함께 고쳐 와서 버전 번호를 함께 매긴다.
     한국 지도는 v2.1 때 처음 공개했다.
   - 버전 번호는 2026-12-17에 지난 작업 기록(GitHub PR 제목·병합 시각, 한국 시간)을 정리하며 붙였다.
     v2.1~v2.3 은 그때 이미 화면·코드 주석에 쓰던 번호를 그대로 따랐다.
   - entries[0] 이 지금 버전이다. 새 버전을 올릴 때는 맨 앞에 한 줄을 넣고 current·date 를 고친다.
     두 index.html 의 버전 글자(data-sv-ver)도 같이 고친다 — tests/skyview-data/check-data.mjs 가 어긋나면 알려 준다.
   - world·korea: 그 지도에서 보이는 변경. 한쪽이 비면 그 지도에서는 그 버전을 보여 주지 않는다.
   - title: 두 지도에 같은 제목이면 글자, 다르면 { world: '…', korea: '…' }.
   - pr: 저장소 기록 번호(화면에는 보이지 않음, 교사 확인용).
   - 화면에는 글자로만 넣는다(textContent). */
const SKYVIEW_CHANGELOG = {
  current: '3.3',
  date: '2026-12-17',
  entries: [
    {
      v: '3.3', date: '2026-12-17', title: '휴대폰·태블릿 사용 편의 개선', pr: [134],
      world: ['작은 휴대폰에서 긴 도시 설명이 검색창을 덮지 않도록 카드 높이를 제한하고, 설명은 카드 안에서 스크롤할 수 있게 했어요.', '설명 접기·목록·이동 버튼을 누르기 쉽게 정리하고 주요 입력·버튼 크기를 보완했어요.', 'iPad·갤럭시 탭도 세로·가로 회전 시 터치 화면과 접기 버튼을 유지해요.'],
      korea: ['긴 지역 설명을 스크롤해도 이동·접기 버튼이 아래에 계속 보여요.', '휴대폰 검색 글자 크기와 주요 버튼 크기를 넓히고 지도 설정·나침반 배치를 조정했어요.', '태블릿 가로 화면에서 설정 창이 공유 버튼을 가리지 않도록 터치 화면을 유지해요.']
    },
    {
      v: '3.2', date: '2026-12-17', title: '하늘에서 읽는 지리 · 지도 설정 개선', pr: [132],
      world: ['새 이름 「하늘에서 읽는 세계」와 공통 브랜드·슬로건을 적용했어요.', '배경지도 순서를 한국편과 통일하고, 기본 화면을 위성으로 바꿨어요.'],
      korea: ['새 이름 「하늘에서 읽는 한국」과 공통 브랜드·슬로건을 적용했어요.', '선택 지역 색은 연하게(기본)와 끄기만 남겼어요. 경계선·이름 배지는 유지했어요.']
    },
    {
      v: '3.1', date: '2026-12-17', title: { world: '한국 지도만 바뀐 버전', korea: '경관 사진 214장, 휴대폰 지역 이름 표시' }, pr: [127, 130, 131],
      world: ['이번 버전은 한국 시·군·구 지도만 바뀌었어요(경관 사진 보강, 휴대폰 지역 이름 표시). 세계 지도 내용은 v3.0과 같아요.'],
      korea: [
        '시·군·구 카드 경관 사진을 118장 더해 214장으로 늘렸어요(위키미디어 공용, 사진마다 작가·라이선스 표시).',
        '휴대폰에서 지역 이름 표시가 화면 밖으로 나가던 문제를 고쳤어요. 예) 태안군'
      ]
    },
    {
      v: '3.0', date: '2026-12-17', title: '좌표·설명 전수검사', pr: [126, 128],
      world: [
        '현장 포인트 좌표 18곳을 실제 위치로 옮겼어요. 예) 케이프포인트, 올드하바나, 조지타운 구시가지',
        '도시 이름만 적혀 있던 출처 17곳에 OpenStreetMap 객체 번호를 근거로 붙였어요.',
        '도시 설명 6곳을 바로잡았어요. 예) 도도마 수도 이전 결정 1973년, 카트만두·과달라하라 해발고도',
        '버전 표시와 이 업데이트 기록 창을 새로 만들었어요.'
      ],
      korea: [
        '명소 좌표 17곳을 실제 위치로 옮겼어요. 예) 거제 바람의 언덕, 안동 월영교, 경산 반곡지',
        '항만 8곳을 항구 자리로 옮겼어요. 예) 인천항은 내항, 부산항은 북항, 서귀포항은 항구 위치',
        '명소 설명 18곳과 공항 2곳을 바로잡았어요. 예) 수덕사는 세계유산이 아님, HD현대 조선소 3곳 새 이름, 광주공항은 국내공항',
        '같은 장소가 두 번 들어간 명소 2곳을 정리했어요.',
        '버전 표시와 이 업데이트 기록 창을 새로 만들었어요.'
      ]
    },
    {
      v: '2.6', date: '2026-12-17', title: '위성 과거·현재 비교, 경관 사진', pr: [122, 123, 124, 125],
      world: [
        '2014년 위성 영상과 지금 영상을 밀어서 견주는 비교 시범을 열었어요(싱가포르 투아스 항만 매립지).',
        '비교 화면을 공유 링크로 바로 열 수 있어요.',
        '도시 카드에 경관 사진 34장을 넣었어요(위키미디어 공용, 사진마다 작가·라이선스 표시).'
      ],
      korea: [
        '2014년 위성 영상과 지금 영상을 견주는 비교 시범을 열었어요(세종 행정중심복합도시, 인천 송도국제도시).',
        '비교 화면을 공유 링크로 바로 열 수 있어요.',
        '시·군·구 카드에 경관 사진 96장을 넣었어요(위키미디어 공용, 사진마다 작가·라이선스 표시).'
      ]
    },
    {
      v: '2.5', date: '2026-12-17', title: { world: '두 지도 연결, UN 도시 인구, 도시 10곳 추가', korea: '두 지도 연결, 인구 통계 주제도' }, pr: [118, 119, 120, 121],
      world: [
        '확인하지 못했던 좌표·출처를 찾아 해결하고, 지도 출처·저작권 표기를 보강했어요.',
        '한국 도시 6곳에서 한국 시·군·구 지도로 바로 갈 수 있고, 지형·산업이 닮은 비교 도시 쌍을 보여 줘요.',
        'UN 도시 인구(2025년, 2050년 전망)와 성장·정체·감소 도시 나눠 보기를 넣었어요.',
        '도시 10곳을 더했어요: 광저우·충칭·후쿠오카·삿포로·롱위에아르뷔엔·누산타라·킨샤사·테헤란·평양·남극 세종과학기지 → 83개국·남극 418곳.'
      ],
      korea: [
        '백년가게 등 등급을 다시 확인하고, KTX-산천 정차역과 지도 출처 표기를 보강했어요.',
        '지형·산업이 닮은 세계 도시를 비교 쌍으로 보여 주고 세계 지도로 이어 줘요. 예) 대구↔교토, 부산↔로테르담',
        '통계 주제도를 넣었어요: 시·군·구 인구, 65세 이상 인구 비율, 인구 증감률 단계구분도.'
      ]
    },
    {
      v: '2.4', date: '2026-12-16', title: '사실 정확성 보완', pr: [117],
      world: [
        '현장 포인트 145곳의 좌표를 실제 위치로 고쳤어요. 예) 상하이 양산심수항은 바다 위 항만으로',
        '도시권 순위를 UN 세계 도시화 전망 2025 기준으로 고쳤어요(1위 자카르타). 타트라 최고봉은 게를라흐봉(2,655m)으로.',
        '‘최대·최초·세계 1위’ 같은 말에는 기준 연도·지표를 붙이거나 표현을 누그러뜨렸어요.',
        '좌표·필수 항목을 자동으로 살피는 데이터 검사를 들였어요.'
      ],
      korea: [
        '고속열차 정차역을 실제로 서는 열차(KTX·SRT·KTX-이음) 기준으로 다시 나눴어요.',
        '도시 순위 배지 기준을 정리했어요(인천·대구가 함께 ‘제3도시’로 나오던 문제 해결).',
        '좌표·지역 코드를 자동으로 살피는 데이터 검사를 들였어요.'
      ]
    },
    {
      v: '2.3', date: '2026-12-12', title: '? 초간단 사용법', pr: [110],
      world: ['지도 오른쪽 아래 ? 버튼으로 사용법을 볼 수 있어요. 휴대폰에서는 아래에서 올라와요.'],
      korea: ['지도 오른쪽 아래 ? 버튼으로 사용법을 볼 수 있어요. 휴대폰에서는 아래에서 올라와요.']
    },
    {
      v: '2.2', date: '2026-12-11', title: '북쪽 나침반, 구글 지도 열기', pr: [108],
      world: ['지도가 돌아가도 북쪽을 알려 주는 나침반과, 같은 곳을 구글 지도로 여는 버튼을 넣었어요.'],
      korea: ['지도가 돌아가도 북쪽을 알려 주는 나침반과, 같은 곳을 구글 지도로 여는 버튼을 넣었어요.']
    },
    {
      v: '2.1', date: '2026-12-11', title: { world: '쓰기 편하게', korea: '첫 공개' }, pr: [97, 98, 99, 100, 101, 102],
      world: ['지도가 열리지 않을 때 안내, 도시 바로가기 링크, 키보드 조작, 필터 초기화를 넣었어요.'],
      korea: [
        '대한민국 시·군·구 지도를 처음 공개했어요: 16개 시·도, 230개 시·군·구, 5대 권역, 특례시 표기.',
        '현장 포인트(명소·맛집·촬영지·산업항만)와 교통·철도 노선도, 선택 지역 채움색 조절을 넣었어요.',
        '지도가 열리지 않아도 목록·검색으로 쓸 수 있게 했어요.'
      ]
    },
    {
      v: '2.0', date: '2026-12-08', title: '80개국 408곳으로 확장', pr: [77],
      world: ['80개국 408곳, 현장 포인트 1,030곳으로 늘리고 지도가 더 빨리 그려지게 했어요.'],
      korea: []
    },
    {
      v: '1.0', date: '2026-12-07', title: '첫 공개', pr: [70, 71, 72, 73],
      world: ['28개국 104곳으로 처음 공개했어요. e-GIS 배경지도 5종, 라벨 없는 지형도, 한국어 검색을 넣었어요.'],
      korea: []
    }
  ]
};

/* 화면 연결: <script src="../skyview-common/skyview-changelog.js" data-site="world|korea"> 를 사용법 창(#helpPanel) 뒤에 둔다 */
(function () {
  if (typeof document === 'undefined') return;
  var me = document.currentScript;
  var site = me && me.getAttribute('data-site');
  if (site !== 'world' && site !== 'korea') return;
  var C = SKYVIEW_CHANGELOG;
  var ver = 'v' + C.current;

  function el (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-sv-ver]'), function (n) { n.textContent = ver; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-sv-date]'), function (n) { n.textContent = C.date; });

  var list = document.getElementById('helpNewsList');
  if (list) {
    while (list.firstChild) list.removeChild(list.firstChild);
    C.entries.forEach(function (e, i) {
      var pts = e[site] || [];
      if (!pts.length) return;
      var li = el('li', 'hn-item' + (i === 0 ? ' hn-now' : ''));
      var head = el('div', 'hn-head');
      head.appendChild(el('span', 'hn-v', 'v' + e.v));
      head.appendChild(el('span', 'hn-d', e.date));
      if (i === 0) head.appendChild(el('span', 'hn-badge', '지금 버전'));
      li.appendChild(head);
      li.appendChild(el('p', 'hn-t', typeof e.title === 'string' ? e.title : e.title[site]));
      var ul = el('ul', 'hn-pts');
      pts.forEach(function (t) { ul.appendChild(el('li', null, t)); });
      li.appendChild(ul);
      list.appendChild(li);
    });
  }

  /* 버전 글자를 누르면 사용법 창을 열고 '주요 업데이트 기록'을 펼쳐 보여 준다 */
  function openNews (opener) {
    var box = document.getElementById('helpNews');
    if (window.openHelp) window.openHelp(opener);
    if (!box) return;
    box.open = true;
    var sum = box.querySelector('summary');
    if (sum && sum.focus) sum.focus({ preventScroll: true });
    /* 사용법 창 안에서만 스크롤한다(scrollIntoView 는 지도 틀까지 밀어 올릴 수 있음) */
    var panel = document.getElementById('helpPanel');
    if (panel) panel.scrollTop += box.getBoundingClientRect().top - panel.getBoundingClientRect().top - 8;
  }
  window.openSkyviewNews = openNews;
  Array.prototype.forEach.call(document.querySelectorAll('[data-sv-news]'), function (b) {
    b.addEventListener('click', function () { openNews(b); });
  });
})();
