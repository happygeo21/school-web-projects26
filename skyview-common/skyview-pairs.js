/* 세계 도시 지도 ↔ 대한민국 시·군·구 지도 연결 데이터 (두 페이지가 함께 읽음)
   - SKYVIEW_KR_LINKS: 세계 지도의 한국 도시 id → 한국 지도 코드(시·도 2자리 또는 시·군·구 5자리)
   - SKYVIEW_PAIRS: 지형·산업이 닮은 비교 쌍. korea=한국 지도 코드, kname=한국 쪽 이름, world=세계 지도 도시 id, wname=세계 쪽 이름,
     theme=비교 주제, question=탐구 질문(e-GIS 주제도 수행평가의 주제 고르기에 씀)
   - 비교 쌍은 '닮은 점을 찾아 견주어 보라'는 수업용 제안이다. 두 곳이 같다는 뜻이 아니다.
   - 코드·id가 바뀌면 tests/skyview-data/check-data.mjs 가 알려 준다. */
const SKYVIEW_KR_LINKS = { seoul: '11', busan: '26', daegu: '27', ulsan: '31', yeosu: '12130', jeju: '50110' };
const SKYVIEW_PAIRS = [
  { korea: '27', kname: '대구', world: 'kyoto', wname: '교토', theme: '분지 지형과 기후', question: '산으로 둘러싸인 두 분지 도시의 여름 더위·겨울 추위는 지형과 어떤 관계가 있을까?' },
  { korea: '47130', kname: '경주', world: 'kyoto', wname: '교토', theme: '옛 수도와 역사 경관 보존', question: '옛 수도의 문화유산 경관과 새 개발은 어떻게 함께할 수 있을까?' },
  { korea: '11', kname: '서울', world: 'tokyo', wname: '도쿄', theme: '수도권 집중과 대도시권', question: '두 나라의 인구와 기능이 수도권에 모인 까닭과 그 영향은 무엇일까?' },
  { korea: '26', kname: '부산', world: 'rotterdam', wname: '로테르담', theme: '관문 항만과 물류', question: '큰 컨테이너 항만은 배후 지역과 어떤 교통망으로 이어질까?' },
  { korea: '31', kname: '울산', world: 'houston', wname: '휴스턴', theme: '석유화학 항만 공업', question: '석유화학 공장이 항만 가까이에 모이는 까닭은 무엇일까?' },
  { korea: '12130', kname: '여수', world: 'jubail', wname: '주바일', theme: '바닷가 석유화학 산업단지', question: '원료를 배로 들여오는 석유화학 단지는 어떤 입지 조건을 찾을까?' },
  { korea: '47110', kname: '포항', world: 'duisburg', wname: '뒤스부르크', theme: '제철 공업 도시', question: '제철소가 항만이나 큰 강가에 자리 잡는 까닭은 무엇일까?' },
  { korea: '51190', kname: '태백', world: 'katowice', wname: '카토비체', theme: '탄광 도시의 산업 전환', question: '석탄 산업이 줄어든 뒤 탄광 도시는 어떤 길을 찾고 있을까?' },
  { korea: '36110', kname: '세종', world: 'brasilia', wname: '브라질리아', theme: '계획 행정 수도', question: '새로 계획해 만든 행정 수도의 도시 구조는 오래된 대도시와 무엇이 다를까?' },
  { korea: '36110', kname: '세종', world: 'canberra', wname: '캔버라', theme: '계획 행정 수도', question: '행정 기능을 옮겨 만든 도시는 인구와 일자리를 어떻게 모았을까?' },
  { korea: '28185', kname: '인천 연수구(송도)', world: 'shenzhen', wname: '선전', theme: '경제특구·자유구역 신도시', question: '경제특구(자유구역) 지정은 도시 성장과 토지 이용을 어떻게 바꾸었을까?' },
  { korea: '50110', kname: '제주', world: 'bali', wname: '발리', theme: '화산섬 관광과 환경 수용력', question: '관광객이 늘면 화산섬의 물·쓰레기·교통 문제는 어떻게 달라질까?' },
  { korea: '47940', kname: '울릉', world: 'santorini', wname: '산토리니', theme: '화산섬과 칼데라', question: '두 화산섬의 칼데라 지형은 어떻게 만들어졌고, 사람들은 그 위에서 어떻게 살아갈까?' },
  { korea: '48220', kname: '통영', world: 'geiranger', wname: '게이랑에르', theme: '리아스 해안과 피오르', question: '강 골짜기가 잠긴 리아스 해안과 빙하 골짜기가 잠긴 피오르는 어떻게 다를까?' },
  { korea: '43800', kname: '단양', world: 'halong', wname: '하롱베이', theme: '석회암 카르스트 지형', question: '석회암이 빗물에 녹아 생긴 지형은 땅 위와 땅속에 어떤 모습으로 나타날까?' },
  { korea: '51760', kname: '평창', world: 'innsbruck', wname: '인스브루크', theme: '산지 겨울 스포츠 도시', question: '겨울 올림픽을 연 산지 도시들은 지형·기후에서 어떤 공통점이 있을까?' },
  { korea: '26350', kname: '부산 해운대구', world: 'honolulu', wname: '호놀룰루', theme: '해변 관광 도시', question: '해변 관광지의 고층 건물과 모래사장 보전은 어떻게 함께할 수 있을까?' },
  { korea: '36110', kname: '세종', world: 'nusantara', wname: '누산타라', theme: '행정 기능 이전과 신도시 건설', question: '수도 기능을 옮기는 신도시 사업은 왜 계획보다 늦어지거나 바뀌기도 할까?' },
  { korea: '26', kname: '부산', world: 'fukuoka', wname: '후쿠오카', theme: '대한해협을 사이에 둔 항구 도시', question: '약 200km 떨어진 두 항구 도시는 배·비행기로 어떻게 이어지고, 어떤 교류를 할까?' }
];
if (typeof window !== 'undefined') { window.SKYVIEW_KR_LINKS = SKYVIEW_KR_LINKS; window.SKYVIEW_PAIRS = SKYVIEW_PAIRS; }
