import { world, cities } from "../data/geography.js";
import { $, field, esc } from "./core.js";
import {
  areas,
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
const modes = ["국가 지도", "도시 지도", "국가 + 도시 통합 지도"],
  schemes = ["A, B, C", "(가), (나), (다)", "①, ②, ③", "빈칸", "이름"];
const groups = ["1조", "2조", "3조", "4조"];
const countries = new Map(world.map((r) => [r.code, r.name]));
const entries = [
  ...world.map((r) => ({ ...r, path: undefined, kind: 0 })),
  ...cities.map((r) => ({ ...r, kind: 1 })),
];
export function symbol(i, scheme, name) {
  if (scheme === schemes[4]) return name;
  if (scheme === schemes[3]) return "";
  if (scheme === schemes[2])
    return i < 20 ? String.fromCodePoint(9312 + i) : "(" + (i + 1) + ")";
  if (scheme === schemes[1])
    return (
      "(" +
      "가나다라마바사아자차카타파하"[i % 14] +
      (i >= 14 ? Math.floor(i / 14) + 1 : "") +
      ")"
    );
  let result = "";
  for (let j = i + 1; j; j = Math.floor((j - 1) / 26))
    result = String.fromCharCode(65 + ((j - 1) % 26)) + result;
  return result;
}
let state = {
  mode: modes[0],
  area: "세계",
  center: "대서양",
  zoom: 1,
  scheme: schemes[0],
  line: "꺾은선",
  title: "세계의 위치",
  source: "백지도",
  pins: [],
  group: 0,
  color: false,
  styles: ["#168b79", "#d47235", "#3e75c3", "#914689"].map((color, i) => ({
    color,
    style: patterns[i],
  })),
};
const history = [];
const screenPoints = new WeakMap();
function record() {
  history.push(structuredClone(state));
  if (history.length > 60) history.shift();
}
function visible(o, p) {
  return modes.indexOf(o.mode) === 2 || p.kind === modes.indexOf(o.mode);
}
// Work in the 800 × 600 viewBox. Never alter the geographic coordinates.
export function disperse(points, distance = 21) {
  const placed = [];
  for (const [x, y] of points) {
    let result = [x, y];
    for (let step = 0; step <= 40; step++) {
      const n = Math.max(1, step * 8);
      let found = false;
      for (let j = 0; j < n; j++) {
        const angle = (j / n) * Math.PI * 2 - Math.PI / 4;
        const a = clamp(x + step * distance * Math.cos(angle), 9, 791),
          b = clamp(y + step * distance * Math.sin(angle), 51, 549);
        if (
          placed.every(([u, v]) => Math.hypot(a - u, b - v) >= distance - 0.001)
        ) {
          result = [a, b];
          found = true;
          break;
        }
      }
      if (found) break;
    }
    placed.push(result);
  }
  return placed;
}
function svg(o, print = false) {
  const { project } = projection(o),
    used = [];
  const active = o.pins.filter((p) => visible(o, p));
  const defs = o.styles
    .map(({ color, style }, i) =>
      pattern(
        "pin" + i,
        o.color && !print ? color : ["#333", "#eee", "#fff", "#bbb"][i],
        style,
      ),
    )
    .join("");
  const pins = active
    .map((p, i) => ({ p, i, xy: project(p.point) }))
    .filter(({ xy: [x, y] }) => x >= 0 && x <= 800 && y > 42 && y < 558);
  const displaced = disperse(pins.map((r) => r.xy));
  const stems = pins
    .map((r, i) => {
      const [x, y] = r.xy;
      r.xy = displaced[i];
      screenPoints.set(r.p, r.xy);
      const [a, b] = r.xy;
      return x === a && y === b
        ? ""
        : `<path d="M${x} ${y}L${a} ${b}" stroke="#555" stroke-dasharray="2 1"/><circle cx="${x}" cy="${y}" r="1.8"/>`;
    })
    .join("");
  pins.forEach(({ xy }) => used.push([...xy, 18, 18]));
  const dots = pins
    .map(
      ({ p, xy: [x, y] }) =>
        `<g data-marker="${x},${y}" stroke="#111" stroke-width="1.4" fill="url(#pin${p.group})">${p.kind ? `<rect x="${x - 6}" y="${y - 6}" width="12" height="12"/>` : `<circle cx="${x}" cy="${y}" r="7"/>`}</g>`,
    )
    .join("");
  const labels = pins
    .sort((a, b) => !!b.p.offset - !!a.p.offset)
    .map(({ p, i, xy }) =>
      label(
        symbol(i, o.scheme, p.name),
        xy,
        used,
        o.line,
        o.pins.indexOf(p),
        p.offset,
      ),
    )
    .join("");
  return frame(
    o,
    base(o, () => (o.color && !print ? "#e4efe9" : "white"), defs) +
      stems +
      dots +
      labels,
  );
}
export function blankMap(app) {
  const o = state,
    style = o.styles[o.group];
  const f = (title, k, kind) => field(title, k, o[k], kind);
  app.work.innerHTML = `<div class="cartography"><div class="card"><div class="grid">${f("모드", "mode", modes)}${f("권역", "area", areas)}${f("세계 중심", "center", ["대서양", "태평양"])}${f("기호", "scheme", schemes)}${f("지시선", "line", ["꺾은선", "직선", "없음"])}${field("추가할 그룹", "group", groups[o.group], groups)}${field("그룹 색", "color", style.color, "color")}${field("그룹 무늬", "pattern", style.style, patterns)}</div>
${field("국가·도시 검색", "lookup")}<select aria-label="검색 결과" id="matches"></select>
<div class="row"><button id="addPin" class="primary">선택 핀 추가</button><button id="undoPin">실행 취소</button></div>
${field("직접 찍을 핀 이름", "custom")}<div id="pins"></div></div>
<div><div class="row"><button id="palette">${o.color ? "흑백 시험지로" : "컬러 미리보기"}</button><button id="minus">−</button><b id="zoom"></b><button id="plus">＋</button><button id="resetZoom">원래 배율</button></div>
${outputs(true)}<small>지도를 누르면 핀이 생깁니다. 라벨을 끌어 위치를 바꾸세요. 통합 모드에서 직접 찍은 핀은 도시로 분류됩니다. ● 국가　■ 도시</small>
<div class="row options">${Object.entries({
    grid: "경위선",
    equator: "적도",
    tropics: "회귀선",
    dashed: "국경 점선",
    ice: "남극",
    oceans: "대양 이름",
  })
    .map(
      ([k, t]) =>
        `<label><input type="checkbox" id="${k}" ${o[k] ? "checked" : ""}>${t}</label>`,
    )
    .join("")}</div>
<div class="grid">${f("제목", "title")}${f("자료 표시", "source")}</div></div></div>`;
  const view = $("#mapView");
  function refresh() {
    view.innerHTML = svg(o);
    $("#zoom").textContent = Math.round(o.zoom * 100) + "%";
    $("#undoPin").disabled = !history.length;
    let n = 0;
    $("#pins").innerHTML = o.pins
      .map((p, i) =>
        visible(o, p)
          ? `<div class="row" data-i="${i}"><span>${esc(symbol(n++, o.scheme, p.name))} · ${esc(p.name)} (${groups[p.group]})</span><button>↑</button><button>↓</button><button>삭제</button></div>`
          : "",
      )
      .join("");
    $("#pins")
      .querySelectorAll(".row")
      .forEach((row) =>
        row.querySelectorAll("button").forEach(
          (b, k) =>
            (b.onclick = () => {
              const i = +row.dataset.i,
                step = k ? 1 : -1;
              let j = i + step;
              while (o.pins[j] && !visible(o, o.pins[j])) j += step;
              if (k !== 2 && !o.pins[j]) return;
              record();
              if (k === 2) o.pins.splice(i, 1);
              else [o.pins[i], o.pins[j]] = [o.pins[j], o.pins[i]];
              refresh();
            }),
        ),
      );
  }
  function search() {
    const q = $("#lookup").value.trim().toLowerCase();
    $("#matches").innerHTML = entries
      .map((p, i) => {
        const alias =
          { CHN: "중국", KOR: "한국", AUS: "호주", PRK: "북한", USA: "미국" }[
            p.code
          ] || "";
        const title =
          (p.kind ? "도시 · " : "국가 · ") +
          p.name +
          " · " +
          (countries.get(p.code) || p.code) +
          " " +
          p.code;
        return visible(o, p) &&
          (title.toLowerCase().includes(q) || alias.includes(q))
          ? `<option value="${i}">${esc(title)}</option>`
          : "";
      })
      .join("");
    $("#addPin").disabled = !$("#matches").options.length;
  }
  function add({ point, name, kind }) {
    record();
    o.pins.push({ point, name, kind, group: o.group });
    refresh();
  }
  $("#lookup").oninput = search;
  $("#addPin").onclick = () => add(entries[+$("#matches").value]);
  $("#undoPin").onclick = () => {
    if (history.length) {
      state = history.pop();
      blankMap(app);
    }
  };
  window.onkeydown = (e) => {
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "z" &&
      e.target.tagName !== "INPUT"
    ) {
      e.preventDefault();
      $("#undoPin").click();
    }
  };
  for (const k of [
    "mode",
    "area",
    "center",
    "scheme",
    "line",
    "title",
    "source",
    "color",
    "pattern",
    "group",
    "grid",
    "equator",
    "tropics",
    "dashed",
    "ice",
    "oceans",
  ]) {
    $("#" + k).oninput = (e) => {
      record();
      if (k === "group") {
        o.group = e.target.selectedIndex;
        blankMap(app);
        return;
      }
      if (k === "color" || k === "pattern")
        style[k === "pattern" ? "style" : "color"] = e.target.value;
      else
        o[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
      if (k === "area" || k === "center") {
        o.zoom = 1;
        if (k === "center") {
          o.area = "세계";
          $("#area").value = o.area;
        }
      }
      if (k === "mode") search();
      refresh();
    };
  }
  for (const id of ["minus", "plus", "resetZoom", "palette"])
    $("#" + id).onclick = () => {
      record();
      if (id === "palette") {
        o.color = !o.color;
        $("#palette").textContent = o.color ? "흑백 시험지로" : "컬러 미리보기";
      } else
        o.zoom =
          id === "resetZoom"
            ? 1
            : clamp(o.zoom * (id === "plus" ? 1.25 : 0.8), 0.6, 8);
      refresh();
    };
  let drag;
  view.onpointerdown = (e) => {
    const xy = pointer(view.firstChild, e),
      g = e.target.closest("[data-label]");
    if (g) {
      const p = o.pins[+g.dataset.label],
        at = g.transform.baseVal[0].matrix;
      record();
      const [u, v] = projection(o).project(p.point);
      const [a, b] = screenPoints.get(p) || [u, v];
      drag = { g, p, a, b, dx: at.e - xy[0], dy: at.f - xy[1] };
      view.setPointerCapture(e.pointerId);
    } else {
      const point = projection(o).inverse(xy);
      if (
        Math.abs(point[1]) > 90 ||
        xy[1] < 42 ||
        xy[1] > 558 ||
        Math.abs(xy[0] - 400) > 180 * projection(o).sx
      )
        return;
      add({
        name: $("#custom").value.trim() || "지점 " + (o.pins.length + 1),
        point,
        kind: o.mode === modes[0] ? 0 : 1,
      });
    }
  };
  view.onpointermove = (e) => {
    if (!drag) return;
    const { p, g, dx, dy } = drag,
      [x, y] = pointer(view.firstChild, e),
      [u, v] = [drag.a, drag.b];
    p.offset = [x + dx - u, y + dy - v];
    g.setAttribute("transform", `translate(${x + dx} ${y + dy})`);
  };
  view.onpointerup = view.onpointercancel = () => {
    if (drag) {
      drag = null;
      refresh();
    }
  };
  bindOutput(app, (print) => svg(o, print));
  search();
  refresh();
}
