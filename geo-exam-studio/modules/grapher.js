import { $, field, values, parse, savePNG } from "./core.js";
import { gridEditor } from "./graph-grid.js";
export const kinds = [
  "기후 그래프",
  "인구 피라미드",
  "삼각 그래프",
  "100% 누적 막대",
  "원 그래프",
  "절댓값 막대",
  "꺾은선 그래프",
  "산점도",
  "버블 차트",
];
const climates =
  "월,기온(℃),강수(mm)\n1,-3,18\n2,0,22\n3,6,40\n4,13,70\n5,18,90\n6,22,130\n7,26,350\n8,27,270\n9,21,120\n10,14,45\n11,7,38\n12,0,21";
const shares = "지역,농업,공업,서비스업\n가,10,28,62\n나,22,38,40\n다,35,25,40";
const dots = "지역,X,Y,크기\n가,15,60,30\n나,50,20,90\n다,85,76,50";
const presets = [
  climates,
  "연령,남,여\n0~4,20,18\n5~9,23,22\n10~14,28,27\n15~19,30,28\n20~24,24,26",
  shares,
  shares,
  shares,
  shares,
  "연도,가,나,다\n2020,30,70,48\n2021,50,60,39\n2022,40,58,45\n2023,67,40,32",
  dots,
  dots,
];
export function normalize(a) {
  const sum = a.reduce((x, y) => x + y, 0);
  if (!sum || a.some((x) => x < 0 || !Number.isFinite(x)))
    throw Error("구성비는 0 이상, 합은 양수여야 합니다.");
  return a.map((n) => (100 * n) / sum);
}
const defaults = (i) => ({
  kind: kinds[i],
  title: kinds[i],
  source: "수업용 가상 자료",
  note: "",
  data: presets[i],
  legend: "하단",
  ticks: "바깥쪽",
  labels: "끄기",
  scale: "2",
  months: "12",
  grid: "20",
  unit: "인구수",
  mode: "묶음",
  cross: "끄기",
  deviation: "원자료",
  width: "2",
  style: "혼합",
  max: "",
  x: "",
  y: "",
});
let settings = defaults(0),
  last = "",
  custom = false;
export const graphImage = () => last;
export function useData(data, source) {
  custom = true;
  settings = { ...defaults(5), data, source, title: "통계 비교" };
  last = "";
}
function pattern(c, i) {
  if (i < 4) return ["#fff", "#bbb", "#555", "#111"][i];
  const p = document.createElement("canvas");
  p.width = p.height = 10;
  const a = p.getContext("2d");
  a.fillStyle = "white";
  a.fillRect(0, 0, 10, 10);
  a.lineWidth = 1.4;
  if (i === 7) {
    a.beginPath();
    a.arc(5, 5, 1.8, 0, 7);
    a.fillStyle = "black";
    a.fill();
  } else {
    if (i !== 5) {
      a.moveTo(0, 0);
      a.lineTo(10, 10);
    }
    if (i !== 4) {
      a.moveTo(0, 10);
      a.lineTo(10, 0);
    }
    a.stroke();
  }
  const pat = c.createPattern(p, "repeat");
  return pat;
}
export function draw(canvas, o) {
  const k = kinds.indexOf(o.kind),
    [head, ...rows] = parse(o.data);
  if (!rows.length || head.length < 2 || head.length > 9)
    throw Error("첫 행은 항목명, 첫 열은 구분, 수치 열은 1~8개입니다.");
  const series = head.slice(1),
    names = rows.map((r) => r[0]),
    a = rows.map((r) => {
      if (
        r.length !== head.length ||
        r.slice(1).some((v) => !v || !Number.isFinite(+v))
      )
        throw Error(r.line + "행 · 숫자 또는 열 수 확인");
      return r.slice(1).map(Number);
    });
  let n = a.length,
    m = series.length;
  if (
    (k <= 1 && m !== 2) ||
    (k === 2 && m !== 3) ||
    (k === 7 && m < 2) ||
    (k === 8 && m !== 3)
  )
    throw Error(
      "기후·인구는 두 열, 삼각·버블은 세 열, 산점도는 X, Y 열이 필요합니다.",
    );
  const scale = +o.scale;
  canvas.width = 800 * scale;
  canvas.height = 600 * scale;
  const c = canvas.getContext("2d");
  c.scale(scale, scale);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 800, 600);
  const right = o.legend === "우측",
    L = 105,
    R = right ? 590 : 690,
    T = 102,
    B = 432,
    W = R - L,
    H = B - T,
    M = (R + L) / 2;
  const label = o.labels === "켜기",
    tick = o.ticks === "안쪽" ? 6 : -6;
  const round = tickText;
  function text(
    s,
    x,
    y,
    size = 15,
    align = "center",
    sans = false,
    w = 150,
    color = "#111",
  ) {
    c.fillStyle = color;
    c.font =
      size +
      "px " +
      (sans
        ? '"HY중고딕","Noto Sans KR","Noto Sans CJK KR",sans-serif'
        : '"HY신명조","Noto Serif KR","Noto Serif CJK KR",serif');
    c.textAlign = align;
    c.textBaseline = "middle";
    String(s)
      .split(/\\n|\n/)
      .forEach((v, i) => c.fillText(v, x, y + i * (size + 2), w));
  }
  function line(x, y, u, v, width = 1, color = "#222", dash = []) {
    c.beginPath();
    c.setLineDash(dash);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
    c.setLineDash([]);
  }
  function box(x, y, w, h, i) {
    c.fillStyle = pattern(c, i);
    c.fillRect(x, y, w, h);
    c.lineWidth = 1;
    c.strokeStyle = "black";
    c.strokeRect(x, y, w, h);
  }
  function dot(x, y, r = 5, i = 3) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = pattern(c, i);
    c.fill();
    c.strokeStyle = "#111";
    c.lineWidth = 1.3;
    c.stroke();
  }
  text(o.title, 400, 34, 24, "center", true, 760);
  text(o.source ? "출처: " + o.source : "", 40, 573, 14, "left", true, 725);
  text(o.note, 40, 549, 13, "left", true, 720);
  text(o.y, k === 0 ? M : L, 65, 14);
  text(o.x, R + 20, B + 27, 14, "left", false, 85);
  const dashes = [[], [8, 4], [2, 4], [12, 4, 2, 4]];
  function marker(x, y, j) {
    if (k === 6 && o.style === "혼합" && j % 2) box(x - 4, y - 4, 8, 8, j);
    else dot(x, y, 4, j === 0 ? 3 : j);
  }
  const legend = k === 7 || k === 8 ? [] : k === 4 && m === 1 ? names : series;
  if (k !== 2)
    legend.forEach((s, j) => {
      const x = right ? 665 : 60 + (j % 4) * 180,
        y = right ? 145 + j * 40 : 492 + Math.floor(j / 4) * 29;
      if (k === 6 || (k === 0 && !j)) {
        line(
          x,
          y,
          x + 26,
          y,
          +o.width,
          "black",
          o.style === "혼합" ? dashes[j % 4] : [],
        );
        marker(x + 13, y, j);
      } else box(x, y - 7, 24, 14, k === 0 ? 1 : j);
      text(s, x + 32, y, 14, "left", true, right ? 98 : 140);
    });
  if (k === 2) {
    const h = 329,
      w = (h * 2) / Math.sqrt(3);
    const pos = ([top, left, r]) => [
      M + ((r - left) * w) / 200,
      B - (h * top) / 100,
    ];
    for (let t = 0; t <= 100; t += +o.grid) {
      const u = 100 - t;
      for (const [p, q] of [
        [
          [t, u, 0],
          [t, 0, u],
        ],
        [
          [u, t, 0],
          [0, t, u],
        ],
        [
          [u, 0, t],
          [0, u, t],
        ],
      ])
        line(...pos(p), ...pos(q), t ? 0.7 : 2, t ? "#aaa" : "#111");
      text(t, M - (u * w) / 200 - 17, B - (t * h) / 100, 13);
      text(t, M + w / 2 - (t * w) / 100, B + 16, 13);
      text(t, M + (t * w) / 200 + 17, B - (u * h) / 100, 13);
    }
    text(series[0] + " (%)", M, T - 26);
    text(series[1], M - w / 2 - 55, B + 12);
    text(series[2], M + w / 2 + 55, B + 12);
    a.forEach((r, i) => {
      const vals = normalize(r),
        [x, y] = pos(vals);
      dot(x, y);
      text(
        names[i] + (label ? " " + vals.map(round).join("/") : ""),
        x + 9,
        y - 11,
        14,
        "left",
      );
    });
    return;
  }
  if (k === 4) {
    const vals = normalize(m === 1 ? a.flat() : a[0]);
    if (vals.length > 8) throw Error("원 그래프는 8항목까지 지원합니다.");
    let angle = -Math.PI / 2;
    vals.forEach((v, j) => {
      const end = angle + (Math.PI * v) / 50,
        mid = (angle + end) / 2;
      c.beginPath();
      c.moveTo(M, 270);
      c.arc(M, 270, 163, angle, end);
      c.closePath();
      c.fillStyle = pattern(c, j);
      c.fill();
      c.strokeStyle = "black";
      c.stroke();
      if (label && v)
        text(
          round(v) + "%",
          M + 112 * Math.cos(mid),
          270 + 112 * Math.sin(mid),
          16,
          "center",
          false,
          75,
          j === 2 || j === 3 ? "white" : "black",
        );
      angle = end;
    });
    return;
  }
  const sum = (r) => r.reduce((x, y) => x + y, 0);
  if (k === 1) {
    normalize(a.flat());
    const factor = o.unit === "비율" ? 100 / sum(a.flat()) : 1,
      max = Math.max(...a.flat()) * factor,
      half = W / 2 - 42;
    text(o.unit === "비율" ? "전체 대비 %" : "명", M, T - 24);
    a.forEach((r, i) => {
      const y = B - ((i + 0.5) * H) / n;
      text(names[i], M, y, 14, "center", false, 70);
      r.forEach((v, j) => {
        let len = ((v * factor) / max) * half;
        box(
          M + (j ? 42 : -42 - len),
          y - (H / n) * 0.42,
          len,
          (H / n) * 0.84,
          j,
        );
        if (label)
          text(
            round(v * factor),
            M + (j ? 1 : -1) * (len + 49),
            y,
            13,
            j ? "left" : "right",
          );
      });
    });
    for (let j of [-1, 1]) {
      const x = M + j * 42;
      line(x, T, x, B);
      line(x, B, x + j * half, B);
      for (let i = 0; i <= 4; i++) {
        let p = x + (j * i * half) / 4;
        line(p, B, p, B - tick);
        text(round((max * i) / 4), p, B + 19, 13);
      }
    }
    return;
  }
  const stacked = k === 3 || (k === 5 && o.mode === "누적");
  if (k === 3) a.forEach((r, i) => (a[i] = normalize(r)));
  if (stacked && a.flat().some((v) => v < 0))
    throw Error("누적 막대는 음수를 지원하지 않습니다.");
  if (k === 0) {
    if (a.some((r) => r[1] < 0)) throw Error("강수량을 확인하세요.");
    if (o.deviation === "편차") {
      const avg = sum(a.map((r) => r[0])) / n;
      a.forEach((r) => (r[0] -= avg));
    }
    text(
      (o.deviation === "편차" ? "평균 대비 " : "") + series[0],
      L - 25,
      T - 18,
      14,
    );
    text(series[1], R + 22, T - 18, 14);
  }
  const nums =
    k === 0
      ? a.map((r) => r[0])
      : k >= 7
        ? a.map((r) => r[1])
        : stacked
          ? a.map(sum)
          : a.flat();
  const low = Math.min(0, ...nums),
    high =
      k === 3
        ? 100
        : k === 5 && o.max
          ? Number(o.max)
          : Math.max(0, ...nums) || 1;
  if (high <= low || high < Math.max(...nums))
    throw Error("최댓값을 높이세요.");
  const y = (v) => B - ((v - low) * H) / (high - low),
    x = (i) => L + ((i + 0.5) * W) / n,
    rain = Math.max(1, ...a.map((r) => r[1]));
  for (let i = 0; i <= 5; i++) {
    const p = B - (i * H) / 5;
    line(L, p, R, p, 1, "#ccc");
    line(L, p, L + tick, p);
    if (k !== 0 || Math.abs(p - y(0)) >= 18)
      text(
        round(low + ((high - low) * i) / 5) + (k === 3 ? "%" : ""),
        L - 10,
        p,
        14,
        "right",
        false,
        90,
      );
    if (k === 0) {
      line(R, p, R - tick, p);
      text(round((rain * i) / 5), R + 10, p, 14, "left");
    }
  }
  line(L, T, L, B);
  if (k !== 0) line(L, y(0), R, y(0));
  line(L, B, R, B);
  if (k >= 7) {
    const xs = a.map((r) => r[0]),
      min = Math.min(0, ...xs),
      max = Math.max(0, ...xs) || 1,
      px = (v) => L + ((v - min) * W) / (max - min);
    for (let i = 0; i <= 5; i++) {
      line(L + (i * W) / 5, B, L + (i * W) / 5, B - tick);
      text(round(min + ((max - min) * i) / 5), L + (i * W) / 5, B + 19);
    }
    if (o.cross === "켜기") {
      const cx = px(sum(xs) / n),
        cy = y(sum(nums) / n);
      line(cx, T, cx, B, 2, "black", [5, 4]);
      line(L, cy, R, cy, 2, "black", [5, 4]);
    }
    const largest = Math.max(1, ...a.map((r) => r[2] || 0));
    a.forEach(([u, v, size], i) => {
      if (k === 8 && size < 0) throw Error("크기는 음수일 수 없습니다.");
      const r = k === 8 ? Math.sqrt(size / largest) * 28 : 5;
      dot(px(u), y(v), r, k === 8 ? 1 : 3);
      if (label) text(names[i], px(u), y(v) - r - 10);
    });
    return;
  }
  if (k === 0) line(R, T, R, B);
  names.forEach((name, i) => {
    line(x(i), B, x(i), B - tick);
    if (k !== 0 || i % Math.ceil(n / +o.months) === 0)
      text(name, x(i), B + 17, 14, "center", false, W / n);
    if (k === 0) {
      const h = (a[i][1] * H) / rain;
      box(x(i) - (W / n) * 0.32, B - h, (W / n) * 0.64, h, 1);
      if (label) text(a[i][1], x(i), B - h - 10, 12);
    }
    if (k === 3 || k === 5) {
      let base = 0,
        w = (W * 0.72) / n / (stacked ? 1 : m);
      a[i].forEach((v, j) => {
        let left = x(i) - (W * 0.36) / n + (stacked ? 0 : j * w),
          p = y(base + v);
        box(left, p, w, y(base) - p, j);
        if (label)
          text(
            round(v),
            left + w / 2,
            stacked ? (p + y(base)) / 2 : p - 10,
            13,
            "center",
            false,
            w,
            stacked && [2, 3].includes(j) ? "white" : "black",
          );
        if (stacked) base += v;
      });
    }
  });
  if (k === 0) {
    const zero = y(0);
    line(L - 6, zero, R, zero, 2, "#222", [8, 4]);
    text("0℃", L - 10, zero, 16, "right", true);
  }
  if (k === 0 || k === 6)
    for (let j = 0; j < (k === 0 ? 1 : m); j++) {
      a.forEach((r, i) => {
        if (i)
          line(
            x(i - 1),
            y(a[i - 1][j]),
            x(i),
            y(r[j]),
            +o.width,
            "black",
            o.style === "혼합" ? dashes[j % 4] : [],
          );
        marker(x(i), y(r[j]), j);
        if (label) text(round(r[j]), x(i), y(r[j]) - 13, 13);
      });
    }
}
// Retain significant digits on small scales without floating-point tails.
export function tickText(value) {
  return String(
    Math.abs(value) >= 1 ? +value.toFixed(4) : +value.toPrecision(6),
  );
}
export function grapher(app) {
  const o = settings,
    k = kinds.indexOf(o.kind),
    f = (t, key, type) => field(t, key, o[key], type);
  app.work.innerHTML = `<div class="split"><form class="card">${f("그래프 유형", "kind", kinds)}
<div class="row"><button id="csvTab" type="button" aria-pressed="true">CSV 텍스트</button><button id="gridTab" type="button">표 직접 편집</button></div><div id="gridEdit" hidden></div>
${f("데이터 · CSV / TSV (첫 행은 제목)", "data", "area")}
<small>${["월, 기온, 강수량 · 편차는 기온의 입력 평균 대비 차", "연령대(5세 단위), 남, 여", "지역, 위, 왼쪽, 오른쪽 · 합계 100%로 환산", "지역, 항목 1~8", "단일 수치 열 또는 첫 자료 행의 구성비", "지역, 계열 1~8", "시점, 계열 1~8", "지역, X, Y", "지역, X, Y, 크기"][k]}</small>
<div class="grid">${k === 0 ? f("월 눈금 수", "months", ["12", "4", "2"]) + f("기온", "deviation", ["원자료", "편차"]) : k === 1 ? f("단위", "unit", ["인구수", "비율"]) : k === 2 ? f("격자 %", "grid", ["10", "20", "25"]) : k === 5 ? f("막대", "mode", ["묶음", "누적"]) + f("최댓값 (자동)", "max", "number") : k >= 7 ? f("평균 십자선", "cross", ["끄기", "켜기"]) : ""}
${k === 6 || !k ? f("선 굵기", "width", ["1", "2", "3", "4"]) + f("선·기호", "style", ["혼합", "실선"]) : ""}
${f("제목", "title")}${f("출처", "source")}${f("각주", "note")}${f("범례", "legend", ["하단", "우측"])}${f("가로축 (\\n 줄바꿈)", "x")}${f("세로축", "y")}${f("눈금", "ticks", ["안쪽", "바깥쪽"])}${f("데이터 라벨", "labels", ["끄기", "켜기"])}${f("PNG 배율", "scale", ["1", "2", "3"])}</div></form>
<div><button type="button" id="preset">예시 데이터로 초기화</button><canvas></canvas><p id="error"></p><div class="row"><button id="png">PNG 저장</button><button class="primary" id="insert">문항에 삽입</button><button id="annotate">도식으로 열기</button></div></div></div>`;
  const form = $("form");
  form.onsubmit = (e) => e.preventDefault();
  function render() {
    Object.assign(o, values(form));
    try {
      draw($("canvas"), o);
      last = $("canvas").toDataURL();
      $("#error").textContent = "";
    } catch (e) {
      last = "";
      $("#error").textContent = e.message;
    }
    $("canvas").hidden = !last;
    app.work
      .querySelectorAll("button")
      .forEach((b) => (b.disabled = !last && b.id !== "preset"));
  }
  form.oninput = (e) => {
    if (e.target.id === "kind") {
      settings = defaults(kinds.indexOf(e.target.value));
      if (custom)
        Object.assign(settings, {
          data: o.data,
          source: o.source,
          note: o.note,
        });
      grapher(app);
    } else {
      if (e.target.id === "data") custom = true;
      render();
    }
  };
  render();
  gridEditor();
  $("#preset").onclick = () => {
    custom = false;
    settings = defaults(k);
    grapher(app);
  };
  $("#png").onclick = () => savePNG(last);
  $("#insert").onclick = () => app.insert({ image: last, media: "그래프" });
  $("#annotate").onclick = () => {
    app.openGraph = true;
    app.go(3);
  };
}
