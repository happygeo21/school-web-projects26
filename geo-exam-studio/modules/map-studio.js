import { world, korea } from "../data/geography.js";
import { $, field, parse, esc } from "./core.js";
import {
  base,
  frame,
  projection,
  pointer,
  label,
  outputs,
  bindOutput,
  pattern,
  patterns,
  clamp,
} from "./map-core.js";
const kinds = ["단계구분도", "도형표현도", "등치선도", "유선도"];
export function breaks(values, n, manual = "") {
  if (!values.length || values.some((x) => !Number.isFinite(x)))
    throw Error("유효한 값 필요");
  if (manual.trim()) {
    const cells = manual.split(","),
      xs = cells.map(Number);
    if (
      xs.length !== n - 1 ||
      xs.some(
        (v, i) =>
          !cells[i].trim() || !Number.isFinite(v) || (i && v <= xs[i - 1]),
      )
    )
      throw Error("경계값 " + (n - 1) + "개를 작은 순으로 입력하세요.");
    return xs;
  }
  const min = Math.min(...values),
    max = Math.max(...values);
  return min === max
    ? []
    : Array.from(
        { length: n - 1 },
        (_, i) => min + ((max - min) * (i + 1)) / n,
      );
}
export const grade = (v, limits) => limits.filter((x) => v >= x).length;
function gridSample(kr) {
  const xs = kr ? [124, 126, 128, 130, 132] : [-175, -90, 0, 90, 175],
    ys = kr ? [39, 37, 35, 33, 31] : [80, 40, 0, -40, -80];
  return [
    ["위도/경도", ...xs],
    ...ys.map((y, i) => [
      y,
      ...xs.map((x, j) => 50 - 4 * (i - 2) ** 2 - 5 * (j - 2) ** 2 + j * 2),
    ]),
  ].join("\n");
}
function example(o) {
  const kr = o.area === "한국",
    list = kr
      ? korea
      : world.filter((r) =>
          "USA JPN CHN IND AUS BRA FRA KOR RUS EGY CAN DEU ZAF"
            .split(" ")
            .includes(r.code),
        );
  if (o.kind === kinds[2]) return gridSample(kr);
  if (o.kind === kinds[3])
    return (
      "출발,도착,이동량\n" +
      (kr
        ? "서울,부산,55\n강원,제주,25\n광주,대구,34"
        : "FRA,EGY,45\nBRA,USA,25\nIND,AUS,38")
    );
  return (
    "지역,값\n" +
    list.map((r, i) => r.name + "," + (((i * 37) % 95) + 8)).join("\n")
  );
}
export function intersect(triangle, t) {
  const high = [],
    cross = [];
  triangle.forEach((p, i) => {
    const q = triangle[(i + 1) % 3];
    if (p[2] >= t) high.push(p);
    if (p[2] >= t !== q[2] >= t) {
      const k = (t - p[2]) / (q[2] - p[2]),
        point = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      high.push(point);
      cross.push(point);
    }
  });
  return { high, cross };
}
function contours(o, rows, head) {
  const xs = head.slice(1).map(Number),
    ys = rows.map((r) => +r[0]),
    values = rows.flatMap((r) => r.slice(1).map(Number));
  const valid = (a) =>
    a.length >= 2 &&
    a.every((x, i) => !i || (x - a[i - 1]) * (a[1] - a[0]) > 0);
  const step = +o.interval;
  if (
    !valid(xs) ||
    !valid(ys) ||
    xs.some((x) => Math.abs(x) > 180) ||
    ys.some((y) => Math.abs(y) > 90) ||
    head.slice(1).some((x) => !x) ||
    [...xs, ...ys, ...values].some((x) => !Number.isFinite(x)) ||
    !(step > 0) ||
    !Number.isInteger(+o.major) ||
    +o.major < 1
  )
    throw Error(
      "격자 좌표는 순서대로, 간격은 양수, 주곡선 주기는 양의 정수로 입력하세요.",
    );
  const min = Math.min(...values),
    max = Math.max(...values),
    first = Math.floor(min / step),
    last = Math.floor(max / step);
  if (last === first)
    throw Error(
      "격자 값의 범위 안에 등치선이 없습니다. 간격을 줄이거나 값을 확인하세요.",
    );
  if (
    !Number.isSafeInteger(first) ||
    !Number.isSafeInteger(last) ||
    last - first > 60 ||
    values.length > 3600
  )
    throw Error("격자점 3600개, 등치선 60단계 이내로 조정하세요.");
  const { sx, sy, lat, lon } = projection(o);
  const grid = rows.map((r, i) =>
    xs.map((x, j) => [
      400 + (x - lon) * sx,
      300 + (lat - ys[i]) * sy,
      +r[j + 1],
    ]),
  );
  const xy = ([x, y]) => x.toFixed(2) + "," + y.toFixed(2);
  let fill = "",
    lines = "";
  for (let t = first; t <= last; t++) {
    let band = "",
      segments = "";
    for (let i = 1; i < ys.length; i++)
      for (let j = 1; j < xs.length; j++) {
        const a = grid[i - 1][j - 1],
          b = grid[i - 1][j],
          c = grid[i][j],
          d = grid[i][j - 1];
        for (const tri of [
          [a, b, c],
          [a, c, d],
        ]) {
          const { high, cross } = intersect(tri, t * step);
          if (high.length > 2 && o.shade === "채우기")
            band += "M" + high.map(xy).join(" ") + "Z";
          if (cross.length === 2) segments += "M" + cross.map(xy).join(" ");
        }
      }
    const gray = Math.round(
      245 - ((t - first) / Math.max(1, last - first)) * 125,
    );
    if (band) fill += `<path d="${band}" fill="rgb(${gray},${gray},${gray})"/>`;
    if (segments)
      lines += `<path d="${segments}" stroke="#151515" fill="none" stroke-width="${t % o.major === 0 ? 2.3 : 0.8}"/>`;
  }
  const content = fill + lines;
  return (
    `<g clip-path="url(#frame)">${content}${lon === 180 ? `<g transform="translate(${360 * sx} 0)">${content}</g>` : ""}</g>` +
    base(o, () => "none") +
    `<text x="400" y="536">범위 ${min} ~ ${max} · 간격 ${step} · 굵은 선 ${+(step * o.major).toPrecision(6)} 간격</text>`
  );
}
const o = {
  area: "한국",
  center: "대서양",
  kind: kinds[0],
  title: "지역별 분포",
  source: "수업용 가상 자료",
  classes: "5",
  manual: "",
  paint: "1",
  texture: "회색",
  shape: "원",
  interval: 5,
  major: 2,
  shade: "채우기",
  legend: [22, 68],
  colors: {},
  data: "",
};
o.data = example(o);
// Choropleth and proportional symbols share one area/value table.
const sheets = new Map();
const sheetKey = () => o.area + Math.max(1, kinds.indexOf(o.kind));
// Reserve outer lanes for Korea so dense capital-region labels never cover symbols.
export function koreaLabels(points) {
  const offsets = [];
  for (const side of [-1, 1]) {
    const lane = points
      .map(([x, y], i) => ({ x, y, i }))
      .filter((p) => (p.x < 400 ? -1 : 1) === side)
      .sort((a, b) => a.y - b.y);
    let prev = 30;
    lane.forEach(({ x, y, i }, j) => {
      const center = clamp(y, prev + 28, 540 - 28 * (lane.length - j - 1));
      offsets[i] = [400 + side * 260 - x, center - y];
      prev = center;
    });
  }
  return offsets;
}
function draw() {
  const [head, ...rows] = parse(o.data),
    k = kinds.indexOf(o.kind);
  if (!rows.length) throw Error("헤더와 데이터 행이 필요합니다.");
  for (const r of rows)
    if (
      r.length !== (k === 2 ? head.length : k === 3 ? 3 : 2) ||
      r.some((v) => !v)
    )
      throw Error(r.line + "행 · 빈칸 또는 열 개수를 확인하세요.");
  if (k === 2) return frame(o, contours(o, rows, head));
  const { project, sx, sy } = projection(o),
    records = o.area === "한국" ? korea : world;
  function lookup(name, line) {
    const alias =
      {
        중국: "CHN",
        한국: "KOR",
        호주: "AUS",
        북한: "PRK",
        충북: "KR-43",
        충남: "KR-44",
        경북: "KR-47",
        경남: "KR-48",
        전남: "KR-46",
        전라북도: "KR-45",
        강원도: "KR-42",
      }[name] || name;
    const list = records.filter(
      (r) =>
        r.code === alias ||
        r.name === name ||
        (o.area === "한국" && r.name.startsWith(name)),
    );
    if (list.length !== 1) throw Error(line + "행 · 지역 확인 " + name);
    return list[0];
  }
  const data = rows.map((r) => {
    const v = +r.at(-1);
    if (!Number.isFinite(v) || (k && v < 0))
      throw Error(r.line + "행 · 수치 확인");
    return {
      region: lookup(r[0], r.line),
      to: k === 3 && lookup(r[1], r.line),
      v,
    };
  });
  const values = data.map((d) => d.v),
    max = Math.max(...values) || 1;
  if (k !== 3 && new Set(data.map((d) => d.region.code)).size !== rows.length)
    throw Error("중복 지역을 확인하세요.");
  if (k === 0) {
    const limits = breaks(values, +o.classes, o.manual),
      n = limits.length + 1;
    const byCode = Object.fromEntries(
      data.map((d) => [d.region.code, grade(d.v, limits)]),
    );
    let defs = "",
      legend = "";
    for (let i = 0; i < n; i++) {
      const gray = Math.round(235 - (185 * i) / Math.max(n - 1, 1));
      const bg = `rgb(${gray},${gray},${gray})`,
        style = o.texture === "회색" ? "단색" : patterns[i % 4];
      const swatch = pattern("l" + i, bg, style);
      defs +=
        swatch +
        pattern("a" + i, bg, style).replace(
          "<pattern ",
          `<pattern patternTransform="scale(${1 / sx} ${-1 / sy})" `,
        );
      const caption =
        n === 1
          ? "동일 값"
          : i
            ? +limits[i - 1].toPrecision(6) + " 이상"
            : +limits[0].toPrecision(6) + " 미만";
      legend += `<rect x="9" y="${8 + i * 25}" width="22" height="17" fill="url(#l${i})" stroke="black"/><text x="40" y="${22 + i * 25}" font-size="13" text-anchor="start">${caption}</text>`;
    }
    const map = base(
      o,
      (r) => {
        const level = o.colors[r.code] ?? byCode[r.code];
        return level == null ? "white" : `url(#a${Math.min(n - 1, level)})`;
      },
      defs,
    );
    return frame(
      o,
      map +
        `<g id="legend" transform="translate(${o.legend.join(" ")})"><rect width="155" height="${n * 25 + 10}" fill="white" stroke="#555"/>${legend}</g>`,
    );
  }
  let art = base(o),
    labels = "";
  if (k === 1) {
    data.sort((a, b) => b.v - a.v);
    const points = data.map((d) => project(d.region.point));
    const offsets = o.area === "한국" ? koreaLabels(points) : [];
    const used = points.map((p) => [...p, 16, 16]);
    for (const [i, { region, v }] of data.entries()) {
      const pt = project(region.point),
        [x, y] = pt,
        r = 23 * Math.sqrt(v / max),
        h = (60 * v) / max;
      if (v)
        art += `<g fill="#777" fill-opacity=".65" stroke="#111">${o.shape === "원" ? `<circle cx="${x}" cy="${y}" r="${r}"/>` : `<rect x="${x - 6}" y="${y - h}" width="12" height="${h}"/>`}</g>`;
      labels += label(region.name + " " + v, pt, used, "직선", i, offsets[i]);
    }
  } else {
    art +=
      '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z"/></marker></defs>';
    for (const { region, to, v } of data) {
      if (region === to) throw Error("출발과 도착 지역을 다르게 선택하세요.");
      const [x, y] = project(region.point),
        [u, w] = project(to.point);
      const dx =
        o.area === "세계" && Math.abs(x - u) > 180 * sx
          ? Math.sign(x - u) * 360 * sx
          : 0;
      const dest = u + dx;
      if (v)
        for (const shift of dx ? [0, -dx] : [0])
          art += `<g clip-path="url(#frame)"><path transform="translate(${shift} 0)" d="M${x} ${y}Q${(x + dest) / 2 + (w - y) * 0.2} ${(y + w) / 2 - (dest - x) * 0.2} ${dest} ${w}" fill="none" stroke="#111" stroke-width="${(7 * v) / max}" marker-end="url(#arrow)"/></g>`;
    }
    labels = `<text x="400" y="550" font-size="13">선 굵기 ∝ 이동량 · 최댓값 ${max}</text>`;
  }
  return frame(o, art + labels);
}
export function mapStudio(app) {
  const k = kinds.indexOf(o.kind),
    f = (t, key, type) => field(t, key, o[key], type);
  app.work.innerHTML = `<div class="cartography"><div class="card">${f("통계 지도", "kind", kinds)}<div class="grid">${f("범위", "area", ["한국", "세계"])}${f("세계 중심", "center", ["대서양", "태평양"])}
${k === 0 ? f("등급 수", "classes", ["3", "4", "5", "6", "7"]) + f("표현", "texture", ["회색", "무늬"]) + f("클릭 칠하기", "paint", Array.from({ length: +o.classes }, (_, i) => String(i + 1)).concat("자동")) : k === 1 ? f("비례 기호", "shape", ["원", "막대"]) : k === 2 ? f("간격", "interval", "number") + f("주곡선 주기", "major", "number") + f("음영", "shade", ["채우기", "선만"]) : ""}</div>
${k === 0 ? f("수동 경계값 · 쉼표 구분 (비우면 등간격)", "manual") : ""}
${f("자료 · CSV / TSV", "data", "area")}<button id="example">예시 불러오기</button>
<small>${["지역, 값 · 지도 클릭으로 등급을 지정하고 범례를 드래그하세요. 흰색은 미입력입니다.", "지역, 값 · 면적 또는 높이가 값에 비례합니다.", "첫 행은 경도, 첫 열은 위도입니다. 삼각형 선형 보간을 사용합니다.", "출발, 도착, 이동량"][k]}</small>
${k === 2 ? "" : `<details><summary>지역 이름과 코드</summary><p class="names">${(o.area === "한국" ? korea : world).map((r) => esc(r.name) + " " + r.code).join(" · ")}</p></details>`}</div>
<div>${outputs()}<div class="grid">${f("제목", "title")}${f("단위와 출처", "source")}</div></div></div>`;
  const view = $("#mapView");
  function render() {
    try {
      view.innerHTML = draw();
      $("#mapError").textContent = "";
    } catch (e) {
      view.replaceChildren();
      $("#mapError").textContent = e.message;
    }
  }
  app.work.querySelectorAll("[name]:not(#ratio)").forEach(
    (el) =>
      (el.oninput = () => {
        if (["area", "kind"].includes(el.name))
          sheets.set(sheetKey(), {
            data: o.data,
            source: o.source,
            manual: o.manual,
            colors: o.colors,
          });
        o[el.name] = el.value;
        if (["area", "kind", "classes", "data", "manual"].includes(el.name))
          o.colors = {};
        if (["area", "kind"].includes(el.name)) {
          Object.assign(
            o,
            sheets.get(sheetKey()) || {
              data: example(o),
              source: "수업용 가상 자료",
              manual: "",
              colors: {},
            },
          );
          o.title = o.kind;
          mapStudio(app);
        } else if (el.name === "classes") {
          o.paint = "1";
          mapStudio(app);
        } else render();
      }),
  );
  $("#example").onclick = () => {
    o.data = example(o);
    o.colors = {};
    o.manual = "";
    o.source = "수업용 가상 자료";
    mapStudio(app);
  };
  let drag;
  view.onpointerdown = (e) => {
    if (k !== 0) return;
    if (e.target.closest("#legend")) {
      const [x, y] = pointer(view.firstChild, e);
      drag = [x - o.legend[0], y - o.legend[1]];
      view.setPointerCapture(e.pointerId);
    } else if (e.target.dataset.code) {
      const key = e.target.dataset.code;
      if (o.paint === "자동") delete o.colors[key];
      else o.colors[key] = +o.paint - 1;
      render();
    }
  };
  view.onpointermove = (e) => {
    if (!drag) return;
    const [x, y] = pointer(view.firstChild, e);
    o.legend = [clamp(x - drag[0], 4, 640), clamp(y - drag[1], 45, 370)];
    $("#legend").setAttribute("transform", `translate(${o.legend.join(" ")})`);
  };
  view.onpointerup = view.onpointercancel = () => (drag = null);
  bindOutput(app, draw);
  render();
}
