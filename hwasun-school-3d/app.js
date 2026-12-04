/* 화순고 3D 학교 모형 — 건물·층·공간 모식도
   데이터 출처: 2027학년도 수능 시험장 배치도(화순고) + 화순고 외관 360° 파노라마(2012)
   Three.js r147 (lib/three.min.js) 로컬 번들, 외부 요청 없음. */
(function () {
  'use strict';
  var T = window.THREE;

  /* =========================================================
     1. 색 · 상수
     ========================================================= */
  var FLOOR_H = 3.55;
  var CAT = {
    general: { label: '일반 교실', color: 0x8fc9e6, deep: 0x2d6f8d },
    special: { label: '도서관·특별실', color: 0xffcf86, deep: 0x8a5b12 },
    admin: { label: '교무·행정', color: 0xbcafe8, deep: 0x4a3a8a },
    board: { label: '기숙사·강당', color: 0x8fd9b6, deep: 0x1f6b4c },
    common: { label: '공용·기타', color: 0xd4dae1, deep: 0x5a6773 }
  };

  /* =========================================================
     2. 건물 정의 (모식도 좌표: x=동, z=남, y=위 / 단위 m)
     ========================================================= */
  var BLDS = {
    main: {
      name: '본관', floors: 4,
      style: { body: 0xe4d7c0, top: 0xf2e9d6, band: 0x74bfc6, roof: 0xc9c1b2, parapet: 0x9fb0b8 },
      volumes: [
        { x0: -32, x1: 35, z0: 7, z1: 18, floors: 4, body: 0xe4d7c0, top: 0xf2e9d6 },
        { x0: -32, x1: -2, z0: 2.2, z1: 7, floors: 1, body: 0xdfd2bd, top: 0xdfd2bd }
      ]
    },
    west: {
      name: '서편', floors: 3,
      style: { body: 0xe6dbc7, band: 0x74bfc6, roof: 0xc9c1b2, parapet: 0x9fb0b8 },
      volumes: [{ x0: -46, x1: -32, z0: 7, z1: 36, floors: 3, body: 0xe6dbc7, top: 0xeae0cd }]
    },
    curric: {
      name: '교과교실동', floors: 3,
      style: { body: 0xeee7d6, band: 0x74bfc6, roof: 0xcbc3b4, parapet: 0x9fb0b8 },
      volumes: [{ x0: -44, x1: -6, z0: -20, z1: -6, floors: 3, body: 0xeee7d6, top: 0xeee7d6, base: 0xb97a5f }]
    },
    science: {
      name: '과학실동', floors: 2,
      style: { body: 0xeee7d6, band: 0x74bfc6, roof: 0xcbc3b4, parapet: 0x9fb0b8 },
      volumes: [{ x0: 6, x1: 36, z0: -20, z1: -6, floors: 2, body: 0xeee7d6, top: 0xeee7d6, base: 0xb97a5f }]
    },
    music: {
      name: '음악미술동', floors: 2,
      style: { body: 0xe7d9c2, band: 0x74bfc6, roof: 0xc9c1b2, parapet: 0x9fb0b8 },
      volumes: [{ x0: -54, x1: -36, z0: 60, z1: 78, floors: 2, body: 0xe7d9c2, top: 0xe7d9c2, base: 0xb97a5f }]
    },
    audi: {
      name: '시청각실', floors: 1,
      style: { body: 0xf1ece0, band: 0x74bfc6, roof: 0x8fae90, parapet: 0x9fb0b8 },
      volumes: [{ x0: -54, x1: -38, z0: 38, z1: 56, floors: 1, body: 0xf1ece0, top: 0xe9e4d6, base: 0xb97a5f }]
    },
    dorm: {
      name: '기숙사동', floors: 4,
      style: { body: 0xa9705a, band: 0xece2d0, roof: 0x76352a, parapet: 0xece2d0 },
      volumes: [{ x0: -24, x1: 24, z0: 96, z1: 116, floors: 4, body: 0xa9705a, top: 0xe3d7c1 }]
    },
    hall: {
      name: '다목적 강당·급식실', floors: 2,
      style: { body: 0xf0ebdf, band: 0x7fc9c0, roof: 0xb56a34, parapet: 0x9fb0b8 },
      volumes: [{ x0: 34, x1: 66, z0: 90, z1: 118, floors: 2, body: 0xefeae0, top: 0xefeae0 }]
    }
  };

  /* =========================================================
     3. 공간 데이터
     ========================================================= */
  var rooms = [];
  var roomSeq = 0;

  function addRoom(o) {
    var r = {
      id: 'rm' + (roomSeq++),
      b: o.b, f: o.f,
      name: o.n, full: o.full || o.n,
      cat: o.cat || 'common',
      furn: o.furn || 'none',
      desc: o.desc || (NOTES[o.n] || ''),
      x0: o.rect.x0, x1: o.rect.x1, z0: o.rect.z0, z1: o.rect.z1
    };
    rooms.push(r);
    return r;
  }

  // 한 줄(가로 x / 세로 z)을 비율로 나눠 공간 배치
  function row(bKey, floor, rect, items, axis, opts) {
    axis = axis || 'x';
    opts = opts || {};
    var a0 = axis === 'x' ? rect.x0 : rect.z0;
    var a1 = axis === 'x' ? rect.x1 : rect.z1;
    var total = 0, i;
    for (i = 0; i < items.length; i++) total += (items[i].w || 1);
    var pos = a0, W = a1 - a0;
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      var w = (i === items.length - 1) ? (a1 - pos) : W * (it.w || 1) / total;
      var rr = axis === 'x'
        ? { x0: pos, x1: pos + w, z0: rect.z0, z1: rect.z1 }
        : { x0: rect.x0, x1: rect.x1, z0: pos, z1: pos + w };
      addRoom({ b: bKey, f: floor, n: it.n, full: it.full, cat: it.cat, furn: it.furn, desc: it.desc, rect: rr });
      pos += w;
    }
  }

  var NOTES = {
    '도서관': '본관 1층 서쪽의 개방형 도서관. 이름은 「꿈별서재」. 복도를 사이에 두고 (비움)과 마주 보고 있고, 남쪽 외벽에 도서관 간판과 창가 띠를 달아 두었습니다.',
    '교장실·관리실': '본관 1층 중앙부. 교장실과 관리실을 함께 쓰는 공간입니다.',
    '행정실': '본관 1층 현관 옆. 교무 행정과 학교 회계를 담당합니다.',
    '현관': '본관 1층 정면의 주 출입구. 남쪽 운동장을 향해 열려 있고, 위로 청색 포털이 서 있습니다.',
    '교무실': '본관 1층 동쪽. 교감과 교사들이 함께 쓰는 교무 공간입니다.',
    '보건실': '본관 1층 동편. 보건 교사가 상주하는 건강 관리 공간입니다.',
    '방송실': '본관 1층 동편. 교내 방송과 시설 제어를 담당합니다.',
    '학부모실': '본관 1층 북측. 학부모 상담과 회의 공간입니다.',
    '평가실': '본관 1층 북측. 시험과 평가 업무를 보는 공간입니다.',
    '인쇄실': '본관 1층 북측. 교재와 시험지를 인쇄합니다.',
    '문서고': '본관 1층 북측. 문서와 기록을 보관합니다.',
    '(비움)': '배치도에 (비움)으로 표시된 공간입니다.',
    '(채움)': '배치도에 (채움)으로 표시된, 내부가 막힌 구간입니다.',
    '교장실': '',
    '학생부': '본관 2층 중앙. 1학년 학생 생활과 학적을 담당합니다.',
    '학생회의실': '본관 3층 중앙. 학생회 회의와 자치 활동 공간입니다.',
    '면학실': '본관 4층 중앙. 3학년 자율 학습 공간입니다.',
    '교사용 화장실': '서편 1층의 교사용 화장실. 서편 계단 바로 옆에 있습니다.',
    '채움(다목적실)': '서편 1층. 배치도의 채움 구간과 인접 복도를 하나로 합친 다목적실입니다. 계단·교사용 화장실 다음, 남쪽 출입문 쪽까지 이어집니다.',
    '시청각실': '운동장 서쪽, 음악미술동 북쪽의 시청각실. 영상 시청과 강의에 쓰는 단층 건물입니다.',
    '멀티미디어실': '서편 2층. 계단 바로 다음에서 교사연구실 앞까지 이어지는 시청각 수업·연수 공간입니다.',
    '교사연구실': '서편 2층 남쪽 끝. 교과 연구와 자료 제작 공간입니다.',
    '스터디카페': '서편 3층. 계단 옆에서 남쪽 끝까지 3층 복도와 이어진 카페형 자율 학습 공간입니다.',
    '휴게실(남교사)': '교과교실동 1층 남교사 휴게실.',
    '휴게실(여교사)': '교과교실동 1층 여교사 휴게실.',
    '영어1실': '교과교실동 1층 영어 교과교실.',
    '영어2실': '교과교실동 1층 영어 교과교실.',
    '상담실': '교과교실동 1층. 학생 상담 공간입니다.',
    '수학1실': '교과교실동 2층 수학 교과교실.',
    '수학2실': '교과교실동 2층 수학 교과교실.',
    '수학3실': '교과교실동 2층 수학 교과교실.',
    '야구부기숙사': '교과교실동 3층. 과거 식당으로 쓰던 건물 위층을 야구부 숙소로 씁니다.',
    '사감실': '야구부 기숙사를 관리하는 사감실.',
    '코치실': '야구부 지도 코치실.',
    '과학1실': '과학실동 1층 과학 실험실.',
    '과학2실': '과학실동 2층 과학 실험실.',
    '과학과연구실': '과학 교과 연구와 실험 준비 공간.',
    '진로실': '과학실동 1층. 진로·진학 상담 공간입니다.',
    'ESD': '과학실동 2층. 지속가능발전교육(ESD) 교실입니다.',
    '음악실': '음악미술동 1층 음악실.',
    '음악준비실': '음악 수업 준비실.',
    '관악부': '음악미술동 1층 관악부 합주 공간.',
    '미술실': '음악미술동 2층 미술실.',
    '미술준비실': '미술 수업 준비실.',
    '여 기숙사': '기숙사동 4층 서쪽 절반. 한 건물을 내벽으로 정확히 나눠 여 기숙사로 씁니다.',
    '남 기숙사': '기숙사동 4층 동쪽 절반. 한 건물을 내벽으로 정확히 나눠 남 기숙사로 씁니다.',
    '급식실': '1층 급식실. 본관·기숙사와 지붕 있는 통로로 이어집니다.',
    '영양사': '급식 영양 관리 공간.',
    '조리실': '급식 조리 공간.',
    '다목적 강당': '2층 대강당. 무대와 관람 공간을 갖춰 체육 수업과 학교 행사에 씁니다.',
    '무대': '강당 북측의 무대.',
    '체육교사실': '강당 2층 체육 교사실.',
    '휴게실': '강당 2층 휴게실.',
    '탈의실(남)': '강당 2층 남자 탈의실.',
    '탈의실(여)': '강당 2층 여자 탈의실.',
    '샤워실(남)': '강당 2층 남자 샤워실.',
    '샤워실(여)': '강당 2층 여자 샤워실.',
    '복도': '각 층의 복도. 교실과 특별실을 잇습니다.',
    '계단': '층을 잇는 계단.',
    '승강기': '층을 잇는 승강기.',
    '화장실(남)': '남자 화장실.',
    '화장실(여)': '여자 화장실.',
    '창고': '물품 보관 창고.',
    '매점': '교과교실동 서쪽의 매점.',
    '구령대': '운동장 북측 구령대. 조회와 체육 수업에 씁니다.',
    '운동장': '트랙과 중앙 잔디, 운동장 주변 사선 주차 공간이 있는 운동장.',
    '정문': '동측 일직선 울타리의 남쪽 진입구. 진입 직후 바로 오른쪽(북쪽)으로 돌아 울타리 안쪽 교내 도로를 따라 올라가면 본관 뒤쪽 주차 구역에 닿습니다.',
    '후문': '동측 울타리 북쪽의 개방 구간으로, 방문 안내도에서는 후문(북측 출입구)으로 부릅니다. 진입하면 교내 도로를 따라 본관 뒤쪽 주차 구역으로 곧바로 이어집니다.',
    '본관 후면 주차장': '본관 뒤쪽 주차 구역. 교과교실동과 과학실동 사이 중앙부뿐 아니라, 본관 북측 뒤편을 서쪽 끝에서 동쪽 끝까지 전 구간 주차할 수 있습니다. 정문·후문 어느 쪽으로 들어와도 본관 뒤편 통행로로 이어지고, 주차한 뒤 본관 중앙입구로 들어갑니다. 구역마다 바닥 P 표시와 안내판을 세워 두었습니다.',
    '지킴이실': '후문 인근의 지킴이실.',
    '변전실': '교과교실동과 과학실동 사이의 변전실.',
    '재활용창고': '교과교실동 북측 재활용 창고.',
    '우천로': '건물과 건물을 잇는 지붕 있는 연결 통로. 비가 와도 젖지 않고 오갈 수 있습니다.',
    '주차장': '운동장 동측의 사선 주차 구역.'
  };

  function hr(g, c) {
    return {
      n: g + '-' + c, full: g + '학년 ' + c + '반 교실', w: CR_W,
      cat: 'general', furn: 'desks',
      desc: g + '학년 ' + c + '반 교실. 1학년은 본관 2층, 2학년은 3층, 3학년은 4층에 모여 있습니다.'
    };
  }

  /* ---- 본관 : 1층 (남쪽 도서관·행정 줄 / 복도 / 북쪽 부속 줄) ---- */
  // 정문 쪽 우천로를 없앤 만큼 본관을 동쪽으로 3m 넓혔다(32 → 35).
  var main1 = { x0: -32, x1: 35, z0: 9.4, z1: 18 };
  row('main', 1, main1, [
    // 서쪽 끝 창고·화장실 구역까지 도서관으로 확장(복도를 사이에 두고 (비움)과 마주 봄)
    { n: '도서관', full: '도서관 (꿈별서재)', w: 17.2, cat: 'special', furn: 'library' },
    { n: '교장실·관리실', w: 4, cat: 'admin', furn: 'office' },
    { n: '행정실', w: 5, cat: 'admin', furn: 'office' },
    { n: '현관', w: 3.6, cat: 'common', furn: 'entrance' },
    { n: '교무실', w: 7, cat: 'admin', furn: 'office' },
    { n: '보건실', w: 4, cat: 'special', furn: 'bed' },
    { n: '방송실', w: 3.2, cat: 'special', furn: 'racks' },
    { n: '승강기', w: 1.5, cat: 'common', furn: 'lift' },
    { n: '화장실(여)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '화장실(남)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '계단', w: 2.8, cat: 'common', furn: 'stairs' }
  ]);
  // 본관 1층 복도 (도서관과 (비움) 사이)
  row('main', 1, { x0: -32, x1: 35, z0: 7, z1: 9.4 }, [{ n: '복도', cat: 'common', furn: 'corridor' }]);
  // 본관 1층 북측 부속((비움)·학부모실·평가실·인쇄실·문서고)
  row('main', 1, { x0: -32, x1: -2, z0: 2.2, z1: 7 }, [
    { n: '(비움)', w: 10, cat: 'common', furn: 'none' },
    { n: '학부모실', w: 6, cat: 'admin', furn: 'office' },
    { n: '평가실', w: 6, cat: 'admin', furn: 'office' },
    { n: '인쇄실', w: 4.5, cat: 'admin', furn: 'boxes' },
    { n: '계단', w: 3.5, cat: 'common', furn: 'stairs' },
    { n: '문서고', w: 5, cat: 'admin', furn: 'shelves' }
  ]);

  /* ---- 본관 : 2·3·4층 (남쪽 교실 줄 + 북쪽 복도) ----
     교실 너비: 본관 동서 폭(67m)에서 계단·화장실·승강기·중앙실을 실제 폭으로 두고,
     남는 폭을 1~9반 아홉 교실이 똑같이 나눠 갖는다. 그래서 9반은 서쪽 끝, 1반은 동쪽 끝까지
     빈 곳 없이 이어지고, 아홉 교실의 너비가 모두 같다. */
  var MAIN_X0 = -32, MAIN_X1 = 35;
  var MAIN_W = MAIN_X1 - MAIN_X0;                                      // 67m
  var ST_W = 3.0, WC_W = 2.8, LIFT_W = 1.6, MID_W = 4.5;
  var CR_W = (MAIN_W - (ST_W * 2 + WC_W * 2 + LIFT_W + MID_W)) / 9;    // 교실 한 칸 ≈ 5.48m
  function floorRow(floor, items) {
    row('main', floor, { x0: MAIN_X0, x1: MAIN_X1, z0: 9.4, z1: 18 }, items);
    row('main', floor, { x0: MAIN_X0, x1: MAIN_X1, z0: 7, z1: 9.4 }, [{ n: '복도', cat: 'common', furn: 'corridor' }]);
  }
  floorRow(2, [
    { n: '계단', w: ST_W, cat: 'common', furn: 'stairs' },
    { n: '화장실(여)', w: WC_W, cat: 'common', furn: 'cubicles' },
    { n: '화장실(남)', w: WC_W, cat: 'common', furn: 'cubicles' },
    hr(1, 9), hr(1, 8), hr(1, 7), hr(1, 6), hr(1, 5),
    { n: '학생부', w: MID_W, cat: 'admin', furn: 'office' },
    hr(1, 4), hr(1, 3), hr(1, 2), hr(1, 1),
    { n: '승강기', w: LIFT_W, cat: 'common', furn: 'lift' },
    { n: '계단', w: ST_W, cat: 'common', furn: 'stairs' }
  ]);
  floorRow(3, [
    { n: '계단', w: ST_W, cat: 'common', furn: 'stairs' },
    { n: '화장실(여)', w: WC_W, cat: 'common', furn: 'cubicles' },
    { n: '화장실(남)', w: WC_W, cat: 'common', furn: 'cubicles' },
    hr(2, 9), hr(2, 8), hr(2, 7), hr(2, 6), hr(2, 5),
    { n: '학생회의실', w: MID_W, cat: 'special', furn: 'office' },
    hr(2, 4), hr(2, 3), hr(2, 2), hr(2, 1),
    { n: '승강기', w: LIFT_W, cat: 'common', furn: 'lift' },
    { n: '계단', w: ST_W, cat: 'common', furn: 'stairs' }
  ]);
  floorRow(4, [
    { n: '계단', w: ST_W, cat: 'common', furn: 'stairs' },
    { n: '화장실(여)', w: WC_W, cat: 'common', furn: 'cubicles' },
    { n: '화장실(남)', w: WC_W, cat: 'common', furn: 'cubicles' },
    hr(3, 9), hr(3, 8), hr(3, 7), hr(3, 6), hr(3, 5),
    { n: '면학실', w: MID_W, cat: 'special', furn: 'desks' },
    hr(3, 4), hr(3, 3), hr(3, 2), hr(3, 1),
    { n: '승강기', w: LIFT_W, cat: 'common', furn: 'lift' },
    { n: '계단', w: ST_W, cat: 'common', furn: 'stairs' }
  ]);

  /* ---- 서편 ----
     1층: 채움 + 복도를 하나로 합쳐 채움(다목적실)
     2층: 채움 자리는 교사연구실, 멀티미디어실은 옛 교사연구실 자리까지 확장
     3층: 3층 복도를 스터디카페에 합침
     계단(z 7~10.4)은 세 층 모두 같은 자리에 두고, 어떤 공간도 계단 자리를 포함하지 않는다. */
  var WX0 = -46, WX1 = -32, WSTAIR = 10.4;
  row('west', 1, { x0: WX0, x1: WX1, z0: 7, z1: WSTAIR }, [
    { n: '계단', cat: 'common', furn: 'stairs' }
  ], 'z');
  row('west', 1, { x0: WX0, x1: WX1, z0: WSTAIR, z1: 17.6 }, [
    { n: '교사용 화장실', cat: 'common', furn: 'cubicles' }
  ], 'z');
  row('west', 1, { x0: WX0, x1: WX1, z0: 17.6, z1: 36 }, [
    { n: '채움(다목적실)', cat: 'common', furn: 'none' }
  ], 'z');
  row('west', 2, { x0: WX0, x1: WX1, z0: 7, z1: WSTAIR }, [
    { n: '계단', cat: 'common', furn: 'stairs' }
  ], 'z');
  row('west', 2, { x0: WX0, x1: WX1, z0: WSTAIR, z1: 26.6 }, [
    { n: '멀티미디어실', cat: 'special', furn: 'desks' }
  ], 'z');
  row('west', 2, { x0: WX0, x1: WX1, z0: 26.6, z1: 36 }, [
    { n: '교사연구실', cat: 'special', furn: 'office' }
  ], 'z');
  row('west', 3, { x0: WX0, x1: WX1, z0: 7, z1: WSTAIR }, [
    { n: '계단', cat: 'common', furn: 'stairs' }
  ], 'z');
  row('west', 3, { x0: WX0, x1: WX1, z0: WSTAIR, z1: 36 }, [
    { n: '스터디카페', cat: 'special', furn: 'tables' }
  ], 'z');

  /* ---- 교과교실동 ---- */
  row('curric', 1, { x0: -44, x1: -6, z0: -20, z1: -9 }, [
    { n: '계단', w: 3, cat: 'common', furn: 'stairs' },
    { n: '휴게실(남교사)', w: 4, cat: 'special', furn: 'tables' },
    { n: '휴게실(여교사)', w: 4, cat: 'special', furn: 'tables' },
    { n: '화장실(여)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '화장실(남)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '영어1실', w: 6, cat: 'special', furn: 'desks' },
    { n: '영어2실', w: 6, cat: 'special', furn: 'desks' },
    { n: '상담실', w: 4.5, cat: 'special', furn: 'office' },
    { n: '현관', w: 3.5, cat: 'common', furn: 'entrance' },
    { n: '계단', w: 3, cat: 'common', furn: 'stairs' }
  ]);
  row('curric', 1, { x0: -44, x1: -6, z0: -9, z1: -6 }, [{ n: '복도', cat: 'common', furn: 'corridor' }]);
  row('curric', 2, { x0: -44, x1: -6, z0: -20, z1: -9 }, [
    { n: '계단', w: 3, cat: 'common', furn: 'stairs' },
    { n: '수학1실', w: 7, cat: 'special', furn: 'desks' },
    { n: '수학2실', w: 7, cat: 'special', furn: 'desks' },
    { n: '수학3실', w: 7, cat: 'special', furn: 'desks' },
    { n: '화장실(여)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '화장실(남)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '계단', w: 3, cat: 'common', furn: 'stairs' }
  ]);
  row('curric', 2, { x0: -44, x1: -6, z0: -9, z1: -6 }, [{ n: '복도', cat: 'common', furn: 'corridor' }]);
  row('curric', 3, { x0: -44, x1: -6, z0: -20, z1: -9 }, [
    { n: '창고', w: 4, cat: 'common', furn: 'boxes' },
    { n: '계단', w: 3, cat: 'common', furn: 'stairs' },
    { n: '야구부기숙사', w: 18, cat: 'board', furn: 'beds' },
    { n: '사감실', w: 4, cat: 'board', furn: 'office' },
    { n: '코치실', w: 4, cat: 'board', furn: 'office' },
    { n: '화장실(여)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '화장실(남)', w: 2.4, cat: 'common', furn: 'cubicles' }
  ]);
  row('curric', 3, { x0: -44, x1: -6, z0: -9, z1: -6 }, [{ n: '복도', cat: 'common', furn: 'corridor' }]);

  /* ---- 과학실동 ---- */
  row('science', 1, { x0: 6, x1: 36, z0: -20, z1: -9 }, [
    { n: '계단', w: 3, cat: 'common', furn: 'stairs' },
    { n: '과학1실', w: 9, cat: 'special', furn: 'lab' },
    { n: '과학과연구실', w: 5, cat: 'special', furn: 'office' },
    { n: '진로실', w: 5, cat: 'special', furn: 'office' },
    { n: '화장실(여)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '화장실(남)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '계단', w: 3, cat: 'common', furn: 'stairs' }
  ]);
  row('science', 1, { x0: 6, x1: 36, z0: -9, z1: -6 }, [{ n: '복도', cat: 'common', furn: 'corridor' }]);
  row('science', 2, { x0: 6, x1: 36, z0: -20, z1: -9 }, [
    { n: '계단', w: 3, cat: 'common', furn: 'stairs' },
    { n: '과학2실', w: 9, cat: 'special', furn: 'lab' },
    { n: '과학과연구실', w: 5, cat: 'special', furn: 'office' },
    { n: 'ESD', w: 5, cat: 'special', furn: 'desks' },
    { n: '화장실(여)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '화장실(남)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '계단', w: 3, cat: 'common', furn: 'stairs' }
  ]);
  row('science', 2, { x0: 6, x1: 36, z0: -9, z1: -6 }, [{ n: '복도', cat: 'common', furn: 'corridor' }]);

  /* ---- 시청각실 (운동장 서쪽, 음악미술동 북쪽) ---- */
  row('audi', 1, { x0: -53, x1: -39, z0: 40, z1: 54 }, [
    { n: '시청각실', w: 1, cat: 'special', furn: 'desks' }
  ]);

  /* ---- 음악미술동 ---- */
  row('music', 1, { x0: -54, x1: -36, z0: 60, z1: 78 }, [
    { n: '화장실(여)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '계단', w: 2.4, cat: 'common', furn: 'stairs' },
    { n: '음악실', w: 6.5, cat: 'special', furn: 'music' },
    { n: '음악준비실', w: 3, cat: 'special', furn: 'boxes' },
    { n: '관악부', w: 4.2, cat: 'special', furn: 'music' }
  ]);
  row('music', 2, { x0: -54, x1: -36, z0: 60, z1: 78 }, [
    { n: '화장실(남)', w: 2.4, cat: 'common', furn: 'cubicles' },
    { n: '계단', w: 2.4, cat: 'common', furn: 'stairs' },
    { n: '미술실', w: 7.5, cat: 'special', furn: 'art' },
    { n: '미술준비실', w: 3.5, cat: 'special', furn: 'boxes' }
  ]);

  /* ---- 기숙사동 (한 동을 절반으로) ---- */
  for (var df = 1; df <= 4; df++) {
    row('dorm', df, { x0: -24, x1: -1, z0: 96, z1: 116 }, [{ n: '여 기숙사', cat: 'board', furn: 'beds' }]);
    row('dorm', df, { x0: 1, x1: 24, z0: 96, z1: 116 }, [{ n: '남 기숙사', cat: 'board', furn: 'beds' }]);
    row('dorm', df, { x0: -1, x1: 1, z0: 102, z1: 110 }, [{ n: '계단', cat: 'common', furn: 'stairs' }]);
  }

  /* ---- 다목적 강당 · 급식실 ---- */
  row('hall', 1, { x0: 34, x1: 41, z0: 90, z1: 118 }, [
    { n: '조리실', w: 1, cat: 'special', furn: 'tables' }
  ], 'z');
  row('hall', 1, { x0: 41, x1: 46, z0: 90, z1: 118 }, [
    { n: '영양사', w: 8, cat: 'admin', furn: 'office' },
    { n: '복도', w: 20, cat: 'common', furn: 'corridor' }
  ], 'z');
  row('hall', 1, { x0: 46, x1: 66, z0: 90, z1: 118 }, [
    { n: '급식실', w: 1, cat: 'special', furn: 'tables' }
  ]);
  row('hall', 2, { x0: 34, x1: 66, z0: 90, z1: 97 }, [
    { n: '체육교사실', w: 4, cat: 'board', furn: 'office' },
    { n: '휴게실', w: 4, cat: 'board', furn: 'tables' },
    { n: '탈의실(남)', w: 3.6, cat: 'board', furn: 'locker' },
    { n: '샤워실(남)', w: 3, cat: 'board', furn: 'cubicles' },
    { n: '무대', w: 11, cat: 'board', furn: 'stage' },
    { n: '샤워실(여)', w: 3, cat: 'board', furn: 'cubicles' },
    { n: '탈의실(여)', w: 3.6, cat: 'board', furn: 'locker' }
  ]);
  row('hall', 2, { x0: 34, x1: 66, z0: 97, z1: 118 }, [
    { n: '다목적 강당', w: 1, cat: 'board', furn: 'gym' }
  ]);

  /* =========================================================
     4. 야외 시설
     ========================================================= */
  var SITE = {
    // 정문 쪽 우천로를 없앤 3m만큼 운동장도 동쪽으로 넓혔다(x1 35 → 38).
    field: { cx: 1.5, cz: 58, w: 73, d: 44 },
    podium: { x0: -8, x1: 8, z0: 24.5, z1: 28.5 },
    shop: { x0: -55, x1: -47, z0: -14, z1: -5, h: 4.2, name: '매점' },
    power: { x0: -3, x1: 2.5, z0: -17, z1: -11, h: 4.6, name: '변전실' },
    store: { x0: -41, x1: -31, z0: -28, z1: -21.5, h: 5, name: '창고' },
    recycle: { x0: -30, x1: -24, z0: -28, z1: -21.5, h: 3.6, name: '재활용창고' },
    guard: { x0: 40, x1: 44.5, z0: -25, z1: -20, h: 3.4, name: '지킴이실' },
    fence: { x: 70, z0: -30, z1: 136 },
    mainGate: { x: 70, z: 56, open: 10, title: '화순고등학교', sub: '정문 · 차량 진입', bg: '#1d3b56', beam: 0x2b4c66 },
    backGate: { x: 70, z: 2.5, open: 7, title: '후문', sub: '북측 출입구', bg: '#1f4e8c', beam: 0x24487c },
    rearParkWest: { x0: -31.4, x1: -6.9, z0: -2.75, z1: 2.05 },
    rearPark: { x0: -5.8, x1: 5.8, z0: -10.4, z1: 0 },
    rearParkEast: { x0: -1.6, x1: 34.6, z0: 2.05, z1: 6.8 },
    parking: { x0: 42, x1: 56, z0: 38, z1: 82 }
  };
  var siteItems = [];   // 클릭 가능한 야외 공간
  var fieldMats = {};
  var treeGroup = new T.Group();

  function dimSite(on) {
    if (fieldMats.lawn) fieldMats.lawn.color.setHex(on ? 0xb4cda2 : 0x74a758);
    if (fieldMats.track) fieldMats.track.color.setHex(on ? 0xcfa593 : 0xb4553c);
    if (fieldMats.lines) fieldMats.lines.opacity = on ? 0.35 : 0.75;
    treeGroup.visible = !on;
  }

  /* =========================================================
     5. 씬 구성
     ========================================================= */
  var canvas = document.getElementById('c');
  var labelLayer = document.getElementById('labels');
  var renderer, scene, camera;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    document.getElementById('caption').textContent = '이 기기에서는 3D를 표시할 수 없습니다.';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  function skyDome() {
    var c = document.createElement('canvas');
    c.width = 16; c.height = 256;
    var g = c.getContext('2d');
    var grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0.00, '#9dc2de');
    grd.addColorStop(0.26, '#c6dbea');
    grd.addColorStop(0.48, '#e2ebec');
    grd.addColorStop(0.62, '#ecefe6');
    grd.addColorStop(1.00, '#e4e7da');
    g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    var geo = new T.SphereGeometry(620, 32, 20);
    var m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: t, side: T.BackSide, depthWrite: false, fog: false }));
    m.position.set(0, 0, 56);
    m.renderOrder = -10;
    return m;
  }

  function skyTexture() {
    var c = document.createElement('canvas');
    c.width = 8; c.height = 256;
    var g = c.getContext('2d');
    var grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0.00, '#c9dff0');
    grd.addColorStop(0.38, '#dfeaf2');
    grd.addColorStop(0.62, '#edf1ea');
    grd.addColorStop(1.00, '#f0f1e8');
    g.fillStyle = grd;
    g.fillRect(0, 0, 8, 256);
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    return t;
  }

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  if (T.ColorManagement) T.ColorManagement.enabled = true;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.NoToneMapping;

  scene = new T.Scene();
  scene.background = new T.Color(0xe8eef2);
  scene.fog = new T.Fog(0xe4ebe0, 360, 1000);

  camera = new T.PerspectiveCamera(44, 1, 0.5, 1400);

  // 조명
  scene.add(new T.HemisphereLight(0xffffff, 0xc8d2c2, 0.30));
  var sun = new T.DirectionalLight(0xfff4e4, 0.62);
  sun.position.set(95, 150, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -150;
  sun.shadow.camera.right = 150;
  sun.shadow.camera.top = 150;
  sun.shadow.camera.bottom = -150;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 520;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.5;
  sun.target.position.set(0, 0, 55);
  scene.add(sun);
  scene.add(sun.target);
  var fill = new T.DirectionalLight(0xdfeaf5, 0.10);
  fill.position.set(-90, 70, -60);
  scene.add(fill);

  /* ---- 재질 캐시 ---- */
  var matCache = {};
  function solid(color, opts) {
    var key = color + '|' + (opts ? JSON.stringify(opts) : '');
    if (!matCache[key]) {
      var o = { color: color, roughness: 0.92, metalness: 0.02 };
      if (opts) for (var k in opts) o[k] = opts[k];
      matCache[key] = new T.MeshStandardMaterial(o);
    }
    return matCache[key];
  }
  var wallMat = new T.MeshStandardMaterial({ color: 0xf7f5ee, roughness: 0.95 });
  var wallMatDim = new T.MeshStandardMaterial({ color: 0xe3e7ea, roughness: 1, transparent: true, opacity: 0.34 });
  var plateMats = {};
  var plateDim = new T.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 1, transparent: true, opacity: 0.5 });
  function plateMat(cat) {
    if (!plateMats[cat]) plateMats[cat] = new T.MeshStandardMaterial({ color: CAT[cat].color, roughness: 0.95 });
    return plateMats[cat];
  }
  // 도서관(꿈별서재)만 따로 브랜드 색으로 칠해 1층 실내에서도 한눈에 띄게 한다.
  var libPlateMat = new T.MeshStandardMaterial({ color: 0xe8952b, roughness: 0.9 });
  function roomPlateMat(r) {
    return r.name === '도서관' ? libPlateMat : plateMat(r.cat);
  }
  function glassMat(h, w) {
    return new T.MeshStandardMaterial({ color: 0x3f6480, roughness: 0.28, metalness: 0.35 });
  }
  var B = function (w, h, d) { return new T.BoxGeometry(Math.max(w, 0.02), Math.max(h, 0.02), Math.max(d, 0.02)); };

  function mesh(geo, mat, x, y, z, cast, receive) {
    var m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast !== false;
    m.receiveShadow = receive !== false;
    return m;
  }

  /* =========================================================
     6. 바닥 · 운동장 · 도로
     ========================================================= */
  var siteGroup = new T.Group();
  scene.add(siteGroup);
  siteGroup.add(treeGroup);

  (function ground() {
    // 모형 받침(디오라마 베이스)
    var shape = roundedRectShape(228, 248, 22);
    var geo = new T.ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 0.9, bevelSegments: 3, curveSegments: 8 });
    var base = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0xd6dccd, roughness: 1 }));
    base.rotation.x = -Math.PI / 2;
    base.position.set(0, -3.15, 58);
    base.receiveShadow = true;
    base.castShadow = true;
    siteGroup.add(base);

    // 부지 바닥
    var pad = new T.Mesh(B(196, 0.16, 214), new T.MeshStandardMaterial({ color: 0xdfe4d4, roughness: 1 }));
    pad.position.set(0, -0.07, 58);
    pad.receiveShadow = true;
    siteGroup.add(pad);
  })();

  function roundedRectShape(w, d, r) {
    var s = new T.Shape();
    var x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r);
    s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d);
    s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  (function field() {
    var F = SITE.field;
    var outer = roundedRectShape(F.w, F.d, 16);
    var inner = roundedRectShape(F.w - 9, F.d - 9, 11);
    outer.holes.push(inner);
    var trackGeo = new T.ExtrudeGeometry(outer, { depth: 0.08, bevelEnabled: false, curveSegments: 12 });
    fieldMats.track = new T.MeshStandardMaterial({ color: 0xb4553c, roughness: 0.95 });
    var track = new T.Mesh(trackGeo, fieldMats.track);
    track.rotation.x = -Math.PI / 2;
    track.position.set(F.cx, 0.05, F.cz);
    track.receiveShadow = true;
    siteGroup.add(track);

    fieldMats.lawn = new T.MeshStandardMaterial({ color: 0x74a758, roughness: 1 });
    var lawn = new T.Mesh(new T.PlaneGeometry(F.w - 9, F.d - 9), fieldMats.lawn);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(F.cx, 0.10, F.cz);
    lawn.receiveShadow = true;
    siteGroup.add(lawn);

    // 축구장 라인
    var lineMat = fieldMats.lines = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
    function line(w, d, x, z) {
      var m = new T.Mesh(new T.PlaneGeometry(w, d), lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.13, z);
      siteGroup.add(m);
    }
    line(F.w - 30, 0.25, F.cx, F.cz - 12);
    line(F.w - 30, 0.25, F.cx, F.cz + 12);
    line(0.25, 24, F.cx - (F.w - 30) / 2, F.cz);
    line(0.25, 24, F.cx + (F.w - 30) / 2, F.cz);
    line(0.25, 24, F.cx, F.cz);
    var circle = new T.Mesh(new T.RingGeometry(3.3, 3.6, 40), lineMat);
    circle.rotation.x = -Math.PI / 2;
    circle.position.set(F.cx, 0.13, F.cz);
    siteGroup.add(circle);
    // 골대 표시
    line(0.25, 5, F.cx - (F.w - 30) / 2 - 2.2, F.cz);
    line(0.25, 5, F.cx + (F.w - 30) / 2 + 2.2, F.cz);
  })();

  (function roads() {
    var asphalt = new T.MeshStandardMaterial({ color: 0x8d9598, roughness: 0.98 });
    var lineMat = new T.MeshBasicMaterial({ color: 0xf4f1e4, transparent: true, opacity: 0.55 });

    function road(w, d, x, z, ns) {
      var m = new T.Mesh(new T.PlaneGeometry(w, d), asphalt);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.02, z);
      m.receiveShadow = true;
      siteGroup.add(m);
      var l = new T.Mesh(new T.PlaneGeometry(ns ? 0.22 : w, ns ? d : 0.22), lineMat);
      l.rotation.x = -Math.PI / 2;
      l.position.set(x, 0.035, z);
      siteGroup.add(l);
    }
    road(240, 12, 0, 146);            // 진각로 (남측 도로)
    road(180, 9, 3, -36);             // 북측 도로 (회전교차로 방면)
    road(8, 186, 78, 53, true);       // 동측 도로 (울타리 바깥, 남북)
    road(8, 62, 65, 30, true);        // 교내 도로 (울타리 안쪽, 정문↔후문)
    road(9, 10, 73.5, 56);            // 정문 진입 광장
    road(9, 7, 73.5, 2.5);            // 후문 진입 광장
    road(67, 3.3, 27.5, 0.4);         // 본관 뒤쪽 통행로(정문·후문 → 뒤편 주차 구역)

    // 주차장
    var P = SITE.parking;
    var pk = new T.Mesh(new T.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0), new T.MeshStandardMaterial({ color: 0xb3b8ba, roughness: 1 }));
    pk.rotation.x = -Math.PI / 2;
    pk.position.set((P.x0 + P.x1) / 2, 0.03, (P.z0 + P.z1) / 2);
    siteGroup.add(pk);
    for (var i = 0; i < 10; i++) {
      var l = new T.Mesh(new T.PlaneGeometry(0.16, 4.6), lineMat);
      l.rotation.x = -Math.PI / 2;
      l.position.set(P.x0 + 1.6 + i * 1.7, 0.045, P.z0 + 3.2);
      siteGroup.add(l);
    }
  })();

  /* ---- 구령대 ---- */
  (function podium() {
    var P = SITE.podium;
    var w = P.x1 - P.x0, d = P.z1 - P.z0;
    var base = mesh(B(w, 1.0, d), solid(0xd8d3c6), (P.x0 + P.x1) / 2, 0.5, (P.z0 + P.z1) / 2);
    siteGroup.add(base);
    var podiumPick = mesh(B(w, 2.0, d), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }), (P.x0 + P.x1) / 2, 1.0, (P.z0 + P.z1) / 2, false, false);
    podiumPick.material.visible = false;
    siteGroup.add(podiumPick);
    var top = mesh(B(w, 0.18, d), solid(0xb9644c), (P.x0 + P.x1) / 2, 1.09, (P.z0 + P.z1) / 2);
    siteGroup.add(top);
    // 계단
    for (var i = 0; i < 3; i++) {
      siteGroup.add(mesh(B(w - 2, 0.24, 1.0), solid(0xd8d3c6), 0, 0.12 + i * 0.26, P.z1 + 0.5 + (2 - i) * 0.9));
    }
    siteItems.push({ id: 'site-podium', name: '구령대', bname: '운동장', cat: 'common', desc: NOTES['구령대'],
      pick: podiumPick, pos: new T.Vector3(0, 2.2, (P.z0 + P.z1) / 2), site: true });
  })();

  /* ---- 우천로 (지붕 있는 연결 통로) ----
     정문(동측 교내 도로)과 운동장 사이에 놓였던 통로는 없앴다. 다른 구간은 그대로 둔다. */
  (function walkways() {
    // 본관 후면 주차장 진입로가 지나가는 자리는 통로를 끊어 둔다.
    var segs = [
      { x0: -49.5, x1: -46.5, z0: 36, z1: 60 },
      { x0: -24, x1: 34, z0: 83, z1: 86 },
      { x0: 38, x1: 41, z0: -4, z1: 0 },
      // 본관 뒤쪽 주차 구역을 넓히기 위해 교과교실동·과학실동 남측 우천로를 건물 벽에 붙였다.
      { x0: -44, x1: -6.6, z0: -5.9, z1: -2.9 },
      { x0: 6.6, x1: 34, z0: -5.9, z1: -2.9 }
    ];
    var pick = null;
    segs.forEach(function (s) {
      var w = s.x1 - s.x0, d = s.z1 - s.z0;
      var cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
      var floorM = mesh(B(w, 0.12, d), solid(0xd9d4c8), cx, 0.1, cz, false, true);
      floorM.castShadow = false;
      siteGroup.add(floorM);
      var roof = mesh(B(w + 0.6, 0.16, d + 0.6), new T.MeshStandardMaterial({ color: 0xa9d8cf, roughness: 0.7, transparent: true, opacity: 0.92 }), cx, 3.5, cz, true, false);
      siteGroup.add(roof);
      var n = Math.max(2, Math.round(Math.max(w, d) / 8));
      for (var j = 0; j <= n; j++) {
        var t = j / n;
        var px = w > d ? s.x0 + w * t : cx;
        var pz = w > d ? cz : s.z0 + d * t;
        if (!pick) pick = null;
        siteGroup.add(mesh(B(0.28, 3.4, 0.28), solid(0xcfcabd), px, 1.8, pz));
      }
      if (!siteItems.some(function (o) { return o.id === 'site-rain'; })) {
        siteItems.push({
          id: 'site-rain', name: '우천로', bname: '교내 연결 통로', cat: 'common', desc: NOTES['우천로'],
          pick: floorM, pos: new T.Vector3(-24, 4.6, 84.5), site: true
        });
      }
    });
  })();

  /* ---- 매점·변전실·창고·지킴이실 ---- */
  (function outbuildings() {
    ['shop', 'power', 'store', 'recycle', 'guard'].forEach(function (k) {
      var s = SITE[k];
      var w = s.x1 - s.x0, d = s.z1 - s.z0;
      var cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
      var body = mesh(B(w, s.h, d), solid(k === 'shop' ? 0xe2d8c6 : 0xdcd8ce), cx, s.h / 2, cz);
      siteGroup.add(body);
      siteGroup.add(mesh(B(w + 0.4, 0.3, d + 0.4), solid(0xbdb6a8), cx, s.h + 0.15, cz));
      var win = mesh(B(w * 0.6, 1.3, 0.14), solid(0x40607a, { roughness: 0.3, metalness: 0.3 }), cx, s.h * 0.55, s.z1 + 0.02);
      siteGroup.add(win);
      siteItems.push({
        id: 'site-' + k, name: s.name, bname: '야외', cat: 'common', desc: NOTES[s.name],
        pick: body, pos: new T.Vector3(cx, s.h + 2.2, cz), site: true
      });
    });
  })();

  /* ---- 동측 울타리 · 정문·후문 · 본관 뒤쪽 주차 구역 · 차량 동선 ---- */
  function signTexture(title, sub, bg) {
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 256;
    var g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 6;
    g.strokeRect(14, 14, 996, 228);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
    if (sub) {
      g.font = '700 104px "NanumGothic","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
      g.fillText(title, 512, 98);
      g.font = '600 56px "NanumGothic","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
      g.fillStyle = 'rgba(255,255,255,.90)';
      g.fillText(sub, 512, 192);
    } else {
      g.font = '800 150px "NanumGothic","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
      g.fillText(title, 512, 132);
    }
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  function pTexture() {
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    g.fillStyle = '#2563eb'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.strokeRect(8, 8, 112, 112);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 92px "NanumGothic","Malgun Gothic",sans-serif';
    g.fillText('P', 64, 70);
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    return t;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }

  /* 본관 뒤쪽 주차 — 바닥에 그리는 표지 */
  function rearParkTexture() {
    var c = document.createElement('canvas');
    c.width = 640; c.height = 496;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 640, 496);
    roundRect(g, 14, 14, 612, 468, 28);
    g.fillStyle = 'rgba(37,99,158,.93)';
    g.fill();
    g.lineWidth = 11; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke();
    roundRect(g, 44, 128, 210, 210, 20);
    g.fillStyle = '#ffffff'; g.fill();
    g.fillStyle = '#25639e';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 176px "NanumGothic","Malgun Gothic",sans-serif';
    g.fillText('P', 149, 240);
    g.fillStyle = '#ffffff';
    g.textAlign = 'left';
    g.font = '800 72px "NanumGothic","Malgun Gothic",sans-serif';
    g.fillText('본관 뒤쪽', 288, 196);
    g.fillText('주차', 288, 300);
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  /* 본관 뒤쪽 주차 — 진입로에 세우는 안내판 */
  function rearParkBoardTexture() {
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 208;
    var g = c.getContext('2d');
    g.fillStyle = '#25639e'; g.fillRect(0, 0, 1024, 208);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 188);
    g.fillStyle = '#ffffff'; g.fillRect(34, 44, 120, 120);
    g.fillStyle = '#25639e';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 96px "NanumGothic","Malgun Gothic",sans-serif';
    g.fillText('P', 94, 108);
    g.fillStyle = '#ffffff'; g.textAlign = 'left';
    g.font = '800 74px "NanumGothic","Malgun Gothic",sans-serif';
    g.fillText('본관 뒤쪽 주차', 186, 88);
    g.fillStyle = 'rgba(255,255,255,.88)';
    g.font = '600 38px "NanumGothic","Malgun Gothic",sans-serif';
    g.fillText('정문·후문 → 교내 도로 → 이곳', 186, 154);
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  /* 도서관(꿈별서재) — 본관 남쪽 외벽 간판 */
  function librarySignTexture() {
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 192;
    var g = c.getContext('2d');
    g.fillStyle = '#b5691c'; g.fillRect(0, 0, 1024, 192);
    g.strokeStyle = 'rgba(255,236,205,.85)'; g.lineWidth = 8; g.strokeRect(12, 12, 1000, 168);
    g.fillStyle = '#fff6e6';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 92px "NanumGothic","Malgun Gothic",sans-serif';
    g.fillText('도서관 · 꿈별서재', 512, 100);
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  (function fence() {
    var F = SITE.fence;
    var postMat = solid(0x9fa9b0);
    var railMat = solid(0xaab4ba);
    var baseMat = solid(0xd6d1c5);
    var segs = [
      [F.z0, SITE.backGate.z - SITE.backGate.open / 2],
      [SITE.backGate.z + SITE.backGate.open / 2, SITE.mainGate.z - SITE.mainGate.open / 2],
      [SITE.mainGate.z + SITE.mainGate.open / 2, F.z1]
    ];
    segs.forEach(function (s) {
      var d = s[1] - s[0], cz = (s[0] + s[1]) / 2;
      siteGroup.add(mesh(B(0.46, 0.34, d), baseMat, F.x, 0.17, cz, false, true));
      [0.9, 1.62].forEach(function (y) {
        siteGroup.add(mesh(B(0.1, 0.12, d), railMat, F.x, y, cz));
      });
      var n = Math.max(1, Math.round(d / 4.2));
      for (var i = 0; i <= n; i++) {
        siteGroup.add(mesh(B(0.16, 1.78, 0.16), postMat, F.x, 0.92, s[0] + d * i / n));
      }
    });
  })();

  function buildGate(cfg) {
    var g = new T.Group();
    g.position.set(cfg.x, 0, cfg.z);
    var w = cfg.open;
    var postMat = solid(0xd8d2c4);
    [-w / 2, w / 2].forEach(function (dz) {
      g.add(mesh(B(1.5, 0.3, 1.5), solid(0xcfc9bb), 0, 0.15, dz));
      g.add(mesh(B(1.0, 5.0, 1.0), postMat, 0, 2.65, dz));
      g.add(mesh(B(1.3, 0.24, 1.3), solid(0xbdb6a8), 0, 5.27, dz));
    });
    g.add(mesh(B(0.5, 1.4, w + 2.2), solid(cfg.beam), 0, 4.6, 0));
    var tex = signTexture(cfg.title, cfg.sub, cfg.bg);
    [-1, 1].forEach(function (s) {
      var sign = new T.Mesh(new T.PlaneGeometry(5.2, 1.3), new T.MeshBasicMaterial({ map: tex }));
      sign.rotation.y = s * Math.PI / 2;
      sign.position.set(0.27 * s, 4.6, 0);
      g.add(sign);
    });
    // 차단기 (올린 상태) + 차단기 함
    g.add(mesh(B(0.5, 1.0, 0.5), solid(0x99a5ac), 0, 0.5, -w / 2 + 0.55));
    var arm = new T.Group();
    arm.position.set(0, 0.95, -w / 2 + 0.55);
    arm.rotation.x = -0.85;
    arm.add(mesh(B(0.13, 0.13, w * 0.45), solid(0xe9edf0), 0, 0, w * 0.225));
    g.add(arm);
    siteGroup.add(g);
    var pick = mesh(B(6, 5.4, w + 2.6), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }), cfg.x, 2.7, cfg.z, false, false);
    pick.material.visible = false;
    siteGroup.add(pick);
    return pick;
  }

  (function gates() {
    var mainPick = buildGate(SITE.mainGate);
    var backPick = buildGate(SITE.backGate);
    siteItems.push({
      id: 'site-maingate', name: '정문', label: '정문', gate: true,
      bname: '동측 울타리 · 남쪽 차량 진입구', cat: 'common',
      desc: '외부 도로에서 바로 들어서는 차량 진입 정문입니다. 진입 직후 오른쪽(북쪽)으로 돌아 울타리 안쪽 교내 도로를 따라 올라가면 본관 뒤쪽 주차 구역에 닿습니다.',
      steps: ['외부 도로에서 정문으로 진입', '진입 직후 바로 우회전(북쪽)', '울타리 안쪽 교내 도로를 따라 북진', '본관 뒤쪽 주차 구역에 주차', '본관 중앙입구로 들어가 1층 꿈별서재로 이동'],
      focus: { x: SITE.mainGate.x, z: SITE.mainGate.z },
      pick: mainPick, pos: new T.Vector3(SITE.mainGate.x, 6.9, SITE.mainGate.z), site: true
    });
    siteItems.push({
      id: 'site-backgate', name: '후문', label: '후문', gate: true,
      bname: '동측 울타리 · 북측 출입구', cat: 'common',
      desc: '동측 울타리 북쪽의 개방 구간으로, 방문 안내도에서는 후문(북측 출입구)으로 부릅니다. 진입하면 교내 도로를 따라 본관 뒤쪽 주차 구역으로 곧바로 이어집니다.',
      steps: ['북측 도로·회전교차로에서 동측 도로로 진입', '후문(북측 출입구) 통과', '교내 도로를 따라 서쪽으로', '본관 뒤쪽 주차 구역에 바로 연결'],
      focus: { x: SITE.backGate.x, z: SITE.backGate.z },
      pick: backPick, pos: new T.Vector3(SITE.backGate.x, 6.9, SITE.backGate.z), site: true
    });
  })();

  (function rearParking() {
    var padMat = new T.MeshStandardMaterial({ color: 0xaeb8bf, roughness: 1 });
    var lineMat = new T.MeshBasicMaterial({ color: 0xf7f5ec, transparent: true, opacity: 0.85 });
    var blueMat = new T.MeshBasicMaterial({ color: 0x3b82d6, transparent: true, opacity: 0.8 });
    var pTex = pTexture();

    // 본관 뒤쪽 주차 구역은 세 구역으로 이어진다. 서측 띠 · 중앙 · 동측 띠가
    // 본관 북측 뒤편을 서쪽 끝에서 동쪽 끝까지 한 줄로 채운다.
    var PARCELS = [SITE.rearParkWest, SITE.rearPark, SITE.rearParkEast];

    // 주차 구역 하나: 바닥 + 칸 구획선 + 앞쪽 파란 마감선
    function lot(o) {
      var w = o.x1 - o.x0, d = o.z1 - o.z0, cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2;
      var pad = new T.Mesh(new T.PlaneGeometry(w, d), padMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(cx, 0.03, cz);
      pad.receiveShadow = true;
      siteGroup.add(pad);
      // 칸막이선: 차가 건물 쪽으로 들어가는 칸을 일정 너비로 나눈다.
      var n = Math.max(2, Math.round(w / 2.7)), step = w / n;
      for (var i = 0; i <= n; i++) {
        var l = new T.Mesh(new T.PlaneGeometry(0.13, d - 0.45), lineMat);
        l.rotation.x = -Math.PI / 2;
        l.position.set(o.x0 + step * i, 0.05, cz);
        siteGroup.add(l);
      }
      // 구역 앞쪽 파란 마감선: 어디까지가 주차 구역인지 한눈에 보이게
      var edge = new T.Mesh(new T.PlaneGeometry(w, 0.18), blueMat);
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(cx, 0.055, o.z0 + 0.16);
      siteGroup.add(edge);
      return { cx: cx, cz: cz, w: w, d: d, n: n, step: step };
    }

    function pMark(x, z, size) {
      var m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: pTex, transparent: true }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.065, z);
      m.renderOrder = 1;
      siteGroup.add(m);
    }

    // 안내판 하나(기둥 + 판): 본관 뒤쪽 어느 구역에서나 같은 표지로 읽히게
    function board(x, z, wBoard, hBoard, yBoard) {
      var tex = rearParkBoardTexture();
      siteGroup.add(mesh(B(0.14, yBoard, 0.14), solid(0x8d99a2), x - wBoard * 0.36, yBoard / 2, z));
      siteGroup.add(mesh(B(0.14, yBoard, 0.14), solid(0x8d99a2), x + wBoard * 0.36, yBoard / 2, z));
      var b = new T.Mesh(new T.PlaneGeometry(wBoard, hBoard), new T.MeshBasicMaterial({ map: tex }));
      b.position.set(x, yBoard + hBoard / 2 - 0.1, z + 0.08);
      siteGroup.add(b);
    }

    var lots = PARCELS.map(lot);

    // 바닥 P 표시: 구역마다 두 개씩 두어 "뒤쪽 전 구간이 주차 구역"임을 반복해서 보여 준다.
    var west = lots[0], mid = lots[1], east = lots[2];
    pMark(west.cx - west.w * 0.32, west.cz, 2.6);
    pMark(west.cx + west.w * 0.32, west.cz, 2.6);
    pMark(east.cx - east.w * 0.34, east.cz + 0.4, 2.8);
    pMark(east.cx + east.w * 0.34, east.cz + 0.4, 2.8);

    // ---- 본관 뒤쪽 주차 표지 (중앙 구역) ----
    // 1) 바닥 표지: 위에서 보거나 전경 시점에서도 바로 읽히도록 주차장 바닥에 큰 글씨로 그린다.
    var ground = new T.Mesh(new T.PlaneGeometry(mid.w - 2.6, mid.d - 3.4),
      new T.MeshBasicMaterial({ map: rearParkTexture(), transparent: true }));
    ground.rotation.set(-Math.PI / 2, 0, 0);
    ground.position.set(mid.cx, 0.07, mid.cz + 0.2);
    ground.renderOrder = 1;
    siteGroup.add(ground);
    // 2) 높은 P 안내판: 1층 부속동 지붕보다 높이 올려 동쪽·후관 어느 쪽에서도 보이게
    siteGroup.add(mesh(B(0.2, 5.6, 0.2), solid(0x8d99a2), mid.cx + 5.3, 2.8, mid.z0 + 8.8));
    var sign = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), new T.MeshBasicMaterial({ map: pTex }));
    sign.position.set(mid.cx + 5.3, 5.5, mid.z0 + 8.8);
    sign.rotation.y = 0.95;
    siteGroup.add(sign);
    // 3) 진입 방향 안내판: 중앙 구역 북측 입구
    board(0, mid.z0 + 0.7, 7.4, 1.5, 2.5);
    // 4) 서측·동측 구역 안내판: 본관 뒤쪽 어디서 봐도 같은 표지
    board(west.cx - west.w * 0.34, west.z1 - 0.35, 5.2, 1.1, 2.1);
    board(east.cx + east.w * 0.30, east.z0 + 0.5, 5.2, 1.1, 2.1);

    // 클릭 영역: 본관 뒤쪽 전 구간을 한 덩어리로 잡아 어디를 눌러도 같은 안내가 열린다.
    var bx0 = -31.4, bx1 = 34.6, bz0 = -10.4, bz1 = 6.8;
    var pick = mesh(B(bx1 - bx0, 3.4, bz1 - bz0), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }),
      (bx0 + bx1) / 2, 1.4, (bz0 + bz1) / 2, false, false);
    pick.material.visible = false;
    siteGroup.add(pick);
    siteItems.push({
      id: 'site-rearpark', name: '본관 뒤쪽 주차장', label: '본관 뒤쪽 주차',
      bname: '본관 북측 뒤편 전 구간', cat: 'common', prio: true,
      desc: NOTES['본관 후면 주차장'],
      steps: ['정문·후문 어느 쪽으로 들어와도 뒤편 도로로 연결', '본관 뒤쪽 전 구간에 주차', '남쪽 본관 중앙입구로 입장'],
      focus: { x: 1.5, z: 0.4 },
      view: { ty: 0.3, tz: 0.6, w: 82, d: 24, h: 10, theta: 0.10, phi: 0.30, rp: 120 },
      pick: pick, pos: new T.Vector3(-1, 6.6, 2.2), site: true
    });
  })();

  (function gateRoutes() {
    var coral = new T.MeshBasicMaterial({ color: 0xe8836f, transparent: true, opacity: 0.62, depthWrite: false });
    var blue = new T.MeshBasicMaterial({ color: 0x5b8fd6, transparent: true, opacity: 0.62, depthWrite: false });
    function seg(mat, x0, z0, x1, z1, wid) {
      var dx = x1 - x0, dz = z1 - z0;
      var len = Math.sqrt(dx * dx + dz * dz);
      if (len < 0.2) return;
      var grp = new T.Group();
      grp.position.set((x0 + x1) / 2, 0.055, (z0 + z1) / 2);
      grp.rotation.y = Math.atan2(dx, dz);
      var m = new T.Mesh(new T.PlaneGeometry(wid, len), mat);
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 2;
      grp.add(m);
      siteGroup.add(grp);
    }
    // 정문 → 우회전 → 교내 도로 북진 → 본관 뒤쪽 통행로 → 주차 구역
    seg(coral, SITE.mainGate.x - 0.5, SITE.mainGate.z, 65, SITE.mainGate.z, 1.5);
    seg(coral, 65, SITE.mainGate.z, 65, 0.4, 1.5);
    seg(coral, 65, 0.4, 6, 0.4, 1.5);
    seg(coral, 6, 0.4, 0, -4.6, 1.5);
    // 후문 → 본관 뒤쪽 통행로 → 주차 구역
    seg(blue, SITE.backGate.x - 0.5, SITE.backGate.z, 9, SITE.backGate.z, 1.5);
    seg(blue, 9, SITE.backGate.z, 9, 0.4, 1.5);
    seg(blue, 9, 0.4, 3.2, -4.6, 1.5);
  })();

  /* ---- 나무 ---- */
  (function trees() {
    var trunkMat = solid(0x9a7b5e);
    var leafA = solid(0x6f9c5c);
    var leafB = solid(0x7fae67);
    var cherry = solid(0xf2c4d2);
    var spots = [];
    var i;
    // 본관 앞 등나무·향나무 줄
    for (i = 0; i < 15; i++) spots.push([-30 + i * 4.3, 20.4, 1.0]);
    // 과학실동·교과교실동 뒤
    for (i = 0; i < 8; i++) spots.push([-40 + i * 6, -24, 1.0]);
    // 운동장 가장자리
    for (i = 0; i < 7; i++) {
      var tz = 30 + i * 9;
      if (tz > 36 && tz <= 58) continue;   // 시청각실 자리 비우기
      spots.push([-40, tz, 0.9]);
    }
    for (i = 0; i < 5; i++) spots.push([-58 + i * 6, 52, 1.0]);
    // 급식실·기숙사 앞 벚꽃
    for (i = 0; i < 6; i++) spots.push([36 + i * 5, 86, 1.15, 'c']);
    for (i = 0; i < 5; i++) spots.push([-20 + i * 9, 92, 1.0, 'c']);
    // 기타
    for (i = 0; i < 6; i++) spots.push([60, 96 + i * 4, 1.0]);
    spots.forEach(function (s) {
      var h = 3.4 * s[2];
      treeGroup.add(mesh(new T.CylinderGeometry(0.22, 0.3, h * 0.45, 6), trunkMat, s[0], h * 0.22, s[1]));
      var lm = s[3] === 'c' ? cherry : (Math.random() > 0.5 ? leafA : leafB);
      var crown = new T.Mesh(new T.SphereGeometry(h * 0.46, 8, 6), lm);
      crown.position.set(s[0], h * 0.72, s[1]);
      crown.castShadow = true;
      treeGroup.add(crown);
    });
    // 화단
    var hedgeMat = solid(0x7ba763);
    for (i = 0; i < 5; i++) {
      treeGroup.add(mesh(B(10, 0.9, 1.6), hedgeMat, -28 + i * 13.5, 0.45, 20.2));
    }
  })();

  /* =========================================================
     7. 건물 외형(셸)
     ========================================================= */
  var shellGroup = new T.Group(); scene.add(shellGroup);
  var floorSlabGroup = new T.Group(); scene.add(floorSlabGroup);
  var shells = [];        // {b, group}
  var slabByFloor = {};   // floor -> group
  for (var sf = 1; sf <= 4; sf++) slabByFloor[sf] = new T.Group();

  function windowTexture() {
    var c = document.createElement('canvas');
    c.width = 64; c.height = 32;
    var g = c.getContext('2d');
    g.fillStyle = '#93b4c8'; g.fillRect(0, 0, 64, 32);
    var grd = g.createLinearGradient(0, 0, 0, 32);
    grd.addColorStop(0, 'rgba(255,255,255,.45)');
    grd.addColorStop(0.5, 'rgba(255,255,255,.10)');
    grd.addColorStop(1, 'rgba(20,45,65,.16)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 32);
    g.fillStyle = '#e6ecee'; g.fillRect(56, 0, 8, 32);
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(0, 14, 56, 3);
    var t = new T.CanvasTexture(c);
    t.wrapS = T.RepeatWrapping;
    t.wrapT = T.ClampToEdgeWrapping;
    return t;
  }
  var winTexBase = windowTexture();

  function windowStrip(w, h, rep) {
    var tex = winTexBase.clone();
    tex.needsUpdate = true;
    tex.wrapS = T.RepeatWrapping;
    tex.repeat.set(Math.max(1, Math.round(rep / 3)), 1);
    var m = new T.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.3, metalness: 0.25, envMapIntensity: 0.6 });
    return new T.Mesh(new T.PlaneGeometry(w, h), m);
  }

  function buildShell(key) {
    var b = BLDS[key];
    var g = new T.Group();
    var pickables = [];
    b.volumes.forEach(function (v) {
      var w = v.x1 - v.x0, d = v.z1 - v.z0;
      var cx = (v.x0 + v.x1) / 2, cz = (v.z0 + v.z1) / 2;
      var floors = v.floors || b.floors;
      for (var f = 1; f <= floors; f++) {
        var y0 = (f - 1) * FLOOR_H;
        var isTop = f === floors;
        var color = (isTop && v.top) ? v.top : (v.body || b.style.body);
        var body = mesh(B(w, FLOOR_H, d), solid(color), cx, y0 + FLOOR_H / 2, cz);
        g.add(body);
        pickables.push(body);
        // 1층 하부 붉은 벽돌
        if (v.base && f === 1) {
          g.add(mesh(B(w + 0.16, 0.9, d + 0.16), solid(v.base), cx, 0.45, cz));
        }
        // 층 경계 청록 띠
        if (f < floors) {
          g.add(mesh(B(w + 0.26, 0.42, d + 0.26), solid(b.style.band), cx, y0 + FLOOR_H - 0.21, cz));
        }
        // 창 띠 (남/북)
        var wy = y0 + FLOOR_H * 0.58;
        var sw = windowStrip(w - 1.6, 1.45, w - 1.6);
        sw.position.set(cx, wy, v.z1 + 0.06);
        g.add(sw);
        var nw = windowStrip(w - 1.6, 1.45, w - 1.6);
        nw.position.set(cx, wy, v.z0 - 0.06);
        nw.rotation.y = Math.PI;
        g.add(nw);
        // 창 띠 (동/서)
        if (d > 6) {
          var ew = windowStrip(d - 1.6, 1.45, d - 1.6);
          ew.position.set(v.x1 + 0.06, wy, cz);
          ew.rotation.y = Math.PI / 2;
          g.add(ew);
          var ww = windowStrip(d - 1.6, 1.45, d - 1.6);
          ww.position.set(v.x0 - 0.06, wy, cz);
          ww.rotation.y = -Math.PI / 2;
          g.add(ww);
        }
      }
      // 옥상
      var roofY = floors * FLOOR_H;
      var isDorm = key === 'dorm';
      var isHall = key === 'hall';
      if (isDorm) {
        g.add(hipRoof(w, d, 4.4, 0.55, solid(0x8d4b40), cx, roofY, cz));
        g.add(mesh(B(w + 0.5, 0.35, d + 0.5), solid(0xc9b7a4), cx, roofY + 0.1, cz));
      } else if (isHall) {
        g.add(mesh(B(w + 0.4, 0.34, d + 0.4), solid(0xd7d0c2), cx, roofY + 0.17, cz));
        // 구리빛 곡면 지붕
        var rw = w + 1.8, rd = d - 2.5, rise = 7.4;
        var sh = new T.Shape();
        sh.moveTo(-rw / 2, 0);
        sh.quadraticCurveTo(0, rise * 1.75, rw / 2, 0);
        sh.lineTo(rw / 2, -0.5);
        sh.quadraticCurveTo(0, rise * 1.75 - 0.5, -rw / 2, -0.5);
        sh.closePath();
        var roofGeo = new T.ExtrudeGeometry(sh, { depth: rd, bevelEnabled: false, curveSegments: 18 });
        var roof = new T.Mesh(roofGeo, solid(0xb8622c, { roughness: 0.5, metalness: 0.3 }));
        roof.position.set(cx, roofY + 0.35, cz - rd / 2);
        roof.castShadow = true;
        roof.receiveShadow = true;
        g.add(roof);
      } else {
        g.add(mesh(B(w + 0.7, 0.32, d + 0.7), solid(b.style.roof), cx, roofY + 0.16, cz));
        // 파라펫
        var pm = solid(b.style.parapet);
        var t = 0.3;
        g.add(mesh(B(w + 0.7, 0.62, t), pm, cx, roofY + 0.6, v.z1 + 0.2));
        g.add(mesh(B(w + 0.7, 0.62, t), pm, cx, roofY + 0.6, v.z0 - 0.2));
        g.add(mesh(B(t, 0.62, d + 0.7), pm, v.x1 + 0.2, roofY + 0.6, cz));
        g.add(mesh(B(t, 0.62, d + 0.7), pm, v.x0 - 0.2, roofY + 0.6, cz));
      }
    });

    // 본관 중앙 청색 현관 포털
    if (key === 'main') { addPortal(g); addLibraryMark(g); }

    g.userData.building = key;
    pickables.forEach(function (p) { p.userData.pick = { type: 'building', key: key }; });
    g.userData.pickList = pickables;
    shellGroup.add(g);
    shells.push({ b: key, group: g });
    return g;
  }

  function hipRoof(w, d, h, ridgeRatio, mat, cx, y, cz) {
    var rw = w * ridgeRatio;
    var hw = w / 2, hd = d / 2;
    var A = [-hw, 0, -hd], Bv = [hw, 0, -hd], Cv = [hw, 0, hd], Dv = [-hw, 0, hd];
    var R1 = [-rw / 2, h, 0], R2 = [rw / 2, h, 0];
    var v = [];
    function tri(p, q, r) { v.push(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2]); }
    // 남
    tri(Dv, Cv, R2); tri(Dv, R2, R1);
    // 북
    tri(Bv, A, R1); tri(Bv, R1, R2);
    // 동
    tri(Cv, Bv, R2);
    // 서
    tri(A, Dv, R1);
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    geo.computeVertexNormals();
    var m = new T.Mesh(geo, mat);
    m.material.side = T.DoubleSide;
    m.position.set(cx, y, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  var portalX = 0;
  /* 본관 1층 서쪽 도서관(꿈별서재)을 외벽에서도 바로 알아보게 표시한다. */
  function addLibraryMark(g) {
    var lib = rooms.find(function (r) { return r.b === 'main' && r.f === 1 && r.name === '도서관'; });
    if (!lib) return;
    var cx = (lib.x0 + lib.x1) / 2;
    var w = lib.x1 - lib.x0;
    var amber = 0xd9861f;
    // 1층 남쪽 외벽 창가 띠 (도서관 구간만) — 전체 보기에서 색으로 구분된다.
    g.add(mesh(B(w - 1.0, 0.62, 0.26), solid(amber, { roughness: 0.5 }), cx, 3.24, 18.2));
    g.add(mesh(B(w - 1.0, 0.16, 0.3), solid(0xf6e3c4, { roughness: 0.6 }), cx, 2.9, 18.21));
    // 외벽 간판 — 나무 줄기 위로 보이도록 조금 높게 단다.
    var sign = new T.Mesh(new T.PlaneGeometry(Math.min(w - 2.4, 10.2), 1.9),
      new T.MeshBasicMaterial({ map: librarySignTexture() }));
    sign.position.set(cx, 5.35, 18.42);
    sign.castShadow = false;
    g.add(sign);
    // 간판 받침 (양쪽 기둥)
    [-1, 1].forEach(function (s) {
      var bx = cx + s * Math.min(w - 2.4, 10.2) / 2;
      g.add(mesh(B(0.18, 0.9, 0.18), solid(0x9a6a33), bx, 4.6, 18.38));
    });
    // 1층 입구 쪽 작은 책 표식
    g.add(mesh(B(1.0, 1.5, 0.18), solid(0xf3c169, { roughness: 0.7 }), cx - Math.min(w - 2.4, 10.2) / 2 - 1.4, 1.5, 18.2));
  }

  function addPortal(g) {
    var ent = rooms.find(function (r) { return r.b === 'main' && r.f === 1 && r.name === '현관'; });
    portalX = ent ? (ent.x0 + ent.x1) / 2 : 0;
    var px = portalX;
    var blue = solid(0x2f7f9c, { roughness: 0.6 });
    var H = FLOOR_H * 4 + 1.3;
    g.add(mesh(B(0.9, H, 1.5), blue, px - 2.9, H / 2, 18.4));
    g.add(mesh(B(0.9, H, 1.5), blue, px + 2.9, H / 2, 18.4));
    g.add(mesh(B(6.7, 1.1, 1.5), blue, px, H - 0.55, 18.4));
    g.add(mesh(B(6.0, 0.5, 1.7), blue, px, H + 0.25, 18.4));
    // 유리 출입문
    g.add(mesh(B(4.8, 3.2, 0.2), solid(0x1f3546, { roughness: 0.2, metalness: 0.4 }), px, 1.7, 18.05));
    // 캐노피
    g.add(mesh(B(8.2, 0.26, 2.6), solid(0xd7d2c6), px, 4.0, 19.4));
    // 계단
    for (var i = 0; i < 3; i++) {
      g.add(mesh(B(7.4, 0.22, 0.8), solid(0xd9d4c8), px, 0.11 + i * 0.16, 20.4 - i * 0.8));
    }
  }

  function floorSlabs() {
    for (var f = 1; f <= 4; f++) {
      var grp = slabByFloor[f];
      Object.keys(BLDS).forEach(function (k) {
        BLDS[k].volumes.forEach(function (v) {
          var floors = v.floors || BLDS[k].floors;
          if (floors < f) return;
          var w = v.x1 - v.x0, d = v.z1 - v.z0;
          var y = (f - 1) * FLOOR_H;
          var s = new T.Mesh(B(w + 0.3, 0.2, d + 0.3), new T.MeshStandardMaterial({ color: 0xdfe3e4, roughness: 1 }));
          s.position.set((v.x0 + v.x1) / 2, y - 0.06, (v.z0 + v.z1) / 2);
          s.receiveShadow = true;
          grp.add(s);
          // 옅은 외벽 윤곽
          var edge = new T.LineSegments(
            new T.EdgesGeometry(B(w + 0.3, FLOOR_H * 0.9, d + 0.3)),
            new T.LineBasicMaterial({ color: 0xa9b6bf, transparent: true, opacity: 0.35 })
          );
          edge.position.set((v.x0 + v.x1) / 2, y + FLOOR_H * 0.45, (v.z0 + v.z1) / 2);
          grp.add(edge);
        });
      });
      scene.add(grp);
      grp.visible = false;
    }
  }

  Object.keys(BLDS).forEach(buildShell);
  floorSlabs();


  /* =========================================================
     8. 실내 공간
     ========================================================= */
  var roomGroup = {};       // floor -> group
  for (var rf = 1; rf <= 4; rf++) {
    roomGroup[rf] = new T.Group();
    roomGroup[rf].visible = false;
    scene.add(roomGroup[rf]);
  }

  var plateGeoCache = {};
  var furnMat = {
    wood: solid(0xe0cfae, { roughness: 0.9 }),
    metal: solid(0xcfd6da, { roughness: 0.55, metalness: 0.4 }),
    soft: solid(0xdfe8ee, { roughness: 1 }),
    dark: solid(0x4d616e, { roughness: 0.8 }),
    green: solid(0x84a874, { roughness: 1 }),
    white: solid(0xf1f3f4, { roughness: 0.9 })
  };

  function furniture(kind, w, d, cx, cz, x0, x1, z0, z1, y0) {
    var out = [];
    function add(fw, fh, fd, fx, fy, fz, m) {
      out.push({ w: fw, h: fh, d: fd, x: fx, y: fy, z: fz, m: m });
    }
    var iw = Math.max(1.2, w - 1.0), id = Math.max(1.2, d - 1.0);
    switch (kind) {
      case 'desks': {
        var cols = Math.max(2, Math.min(4, Math.floor(iw / 1.7)));
        var rowsN = Math.max(2, Math.min(4, Math.floor(id / 1.7)));
        for (var r = 0; r < rowsN; r++) {
          for (var c = 0; c < cols; c++) {
            var dx = cx - iw / 2 + (c + 0.5) * (iw / cols);
            var dz = cz - id / 2 + (r + 0.5) * (id / rowsN) + 0.4;
            add(0.62, 0.28, 0.44, dx, y0 + 0.42, dz, 'wood');
            add(0.4, 0.42, 0.06, dx, y0 + 0.22, dz - 0.3, 'metal');
          }
        }
        add(Math.min(3.4, iw * 0.7), 0.12, 0.72, cx, y0 + 0.62, z0 + 0.8, 'wood');
        add(Math.min(3.6, iw * 0.8), 0.86, 0.1, cx, y0 + 1.35, z0 + 0.16, 'dark');
        break;
      }
      case 'lab': {
        for (var lr = 0; lr < 3; lr++) {
          add(iw * 0.72, 0.16, 0.9, cx, y0 + 0.82, cz - id / 2 + 0.8 + lr * (id - 1.2) / 2.6, 'white');
        }
        add(1.2, 0.85, 0.8, x1 - 1.0, y0 + 0.42, z0 + 0.9, 'metal');
        break;
      }
      case 'library': {
        for (var sr = 0; sr < 3; sr++) {
          add(iw * 0.82, 0.95, 0.42, cx, y0 + 0.48, cz - id / 2 + 0.9 + sr * (id - 1.5) / 2, 'wood');
        }
        add(1.1, 0.12, 1.1, cx - iw * 0.2, y0 + 0.62, cz + id * 0.28, 'wood');
        add(1.1, 0.12, 1.1, cx + iw * 0.2, y0 + 0.62, cz + id * 0.28, 'wood');
        break;
      }
      case 'office': {
        for (var orow = 0; orow < 2; orow++) {
          for (var oc = 0; oc < 3; oc++) {
            if (iw < 2.4) break;
            add(0.9, 0.34, 0.62, cx - iw / 3 + oc * (iw / 3), y0 + 0.44, cz - id / 4 + orow * (id / 2), 'white');
          }
        }
        if (iw < 2.4) add(Math.min(1.4, iw * 0.7), 0.34, 0.62, cx, y0 + 0.44, cz, 'white');
        break;
      }
      case 'beds': {
        var nb = Math.max(2, Math.min(5, Math.floor(d / 3.4)));
        for (var bi = 0; bi < nb; bi++) {
          add(0.92, 0.42, 1.9, cx - (nb > 2 ? w * 0.22 : 0), y0 + 0.3, cz - d / 2 + 1.8 + bi * (d - 3) / Math.max(1, nb - 1), 'soft');
          add(0.92, 0.42, 1.9, cx + (nb > 2 ? w * 0.22 : 0), y0 + 0.3, cz - d / 2 + 1.8 + bi * (d - 3) / Math.max(1, nb - 1), 'soft');
        }
        break;
      }
      case 'tables': {
        var tn = Math.max(1, Math.min(4, Math.floor(d / 4)));
        for (var ti = 0; ti < tn; ti++) {
          add(iw * 0.7, 0.12, 0.9, cx, y0 + 0.72, cz - id / 2 + 1.4 + ti * (id - 1.4) / Math.max(1, tn), 'wood');
        }
        break;
      }
      case 'stairs': {
        var steps = 7;
        for (var st = 0; st < steps; st++) {
          add(Math.min(w - 0.6, 2.2), 0.16, 0.42, cx, y0 + 0.2 + st * 0.22, z0 + 0.6 + st * 0.55, 'metal');
        }
        break;
      }
      case 'lift': {
        add(Math.min(w - 0.4, 1.4), 2.3, Math.min(d - 0.4, 1.4), cx, y0 + 1.15, cz, 'metal');
        break;
      }
      case 'racks': {
        for (var rk = 0; rk < 3; rk++) {
          add(0.6, 1.7, Math.min(d - 0.8, 2.2), cx - 1.2 + rk * 1.2, y0 + 0.85, cz, 'dark');
        }
        break;
      }
      case 'cubicles': {
        var cn = Math.max(2, Math.min(4, Math.floor(w / 1.2)));
        for (var ci = 0; ci < cn; ci++) {
          add(0.92, 1.25, 0.07, cx - ((cn - 1) * 1.0) / 2 + ci * 1.0, y0 + 0.62, z0 + 0.9, 'white');
        }
        add(Math.min(iw, 1.4), 0.16, 0.42, cx, y0 + 0.42, z1 - 0.9, 'white');
        break;
      }
      case 'boxes': {
        for (var bx = 0; bx < 4; bx++) {
          add(0.7, 0.55, 0.55, cx - 0.9 + (bx % 2) * 0.9, y0 + 0.28, cz - 0.8 + Math.floor(bx / 2) * 0.9, 'wood');
          add(0.7, 0.4, 0.55, cx - 0.9 + (bx % 2) * 0.9, y0 + 0.76, cz - 0.8 + Math.floor(bx / 2) * 0.9, 'white');
        }
        break;
      }
      case 'stage': {
        add(w - 0.6, 0.6, d - 0.6, cx, y0 + 0.3, cz, 'wood');
        add(w - 1.2, 3.4, 0.3, cx, y0 + 2.2, z0 + 0.4, 'dark');
        break;
      }
      case 'music': {
        for (var mi = 0; mi < 3; mi++) {
          add(iw * 0.6, 0.1, 0.4, cx, y0 + 0.45, cz - id / 3 + mi * (id / 3), 'wood');
        }
        add(0.5, 1.0, 0.06, x0 + 0.9, y0 + 1.0, cz, 'dark');
        break;
      }
      case 'art': {
        add(iw * 0.55, 0.12, 1.0, cx, y0 + 0.72, cz, 'wood');
        add(iw * 0.55, 0.12, 1.0, cx, y0 + 0.72, cz + 1.6, 'wood');
        break;
      }
      case 'locker': {
        add(iw * 0.8, 1.6, 0.45, cx, y0 + 0.8, z0 + 0.6, 'metal');
        break;
      }
      case 'gym': {
        add(iw * 0.5, 0.12, id * 0.5, cx, y0 + 0.1, cz, 'wood');
        var hoop = new T.Mesh(new T.TorusGeometry(0.28, 0.05, 6, 12), solid(0xc0553f));
        break;
      }
      default: break;
    }
    return out;
  }

  var roomEls = {};   // room.id -> {group, plate, walls[], pick, label}
  var pickablesByFloor = { 1: [], 2: [], 3: [], 4: [] };

  function buildRooms() {
    rooms.forEach(function (r) {
      var g = new T.Group();
      var w = r.x1 - r.x0, d = r.z1 - r.z0;
      var cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
      var y0 = (r.f - 1) * FLOOR_H;
      var cat = r.cat;

      var plate = new T.Mesh(B(w - 0.16, 0.26, d - 0.16), roomPlateMat(r));
      plate.position.set(cx, y0 + 0.14, cz);
      plate.receiveShadow = true;
      g.add(plate);

      // 벽
      var walls = [];
      var t = 0.13, wh = 1.12;
      var wallDefs = [
        [w, wh, t, cx, y0 + wh / 2, r.z0 + t / 2],
        [w, wh, t, cx, y0 + wh / 2, r.z1 - t / 2],
        [t, wh, d, r.x0 + t / 2, y0 + wh / 2, cz],
        [t, wh, d, r.x1 - t / 2, y0 + wh / 2, cz]
      ];
      wallDefs.forEach(function (wd) {
        var m = new T.Mesh(B(wd[0], wd[1], wd[2]), wallMat);
        m.position.set(wd[3], wd[4], wd[5]);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
        walls.push(m);
      });

      // 가구
      var furns = furniture(r.furn, w, d, cx, cz, r.x0, r.x1, r.z0, r.z1, y0);
      furns.forEach(function (f) {
        var m = new T.Mesh(B(f.w, f.h, f.d), furnMat[f.m] || furnMat.white);
        m.position.set(f.x, f.y, f.z);
        m.castShadow = false;
        m.receiveShadow = true;
        g.add(m);
      });

      // 클릭용 (보이지 않는 박스)
      var pick = new T.Mesh(B(w - 0.1, 1.6, d - 0.1), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
      pick.position.set(cx, y0 + 0.8, cz);
      pick.castShadow = false;
      pick.receiveShadow = false;
      pick.material.visible = false;
      pick.userData.pick = { type: 'room', room: r };
      g.add(pick);

      g.userData.room = r;
      roomGroup[r.f].add(g);
      pickablesByFloor[r.f].push(pick);
      roomEls[r.id] = { group: g, plate: plate, walls: walls, pick: pick, room: r };
    });
  }
  buildRooms();

  /* =========================================================
     9. 라벨
     ========================================================= */
  var labels = [];
  function mkLabel(html, cls, pos, onClick, opts) {
    var el = document.createElement('div');
    el.className = 'lbl ' + cls;
    el.innerHTML = html;
    el.style.display = 'none';
    labelLayer.appendChild(el);
    var L = { el: el, pos: pos.clone ? pos.clone() : new T.Vector3(pos.x, pos.y, pos.z), active: false, cls: cls, minR: (opts && opts.minR) || 1e9, w: 0, h: 0 };
    if (onClick) {
      el.style.pointerEvents = 'auto';
      el.addEventListener('click', function (e) { e.stopPropagation(); onClick(); });
    }
    labels.push(L);
    return L;
  }

  var bldgLabels = {};
  Object.keys(BLDS).forEach(function (k) {
    var b = BLDS[k];
    var v = b.volumes[0];
    var pos = new T.Vector3((v.x0 + v.x1) / 2, (v.floors || b.floors) * FLOOR_H + 2.2, (v.z0 + v.z1) / 2);
    bldgLabels[k] = mkLabel('<span class="dot"></span><span>' + b.name + '</span><span class="fl">' + b.floors + 'F</span>', 'bldg', pos, function () {
      focusBuilding(k);
    });
    bldgLabels[k].building = k;
  });

  var siteLabels = {};
  var MINOR = { 'site-store': 150, 'site-recycle': 150, 'site-power': 150, 'site-shop': 170, 'site-guard': 170, 'site-rain': 1e9, 'site-rearpark': 1e9 };
  siteItems.forEach(function (k) {
    if (k.pick) k.pick.userData.pick = { type: 'site', site: k };
    var L = mkLabel(k.label || k.name, 'site' + (k.prio ? ' prio' : ''), k.pos, function () { selectSite(k); }, { minR: MINOR[k.id] || (k.gate ? 430 : 230) });
    if (k.prio) L.prio = true;
    siteLabels[k.id] = L;
  });

  var MINOR_ROOMS = { '화장실(남)': 1, '화장실(여)': 1, '계단': 1, '승강기': 1, '복도': 1, '창고': 1, '재활용창고': 1, '(비움)': 1, '(채움)': 1 };
  var roomLabelEls = {};
  rooms.forEach(function (r) {
    var isLib = r.name === '도서관';
    var y = (r.f - 1) * FLOOR_H + 2.1;
    var L = mkLabel(isLib ? '📚 <b>도서관 · 꿈별서재</b>' : r.name, isLib ? 'room libpin' : 'room',
      new T.Vector3((r.x0 + r.x1) / 2, isLib ? 2.4 : y, (r.z0 + r.z1) / 2), function () { selectRoom(r); },
      { minR: isLib ? 1e9 : (MINOR_ROOMS[r.name] ? 135 : 1e9) });
    if (isLib) { L.prio = true; L.always = true; }
    L.room = r;
    L.classroom = (r.cat === 'general');   // 1~9반 교실 라벨은 잡역(화장실·계단)보다 먼저 자리를 잡는다.
    roomLabelEls[r.id] = L;
  });

  // 우선 라벨(도서관·본관 뒤쪽 주차) → 교실 → 나머지 순서로 자리를 잡아
  // 화장실·계단 라벨 때문에 교실 이름이 겹침으로 사라지지 않게 한다.
  var labelOrder = [];
  labels.forEach(function (L) { if (L.prio) labelOrder.push(L); });
  labels.forEach(function (L) { if (!L.prio && L.classroom) labelOrder.push(L); });
  labels.forEach(function (L) { if (!L.prio && !L.classroom) labelOrder.push(L); });

  /* =========================================================
     10. 카메라 · 컨트롤
     ========================================================= */
  var cam = { target: new T.Vector3(4, 6, 44), r: 190, theta: 0.62, phi: 1.02 };
  var tween = null;
  var dampTheta = 0, dampPhi = 0, damping = false;

  function applyCamera() {
    var sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
    camera.position.set(
      cam.target.x + cam.r * sp * Math.sin(cam.theta),
      cam.target.y + cam.r * cp,
      cam.target.z + cam.r * sp * Math.cos(cam.theta)
    );
    camera.lookAt(cam.target);
  }

  function fitRadius(R) {
    var vf = camera.fov * Math.PI / 180;
    var hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    var f = Math.min(vf, hf);
    return R / Math.sin(f / 2) * 1.03;
  }

  // 영역(가로 w x 세로 d x 높이 h)이 화면에 들어오는 카메라 거리 (실제 투영으로 계산)
  var _fitV = new T.Vector3();
  var _fitPts = [];
  function fitsAt(target, r, theta, phi, mx, my) {
    var sp = Math.sin(phi), cp = Math.cos(phi);
    camera.position.set(
      target.x + r * sp * Math.sin(theta),
      target.y + r * cp,
      target.z + r * sp * Math.cos(theta)
    );
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
    for (var i = 0; i < _fitPts.length; i++) {
      _fitV.copy(_fitPts[i]).project(camera);
      if (Math.abs(_fitV.x) > mx || Math.abs(_fitV.y) > my || _fitV.z > 1) return false;
    }
    return true;
  }
  function fitArea(target, w, d, h, theta, phi, mx, my) {
    mx = mx || 0.92; my = my || 0.80;
    _fitPts.length = 0;
    var hw = w / 2, hd = d / 2;
    for (var i = 0; i < 2; i++) {
      var y = target.y + i * h;
      _fitPts.push(new T.Vector3(target.x - hw, y, target.z - hd));
      _fitPts.push(new T.Vector3(target.x + hw, y, target.z - hd));
      _fitPts.push(new T.Vector3(target.x - hw, y, target.z + hd));
      _fitPts.push(new T.Vector3(target.x + hw, y, target.z + hd));
    }
    var lo = 32, hi = 900;
    if (!fitsAt(target, hi, theta, phi, mx, my)) return hi;
    for (var k = 0; k < 26; k++) {
      var mid = (lo + hi) / 2;
      if (fitsAt(target, mid, theta, phi, mx, my)) hi = mid; else lo = mid;
    }
    applyCamera();
    return hi;
  }

  var VIEWS = {
    overview: { label: '전경', target: [0, 2, 46], w: 142, d: 168, h: 18, rp: 196, theta: 0.55, phi: 0.86 },
    front: { label: '본관 정면', target: [0, 6, 13], w: 82, d: 26, h: 18, rp: 118, theta: 0.05, phi: 1.27 },
    back: { label: '후관', target: [-4, 6, -12], w: 106, d: 40, h: 16, rp: 148, theta: Math.PI + 0.24, phi: 1.14 },
    field: { label: '운동장', target: [3, 0, 56], w: 103, d: 66, h: 10, rp: 150, theta: 0.96, phi: 0.94 },
    dorm: { label: '기숙사·강당', target: [14, 2, 102], w: 104, d: 62, h: 16, rp: 150, theta: 0.90, phi: 1.02 },
    top: { label: '위에서 보기', target: [0, 0, 58], w: 190, d: 224, h: 6, rp: 300, theta: 0.14, phi: 0.10 }
  };
  var FLOOR_VIEW = { w: 108, d: 44, theta: 0.12, phi: 0.40 };

  function gotoView(name, instant) {
    var v = VIEWS[name];
    if (!v) return;
    var tgt = new T.Vector3(v.target[0], v.target[1], v.target[2]);
    if (name === 'front') tgt.x = portalX;
    var wide = camera.aspect >= 0.85;
    var r = wide ? fitArea(tgt, v.w, v.d, v.h || 16, v.theta, v.phi, 0.94, 0.84)
                 : (v.rp || 260);
    r = Math.max(40, Math.min(820, r));
    animateCam(tgt, r, v.theta, v.phi, instant);
    state.view = name;
    updateViewChips();
  }

  function gotoFloorView(f, instant) {
    var y = (f - 1) * FLOOR_H;
    var wide = camera.aspect >= 0.85;
    // 휴대폰은 화면이 좁아 서편(도서관)이 왼쪽 밖으로 밀리므로 시선을 조금 서쪽에 두고 조금 넓게 잡는다.
    var tgt = new T.Vector3(wide ? 0 : -6, y + 0.5, 12.5);
    var r = wide
      ? Math.max(44, Math.min(620, fitArea(tgt, FLOOR_VIEW.w, FLOOR_VIEW.d, 16, FLOOR_VIEW.theta, FLOOR_VIEW.phi, 0.94, 0.72)))
      : 140;
    animateCam(tgt, r, FLOOR_VIEW.theta, FLOOR_VIEW.phi, instant);
    state.focusB = 'main';
    updateBldgChips();
  }

  function focusBuildingFloor(key, f) {
    f = parseInt(f, 10);
    var v = BLDS[key].volumes[0];
    var y = (f - 1) * FLOOR_H;
    var w = v.x1 - v.x0, d = v.z1 - v.z0;
    var tgt = new T.Vector3((v.x0 + v.x1) / 2, y + 0.8, (v.z0 + v.z1) / 2);
    var rr = fitArea(tgt, w + 10, d + 6, 14, 0.14, 0.46, 0.94, 0.74);
    animateCam(tgt, Math.max(34, Math.min(500, rr)), 0.14, 0.46);
    state.focusB = key;
    updateBldgChips();
  }

  function animateCam(target, r, theta, phi, instant) {
    if (instant) {
      cam.target.copy(target); cam.r = r; cam.theta = theta; cam.phi = phi;
      applyCamera(); updateCompass();
      return;
    }
    // 짧은 쪽으로 회전
    var th = theta;
    while (th - cam.theta > Math.PI) th -= Math.PI * 2;
    while (th - cam.theta < -Math.PI) th += Math.PI * 2;
    tween = {
      t0: performance.now(), dur: 760,
      from: { t: cam.target.clone(), r: cam.r, th: cam.theta, ph: cam.phi },
      to: { t: target.clone(), r: r, th: th, ph: phi }
    };
  }

  function updateTween(now) {
    if (!tween) return;
    var k = (now - tween.t0) / tween.dur;
    if (k >= 1) k = 1;
    var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    var a = tween.from, b = tween.to;
    cam.target.lerpVectors(a.t, b.t, e);
    cam.r = a.r + (b.r - a.r) * e;
    cam.theta = a.th + (b.th - a.th) * e;
    cam.phi = a.ph + (b.ph - a.ph) * e;
    applyCamera();
    if (k >= 1) tween = null;
  }

  function updateCompass() {
    var rose = document.querySelector('#compass .rose');
    // 화면 위쪽이 북쪽(-z)이 되도록
    var deg = (cam.theta * 180 / Math.PI);
    if (rose) rose.style.transform = 'rotate(' + (-deg) + 'deg)';
  }

  /* ---- 입력 ---- */
  var pointers = {}, lastX = 0, lastY = 0, moved = 0, downTime = 0, drag = false, pinchDist = 0, pinched = false;

  function pointerPos(e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  }

  canvas.addEventListener('pointerdown', function (e) {
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    if (Object.keys(pointers).length === 1) {
      pinched = false;
      lastX = e.clientX; lastY = e.clientY; moved = 0; downTime = performance.now();
      drag = true; canvas.classList.add('dragging');
      tween = null; damping = false;
      canvas.style.cursor = 'grabbing';
    }
    if (Object.keys(pointers).length === 2) {
      // 두 손가락: 회전을 멈추고 핀치만 한다. 핀치 뒤에는 탭으로 오인하지 않는다.
      pinched = true; drag = false;
      canvas.classList.remove('dragging');
      var ks = Object.keys(pointers);
      var a = pointers[ks[0]], b = pointers[ks[1]];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });

  canvas.addEventListener('pointermove', function (e) {
    if (pointers[e.pointerId]) { pointers[e.pointerId].x = e.clientX; pointers[e.pointerId].y = e.clientY; }
    var n = Object.keys(pointers).length;
    if (n === 2) {
      var ks = Object.keys(pointers);
      var a = pointers[ks[0]], b = pointers[ks[1]];
      var nd = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) {
        var k = pinchDist / nd;
        cam.r = Math.max(34, Math.min(700, cam.r * k));
        applyCamera();
        pinchDist = nd;
      }
      return;
    }
    if (!drag) return;
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    cam.theta -= dx * 0.0052;
    cam.phi = Math.max(0.06, Math.min(1.42, cam.phi - dy * 0.0042));
    dampTheta = -dx * 0.0052; dampPhi = -dy * 0.0042;
    applyCamera();
  });

  function endPointer(e) {
    var n = Object.keys(pointers).length;   // 이 손가락을 빼기 전 개수
    delete pointers[e.pointerId];
    if (n > 2) { pinchDist = 0; return; }
    if (n === 2) {
      // 핀치가 끝나고 한 손가락이 남아도 그 손가락으로는 회전·탭을 이어가지 않는다.
      drag = false; pinched = true; pinchDist = 0;
      canvas.classList.remove('dragging');
      canvas.style.cursor = 'grab';
      return;
    }
    if (drag && !pinched && moved < 7 && performance.now() - downTime < 420) {
      pickAt(e.clientX, e.clientY);
    }
    drag = false;
    canvas.classList.remove('dragging');
    canvas.style.cursor = 'grab';
    damping = true;
    pinchDist = 0;
    pinched = false;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    tween = null;
    var k = Math.exp(e.deltaY * 0.0011);
    cam.r = Math.max(34, Math.min(700, cam.r * k));
    applyCamera();
  }, { passive: false });

  canvas.addEventListener('dblclick', function (e) { pickAt(e.clientX, e.clientY); });

  /* ---- 레이캐스트 ---- */
  var raycaster = new T.Raycaster();
  var ndc = new T.Vector2();
  var selMarker = new T.Mesh(B(1, 1, 1), new T.MeshBasicMaterial({ color: 0x1d7f9e, transparent: true, opacity: 0.16, depthWrite: false }));
  selMarker.visible = false;
  scene.add(selMarker);

  function currentPickables() {
    var arr = [];
    if (state.floor === 'all') {
      shells.forEach(function (s) { s.group.userData.pickList.forEach(function (m) { arr.push(m); }); });
      siteItems.forEach(function (s) { if (s.pick) arr.push(s.pick); });
    } else {
      arr = pickablesByFloor[state.floor].slice();
      siteItems.forEach(function (s) { if (s.pick) arr.push(s.pick); });
    }
    return arr;
  }

  function pickAt(clientX, clientY) {
    var p = pointerPos({ clientX: clientX, clientY: clientY });
    ndc.set((p.x / p.w) * 2 - 1, -(p.y / p.h) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    var hits = raycaster.intersectObjects(currentPickables(), false);
    if (!hits.length) { return; }
    var o = hits[0].object;
    var meta = o.userData.pick;
    if (!meta) return;
    if (meta.type === 'room') selectRoom(meta.room);
    else if (meta.type === 'building') selectBuilding(meta.key);
    else if (meta.type === 'site') selectSite(meta.site);
  }

  function markSelection(rect, floor, visible) {
    if (!visible) { selMarker.visible = false; return; }
    var w = rect.x1 - rect.x0, d = rect.z1 - rect.z0;
    selMarker.scale.set(w - 0.05, 1.7, d - 0.05);
    selMarker.position.set((rect.x0 + rect.x1) / 2, (floor - 1) * FLOOR_H + 0.85, (rect.z0 + rect.z1) / 2);
    selMarker.visible = true;
  }

  /* =========================================================
     11. 상태 · UI
     ========================================================= */
  var state = {
    floor: 'all',
    view: 'overview',
    filter: 'all',
    selected: null,
    selectedType: null,
    selectedKey: null
  };
  var FILTERS = [
    { id: 'all', label: '전체' },
    { id: 'general', label: '일반 교실' },
    { id: 'special', label: '도서관·특별실' },
    { id: 'admin', label: '교무·행정' },
    { id: 'board', label: '기숙사·강당' }
  ];
  var FLOOR_THEME = {
    1: '1층 · 도서관·행정·급식',
    2: '2층 · 1학년 교실',
    3: '3층 · 2학년 교실',
    4: '4층 · 3학년 교실·면학실'
  };

  var captionEl = document.getElementById('caption');
  var cardEl = document.getElementById('card');
  var cBadge = document.getElementById('cBadge');
  var cCat = document.getElementById('cCat');
  var cName = document.getElementById('cName');
  var cPos = document.getElementById('cPos');
  var cDesc = document.getElementById('cDesc');
  var cRooms = document.getElementById('cRooms');
  var cSteps = document.getElementById('cSteps');
  var cFoot = document.getElementById('cFoot');

  function swatch(cat) {
    var s = document.createElement('i');
    s.className = 'sw';
    s.style.background = '#' + CAT[cat].color.toString(16).padStart(6, '0');
    return s;
  }

  function setCaption() {
    if (state.floor === 'all') {
      captionEl.textContent = '전남 화순군 화순읍 진각로 31-9 · 전체 보기';
    } else {
      captionEl.textContent = FLOOR_THEME[state.floor] + ' · ' +
        rooms.filter(function (r) { return r.f === state.floor; }).length + '개 공간';
    }
  }

  function buildUI() {
    // 시점 칩
    var vc = document.getElementById('viewChips');
    Object.keys(VIEWS).forEach(function (k) {
      var b = document.createElement('button');
      b.className = 'chip' + (k === 'overview' ? ' on' : '');
      b.textContent = VIEWS[k].label;
      b.dataset.view = k;
      b.addEventListener('click', function () {
        if (state.floor !== 'all') { setFloor('all'); }
        gotoView(k);
      });
      vc.appendChild(b);
    });

    // 필터 칩
    var fc = document.getElementById('filterChips');
    FILTERS.forEach(function (f) {
      var b = document.createElement('button');
      b.className = 'chip' + (f.id === 'all' ? ' on' : '');
      b.dataset.filter = f.id;
      if (f.id !== 'all') b.appendChild(swatch(f.id));
      b.appendChild(document.createTextNode(f.label));
      b.addEventListener('click', function () { setFilter(f.id); });
      fc.appendChild(b);
    });

    // 층별 건물 칩
    var bc = document.getElementById('bldgChips');
    Object.keys(BLDS).forEach(function (k) {
      var b = document.createElement('button');
      b.className = 'chip';
      b.dataset.bldg = k;
      b.textContent = k === 'hall' ? '강당·급식' : k === 'curric' ? '교과교실' : k === 'science' ? '과학실' : k === 'music' ? '음악미술' : k === 'dorm' ? '기숙사' : BLDS[k].name;
      b.addEventListener('click', function () {
        if (state.floor === 'all') setFloor(1);
        focusBuildingFloor(k, state.floor === 'all' ? 1 : state.floor);
      });
      bc.appendChild(b);
    });

    // 층 버튼
    Array.prototype.forEach.call(document.querySelectorAll('#floors button'), function (b) {
      b.addEventListener('click', function () { setFloor(b.dataset.floor); });
    });

    document.getElementById('zin').addEventListener('click', function () {
      tween = null; cam.r = Math.max(34, cam.r * 0.78); applyCamera();
    });
    document.getElementById('zout').addEventListener('click', function () {
      tween = null; cam.r = Math.min(700, cam.r / 0.78); applyCamera();
    });

    document.getElementById('btnInfo').addEventListener('click', openInfo);
    document.getElementById('btnCloseInfo').addEventListener('click', closeInfo);
    document.getElementById('modal').addEventListener('click', function (e) {
      if (e.target.id === 'modal') closeInfo();
    });
    document.getElementById('cardClose').addEventListener('click', hideCard);
  }

  function updateViewChips() {
    Array.prototype.forEach.call(document.querySelectorAll('#viewChips .chip'), function (b) {
      b.classList.toggle('on', b.dataset.view === state.view);
    });
  }

  function updateBldgChips() {
    var row = document.getElementById('bldgRow');
    if (!row) return;
    var on = state.floor !== 'all';
    row.style.display = on ? 'flex' : 'none';
    requestAnimationFrame(measureSafe);
    if (!on) return;
    Array.prototype.forEach.call(document.querySelectorAll('#bldgChips .chip'), function (c) {
      var k = c.dataset.bldg;
      var has = rooms.some(function (r) { return r.b === k && r.f === state.floor; });
      c.style.display = has ? '' : 'none';
      c.classList.toggle('on', state.focusB === k);
    });
  }

  function updateFloorButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('#floors button'), function (b) {
      b.classList.toggle('on', b.dataset.floor === String(state.floor));
    });
  }

  function setFloor(f) {
    f = (f === 'all' || f === undefined) ? 'all' : parseInt(f, 10);
    var prev = state.floor;
    state.floor = f;
    updateFloorButtons();
    updateLabelsActive();
    var isAll = f === 'all';
    shells.forEach(function (s) { s.group.visible = isAll; });
    [1, 2, 3, 4].forEach(function (k) { roomGroup[k].visible = (k === f); });
    [1, 2, 3, 4].forEach(function (k) { slabByFloor[k].visible = (k === f); });
    // 선택 표시
    if (state.selectedType === 'room' && state.selected) {
      var r = state.selected;
      markSelection(r, r.f, r.f === f);
    } else {
      selMarker.visible = false;
    }
    setCaption();
    dimSite(!isAll);
    applyFilterToRooms();
    requestAnimationFrame(measureSafe);
    if (isAll) {
      if (state.view === 'floor' || !VIEWS[state.view]) { state.view = 'overview'; updateViewChips(); }
      gotoView(state.view);
    } else {
      state.view = 'floor';
      updateViewChips();
      gotoFloorView(f);
    }
    updateBldgChips();
    if (prev !== f) hideCard();
  }

  function setFilter(id) {
    state.filter = id;
    Array.prototype.forEach.call(document.querySelectorAll('#filterChips .chip'), function (b) {
      b.classList.toggle('on', b.dataset.filter === id);
    });
    applyFilterToRooms();
    updateLabelsActive();
    if (id !== 'all' && state.floor === 'all') {
      // 전체 보기에서는 필터를 알려 주는 토스트만
      toast(CAT[id] ? CAT[id].label + '만 표시 — 층을 선택하면 실내에서 확인할 수 있어요' : '');
    }
  }

  function roomMatches(r) {
    return state.filter === 'all' || r.cat === state.filter;
  }

  function applyFilterToRooms() {
    rooms.forEach(function (r) {
      var el = roomEls[r.id];
      if (!el) return;
      var ok = roomMatches(r);
      el.plate.material = ok ? roomPlateMat(r) : plateDim;
      for (var i = 0; i < el.walls.length; i++) {
        el.walls[i].material = ok ? wallMat : wallMatDim;
      }
    });
    updateLabelsActive();
  }

  function updateLabelsActive() {
    var all = state.floor === 'all';
    Object.keys(bldgLabels).forEach(function (k) {
      bldgLabels[k].active = all && (state.filter === 'all' || true);
    });
    Object.keys(siteLabels).forEach(function (k) { siteLabels[k].active = all; });
    rooms.forEach(function (r) {
      var L = roomLabelEls[r.id];
      if (L.always) { L.active = all || r.f === state.floor; return; }
      L.active = !all && r.f === state.floor && (state.filter === 'all' || r.cat === state.filter);
    });
  }

  function toast(msg) {
    if (!msg) return;
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }

  /* ---- 카드 ---- */
  function shiftFloorsForCard() {
    measureSafe();
    if (window.innerWidth >= 900) { document.documentElement.style.setProperty('--floors-shift', '0px'); return; }
    var ch = cardEl.getBoundingClientRect().height || 0;
    document.documentElement.style.setProperty('--floors-shift', Math.round(ch / 2 + 12) + 'px');
  }
  function showCard() {
    cardEl.classList.add('show');
    document.body.classList.add('card-open');
    requestAnimationFrame(shiftFloorsForCard);
    setTimeout(measureSafe, 320);
  }
  function hideCard() {
    cardEl.classList.remove('show');
    document.body.classList.remove('card-open');
    document.documentElement.style.setProperty('--floors-shift', '0px');
    requestAnimationFrame(measureSafe);
    setTimeout(measureSafe, 320);
    state.selected = null;
    state.selectedType = null;
    state.selectedKey = null;
    selMarker.visible = false;
    rooms.forEach(function (r) { roomLabelEls[r.id].el.classList.remove('sel'); });
  }

  function posWord(r) {
    var v = BLDS[r.b].volumes[0];
    var wSpan = v.x1 - v.x0, dSpan = v.z1 - v.z0;
    var t;
    if (wSpan >= dSpan) t = ((r.x0 + r.x1) / 2 - v.x0) / wSpan;
    else t = ((r.z0 + r.z1) / 2 - v.z0) / dSpan;
    if (t < 0.34) return wSpan >= dSpan ? '서쪽' : '북쪽';
    if (t > 0.66) return wSpan >= dSpan ? '동쪽' : '남쪽';
    return '중앙';
  }

  function selectRoom(r) {
    state.selectedType = 'room';
    state.selectedKey = null;
    if (state.floor !== 'all' && state.floor !== r.f) {
      // 다른 층 공간을 골랐으면 그 층으로
      setFloor(r.f);
    }
    state.selected = r;
    if (state.floor === r.f) markSelection(r, r.f, true);
    cBadge.querySelector('.sw') && cBadge.querySelector('.sw').remove();
    cBadge.insertBefore(swatch(r.cat), cCat);
    cCat.textContent = CAT[r.cat].label;
    cName.textContent = r.full || r.name;
    cPos.textContent = BLDS[r.b].name + ' · ' + r.f + '층 · ' + posWord(r);
    cDesc.textContent = r.desc || '';
    cRooms.innerHTML = '';
    cSteps.innerHTML = '';
    cFoot.innerHTML = '';
    var b1 = document.createElement('button');
    b1.className = 'cbtn primary';
    b1.textContent = (state.floor === 'all') ? r.f + '층 실내 보기' : '전체 보기';
    b1.addEventListener('click', function () {
      if (state.floor === 'all') { setFloor(r.f); selectRoom(r); }
      else { setFloor('all'); }
    });
    cFoot.appendChild(b1);
    var b2 = document.createElement('button');
    b2.className = 'cbtn';
    b2.textContent = '이 건물 보기';
    b2.addEventListener('click', function () { selectBuilding(r.b); });
    cFoot.appendChild(b2);
    rooms.forEach(function (x) { roomLabelEls[x.id].el.classList.remove('sel'); });
    roomLabelEls[r.id].el.classList.add('sel');
    showCard();
  }

  function selectBuilding(key) {
    var b = BLDS[key];
    state.selected = null;
    state.selectedType = 'building';
    state.selectedKey = key;
    selMarker.visible = false;
    var list = rooms.filter(function (r) { return r.b === key; });
    var counts = {};
    list.forEach(function (r) { counts[r.f] = (counts[r.f] || 0) + 1; });
    cBadge.querySelector('.sw') && cBadge.querySelector('.sw').remove();
    var sw = document.createElement('i');
    sw.className = 'sw';
    sw.style.background = '#2b8aa6';
    cBadge.insertBefore(sw, cCat);
    cCat.textContent = '건물';
    cName.textContent = b.name;
    cPos.textContent = b.floors + '층 · 공간 ' + list.length + '곳';
    var descMap = {
      main: '1~3층은 구관, 4층은 증축된 신관이라 4층 교실이 더 넓습니다. 층마다 도는 청록 띠와 중앙의 청색 현관 포털이 특징입니다.',
      west: '본관 서쪽에 붙은 3층 서편. 1층 교사용 화장실·채움(다목적실, 인접 복도 통합), 2층 멀티미디어실·교사연구실, 3층 스터디카페(3층 복도 통합). 계단은 각 층에 따로 있습니다.',
      curric: '본관 북서측 3층 교과교실동. 1층 영어·상담, 2층 수학 교과교실, 3층 야구부 기숙사.',
      science: '본관 북동측 2층 과학실동. 과학1·2실과 과학과연구실, 진로실·ESD 교실.',
      music: '운동장 남서측 2층 음악미술동. 음악실·관악부와 미술실.',
      audi: '운동장 서쪽, 음악미술동 북쪽의 단층 시청각실. 영상 시청과 강의 공간입니다.',
      dorm: '붉은 벽돌과 붉은 기와지붕의 4층 기숙사. 한 동을 내벽으로 절반씩 나눠 여 기숙사를 서쪽, 남 기숙사를 동쪽에 둡니다.',
      hall: '구리빛 곡면 지붕의 2층 다목적 강당과 1층 급식실. 무대·탈의실·샤워실을 갖췄습니다.'
    };
    cDesc.textContent = descMap[key] || '';
    cRooms.innerHTML = '';
    cSteps.innerHTML = '';
    Object.keys(counts).sort().forEach(function (f) {
      var li = document.createElement('li');
      li.textContent = f + '층 ' + counts[f] + '실';
      cRooms.appendChild(li);
    });
    cFoot.innerHTML = '';
    var b1 = document.createElement('button');
    b1.className = 'cbtn primary';
    b1.textContent = '1층 실내 보기';
    b1.addEventListener('click', function () { setFloor(1); });
    cFoot.appendChild(b1);
    var b2 = document.createElement('button');
    b2.className = 'cbtn';
    b2.textContent = '이 건물로 이동';
    b2.addEventListener('click', function () { focusBuilding(key); });
    cFoot.appendChild(b2);
    showCard();
  }

  function selectSite(s) {
    state.selectedType = 'site';
    state.selectedKey = s.id;
    selMarker.visible = false;
    cBadge.querySelector('.sw') && cBadge.querySelector('.sw').remove();
    var sw = document.createElement('i');
    sw.className = 'sw';
    sw.style.background = s.gate ? '#e8836f' : '#9aa7b0';
    cBadge.insertBefore(sw, cCat);
    cCat.textContent = s.gate ? '출입구' : '야외';
    cName.textContent = s.name;
    cPos.textContent = s.bname || '야외';
    cDesc.textContent = s.desc || '';
    cRooms.innerHTML = '';
    cSteps.innerHTML = '';
    if (s.steps && s.steps.length) {
      var cap = document.createElement('div');
      cap.className = 'scap';
      cap.textContent = s.gate ? '차량 진입 동선' : '이용 순서';
      cSteps.appendChild(cap);
      var ol = document.createElement('ol');
      s.steps.forEach(function (t, i) {
        var li = document.createElement('li');
        li.setAttribute('data-n', String(i + 1));
        li.textContent = t;
        ol.appendChild(li);
      });
      cSteps.appendChild(ol);
    }
    cFoot.innerHTML = '';
    if (s.focus) {
      var b0 = document.createElement('button');
      b0.className = 'cbtn primary';
      b0.textContent = '이곳 보기';
      b0.addEventListener('click', function () { focusSite(s); });
      cFoot.appendChild(b0);
    }
    var b = document.createElement('button');
    b.className = 'cbtn';
    b.textContent = '전체 보기';
    b.addEventListener('click', function () { setFloor('all'); gotoView('overview'); });
    cFoot.appendChild(b);
    showCard();
  }

  function focusSite(s) {
    var f = s.focus;
    if (s.view) {
      // 공간에 맞는 전용 시점(본관 뒤쪽 주차처럼 다른 건물에 가려지는 곳)
      var v = s.view;
      var vt = new T.Vector3(f.x, v.ty, v.tz);
      var vr = camera.aspect >= 0.85
        ? Math.max(40, Math.min(420, fitArea(vt, v.w, v.d, v.h, v.theta, v.phi, 0.94, 0.80)))
        : (v.rp || 108);
      animateCam(vt, vr, v.theta, v.phi);
      state.view = '';
      updateViewChips();
      return;
    }
    // 카드가 아래쪽을 가리므로 시선 중심을 남쪽으로 두어 출입구가 화면 위쪽에 오게 한다.
    var tgt = new T.Vector3(f.x, 3.2, f.z + 9);
    var r = camera.aspect >= 0.85
      ? Math.max(44, Math.min(420, fitArea(tgt, 34, 34, 12, 0.86, 1.02, 0.94, 0.80)))
      : 112;
    animateCam(tgt, r, 0.86, 1.02);
    state.view = '';
    updateViewChips();
  }

  function focusBuilding(key) {
    var b = BLDS[key];
    var v = b.volumes[0];
    var cx = (v.x0 + v.x1) / 2, cz = (v.z0 + v.z1) / 2;
    var tgt = new T.Vector3(cx, (v.floors || b.floors) * FLOOR_H * 0.45, cz);
    var rr2 = fitArea(tgt, (v.x1 - v.x0) + 12, (v.z1 - v.z0) + 12, (v.floors || b.floors) * FLOOR_H, 0.22, 1.12, 0.94, 0.80);
    animateCam(tgt, Math.max(40, Math.min(640, rr2)), 0.22, 1.12);
    state.view = '';
    updateViewChips();
  }

  /* ---- 모달 ---- */
  function openInfo() {
    document.getElementById('modal').classList.add('show');
  }
  function closeInfo() {
    document.getElementById('modal').classList.remove('show');
  }

  /* ---- 라벨 렌더 ---- */
  var v3 = new T.Vector3();
  var placed = [];
  var safe = { top: 0, right: 0, bottom: 0 };
  var safeRects = [];   // 라벨을 가리면 안 되는 UI 영역(층 버튼·확대·하단 바·카드)
  var stageEl = document.getElementById('stage');
  function stageSize() {
    var r = stageEl.getBoundingClientRect();
    return { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
  }
  function measureSafe() {
    var s = stageSize();
    var hr = document.getElementById('top').getBoundingClientRect();
    var rr = document.getElementById('floors').getBoundingClientRect();
    var dd = document.getElementById('dockInner').getBoundingClientRect();
    safe.top = hr.bottom + 4;
    safe.right = s.w - rr.left + 4;
    safe.bottom = s.h - dd.top + 4;
    safeRects.length = 0;
    ['top', 'compass', 'floors', 'zoom', 'dockInner', 'card'].forEach(function (id) {
      var e = document.getElementById(id);
      if (!e) return;
      var cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return;
      var r = e.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) safeRects.push([r.left, r.top, r.right, r.bottom]);
    });
  }
  function blockedByUI(rx, ry, rw, rh) {
    if (cardRect && rx < cardRect[2] && rx + rw > cardRect[0] && ry < cardRect[3] && ry + rh > cardRect[1]) return true;
    for (var i = 0; i < safeRects.length; i++) {
      var q = safeRects[i];
      if (rx < q[2] && rx + rw > q[0] && ry < q[3] && ry + rh > q[1]) return true;
    }
    return false;
  }
  // 상세 카드는 열리고 닫히며 움직이므로 매 프레임 실제 위치를 읽어 라벨이 그 아래로 들어가지 않게 한다.
  var cardRect = null;
  function updateCardRect() {
    var e = document.getElementById('card');
    cardRect = null;
    if (!e || !e.classList.contains('show')) return;
    var r = e.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) cardRect = [r.left, r.top, r.right, r.bottom];
  }
  function renderLabels() {
    var W = canvas.clientWidth, H = canvas.clientHeight;
    placed.length = 0;
    updateCardRect();
    for (var i = 0; i < labelOrder.length; i++) {
      var L = labelOrder[i];
      if (!L.active || cam.r > L.minR) {
        if (L.el.style.display !== 'none') L.el.style.display = 'none';
        continue;
      }
      v3.copy(L.pos).project(camera);
      if (v3.z > 1 || v3.z < -1 || Math.abs(v3.x) > 1.15 || Math.abs(v3.y) > 1.15) {
        if (L.el.style.display !== 'none') L.el.style.display = 'none';
        continue;
      }
      var x = (v3.x * 0.5 + 0.5) * W;
      var y = (-v3.y * 0.5 + 0.5) * H;
      if (y < safe.top || y > H - safe.bottom || x > W - safe.right) {
        if (L.el.style.display !== 'none') L.el.style.display = 'none';
        continue;
      }
      var tiny = false, wpx = 0, dpx = 0;
      if (L.room) {
        var dist = camera.position.distanceTo(L.pos);
        var k = H / (2 * dist * Math.tan(camera.fov * Math.PI / 360));
        wpx = (L.room.x1 - L.room.x0) * k;
        dpx = (L.room.z1 - L.room.z0) * k;
        tiny = !L.prio && Math.max(wpx, dpx) < 26;
      }
      if (tiny) {
        if (L.el.style.display !== 'none') L.el.style.display = 'none';
        continue;
      }      // 라벨 겹침 회피 (우선 라벨은 겹치면 위아래로 비켜 다시 시도한다)
      if (!L.w) { L.el.style.display = 'block'; L.w = L.el.offsetWidth || 48; L.h = L.el.offsetHeight || 16; }
      var rw = L.w + 4, rh = L.h + 4;
      var rx = x - L.w / 2 - 2;
      var ry, finalY = y, ok = false;
      var offs = L.prio ? [0, -26, 26, -52, 52, -78, 78] : [0];
      for (var oi = 0; oi < offs.length && !ok; oi++) {
        finalY = y + offs[oi];
        ry = finalY - L.h / 2 - 2;
        if (ry < safe.top || finalY > H - safe.bottom) continue;
        if (rx < 4 || rx + rw > W - 4) continue;
        if (blockedByUI(rx, ry, rw, rh)) continue;
        ok = true;
        for (var q = 0; q < placed.length; q++) {
          var p = placed[q];
          if (rx < p[0] + p[2] && rx + rw > p[0] && ry < p[1] + p[3] && ry + rh > p[1]) { ok = false; break; }
        }
      }
      if (!ok) {
        if (L.el.style.display !== 'none') L.el.style.display = 'none';
        continue;
      }
      placed.push([rx, ry, rw, rh]);
      L.el.style.display = 'block';
      L.el.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(1) + 'px,' + finalY.toFixed(1) + 'px)';
      L.el.style.zIndex = String(Math.round((1 - v3.z) * 400));
      if (L.room) L.el.style.pointerEvents = 'auto';
    }
  }

  /* =========================================================
     12. 초기화 · 루프
     ========================================================= */
  function resize() {
    // 모바일 브라우저 툴바가 접히고 펼쳐져도 캔버스를 실제 보이는 영역에 맞춘다.
    if (window.visualViewport && !(window.CSS && CSS.supports && CSS.supports('height', '100dvh'))) {
      stageEl.style.height = Math.round(window.visualViewport.height) + 'px';
    }
    var s = stageSize();
    var w = s.w, h = s.h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = (w / h < 0.85) ? 52 : 44;
    camera.updateProjectionMatrix();
    applyCamera();
    measureSafe();
    if (document.body.classList.contains('card-open')) shiftFloorsForCard();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () { setTimeout(resize, 220); });
  if (window.visualViewport) {
    var vvTimer = 0;
    window.visualViewport.addEventListener('resize', function () {
      clearTimeout(vvTimer);
      vvTimer = setTimeout(resize, 120);
    });
  }

  buildUI();
  resize();
  measureSafe();
  setFloor('all');
  gotoView('overview', true);
  updateLabelsActive();
  updateCompass();

  var startTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    updateTween(now);
    if (!tween && damping && !drag) {
      if (Math.abs(dampTheta) > 0.00006 || Math.abs(dampPhi) > 0.00006) {
        cam.theta += dampTheta;
        cam.phi = Math.max(0.06, Math.min(1.42, cam.phi + dampPhi));
        dampTheta *= 0.90; dampPhi *= 0.90;
        applyCamera();
      } else { damping = false; }
    }
    updateCompass();
    renderLabels();
    renderer.render(scene, camera);
    if (startTime && now - startTime > 900) {
      startTime = 0;
      toast('드래그로 돌리고, 공간을 눌러 설명을 보세요');
    }
  }
  requestAnimationFrame(loop);

  // 확인용 (화면에는 쓰이지 않음)
  window.__school = {
    rooms: rooms, state: state, cam: cam, camera: camera, renderer: renderer, scene: scene,
    setFloor: setFloor, setFilter: setFilter, gotoView: gotoView, selectRoom: selectRoom,
    selectBuilding: selectBuilding, labels: labels, portalX: portalX,
    siteItems: siteItems, selectSite: selectSite,
    project: function (x, y, z) {
      var v = new T.Vector3(x, y, z).project(camera);
      return { x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight };
    },
    stats: function () { return renderer.info.render; }
  };
})();
