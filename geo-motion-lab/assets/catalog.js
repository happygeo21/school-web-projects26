/* 영상·게임·요약 시트가 함께 쓰는 내용 자료. 문구는 이 파일에서만 고친다. */
(function (root) {
  const videos = [
    { id: 'wc-03-01', file: 'wc-03-01_population-pyramid.html', subject: '세계시민과 지리', code: '12세지03-01', title: '인구 피라미드 변신',
      badge: '가상 수치(단순화 모형)',
      concept: '인구 구조가 변하면 유소년·노년 부양비와 필요한 시설(학교·병원)이 달라진다.',
      term: '부양비', termText: '생산가능인구(15~64세) 100명이 부양하는 유소년·노년 인구의 수',
      trap: { statement: '유소년 부양비의 분모는 전체 인구다.', answer: false, why: '분모는 전체 인구가 아니라 생산가능인구(15~64세)다.' },
      closing: '피라미드의 모양이 바뀌면 그 사회가 먼저 준비할 일도 바뀐다.' },
    { id: 'wc-04-02', file: 'wc-04-02_carbon-footprint.html', subject: '세계시민과 지리', code: '12세지04-02', title: '탄소 발자국 흐름',
      badge: '가상 수치(단순화 모형)',
      concept: '환경 문제는 발생지와 피해지가 다를 수 있고, 소비 기준 탄소 발자국에는 수입품에 담긴 배출까지 들어간다.',
      term: '탄소 발자국', termText: '상품의 생산·운송·소비 과정에서 나오는 온실가스를 이산화 탄소 양으로 나타낸 것',
      trap: { statement: '탄소 발자국은 한 나라 안에서 발생한 배출만 센다.', answer: false, why: '소비 기준으로 세면 수입품에 담긴 해외 배출도 포함된다.' },
      closing: '내가 쓴 물건의 연기는 다른 나라 하늘에 남아 있을 수 있다.' },
    { id: 'wc-03-03', file: 'wc-03-03_trade-division.html', subject: '세계시민과 지리', code: '12세지03-03', title: '원료에서 매장까지, 국제 분업',
      badge: '가상 수치(단순화 모형)',
      concept: '초국적 기업이 연구·생산·판매를 조건이 맞는 곳에 나눠 맡기는 공간적 분업이 가치 사슬을 이룬다.',
      term: '공간적 분업', termText: '기업의 연구·생산·판매 기능이 서로 다른 지역에 나뉘어 자리 잡는 것',
      trap: { statement: '상품을 만든 나라가 가치 사슬에서 가장 큰 몫을 가져간다.', answer: false, why: '몫은 만든 곳이 아니라 기술·상표·협상력에 따라 달라진다.' },
      closing: '‘어디서 만들었나’와 ‘누가 많이 가져가나’는 다른 질문이다.' },
    { id: 'hj-04-02', file: 'hj-04-02_landform-timelapse.html', subject: '한국지리 탐구', code: '12한탐04-02', title: '지형 형성 타임랩스',
      badge: '단순화 모형 · 실제 비율 아님',
      concept: '하천과 해안은 침식·퇴적으로 변하고, 도시화·농업·관광지 개발도 지형을 바꾼다. 개발과 보전의 관점에 따라 복원과 활용의 방향이 달라진다.',
      term: '침식과 퇴적', termText: '물과 파도가 땅을 깎는 작용(침식)과 옮겨 온 물질을 쌓는 작용(퇴적)',
      trap: { statement: '하천 상류는 퇴적 작용이 활발해 퇴적 지형이 만들어진다.', answer: false, why: '상류는 침식 작용이, 하류는 퇴적 작용이 우세하다.' },
      closing: '자연이 오래 걸려 만든 땅을 사람은 짧은 시간에 바꾼다.' },
    { id: 'hj-03-04', file: 'hj-03-04_population-decline.html', subject: '한국지리 탐구', code: '12한탐03-04', title: '줄어드는 마을의 시간표',
      badge: '가상 지역 · 가상 수치(단순화 모형)',
      concept: '수도권 집중으로 청년층이 빠져나간 지역은 인구가 줄고 고령화율이 높아져 지방 소멸 위험이 커진다.',
      term: '고령화율', termText: '전체 인구에서 65세 이상 인구가 차지하는 비율(%)',
      trap: { statement: '인구가 감소하면 고령화율도 낮아진다.', answer: false, why: '인구가 줄고 노년층의 비중이 커지면 고령화율은 오히려 높아진다.' },
      closing: '사람 수가 아니라 ‘누가 떠나고 누가 남았는가’를 함께 읽어야 한다.' },
    { id: 'hj-05-02', file: 'hj-05-02_maritime-zones.html', subject: '한국지리 탐구', code: '12한탐05-02', title: '영해·EEZ·DMZ 겹쳐 보기',
      badge: '모식도 · 실제 지도 아님',
      concept: '한반도를 둘러싼 경계(영해·EEZ·DMZ/MDL)는 기준과 범위가 서로 다르다.',
      term: '배타적 경제 수역(EEZ)', termText: '기선에서 200해리까지의 바다 가운데 영해를 뺀 수역',
      trap: { statement: '영해와 EEZ는 범위가 같다.', answer: false, why: '영해는 기선에서 12해리까지, EEZ는 기선에서 200해리까지(영해 제외)다.' },
      closing: '경계를 읽을 때는 ‘어디서부터 재고, 무엇을 할 수 있는가’를 함께 묻는다.' }
  ];
  const game = { file: 'game-legend-detective.html', code: '12한탐01-02 · 12세지03-01', codeNote: '12한탐01-02(2번 문제 임시 매핑·교사 확정 전)', title: '지도 범례 탐정',
    concept: '지도는 자료의 성격(총량·비율)에 맞는 표현과 바른 범례·단위·분모가 있어야 읽을 수 있다.',
    term: '단계 구분도', trap: { statement: '총인구는 단계 구분도로 나타내는 것이 가장 알맞다.' } };
  const checklist = [
    { key: '제목', ask: '무엇을 나타낸 지도인가? 총량인가, 비율인가?' },
    { key: '범례', ask: '색·크기의 순서가 맞고 구간이 겹치거나 비지 않는가?' },
    { key: '단위', ask: '%, 명, km²처럼 숫자의 단위가 적혀 있는가?' },
    { key: '시점', ask: '언제의 자료인가? 비교하는 자료의 시점이 같은가?' },
    { key: '분모', ask: '비율이라면 무엇으로 나눈 값인가?' }
  ];
  root.GML = { videos, game, checklist };
  if (typeof module !== 'undefined') module.exports = root.GML;
})(typeof window !== 'undefined' ? window : globalThis);
