/* =====================================================================
   2027 1-1 담임 OT · 담임 선생님 진진가 3라운드 공용 데이터
   - 이 파일 하나만 고치면 OT 본편(index.html Scene 4)과 진진가 페이지(jinjinga.html)에 함께 반영됩니다.
   - 각 라운드 cards 3개 중 lie: true 는 정확히 하나(진짜 2개 + 가짜 1개).
   - 문장(text)만 바꾸면 됩니다. [선생님이 실제 사실로 수정 가능] 실제 사실에 맞게 다듬어 주세요.
   ===================================================================== */
window.TEACHER_JINJINGA = [
  {
    label: '교과 · 수업',
    cards: [
      { icon: 'compass', text: '지리와 통합사회를 가르칩니다.', lie: false },
      { icon: 'globe', text: '지도와 수업에 쓰는 웹앱을 직접 만듭니다.', lie: false },
      { icon: 'pencil', text: '매일 아침 5시에 학교에 와서 지도를 손으로 그립니다.', lie: true }
    ],
    reveal: '지도는 컴퓨터로 그려요. 수업에 쓰는 지리 웹앱을 직접 만들지요.'
  },
  {
    label: '일상 · 취미',
    cards: [
      { icon: 'pin', text: '여행을 가면 지도와 일정부터 차곡차곡 정리합니다.', lie: false },
      { icon: 'mountain', text: '주말마다 전국 100대 산을 빠짐없이 등반합니다.', lie: true },
      { icon: 'note', text: '수업에 쓸 노래와 영상을 찾아 추천하길 좋아합니다.', lie: false }
    ],
    reveal: '산은 좋아해도 주말마다 100대 산을 오르지는 않아요.'
  },
  {
    label: '교실 약속',
    cards: [
      { icon: 'mask', text: '실수는 아무도 모르게 끝까지 숨겨야 한다고 생각합니다.', lie: true },
      { icon: 'check', text: '기준을 미리 설명하고 모두에게 똑같이 적용하겠습니다.', lie: false },
      { icon: 'heart', text: '사람을 판단하기보다 문제를 함께 해결하겠습니다.', lie: false }
    ],
    reveal: '실수는 숨기지 않고 바로잡는 게 훨씬 중요합니다.'
  }
];
