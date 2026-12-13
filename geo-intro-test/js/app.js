/* =========================================================
   지리적 시선 테스트 · 앱 로직
   순수 자바스크립트 (빌드 도구 없음). data/quizzes.js 의 내용을 읽어 화면을 그립니다.
   ========================================================= */
(function () {
  "use strict";

  var DATA = window.GEO_DATA;
  if (!DATA) return;

  var AXES = DATA.axes.slice().sort(function (a, b) { return a.order - b.order; });
  var AXIS_BY_ID = {};
  AXES.forEach(function (a) { AXIS_BY_ID[a.id] = a; });

  var state = {
    view: "intro",
    courseId: null,
    index: 0,
    answers: [],
    locked: false,
    completed: {}
  };

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function getCourse(id) {
    for (var i = 0; i < DATA.courses.length; i++) {
      if (DATA.courses[i].id === id) return DATA.courses[i];
    }
    return null;
  }

  function getQuestion(id) { return DATA.questions[id]; }

  function courseQuestions(course) {
    return course.questionIds.map(function (id) {
      var q = getQuestion(id);
      return q ? Object.assign({ id: id }, q) : null;
    }).filter(Boolean);
  }

  /* ---------- 화면 전환 ---------- */
  function showView(name) {
    ["intro", "quiz", "result"].forEach(function (v) {
      $("view-" + v).hidden = v !== name;
    });
    state.view = name;
    document.body.dataset.view = name;
  }

  /* ---------- 첫 화면 ---------- */
  function renderIntro() {
    var grid = $("unit-grid");
    grid.innerHTML = "";

    DATA.courses.forEach(function (course, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "unit-card";
      btn.setAttribute("data-course", course.id);
      var done = state.completed[course.id] ? '<span class="done-badge">완료</span>' : "";
      btn.innerHTML =
        '<span class="u-top"><span class="u-head">' +
          '<span class="u-emoji" aria-hidden="true">' + course.emoji + "</span>" +
          '<span class="u-title">' + esc(course.title) + "</span>" +
        "</span>" +
        '<span class="u-index">' + String(i + 1).padStart(2, "0") + "</span></span>" +
        '<span class="u-desc">' + esc(course.desc) + "</span>" +
        '<span class="u-foot"><span>' + course.count + "장면 · " + esc(course.minutes) + "</span>" +
        '<span class="u-go" aria-hidden="true">→</span></span>' + done;
      btn.addEventListener("click", function () { startCourse(course.id); });
      grid.appendChild(btn);
    });
  }

  function showIntro(opts) {
    opts = opts || {};
    renderIntro();
    showView("intro");
    window.scrollTo(0, 0);
    if (opts.focusGrid) {
      var grid = $("unit-grid");
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (grid.scrollIntoView) grid.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      var first = grid.querySelector(".unit-card");
      if (first) first.focus({ preventScroll: true });
    }
  }

  /* ---------- 퀴즈 ---------- */
  function startCourse(courseId) {
    var course = getCourse(courseId);
    if (!course) return;
    state.courseId = courseId;
    state.index = 0;
    state.answers = [];
    state.locked = false;
    showView("quiz");
    window.scrollTo(0, 0);
    renderQuestion();
  }

  function currentQuestions() {
    return courseQuestions(getCourse(state.courseId));
  }

  function renderQuestion() {
    var course = getCourse(state.courseId);
    var questions = currentQuestions();
    var q = questions[state.index];
    if (!q) { finishCourse(); return; }

    $("quiz-unit").innerHTML =
      '<span class="qu-emoji" aria-hidden="true">' + course.emoji + "</span>" +
      '<span class="qu-name">' + esc(course.label) + "</span>";

    $("quiz-count").innerHTML =
      '<span class="now">' + (state.index + 1) + '</span> <span class="total">/ ' + questions.length + "</span>";

    var pct = Math.round(((state.index + 1) / questions.length) * 100);
    $("progress-fill").style.width = pct + "%";
    $("progress").setAttribute("aria-valuenow", String(pct));

    $("q-scene").textContent = q.scene;
    $("q-place").textContent = q.place;
    $("q-title").textContent = q.title;
    $("q-prompt").textContent = q.prompt;

    var box = $("options");
    box.innerHTML = "";
    q.options.forEach(function (opt) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.setAttribute("data-key", opt.key);
      btn.innerHTML = '<span class="key" aria-hidden="true">' + esc(opt.key) + "</span>" +
        '<span class="text">' + esc(opt.text) + "</span>";
      btn.addEventListener("click", function () { choose(opt.key); });
      box.appendChild(btn);
    });

    // 카드 등장 애니메이션 재시작
    var card = $("quiz-card");
    card.style.animation = "none";
    void card.offsetWidth;
    card.style.animation = "";

    // 키보드/스크린리더용 포커스 (스크롤 튐 방지)
    var title = $("q-title");
    if (title.focus) title.focus({ preventScroll: true });
  }

  function choose(key) {
    if (state.locked || state.view !== "quiz") return;
    state.locked = true;

    var selected = $("options").querySelector('[data-key="' + key + '"]');
    if (selected) selected.classList.add("is-chosen");

    setTimeout(function () {
      state.answers[state.index] = key;
      state.index += 1;
      state.locked = false;
      if (state.index >= currentQuestions().length) {
        finishCourse();
      } else {
        renderQuestion();
      }
    }, 190);
  }

  /* ---------- 점수 · 결과 ---------- */
  function computeScores(questions) {
    var scores = {};
    AXES.forEach(function (a) { scores[a.id] = 0; });
    questions.forEach(function (q, i) {
      var key = state.answers[i];
      var opt = null;
      for (var k = 0; k < q.options.length; k++) {
        if (q.options[k].key === key) { opt = q.options[k]; break; }
      }
      if (!opt) return;
      Object.keys(opt.scores).forEach(function (axisId) {
        if (scores[axisId] === undefined) scores[axisId] = 0;
        scores[axisId] += opt.scores[axisId];
      });
    });
    return scores;
  }

  function toPercents(scores) {
    var total = 0;
    AXES.forEach(function (a) { total += scores[a.id] || 0; });
    if (!total) {
      var flat = {};
      AXES.forEach(function (a) { flat[a.id] = Math.round(100 / AXES.length); });
      return flat;
    }
    var raw = [];
    AXES.forEach(function (a, i) {
      var exact = ((scores[a.id] || 0) / total) * 100;
      raw.push({ id: a.id, i: i, base: Math.floor(exact), rest: exact - Math.floor(exact) });
    });
    var sum = raw.reduce(function (s, r) { return s + r.base; }, 0);
    raw.sort(function (a, b) { return b.rest - a.rest || a.i - b.i; });
    for (var n = 0; sum < 100; n = (n + 1) % raw.length) {
      raw[n].base += 1;
      sum += 1;
    }
    var out = {};
    raw.forEach(function (r) { out[r.id] = r.base; });
    return out;
  }

  function typeKeyFor(a, b) {
    return [a, b].sort(function (x, y) {
      return AXIS_BY_ID[x].order - AXIS_BY_ID[y].order;
    }).join("+");
  }

  function finishCourse() {
    state.completed[state.courseId] = true;
    state.locked = false;
    renderResult();
    showView("result");
    window.scrollTo(0, 0);
  }

  function renderResult() {
    var course = getCourse(state.courseId);
    var questions = currentQuestions();
    var scores = computeScores(questions);
    var pct = toPercents(scores);
    var totalPoints = 0;
    AXES.forEach(function (a) { totalPoints += scores[a.id] || 0; });

    var sorted = AXES.slice().sort(function (a, b) {
      return (scores[b.id] - scores[a.id]) || (a.order - b.order);
    });
    var first = sorted[0], second = sorted[1], third = sorted[2];
    var type = DATA.types[typeKeyFor(first.id, second.id)] || DATA.types["field+equity"];

    $("result-course").textContent = course.emoji + " " + course.title;

    $("result-type-name").textContent = type.name;
    $("result-tagline").textContent = type.tagline;
    $("result-chips").innerHTML = [first, second].map(function (a) {
      return '<span class="chip">' + esc(a.name) + '<span class="pct">' + pct[a.id] + "%</span></span>";
    }).join("");
    $("result-desc").textContent = type.desc;
    $("result-activity").innerHTML =
      '<span class="tc-line"><b>수업에서 해보기</b> ' + esc(type.activity) + "</span>" +
      '<span class="tc-line"><b>강점으로 말한다면</b> ' + esc(type.strength) + "</span>";

    // 5축 막대
    var list = $("axis-list");
    list.innerHTML = "";
    sorted.forEach(function (a, i) {
      var row = document.createElement("div");
      row.className = "axis-row" + (i < 2 ? " top" : "");
      row.innerHTML =
        '<div class="ar-head"><span class="ar-name">' + esc(a.name) + "</span>" +
        '<span class="ar-val">' + pct[a.id] + "%</span></div>" +
        '<div class="ar-track"><span class="ar-fill" data-w="' + pct[a.id] + '"></span></div>' +
        '<p class="ar-desc">' + esc(a.desc) + "</p>";
      list.appendChild(row);
    });

    var panelHint = document.querySelector("#axis-title + .hint");
    if (panelHint) panelHint.textContent = questions.length + "개 장면 · 총 " + totalPoints + "점";

    // 동점 안내
    var tie = $("tie-note");
    if (second && third && scores[third.id] === scores[second.id]) {
      tie.hidden = false;
      tie.textContent = "여러 시선이 비슷하게 나타났어요. 2위 안에 함께 든 시선(" +
        second.name + ", " + third.name + ")을 나란히 읽어 보면 더 정확합니다.";
    } else {
      tie.hidden = true;
      tie.textContent = "";
    }

    // 성장 포인트 (가장 낮은 축)
    var lowest = sorted[sorted.length - 1];
    $("grow-note").innerHTML = "한 걸음 더 — 이번 선택에서는 <b>" + esc(lowest.name) + "</b>이 가장 적게 나타났어요. " +
      esc(lowest.grow);

    // 장면별 해설
    var expl = $("expl-list");
    expl.innerHTML = "";
    questions.forEach(function (q, i) {
      var key = state.answers[i];
      var opt = null;
      for (var k = 0; k < q.options.length; k++) {
        if (q.options[k].key === key) { opt = q.options[k]; break; }
      }
      if (!opt) return;

      var details = document.createElement("details");
      details.className = "expl";
      details.innerHTML =
        "<summary>" +
          '<span class="ex-no">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<span class="ex-main">' +
            '<span class="ex-title">' + esc(q.title) + "</span>" +
            '<span class="ex-sub">' + esc(q.scene) + " · " + esc(q.place) + "</span>" +
            '<span class="ex-my">내 선택 · ' + esc(opt.key) + " " + esc(opt.text) + "</span>" +
          "</span>" +
          '<span class="ex-key" aria-hidden="true">' + esc(opt.key) + "</span>" +
          '<span class="ex-chev" aria-hidden="true">⌄</span>' +
        "</summary>" +
        '<div class="ex-body">' +
          '<p class="ex-note"><span class="ex-note-label">이 선택의 의미</span>' + esc(opt.note) + "</p>" +
          '<p class="ex-concept">' + esc(q.concept) + "</p>" +
          '<p class="ex-ask"><span class="ex-ask-label">수업 연결 질문</span>' + esc(q.discuss) + "</p>" +
        "</div>";
      expl.appendChild(details);
    });

    var toggle = $("btn-toggle-all");
    toggle.textContent = "해설 모두 펼치기";
    toggle.setAttribute("aria-expanded", "false");

    $("copy-box").hidden = true;
    $("copy-box").value = "";

    requestAnimationFrame(function () {
      var fills = list.querySelectorAll(".ar-fill");
      for (var i = 0; i < fills.length; i++) {
        fills[i].style.width = fills[i].getAttribute("data-w") + "%";
      }
    });
  }

  /* ---------- 복사 ---------- */
  function buildSummary() {
    var course = getCourse(state.courseId);
    var questions = currentQuestions();
    var scores = computeScores(questions);
    var pct = toPercents(scores);
    var sorted = AXES.slice().sort(function (a, b) {
      return (scores[b.id] - scores[a.id]) || (a.order - b.order);
    });
    var type = DATA.types[typeKeyFor(sorted[0].id, sorted[1].id)] || DATA.types["field+equity"];

    var lines = [];
    lines.push("[ 지리적 시선 테스트 · " + course.title + " ]");
    lines.push("나의 유형: " + type.name + " — " + type.tagline);
    lines.push("다섯 시선: " + sorted.map(function (a) {
      return a.name + " " + pct[a.id] + "%";
    }).join(" · "));
    lines.push("");
    lines.push("장면별 선택");
    questions.forEach(function (q, i) {
      var key = state.answers[i];
      var text = "";
      for (var k = 0; k < q.options.length; k++) {
        if (q.options[k].key === key) { text = q.options[k].text; break; }
      }
      lines.push(String(i + 1).padStart(2, "0") + ". " + q.title + " → " + key + " (" + text + ")");
    });
    lines.push("");
    lines.push("오늘 수업에서 나눌 질문");
    lines.push("- " + questions[Math.max(0, questions.length - 1)].discuss);
    return lines.join("\n");
  }

  function showToast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  function copySummary() {
    var text = buildSummary();
    var fallback = $("copy-box");

    function manualFallback(message) {
      fallback.hidden = false;
      fallback.value = text;
      fallback.focus();
      fallback.select();
      showToast(message);
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () {
        showToast("결과 요약을 복사했습니다");
      }).catch(function () {
        tryLegacy();
      });
      return;
    }
    tryLegacy();

    function tryLegacy() {
      try {
        fallback.hidden = false;
        fallback.value = text;
        fallback.focus();
        fallback.select();
        var ok = document.execCommand("copy");
        if (ok) {
          showToast("결과 요약을 복사했습니다");
          fallback.hidden = true;
          fallback.blur();
        } else {
          manualFallback("복사가 막혀 있어요. 아래 상자에서 직접 복사해 주세요");
        }
      } catch (e) {
        manualFallback("복사가 막혀 있어요. 아래 상자에서 직접 복사해 주세요");
      }
    }
  }

  /* ---------- 이벤트 ---------- */
  $("btn-home").addEventListener("click", function () { showIntro(); });
  $("btn-result-home").addEventListener("click", function () { showIntro(); });
  $("btn-other").addEventListener("click", function () { showIntro({ focusGrid: true }); });
  $("btn-retry").addEventListener("click", function () {
    if (state.courseId) startCourse(state.courseId);
  });
  $("btn-copy").addEventListener("click", copySummary);

  $("btn-toggle-all").addEventListener("click", function () {
    var btn = $("btn-toggle-all");
    var open = btn.getAttribute("aria-expanded") !== "true";
    var items = $("expl-list").querySelectorAll("details");
    for (var i = 0; i < items.length; i++) items[i].open = open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.textContent = open ? "해설 모두 접기" : "해설 모두 펼치기";
  });

  document.addEventListener("keydown", function (e) {
    if (state.view !== "quiz" || e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key.toLowerCase();
    if (k === "a" || k === "1") { e.preventDefault(); choose("A"); }
    else if (k === "b" || k === "2") { e.preventDefault(); choose("B"); }
    else if (e.key === "Escape") { showIntro(); }
  });

  /* ---------- 시작 ---------- */
  renderIntro();
  showView("intro");
})();
