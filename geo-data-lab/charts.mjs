import { series, interval, elevation, section, transition, koppenZone } from "./model.mjs";
import { GLOBE_PATH, LAND_PATH, ZONE_PATHS, ZONE_CODES, PARALLELS, edge } from "../shared/equal-earth/equal-earth.mjs";
export const compact = matchMedia("(max-width: 650px)");
const ink = "var(--ink)",
  blue = "var(--blue)",
  red = "var(--red)",
  green = "var(--green)",
  grid = "var(--grid)";
const line = (x, y, X, Y, c = grid, w = 1) =>
  `<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="${w}"/>`;
const label = (x, y, t, c = ink) =>
  `<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" dominant-baseline="central">${t}</text>`;
const rect = (x, y, w, h, c, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const path = (points, c, w = 3, fill = "none") =>
  `<path d="M${points.join(" L")}" stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round"/>`;
const svg = (W, H, body, title) =>
  `<svg role="img" aria-label="${title}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
const legend = (a, b, d = "") =>
  `<div class="legend"><span>${a}</span><span>${b}</span>${d}</div>`;
const width = () => (compact.matches ? 410 : 720);
export function weather([t, p], month = -1) {
  const W = width(),
    step = (W - 96) / 12,
    X = (i) => 45 + step * (i + 0.5),
    Y = (v) => 330 - v * 0.75,
    T = (v) => 30 + (40 - v) * 3.75;
  let body = series(
    9,
    (i) =>
      line(45, Y(50 * i), W - 51, Y(50 * i)) +
      label(20, Y(50 * i), i * 10 - 40, red) +
      label(W - 23, Y(50 * i), i * 50, blue),
  ).join("");
  body += line(45, T(0), W - 51, T(0), ink, 1.3);
  body += t
    .map(
      (v, i) =>
        rect(
          X(i) - step * 0.35,
          Y(p[i]),
          step * 0.7,
          p[i] * 0.75,
          i === month ? blue : "var(--bar)",
          3,
        ) + label(X(i), 356, i + 1, i === month ? red : ink),
    )
    .join("");
  body +=
    path(
      t.map((v, i) => [X(i), T(v)]),
      red,
      4,
    ) +
    t
      .map(
        (v, i) =>
          `<circle cx="${X(i)}" cy="${T(v)}" r="${month === i ? 7 : 4}" fill="var(--card)" stroke="${red}" stroke-width="3"/>`,
      )
      .join("");
  return (
    legend("기온 (°C)", "강수량 (mm)", "<small>가로축 · 월</small>") +
    svg(W, 377, body, "월별 기온과 강수량")
  );
}
export function population(bars) {
  const W = width(),
    mid = W / 2,
    span = mid - 54,
    limit = Math.ceil(Math.max(...bars.flat())),
    scale = span / limit;
  let body = "";
  for (let side of [-1, 1])
    for (let j = 1; j <= 2; j++) {
      const x = mid + side * (34 + (span * j) / 2);
      body += line(x, 5, x, 506) + label(x, 529, (limit * j) / 2);
    }
  bars.forEach((pair, i) => {
    const y = 483 - 28 * i;
    body += label(mid, y + 9, i === 17 ? "85+" : i * 5 + "–" + (5 * i + 4));
    pair.forEach(
      (v, j) =>
        (body += `<g class="bar" style="transform-origin:${mid + (j ? 34 : -34)}px 0"><title>${v.toFixed(2)}%</title>${rect(j ? mid + 34 : mid - 34 - scale * v, y, scale * v, 18, j ? blue : red, 3)}</g>`),
    );
  });
  return (
    legend("남성", "여성", "전체 인구 대비 %") +
    svg(W, 550, body + label(mid, 529, "세"), "성별·5세 계급별 인구 비중")
  );
}
const data = transition();
export function trend(i, trap = false) {
  const W = width(),
    X = (j) => 42 + ((W - 94) * j) / 100,
    Y = (v) => 330 - v * 7,
    P = (v) => 330 - v * 1.12;
  let body = "";
  for (let j = 0; j <= 4; j++) {
    body +=
      rect(
        X(20 * j),
        44,
        X(20) - 42,
        286,
        j === data[i].k ? "var(--wash)" : "transparent",
      ) +
      label(X(20 * j + 10), 22, j + 1 + "단계") +
      line(X(20 * j), 44, X(20 * j), 330);
    body +=
      line(42, Y(10 * j), W - 52, Y(10 * j)) +
      label(19, Y(j * 10), 10 * j) +
      label(W - 24, P(60 * j), 60 * j, green);
  }
  for (const [a, b, c] of [
    [0, 81, blue],
    [80, 101, red],
  ]) {
    const part = data.slice(a, b);
    body +=
      '<g opacity=".19">' +
      path(
        [
          ...part.map((p, j) => [X(a + j), Y(p.b)]),
          ...part.map((p, j) => [X(a + j), Y(p.d)]).reverse(),
        ],
        "none",
        0,
        c,
      ) +
      "</g>";
  }
  for (const [key, color, f] of [
    ["b", red, Y],
    ["d", blue, Y],
    ["population", green, P],
  ])
    body += path(
      data.map((p, j) => [X(j), f(p[key])]),
      color,
      4,
    );
  if (trap)
    body += `<g opacity=".8" stroke-dasharray="6 4">${line(X(40), Y(39), X(60), Y(13), ink, 6) + line(X(80), 44, X(80), 330, red, 5)}</g>`;
  body += line(X(i), 42, X(i), 330, ink, 2) + label(W / 2, 358, "시간 →");
  return (
    legend("출생률 (‰)", "사망률 (‰)", "<b>총인구 지수 ↗</b>") +
    svg(W, 378, body, "출생률·사망률은 왼쪽 축, 총인구는 오른쪽 축")
  );
}
// Interpolate each contour crossing along the edges of a 10 m cell.
const maps = new Map();
function contours(k) {
  if (maps.has(k)) return maps.get(k);
  let html = rect(0, 0, 2000, 800, "var(--wash)");
  const rows = series(81, (j) =>
    series(201, (i) => elevation(k, i * 10, j * 10)),
  );
  for (let h = interval; h <= 550; h += interval) {
    let d = "";
    for (let j = 0; j < 80; j++)
      for (let i = 0; i < 200; i++) {
        const z = [
          rows[j][i],
          rows[j][i + 1],
          rows[j + 1][i + 1],
          rows[j + 1][i],
        ];
        const corners = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ];
        let n = 0;
        for (let a = 0; a < 4; a++) {
          const b = (a + 1) % 4;
          if (z[a] < h === z[b] < h) continue;
          const f = (h - z[a]) / (z[b] - z[a]);
          d +=
            (n++ % 2 ? "L" : "M") +
            corners[a].map((v, m) =>
              Math.round(10 * ((m ? j : i) + v + f * (corners[b][m] - v))),
            );
        }
      }
    html += `<path d="${d}" fill="none" stroke="var(--earth)" stroke-width="${h % 100 ? 2 : 4}"/>`;
  }
  maps.set(k, html);
  return html;
}
export function terrain(k, a, b, zoom, steep, water) {
  const { length, points, max } = section(k, a, b);
  let map = contours(k);
  if (water && k === 2)
    map += path(
      series(81, (j) => [1000 + 100 * Math.sin(j / 16), j * 10]),
      blue,
      16,
    );
  map += line(...a, ...b, red, 10);
  for (const [pt, t] of [
    [a, "A"],
    [b, "B"],
  ]) {
    const [x, y] = pt;
    map += `<circle cx="${x}" cy="${y}" r="25" fill="${red}"/>`;
    const cx = x < 150 ? x + 90 : x - 90,
      cy = y < 140 ? y + 80 : y - 80;
    map += `<circle cx="${cx}" cy="${cy}" r="57" fill="${ink}"/><g style="font-size:80px">${label(cx, cy, t, "var(--card)")}</g>`;
  }
  const W = width(),
    scale = (W - 80) / Math.max(length, 1400),
    X = (i) => 55 + (i * length * scale) / 200;
  const top = Math.ceil(Math.max(...points.map((p) => p.h)) / 100) * 100;
  const Y = (h) => 24 + (top - h) * zoom * scale;
  let profile = "";
  for (let h = 0; h <= top; h += 100 * zoom * scale < 25 ? 200 : 100)
    profile += label(25, Y(h), h) + line(55, Y(h), W - 15, Y(h));
  const coords = points.map((p, i) => [X(i), Y(p.h)]);
  profile +=
    path([[55, Y(0)], ...coords, [X(200), Y(0)]], "none", 0, "var(--fill)") +
    path(coords, green);
  points.forEach((p, i) => {
    if (i && steep && Math.abs(p.slope) >= 40) {
      profile += line(...coords[i - 1], ...coords[i], red, 5);
      map += line(points[i - 1].x, points[i - 1].y, p.x, p.y, "#edaf42", 14);
    }
    if (
      k === 2 &&
      water &&
      Math.abs(p.x - 1000 - 100 * Math.sin(p.y / 160)) < 7
    )
      profile += `<circle cx="${X(i)}" cy="${Y(p.h)}" r="6" fill="${blue}"/>`;
  });
  profile += label(55, Y(0) + 23, "A") + label(X(200), Y(0) + 23, "B");
  return {
    map: svg(2000, 800, map, "등고선 지도와 단면선"),
    profile: svg(W, Y(0) + 42, profile, "단면 높이 (m)"),
    length,
    max,
    start: points[0].h,
    end: points.at(-1).h,
  };
}

/* 쾨펜 기후 분포 미니 세계지도: 공용 Equal Earth 도법(150°E 중심, 넓이가 맞는 지도)에
   지금 판독한 기호와 같은 갈래의 개략 분포를 강조한다. */
const ZONE_NAMES = {
  Af: "열대 우림(Af)", Aw: "사바나(Aw)", BWh: "열대 사막(BWh)", BS: "스텝(BS)",
  Cs: "지중해성(Cs)", Cfb: "서안 해양성(Cfb)", Cfa: "온대 남동 해안(Cfa)",
  Cwa: "온대 계절풍(Cwa)", Dfb: "냉대 습윤(Dfb)", ET: "툰드라(ET)", EF: "빙설(EF)", H: "고산(H)",
};
/* 공용 개략 분포에는 없는 갈래 안내: 차가운 사막(BWk)·겨울 건조 냉대(Dw)는 뺐고, 그 지역(예: 서울)은 칠해지지 않는다. */
const OMIT_NOTE = "교육용으로 단순하게 그린 개략 지도에는 차가운 사막(BWk)과 겨울 건조 냉대(Dw, 서울·동북아) 갈래가 빠져 있어 그 지역은 안 칠해 보여요.";
export function distribution(code) {
  const zone = code ? koppenZone(code) : null;
  const paths = ZONE_CODES.map(
    (k) =>
      `<path d="${ZONE_PATHS[k]}" data-zone="${k}" fill-rule="evenodd" fill="${k === zone ? "var(--green)" : "var(--fill)"}"${k === zone ? ' class="on"' : ""}/>`,
  ).join("");
  const lines = PARALLELS.map(([, lat]) => {
    const [half, y] = edge(lat);
    return `<path d="M${(180 - half).toFixed(1)} ${y.toFixed(1)}H${(180 + half).toFixed(1)}" fill="none" stroke="var(--muted)" stroke-width="${lat === 0 ? 2 : 1.1}" stroke-dasharray="${lat ? "4 3" : ""}" opacity="${lat === 0 ? 0.6 : 0.35}"/>`;
  }).join("");
  const body =
    `<g transform="translate(0 5)"><path d="${GLOBE_PATH}" fill="var(--wash)" stroke="var(--grid)" stroke-width="1"/>` +
    `<g transform="scale(.1)"><path d="${LAND_PATH}" fill="var(--card)" stroke="var(--grid)" stroke-width="7"/>${paths}</g>${lines}</g>`;
  const caption = zone
    ? `<b>${code}</b> 기호가 나타나는 개략 분포 — ${ZONE_NAMES[zone]}${zone !== code ? ` 갈래로 표시` : ``}`
    : `기후 기호를 숨긴 동안에는 분포를 칠하지 않았어요. 정답 보기를 누르면 그 기호가 나타나는 곳을 칠해 줄게요.`;
  const note =
    zone && zone !== code
      ? `간이 판정 기호 ${code}는 공용 개략 지도에 따로 없어 가까운 갈래(${ZONE_NAMES[zone]})로 묶어 칠했어요.`
      : `넓이가 실제와 같은 Equal Earth 도법 · 땅 윤곽 Natural Earth 1:110m · 분포는 교육용 개략도예요.`;
  return (
    `<div class="dist-head"><h3>쾨펜 기후 분포 지도</h3><small>Equal Earth 도법 · 넓이가 실제와 같은 지도</small></div>` +
    `<p class="dist-cap">${caption}</p>` +
    svg(360, 187, body, `쾨펜 기후 분포 세계지도${zone ? `, 강조한 기후 갈래 ${zone}` : ""}`) +
    `<p class="dist-note">${note}</p>` +
    `<p class="dist-note">${OMIT_NOTE}</p>`
  );
}
