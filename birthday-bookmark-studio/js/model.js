/* model.js — 책갈피 한 장의 "조합(recipe)"을 데이터와 합쳐 그릴 내용(view)으로 바꾼다. DOM을 쓰지 않는다.
 *
 * recipe : 저장·담기·링크의 단위. 화면 상태와 같은 모양의 평범한 객체.
 * choice : 한 날짜·주제에서 고를 수 있는 이야기 하나. id는 v1의 순번과 같아 옛 링크가 그대로 열린다.
 * view   : 렌더러가 받는 최종 문구 묶음.
 */
(function (global) {
  'use strict';

  var D = global.BBS_DATA;
  var CUR = D.curation;

  var DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  var MODES = {
    lit: { label: '문학 문장', style: 'editorial', desc: '그날의 시·고전과 창작 문장입니다.' },
    authors: { label: '작가의 문장', style: 'editorial', desc: '이날 태어난 작가와 한국 시인·세계 고전의 문장입니다.' },
    flower: { label: '탄생화', style: 'botanical', desc: '네이버 블로그 「어썸의 탄생화」를 유일한 기준으로 씁니다.' },
    hubble: { label: '허블 · 우주', style: 'postcard', desc: '이날 허블 우주망원경이 관측한 천체 기록과, 자체 제작 우주 삽화에 붙인 창작 문장입니다.' },
    geo: { label: '지리 이야기', style: 'classic', desc: '유엔 기념일과 세계 지리 탐구 사례 12곳입니다. 뒷면에 탐구 질문이 실립니다.' },
    daily: { label: '오늘의 한 문장', style: 'classic', desc: '응원 문장을 고르거나 직접 씁니다.' }
  };

  var STYLES = {
    editorial: '그림과 글',
    botanical: '탄생화 도감',
    postcard: '사진 엽서',
    classic: '큰 날짜',
    clear: '투명 용지'
  };

  var LIMITS = { name: 14, tag: 14, signature: 20, encCustom: 90, quote: 160, photoCredit: 60 };

  var DEFAULTS = {
    mode: 'lit', month: 10, day: 13, choice: null,
    size: 'pocket', style: 'editorial', color: 'auto', art: 'auto',
    photoFit: 'cover', photoSize: 'medium',
    quoteOverride: null, dailyCustom: '',
    name: '', call: '에게', tag1: '', tag2: '',
    encKey: 'pace', encCustom: '', signature: '담임 선생님이',
    fact: 'auto',          // auto | history | hubble | none
    meaning: 'auto',       // auto | show
    flowerBack: true, writeLines: true, qr: false,
    photoCredit: '',
    photoId: null          // 내 사진은 메모리에만 있고 파일·링크로 나가지 않는다
  };

  function dayKey(r) { return r.month + '-' + r.day; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function validDate(m, d) { return m >= 1 && m <= 12 && d >= 1 && d <= DAYS[m - 1]; }

  function toMap(groups) {
    var map = {};
    groups.forEach(function (g) { g.days.split(' ').forEach(function (d) { map[d] = g.reason; }); });
    return map;
  }
  var HISTORY_HOLD = toMap(CUR.historyHold);
  var MEANING_HOLD = toMap(CUR.meaningHold);
  var YEAR_UNSURE = {};
  CUR.hubbleYearUnsure.split(' ').forEach(function (d) { YEAR_UNSURE[d] = true; });

  function season(key) {
    var q = D.catalogQuotes[key];
    return (q && q.season) || '';
  }

  function flowersOf(key) {
    var list = D.flowers[key];
    if (!list || !list.length) return null;
    return list.map(function (f) {
      return { name: f[0], english: f[1] || '', meaning: f[2] || '', postId: f[3] || '', status: f[4] || '', photo: D.flowerPhotos[f[0]] || null };
    });
  }

  function flowerNote(key) {
    if (key === '10-27') return '게시물 제목은 10월 27일이지만 본문 첫 줄에는 10월 28일로 적혀 있습니다.';
    return D.flowerNotes[key] || '';
  }

  // 작가·작품·연도를 사람이 읽는 순서로. 창작 문장은 책처럼 꾸미지 않는다.
  function creditOf(q) {
    if (q.author === '생일 책갈피') return '창작 문장';
    var work = q.work || '';
    var name;
    if (/^(시조|하이쿠|시)$/.test(work)) name = work;
    else if (work === '훈민정음 서문') name = '『훈민정음』 서문';
    else if (work.indexOf(' · ') > 0) name = '『' + work.split(' · ')[0] + '』 「' + work.split(' · ')[1] + '」';
    else if (q.kind === '번역' && !/^소네트/.test(work)) name = '『' + work + '』';
    else if (/^(도덕경|채근담|손자병법)$/.test(work)) name = '『' + work + '』';
    else if (q.kind === '소설') name = '「' + work + '」';
    else name = '「' + work + '」';
    return q.author + ', ' + name + (q.year ? ' (' + q.year + ')' : '');
  }

  function cautionOf(text) {
    for (var i = 0; i < CUR.quoteCaution.length; i++) {
      if (text.indexOf(CUR.quoteCaution[i].has) >= 0) return CUR.quoteCaution[i].reason;
    }
    return '';
  }

  function offMonth(text, month) {
    return CUR.quoteMonths.some(function (q) { return text.indexOf(q.has) >= 0 && q.months.indexOf(month) < 0; });
  }

  // 천체 이름에 들어 있는 낱말만 우리말로 풀어 준다. 이름에 없는 분류는 만들지 않는다.
  var SKY_WORDS = [
    [/supernova remnant/i, '초신성 잔해'], [/planetary nebula/i, '행성상 성운'], [/globular cluster/i, '구상 성단'],
    [/galaxy cluster/i, '은하단'], [/star cluster/i, '성단'], [/interacting galaxies/i, '상호작용하는 은하'],
    [/spiral galaxy/i, '나선은하'], [/dwarf galaxy/i, '왜소은하'], [/galax/i, '은하'], [/nebula/i, '성운'],
    [/jupiter/i, '목성'], [/saturn/i, '토성'], [/mars\b/i, '화성'], [/uranus/i, '천왕성'], [/neptune/i, '해왕성'], [/pluto/i, '명왕성'],
    [/comet/i, '혜성'], [/asteroid/i, '소행성'], [/quasar/i, '퀘이사'], [/supernova/i, '초신성']
  ];
  function skyWord(name) {
    for (var i = 0; i < SKY_WORDS.length; i++) if (SKY_WORDS[i][0].test(name)) return SKY_WORDS[i][1];
    return '';
  }

  function hubbleOf(key, r) {
    var h = D.hubble[key];
    if (!h) return null;
    var unsure = Boolean(YEAR_UNSURE[key]);
    var when = (unsure ? '' : h[1] + '년 ') + r.month + '월 ' + r.day + '일';
    var hash = (h[2].match(/^[a-z]+-\d+/) || [''])[0];
    return {
      name: h[0], year: h[1], yearUnsure: unsure, when: when, word: skyWord(h[0]), credit: h[4] || '',
      image: D.hubbleBase + 'images/' + encodeURIComponent(h[2]),
      links: [['NASA 생일 관측 기록', D.hubbleBase + (hash ? '#' + hash + '-1' : '')], ['원본 자료·크레딧', D.nasaScienceBase + h[3]]]
    };
  }

  // NASA 생일 관측 기록에는 같은 천체 이름이 여러 날에 배정돼 있다. 그런 날이면 카드 안내에 한 줄 적는다.
  var HUBBLE_NAME_COUNT = (function () {
    var c = {};
    Object.keys(D.hubble || {}).forEach(function (k) {
      var n = D.hubble[k] && D.hubble[k][0];
      if (n) c[n] = (c[n] || 0) + 1;
    });
    return c;
  })();
  function hubbleDupNote(name) {
    return HUBBLE_NAME_COUNT[name] > 1 ? 'NASA 공식 자료에서 같은 관측 사진이 여러 날에 배정된 천체입니다.' : '';
  }

  // ---------------------------------------------------------------- 고를 이야기
  function buildChoices(r) {
    var key = dayKey(r);
    var c = D.content;
    var cq = D.catalogQuotes[key] || { original: [], spaceCombos: [] };
    var out = [];
    function add(o) { o.id = out.length; out.push(o); }

    if (r.mode === 'lit') {
      cq.original.forEach(function (q) {
        if (q.withdrawn) { add({ withdrawn: q.withdrawn }); return; }
        var made = q.author === '생일 책갈피';
        add({
          badge: made ? '창작' : (q.kind === '번역' ? '번역' : q.kind),
          main: q.text, credit: creditOf(q), made: made, translated: q.kind === '번역',
          caution: cautionOf(q.text), offMonth: offMonth(q.text, r.month)
        });
      });
      var pair = (c.literaryMonths[r.month - 1] || []).slice();
      if (r.day % 2 === 0) pair.reverse();
      pair.forEach(function (p) { add({ badge: '창작', main: p[1], credit: '창작 문장', made: true }); });
    } else if (r.mode === 'authors') {
      var born = c.literatureDates[key];
      if (born) add({ badge: '이날 태어난 작가', main: born.line, credit: born.title.replace(' · ', ', '), translated: true, sources: born.sources });
      var off = (r.month * 31 + r.day) % c.authorCards.length;
      for (var i = 0; i < c.authorCards.length; i++) {
        var ac = c.authorCards[(off + i) % c.authorCards.length];
        add({ badge: /번역/.test(ac.kind) ? '번역' : '한국 시', main: ac.line.replace(/ \/ /g, '\n'), credit: ac.title.replace(' · ', ', '), translated: /번역/.test(ac.kind), sources: ac.sources, offMonth: offMonth(ac.line, r.month) });
      }
    } else if (r.mode === 'flower') {
      var fl = flowersOf(key);
      if (!fl) {
        add({
          badge: '기준 자료에 없음', title: '내가 고른 꽃 (빈칸)', flower: { missing: true }, main: '오늘도 너만의 속도로 피어나길.', credit: '',
          note: '「어썸의 탄생화」에서 이 날짜의 글을 찾지 못했습니다. 지어내지 않고, 받는 사람이 좋아하는 꽃을 직접 적는 칸을 둡니다.',
          sources: [['어썸의 탄생화', D.flowerSourceBase]]
        });
      } else {
        fl.forEach(function (f, idx) {
          var hold = MEANING_HOLD[key] || '';
          var show = !hold || r.meaning === 'show';
          var src = [['탄생화 원문', D.flowerSourceBase + f.postId]];
          if (f.photo) { src.push(['꽃 사진 원본', f.photo[1]]); src.push([f.photo[3], f.photo[4]]); }
          add({
            badge: fl.length > 1 ? '후보 ' + (idx + 1) + ' / ' + fl.length : '어썸의 탄생화',
            title: f.name + (f.english ? ' · ' + f.english : ''),
            flower: f, meaningHold: hold, meaningShown: show,
            main: show ? f.meaning : '오늘도 너만의 속도로 피어나길.', credit: '',
            subtitle: '꽃말 ‘' + f.meaning + '’',
            note: flowerNote(key),
            photo: f.photo ? { url: f.photo[0], origin: 'Wikimedia Commons', credit: '사진: ' + f.photo[2] + ', ' + f.photo[3] + ', Wikimedia Commons (잘라 씀)' } : null,
            sources: src
          });
        });
      }
    } else if (r.mode === 'hubble') {
      var h = hubbleOf(key, r);
      if (h) {
        var dupNote = hubbleDupNote(h.name);
        add({
          badge: '허블 관측 기록', title: h.name, main: h.name, hubble: h,
          credit: '허블 우주망원경, ' + h.when + ' 관측',
          note: (h.yearUnsure ? '자료 안에서 관측 연도가 서로 달라 카드에는 연도를 쓰지 않습니다. ' : '') +
            '관측 연도는 태어난 해가 아닙니다.' + (h.credit ? '' : ' 이 사진은 개별 크레딧이 자료에 없어 원본 확인이 필요합니다.') +
            (dupNote ? ' ' + dupNote : ''),
          photo: { url: h.image, origin: 'NASA', credit: '사진: ' + (h.credit || 'NASA 허블 (개별 크레딧은 원본에서 확인)') },
          sources: h.links
        });
      }
      cq.spaceCombos.forEach(function (s) {
        add({ badge: '창작 · 우주 삽화', main: s.text, credit: '창작 문장', made: true, art: s.theme, subtitle: s.themeLabel + ' (사진이 아닌 삽화)' });
      });
    } else if (r.mode === 'geo') {
      var gd = c.geographyDates[key];
      if (gd) add({ badge: '유엔 기념일', title: gd[0], heading: gd[0], main: gd[1], credit: '', question: gd[2], sources: [['유엔 국제기념일 목록', c.unitedNations]] });
      var n = c.geographyDiscoveries.length;
      var seen = {};
      [r.month - 1, (r.month + 2 + (r.day % 5)) % n, (r.month + 7) % n].forEach(function (gi) {
        if (seen[gi]) return;
        seen[gi] = true;
        var g = c.geographyDiscoveries[gi];
        add({ badge: g[1].split(' · ')[0], title: g[0], heading: g[0], main: g[2], credit: g[1], question: g[3], point: CUR.geoPoints[gi], sources: [[g[4], g[5]]] });
      });
    } else {
      var start = (r.month * 31 + r.day) % c.dailyLines.length;
      [0, 7, 13, 19].forEach(function (o) {
        add({ badge: '응원', main: c.dailyLines[(start + o) % c.dailyLines.length], credit: '' });
      });
      add({ badge: '직접 쓰기', title: '선생님이 직접 쓴 문장', main: r.dailyCustom || '', credit: '', custom: true, subtitle: '링크와 QR에는 담기지 않습니다.' });
    }

    // 확인되지 않아 뺀 문장은 숨기고, 달이 맞지 않는 문장과 생일에 조심스러운 문장은 뒤로 보낸다. id는 그대로 둔다.
    function late(x) { return x.caution ? 2 : x.offMonth ? 1 : 0; }
    var ok = out.filter(function (x) { return !x.withdrawn; });
    return [0, 1, 2].reduce(function (list, n) { return list.concat(ok.filter(function (x) { return late(x) === n; })); }, []);
  }

  function pick(r, choices) {
    choices = choices || buildChoices(r);
    for (var i = 0; i < choices.length; i++) if (choices[i].id === r.choice) return choices[i];
    return choices[0];
  }

  // 반 전체를 담을 때 쓴다. 그날의 문장 가운데 아직 덜 쓰인 것을 고른다(used: 문장 → 쓴 횟수).
  // 탄생화·허블은 그날의 꽃과 관측 기록이 주인공이므로 바꾸지 않는다.
  function pickFresh(r, used) {
    var list = buildChoices(r);
    if (r.mode === 'flower' || r.mode === 'hubble') return list[0];
    return list.filter(function (x) { return !x.custom && !x.caution && !x.offMonth; })
      .reduce(function (best, x) { return (used[x.main] || 0) < (used[best.main] || 0) ? x : best; }, list[0]);
  }

  // ---------------------------------------------------------------- 그림
  var SEASON_SCENE = { '봄': 'spring-blossom', '여름': 'summer-lighthouse', '가을': 'autumn-window', '겨울': 'snow-village' };

  function artOf(r, choice, opt) {
    if (r.art !== 'auto') {
      // 실제 사진이 없는 이야기에서 '실제 사진'을 고르면 추천 그림을 쓴다
      if (r.art === 'real-photo' && !(choice && choice.photo)) return autoArt(r, choice, opt);
      return r.art;
    }
    return autoArt(r, choice, opt);
  }
  function autoArt(r, choice, opt) {
    if (choice && choice.art) return choice.art;
    // 탄생화 카드는 Wikimedia Commons 꽃 사진이 기본 그림. 사진이 없는 날·못 불러올 때(opt.noPhoto)는 들꽃 삽화.
    if (r.mode === 'flower') return choice && choice.photo && !(opt && opt.noPhoto) ? 'real-photo' : 'birthflower';
    if (r.mode === 'geo') return 'world';
    // 허블 관측 기록 카드는 NASA 실제 사진이 기본 그림. 사진을 못 불러올 때(opt.noPhoto)는 별 그림.
    if (r.mode === 'hubble') return choice && choice.photo && !(opt && opt.noPhoto) ? 'real-photo' : 'stars';
    if (r.mode === 'authors') return 'library-fox';
    if (r.mode === 'daily') return 'none';
    return SEASON_SCENE[season(dayKey(r))] || 'autumn-window';
  }

  // ---------------------------------------------------------------- 뒷면 기록
  function historyOf(key) {
    var h = D.history[key];
    if (!h) return null;
    var wiki = /위키백과/.test(h[3]);
    var page = key.replace('-', '월 ') + '일';
    return {
      year: h[0], text: h[1], url: h[2], source: h[3], wiki: wiki, hold: HISTORY_HOLD[key] || '',
      credit: '역사: ' + h[3] + (wiki ? ' 「' + page + '」 발췌·편집, CC BY-SA 4.0' : '')
    };
  }

  function factOf(r) {
    var key = dayKey(r);
    if (r.fact === 'none') return null;
    var hist = historyOf(key);
    var useHistory = r.fact === 'history' || (r.fact === 'auto' && hist && !hist.hold);
    if (useHistory && hist) return { kind: 'history', label: '이날', text: hist.year + '년, ' + hist.text.replace(/\s+/g, ' ').trim(), credit: hist.credit };
    // 허블 카드에서는 앞면과 같은 내용이 되므로 되풀이하지 않는다
    if (r.mode === 'hubble' && r.fact === 'auto') return null;
    var hb = hubbleOf(key, r);
    if (!hb) return null;
    return { kind: 'hubble', label: '우주', text: '허블 우주망원경이 ' + hb.when + '에 관측한 ' + (hb.word ? hb.word + ', ' : '천체, ') + hb.name, credit: '관측 기록: NASA' };
  }

  function encouragement(r) {
    if (r.encKey === 'none') return '';
    if (r.encKey === 'custom') return r.encCustom.trim();
    return D.content.encouragements[r.encKey] || '';
  }

  function tagsOf(r) {
    return [r.tag1, r.tag2].map(function (t) { return String(t || '').trim().replace(/^#+/, ''); })
      .filter(Boolean).map(function (t) { return '#' + t; }).join('  ');
  }

  // 고친 문장이 원문의 일부가 아니면 그 작가가 한 말이 아니다. 작가 이름을 붙이지 않는다.
  // 행갈이만 바꾸거나 원문을 줄여 쓴 것은 발췌로 본다.
  function rewritten(r, choice) {
    if (r.quoteOverride == null) return false;
    var a = choice.main.replace(/\s+/g, ''), b = r.quoteOverride.replace(/\s+/g, '');
    return b.length < 4 || a.indexOf(b) < 0;
  }

  // ---------------------------------------------------------------- 최종 문구 묶음
  function resolve(r, opt) {
    opt = opt || {};
    var key = dayKey(r);
    var choice = pick(r);
    var art = opt.art || artOf(r, choice);
    var fact = factOf(r);
    var fl = flowersOf(key);
    var name = r.name.trim();
    var main = r.quoteOverride != null ? r.quoteOverride : choice.main;
    var edited = rewritten(r, choice);
    var held = Boolean(MEANING_HOLD[key]) && r.meaning !== 'show';

    var credits = [];
    if (r.mode === 'flower') credits.push('탄생화: 어썸의 탄생화 (blog.naver.com/lilylove0310)');
    if (opt.photoCredit) credits.push(opt.photoCredit);
    else if (art === 'birthflower' && r.mode === 'flower' && !(choice.flower && choice.flower.missing)) credits.push('그림: 들꽃 삽화 (이날의 꽃을 그린 것은 아님)');
    else if (art === 'nebula' || art === 'earth-night' || art === 'moon-earth') credits.push('그림: 자체 제작 삽화 (실제 관측 사진 아님)');
    if (art === 'own' && r.photoCredit.trim()) credits.push('사진: ' + r.photoCredit.trim());
    if (art === 'world') credits.push('지도: Natural Earth, Equal Earth 도법');
    if (choice.hubble && !opt.photoCredit) credits.push('관측 기록: NASA');
    if (r.mode === 'geo' && choice.sources) credits.push('자료: ' + choice.sources[0][0]);
    if (choice.translated && !edited) credits.push('앞면 문장: 우리말 번역문');

    var flowerLine = '';
    if (r.flowerBack && r.mode !== 'flower' && fl) {
      flowerLine = fl.map(function (f) { return f.name + (held ? '' : ', ' + f.meaning); }).join(' / ');
    }

    // 뒷면 기록. 자리가 모자라면 뒤에서부터 통째로 빼므로(글자를 줄이지 않는다) 출처도 기록에 붙여 둔다.
    var rows = [];
    if (r.mode === 'geo' && choice.question) rows.push({ label: '생각', text: choice.question, credit: '' });
    if (fact) rows.push({ label: fact.label, text: fact.text, credit: fact.credit });
    if (flowerLine) rows.push({ label: '탄생화', text: flowerLine, credit: '탄생화: 어썸의 탄생화' });

    return {
      recipe: r, choice: choice, key: key, art: art, season: season(key),
      size: r.size, style: r.style, color: r.color, mode: r.mode,
      photoFit: r.photoFit, photoSize: r.photoSize,
      dateKo: r.month + '월 ' + r.day + '일', month: r.month, day: r.day,
      heading: edited ? '' : (choice.heading || ''),
      main: main.trim(), credit: edited && !choice.hubble ? '' : choice.credit,
      flower: choice.flower || null,
      hubble: choice.hubble || null, point: choice.point || null,
      nameLine: name ? name + r.call : '',
      tags: tagsOf(r),
      message: encouragement(r), signature: r.signature.trim(),
      rows: rows,
      missingFlower: Boolean(choice.flower && choice.flower.missing),
      writeLines: r.writeLines,
      qrUrl: r.qr && opt.qrUrl ? opt.qrUrl : '',
      credits: credits
    };
  }

  // ---------------------------------------------------------------- 공유 주소 (개인 정보 제외)
  // 담는 것: 주제·날짜·문장 번호·규격·스타일·색·그림·면. 그 밖의 값은 이 함수에 들어오지도 않는다.
  function shareQuery(r, side) {
    var p = ['m=' + r.mode, 'd=' + pad2(r.month) + pad2(r.day)];
    var list = buildChoices(r);
    var cur = pick(r, list);
    if (cur.id !== list[0].id && !cur.custom) p.push('c=' + cur.id);
    if (r.size !== 'pocket') p.push('size=' + r.size);
    if (r.style !== 'editorial') p.push('style=' + r.style);
    if (r.color !== 'auto') p.push('color=' + r.color);
    if (r.art !== 'auto' && r.art !== 'own') p.push('art=' + r.art);
    if (side && side !== 'front') p.push('side=' + side);
    return '?' + p.join('&');
  }

  // 다른 사람이 열 수 있는 https 주소만 인정한다. 이 컴퓨터의 폴더·내부 주소는 걸러 낸다.
  function publicBase(value) {
    var u;
    try { u = new URL(String(value || '').trim()); } catch (e) { return ''; }
    if (u.protocol !== 'https:' || u.username || u.password) return '';
    var h = u.hostname;
    if (h === 'localhost' || h.indexOf('.') < 0 || /^\[|^\d+(\.\d+){3}$/.test(h) || /\.(local|internal|lan|home)$/.test(h)) return '';
    return u.origin + u.pathname;
  }

  // 주소창에서 읽기. v1·원본 두 사이트의 옛 키(v, q, s, a)도 받는다.
  function parseQuery(search, colors, arts) {
    var p = new URLSearchParams(search);
    var o = {};
    var priv = {};
    var v = p.get('v');
    if (MODES[p.get('m')]) o.mode = p.get('m');
    else if (v === 'c') o.mode = 'flower';
    else if (v === 'o') o.mode = 'lit';
    var d = p.get('d');
    if (d && /^\d{4}$/.test(d) && validDate(+d.slice(0, 2), +d.slice(2))) { o.month = +d.slice(0, 2); o.day = +d.slice(2); }
    var c = p.get('c') || p.get('q');
    if (c != null && /^\d{1,2}$/.test(c)) o.choice = +c;
    if (/^(pocket|bookmark)$/.test(p.get('size') || '')) o.size = p.get('size');
    var st = p.get('style') || p.get('s');
    st = { color: 'editorial', space: 'postcard', flower: 'botanical' }[st] || st;
    if (STYLES[st]) o.style = st;
    if (colors[p.get('color')] || p.get('color') === 'auto') o.color = p.get('color');
    var a = p.get('art') || p.get('a');
    if (a && a !== 'own' && arts[a]) o.art = a;
    if (/^(front|back|both)$/.test(p.get('side') || '')) o.side = p.get('side');
    if (p.get('n')) priv.name = p.get('n').slice(0, LIMITS.name);
    if (p.get('t')) priv.tag1 = p.get('t').slice(0, LIMITS.tag);
    if (p.get('u')) priv.tag2 = p.get('u').slice(0, LIMITS.tag);
    return { recipe: o, priv: priv };
  }

  // 파일에서 읽은 값은 믿지 않고 하나씩 검사해 옮긴다
  function sanitize(x, colors, arts) {
    var r = Object.assign({}, DEFAULTS);
    if (!x || typeof x !== 'object') return null;
    var m = Number(x.month), d = Number(x.day);
    if (m % 1 || d % 1 || !validDate(m, d)) return null;
    r.month = m; r.day = d;
    function one(k, ok) { if (typeof x[k] === 'string' && ok(x[k])) r[k] = x[k]; }
    function str(k, n) { if (typeof x[k] === 'string') r[k] = x[k].slice(0, n); }
    one('mode', function (v) { return MODES.hasOwnProperty(v); });
    one('size', function (v) { return v === 'pocket' || v === 'bookmark'; });
    one('style', function (v) { return STYLES.hasOwnProperty(v); });
    one('color', function (v) { return v === 'auto' || colors.hasOwnProperty(v); });
    one('art', function (v) { return v !== 'own' && arts.hasOwnProperty(v); });
    one('photoFit', function (v) { return v === 'cover' || v === 'contain'; });
    one('photoSize', function (v) { return /^(small|medium|large)$/.test(v); });
    one('call', function (v) { return v === '에게' || v === ' 님께' || v === ''; });
    one('encKey', function (v) { return v === 'none' || v === 'custom' || D.content.encouragements.hasOwnProperty(v); });
    one('fact', function (v) { return /^(auto|history|hubble|none)$/.test(v); });
    one('meaning', function (v) { return v === 'auto' || v === 'show'; });
    str('name', LIMITS.name); str('tag1', LIMITS.tag); str('tag2', LIMITS.tag);
    str('signature', LIMITS.signature); str('encCustom', LIMITS.encCustom); str('photoCredit', LIMITS.photoCredit); str('dailyCustom', LIMITS.quote);
    if (typeof x.quoteOverride === 'string') r.quoteOverride = x.quoteOverride.slice(0, LIMITS.quote);
    if (typeof x.choice === 'number' && x.choice >= 0 && x.choice < 20 && x.choice % 1 === 0) r.choice = x.choice;
    ['flowerBack', 'writeLines', 'qr'].forEach(function (k) { if (typeof x[k] === 'boolean') r[k] = x[k]; });
    return r;
  }

  // "10/13 김하늘", "1013 김하늘", "김하늘 10월 13일", "2010-10-13<탭>김하늘" 을 모두 받는다. 태어난 해는 버린다.
  var DATE_PATTERNS = [
    /(?:(?:19|20)\d{2})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})\s*[.일]?/,
    /(\d{1,2})\s*월\s*(\d{1,2})\s*일?/,
    /(?:^|[^\d])(\d{1,2})\s*[.\-\/]\s*(\d{1,2})(?!\d)\.?/,
    /(?:^|[^\d])(?:(?:19|20)\d{2})(\d{2})(\d{2})(?!\d)/,
    /(?:^|[^\d])(\d{2})(\d{2})(?!\d)/
  ];
  function parseRosterLine(line) {
    for (var k = 0; k < DATE_PATTERNS.length; k++) {
      var mt = line.match(DATE_PATTERNS[k]);
      if (!mt) continue;
      if (!validDate(+mt[1], +mt[2])) return null;
      var name = line.replace(mt[0], ' ').replace(/[\t,;:|]+/g, ' ').replace(/\s+/g, ' ').trim()
        .replace(/^\d{1,5}\s*[.)번]?\s+/, '').replace(/\s+\d{1,5}$/, '');   // 출석 번호는 이름이 아니다
      return { month: +mt[1], day: +mt[2], name: name.slice(0, LIMITS.name) };
    }
    return null;
  }
  function parseRoster(text) {
    var rows = [], bad = [];
    String(text || '').split(/\r?\n/).forEach(function (raw, i) {
      var line = raw.trim();
      if (!line) return;
      // "7. 8/15 이름"의 7은 순번이다. 순번을 떼고 읽어 보고, 날짜가 안 나오면 원래 줄로 읽는다.
      var bare = line.replace(/^\d{1,2}\s*[.)번]\s+/, '');
      var row = (bare !== line && parseRosterLine(bare)) || parseRosterLine(line);
      if (row) { row.line = i + 1; rows.push(row); } else bad.push({ line: i + 1, text: line.slice(0, 40) });
    });
    return { rows: rows, bad: bad };
  }

  global.BBS_MODEL = {
    DAYS: DAYS, MODES: MODES, STYLES: STYLES, LIMITS: LIMITS, DEFAULTS: DEFAULTS,
    buildChoices: buildChoices, pick: pick, pickFresh: pickFresh, rewritten: rewritten, artOf: artOf, resolve: resolve,
    flowersOf: flowersOf, flowerNote: flowerNote, historyOf: historyOf, factOf: factOf, season: season, dayKey: dayKey,
    meaningHold: function (k) { return MEANING_HOLD[k] || ''; },
    shareQuery: shareQuery, publicBase: publicBase, parseQuery: parseQuery,
    sanitize: sanitize, parseRoster: parseRoster, pad2: pad2
  };
})(window);
