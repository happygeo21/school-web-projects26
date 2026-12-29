import {
  climates,
  flip,
  climate,
  shapes,
  pyramid,
  transition,
  stages,
  terrains,
  interval,
  distance,
  series,
} from "./model.mjs";
import { compact, weather, population, trend, terrain, distribution } from "./charts.mjs";
const $$ = (s) => [...document.querySelectorAll(s)];
const $ = (s) => document.querySelector(s);
const names = [
  "기후 그래프",
  "인구 피라미드",
  "인구 변천",
  "지형 단면도",
  "미니 퀴즈",
];
const titles = [
  "기후 그래프와 쾨펜 판독",
  "인구 피라미드의 변천",
  "인구 변천 모형",
  "등고선과 지형 단면도",
  "실전 판독 미니 퀴즈",
];
const icons = [
  "M3 20V13H7V20M10 20V9H14V20M17 20V12H21V20M2 9L11 3L21 7",
  "M3 19H21M6 14H18M8 9H16M10 4H14",
  "M2 19Q8 19 11 10T22 3M2 4Q9 4 12 13T22 20",
  "M1 20L9 5L17 20ZM13 12L17 6L23 20H17M6 11L9 13L12 11",
  "M5 3H19V21H5ZM8 11L11 14L16 8",
];
$("nav").innerHTML = names
  .map(
    (n, i) =>
      `<button data-tab="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg>${n}</button>`,
  )
  .join("");
$("#mode").onclick = (e) => {
  const dark = document.body.classList.toggle("dark");
  e.target.textContent = dark ? "☀　라이트 모드" : "☾　다크 모드";
  e.target.setAttribute("aria-pressed", dark);
};
// Layered paper landscape
$("#land").innerHTML =
  `<svg viewBox="0 0 660 170"><circle cx="442" cy="65" r="42" fill="#e7a06e"/><g fill="none" stroke="currentColor" stroke-width="1.6"><path d="M287 39q8 -2 13 5q4 -9 13 -9M323 23q6 0 9 4q3 -6 10 -6M340 50q6 0 10 4q4 -5 10 -6"/></g>
${["#cad5c3", "#95b7a5", "#5d917f", "#2a6658"]
  .map((c, j) => {
    const y = (i) =>
      [135, 148, 154, 171][j] -
      [87, 69, 49, 40][j] *
        Math.exp(-(((i - [351, 528, 252, 592][j]) / 137) ** 2)) +
      6 * Math.sin(i / 25 + j) +
      2 * Math.sin(i / 6) +
      Math.sin(i * 3);
    return (
      `<path fill="${c}" d="M0 170 ${series(331, (i) => [i * 2, y(i * 2)]).join(" ")}V170Z"/>` +
      (j < 2
        ? ""
        : series(90, (i) => {
            const x = 150 + i * 6,
              h = 6 + Math.abs(Math.sin(i * 28)) * 19;
            return `<path transform="translate(${x} ${y(x) + 2})" fill="${c}" d="M-5 0L0 -${h}L5 0Z"/>`;
          }).join(""))
    );
  })
  .join("")}</svg>`;
let expanded = !compact.matches;
let tab = 0,
  key = "서울형",
  south = false,
  hidden = false,
  month = 6,
  rows = structuredClone(climates[key]);
let shape = 0,
  birth = 39,
  life = 57,
  year = 50,
  trap = false;
let kind = 1,
  a = [130, 400],
  b = [1870, 400],
  zoom = 1,
  steep = false,
  water = false;
let animateBars = false;
let question = 0,
  answers = [],
  hint = false;
const button = (id, title, on = false) =>
  `<button data-act="${id}" aria-pressed="${on}">${title}</button>`;
const choices = (list, value, id) =>
  `<div class="choices">${list.map((v, i) => button(id + i, v, value === i)).join("")}</div>`;
const range = (id, name, v, min, max, unit) =>
  `<label>${name}<output id="${id}Out">${v}${unit}</output><input type="range" id="${id}" min="${min}" max="${max}" value="${v}" data-unit="${unit}"></label>`;
const metric = (name, v) =>
  `<div><small>${name}</small><strong>${v}</strong></div>`;
const stats = (labels, values) =>
  `<div class="stats">${labels.map((n, i) => metric(n, values[i])).join("")}</div>`;
const panels = (chart, control) =>
  `<article>${chart}</article><aside>${control}</aside>`;
const decimal = (x) => x.toFixed(1);
function render() {
  document
    .querySelectorAll("nav button")
    .forEach((el, i) => el.setAttribute("aria-pressed", tab === i));
  $("main").innerHTML =
    `<div class="heading"><h2><i>0${tab + 1}</i>${titles[tab]}</h2><small>개념 모형 / 교과서형 예시 데이터</small></div><section class="layout">${[climatePage, popPage, trendPage, mapPage, quizPage][tab]()}</section>`;
  update();
}
function climatePage() {
  return panels(
    `<div id="plot"></div><div id="readout"></div><div id="dist"></div>`,
    `<div class="row"><h3>기후 프리셋</h3>${button("hide", hidden ? "정답 보기" : "이 지역 가리기", hidden)}</div>
${hidden ? "" : choices(Object.keys(climates), Object.keys(climates).indexOf(key), "preset")}
<div class="split">${choices(["북반구", "남반구"], +south, "hem")}</div>
<hr><h3>월별 값 조절</h3>${choices(
      series(12, (i) => i + 1 + "월"),
      month,
      "month",
    )}
${range("temp", "평균 기온", rows[0][month], -40, 40, "°C")}${range("rain", "강수량", rows[1][month], 0, 400, " mm")}${button("reset", "↺　프리셋 복원")}`,
  );
}
function explain() {
  const { low, high, mean, total, threshold, code, s, w, sd, wd, sw, ww, dry } =
    climate(rows, south);
  const reason =
    {
      A:
        "최한월 18°C 이상 · " +
        (code === "Af"
          ? "모든 달 60 mm 이상"
          : `최소 강수량 ${dry} mm와 몬순 기준 ${decimal(100 - total / 25)} mm 비교 · ` +
            (code === "Am"
              ? "기준 이상"
              : code === "Aw"
                ? "겨울 건조"
                : "여름 건조")),
      B: `건조 한계의 절반 ${decimal(threshold / 2)} mm ${code.startsWith("BW") ? "미만 · 사막" : "이상 · 스텝"} / 연평균 18°C ${mean >= 18 ? "이상" : "미만"}`,
      E:
        "최난월 10°C 미만 · " +
        (high < 0 ? "0°C 미만으로 빙설" : "0°C 이상으로 툰드라"),
    }[code[0]] ||
    `최한월 −3°C ${low >= -3 ? "이상 · 온대" : "미만 · 냉대"} / ${code[1] === "s" ? "여름 최소가 40 mm 미만이고 겨울 최대의 ⅓ 미만" : code[1] === "w" ? "겨울 최소가 여름 최대의 ⅒ 미만" : "뚜렷한 건기 없음"}${code.startsWith("Cf") ? (high >= 22 ? " · 최난월 22°C 이상" : ` · 최난월 22°C 미만, 10°C 이상 ${rows[0].filter((v) => v >= 10).length}개월`) : ""}`;
  return (
    stats(
      ["최한월", "최난월", "연강수량"],
      [low + "°C", high + "°C", total + " mm"],
    ) +
    (hidden
      ? "<p>기온과 강수량을 근거로 기후 기호를 추론해 보세요.</p>"
      : `<details ${expanded ? "open" : ""}><summary>쾨펜 판독　<b>${code}</b></summary><ol>
<li>연평균 ${decimal(mean)}°C · 최난월 10°C 미만이면 한대</li>
<li>여름 반년(${south ? "10~3" : "4~9"}월) ${s} mm, 겨울 반년 ${w} mm<br>건조 한계 ${decimal(threshold)} mm = 20 × 연평균 기온 + ${Math.round(threshold - 20 * mean)} (여름 70% 이상 +280, 겨울 70% 이상 +0, 그 외 +140) · 한대 제외 후 한계 미만이면 건조</li>
<li>월 강수 범위 · 여름 ${sd}~${sw}, 겨울 ${wd}~${ww} mm<br>${reason}</li></ol><small>수업용 간이 판정 · C/D 경계 −3°C, Cf만 여름 기온 세분</small></details>`)
  );
}
function popPage() {
  return panels(
    '<div id="plot"></div>',
    `<h3>시대와 인구 이동</h3>${choices(
      shapes.map((s) => s[0]),
      shape,
      "shape",
    )}${range("birth", "조출생률", birth, 5, 45, "‰")}${range("life", "기대 수명", life, 45, 90, "세")}<hr><div id="readout"></div>`,
  );
}
function trendPage() {
  return panels(
    '<div id="plot" class="drag"></div><small>왼쪽 축은 인구 천 명당 연간 출생·사망, 오른쪽은 초기 총인구 100 기준입니다. 파란 음영은 자연 증가, 붉은 음영은 자연 감소입니다.</small>',
    `<h3>단계 선택</h3>${choices(
      stages.map((_, i) => i + 1 + "단계"),
      Math.min(4, Math.floor(year / 20)),
      "stage",
    )}${range("year", "경과 시간", year, 0, 100, "년")}<p>그래프를 좌우로 드래그해 보세요.</p><div id="readout"></div>${button("trap", "시험 함정 강조", trap)}${trap ? "<p>출생률 급락은 3단계입니다. 이 모형에서는 80년에 두 비율이 같아지고, 이후 사망률이 더 높아져 총인구가 감소합니다. 순이동은 0으로 가정합니다.</p>" : ""}`,
  );
}
function mapPage() {
  return panels(
    `<div class="row"><h3>등고선 지도</h3><small>2 km × 800 m · 간격 ${interval} m</small></div><div id="map" class="drag"></div><div class="row"><h3>A–B 단면</h3><small>높이 (m)</small></div><div id="profile"></div>`,
    `<h3>지형 선택</h3>${choices(terrains, kind, "kind")}<p>지도 위를 드래그해 A에서 B까지 선을 그리세요. 끝점도 옮길 수 있어요.</p>${range("zoom", "수직 과장", zoom, 1, 3, "배")}<div class="choices">${button("steep", "급경사 표시", steep)}${button("water", "계곡 하천 표시", water)}</div><small>급경사 예시 기준은 경사율 절댓값 40% 이상입니다. 하천 표시는 계곡 모형을 엽니다.</small><hr><div id="readout"></div>${button("center", "↺　가로 단면 복원")}`,
  );
}
function update() {
  if (tab === 0) {
    $("#plot").innerHTML = weather(rows, month);
    $("#readout").innerHTML = explain();
    $("#dist").innerHTML = distribution(hidden ? null : climate(rows, south).code);
  } else if (tab === 1) {
    const { bars, stats: v } = pyramid(shape, birth, life);
    const previous = $$("#plot .bar");
    $("#plot").innerHTML = population(bars);
    if (
      (previous.length || animateBars) &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      $$("#plot .bar").forEach((el, i) => {
        const old = previous[i]?.querySelector("rect").width.baseVal.value || 1;
        const ratio = old / el.querySelector("rect").width.baseVal.value;
        el.animate(
          [{ transform: "scaleX(" + ratio + ")" }, { transform: "scaleX(1)" }],
          { duration: 190, easing: "ease-out" },
        );
      });
    }
    animateBars = false;
    $("#readout").innerHTML =
      stats(
        [
          "0~14세",
          "15~64세",
          "65세 이상",
          "유소년 부양비",
          "노년 부양비",
          "총부양비",
        ],
        v.map((x, i) => decimal(x) + (i < 3 ? "%" : "")),
      ) +
      `<p>노령화지수　<b>${decimal(v[6])}</b></p><small>부양비는 생산연령 인구 100명당, 노령화지수는 유소년 100명당 노년 인구입니다.</small><p>기본형 · ${shapes[shape][3]}</p>`;
  } else if (tab === 2) {
    const { b, d, g, population, k } = transition()[year];
    $("#plot").innerHTML = trend(year, trap);
    document
      .querySelectorAll("[data-act^=stage]")
      .forEach((el, i) => el.setAttribute("aria-pressed", i === k));
    $("#readout").innerHTML =
      `<h3>${k + 1}단계 · ${stages[k]}</h3>` +
      stats(
        ["출생률", "사망률", "자연증가율"],
        [b, d, g].map((x) => decimal(x) + "‰"),
      ) +
      `<p>총인구 지수　<b>${decimal(population)}</b></p>`;
  } else if (tab === 3) {
    const result = terrain(kind, a, b, zoom, steep, water);
    $("#map").innerHTML = result.map;
    $("#profile").innerHTML = result.profile;
    $("#readout").innerHTML =
      stats(
        ["수평 거리", "최대 경사율", "높이 차 B−A"],
        [
          Math.round(result.length) + " m",
          decimal(result.max) + "%",
          Math.round(result.end - result.start) + " m",
        ],
      ) + "<p>경사율 = 높이 변화 ÷ 수평 거리 × 100</p>";
  }
}
const questions = [
  [
    () => weather(climates.Cs),
    "북반구의 이 지역에서 건조한 계절은?",
    ["겨울", "여름", "연중 고르게 습윤"],
    1,
    "기온이 가장 높은 달의 막대 길이를 보세요.",
    "7월 강수량은 3 mm로 겨울 최다우월의 ⅓보다 적고 40 mm 미만입니다.",
  ],
  [
    () => population(pyramid(2, 7, 84).bars),
    "이 인구 구조에서 유소년 인구가 더 줄고 노년 인구가 일정하다면?",
    ["노령화지수 상승", "노령화지수 하락", "노령화지수 불변"],
    0,
    "노령화지수의 분모는 0~14세 인구입니다.",
    "노년 인구를 유소년 인구로 나누고 100을 곱합니다. 분모가 작아져 지수가 커집니다.",
  ],
  [
    () => trend(50),
    "출생률이 가장 빠르게 하락하는 단계는?",
    ["2단계", "4단계", "3단계"],
    2,
    "붉은 선의 기울기를 비교하세요.",
    "2단계에는 사망률이, 3단계에는 출생률이 크게 떨어집니다.",
  ],
  [
    () => {
      const t = terrain(1, [130, 400], [1870, 400], 1, false, false);
      return (
        t.map + "<small>등고선 간격 50 m · 단면 높이 (m)</small>" + t.profile
      );
    },
    "두 봉우리 사이의 낮은 고개는?",
    ["안부", "단층애", "삼각주"],
    0,
    "두 정상 사이에서 단면이 다시 낮아져요.",
    "두 봉우리를 잇는 능선에서 상대적으로 낮아진 부분을 안부라고 합니다.",
  ],
  [
    () => trend(90),
    "순이동이 0일 때 표시선 시점의 총인구 변화는?",
    ["증가", "감소", "일정"],
    1,
    "사망률과 출생률의 크기를 비교하세요.",
    "5단계의 표시선에서 사망률이 출생률보다 높아 자연 감소합니다.",
  ],
];
function quizPage() {
  const [chart, title, options, right, clue, why] = questions[question],
    choice = answers[question],
    done = choice !== undefined;
  return panels(
    chart(),
    `<small>문항 0${question + 1} / 05　·　교사 확인 필요 (원문 미대조)</small><h3>${title}</h3><div class="options">${options.map((o, i) => button("answer" + i, o, i === choice)).join("")}</div>${done ? `<p role="status">${choice === right ? "정답입니다." : "다시 확인해 보세요."} 정답은 ‘${options[right]}’입니다.</p><p>${why}</p>${question === 4 ? `<h2>5문항 중 ${answers.filter((v, i) => v === questions[i][3]).length}개 정답</h2>${button("retry", "다시 풀기")}` : button("next", "다음 문항 →")}` : button("hint", "단서 보기", hint) + (hint ? "<p>" + clue + "</p>" : "")}`,
  );
}
function reset() {
  rows = structuredClone(climates[key]);
  if (south) rows = flip(rows);
}
document.onclick = (e) => {
  const target = e.target.closest("button");
  if (e.target.closest("summary")) expanded = !$("details").open;
  if (!target) return;
  if (target.dataset.tab) {
    tab = +target.dataset.tab;
    render();
    return;
  }
  if (!target.dataset.act) return;
  const [, id, n] = target.dataset.act.match(/([a-z]+)(\d*)/),
    i = +n;
  switch (id) {
    case "preset":
      key = Object.keys(climates)[i];
      reset();
      break;
    case "reset":
      reset();
      break;
    case "hide":
      hidden = !hidden;
      break;
    case "hem":
      if (+south !== i) {
        rows = flip(rows);
        south = !!i;
      }
      break;
    case "month":
      month = i;
      break;
    case "shape":
      animateBars = true;
      shape = i;
      [, birth, life] = shapes[i];
      break;
    case "stage":
      year = i * 20 + 10;
      break;
    case "trap":
      trap = !trap;
      break;
    case "kind":
      kind = i;
      water = false;
      break;
    case "center":
      a = [130, 400];
      b = [1870, 400];
      break;
    case "steep":
      steep = !steep;
      break;
    case "water":
      water = !water;
      kind = 2;
      break;
    case "hint":
      hint = !hint;
      break;
    case "answer":
      if (answers.length === question) answers.push(i);
      break;
    case "next":
      question++;
      hint = false;
      break;
    case "retry":
      question = 0;
      answers = [];
      hint = false;
      break;
  }
  render();
  document
    .querySelector('[data-act="' + id + n + '"]')
    ?.focus({ preventScroll: true });
};
document.oninput = ({ target: t }) => {
  const v = +t.value;
  $("#" + t.id + "Out").textContent = v + t.dataset.unit;
  switch (t.id) {
    case "temp":
      rows[0][month] = v;
      break;
    case "rain":
      rows[1][month] = v;
      break;
    case "birth":
      birth = v;
      break;
    case "life":
      life = v;
      break;
    case "year":
      year = v;
      break;
    case "zoom":
      zoom = v;
      break;
  }
  update();
};
const clamp = (v, max) => Math.min(max, Math.max(0, v));
document.onpointerdown = (e) => {
  const el = e.target.closest(".drag");
  if (!el || !e.isPrimary) return;
  el.setPointerCapture(e.pointerId);
  const box = el.querySelector("svg").getBoundingClientRect();
  const point = (p) => [
    2000 * clamp((p.clientX - box.left) / box.width, 1),
    800 * clamp((p.clientY - box.top) / box.height, 1),
  ];
  const start = point(e),
    radius = (2000 * 28) / box.width;
  const handle =
    distance(a, start) < radius
      ? "a"
      : distance(b, start) < radius
        ? "b"
        : "new";
  el.onpointermove = (p) => {
    if (tab === 2) {
      const W = compact.matches ? 410 : 720;
      year = Math.round(
        clamp((((point(p)[0] * W) / 2000 - 42) * 100) / (W - 94), 100),
      );
      $("#year").value = year;
      $("#yearOut").textContent = year + "년";
    } else {
      const next = point(p),
        A = handle === "a" ? next : handle === "b" ? a : start,
        B = handle === "a" ? b : next;
      if (distance(A, B) < 180) return;
      a = A;
      b = B;
    }
    update();
  };
  if (tab === 2) el.onpointermove(e);
  el.onpointerup = el.onpointercancel = () => (el.onpointermove = null);
};
compact.addEventListener("change", render);
render();
