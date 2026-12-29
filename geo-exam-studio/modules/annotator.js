import { $, field, readImage, savePNG } from "./core.js";
import { graphImage } from "./grapher.js";
const tools = {
  v: "선택·이동",
  r: "회전",
  l: "직선",
  a: "화살표",
  p: "꺾은선",
  c: "곡선",
  s: "사각형",
  o: "타원",
  y: "직각삼각형",
  d: "자유 그리기",
  t: "텍스트",
  T: "지시선 라벨",
  m: "기호 스탬프",
};
const stamps = ["(가)", "(나)", "A", "B", "C", "①", "②", "∟", "∠"];
let objects = [],
  undo = [],
  redo = [],
  bg = "",
  tool = "v",
  selected = -1;
function snapshot() {
  return { objects: structuredClone(objects), bg };
}
function remember() {
  undo.push(snapshot());
  if (undo.length > 60) undo.shift();
  redo = [];
}
function background(url) {
  remember();
  bg = url;
}
function paint(c, o) {
  const { points: p, angle, kind: k, size, font, fill, dash, text } = o;
  const [x, y] = p[0],
    [u, v] = p.at(-1),
    w = u - x,
    h = v - y;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.translate(-x, -y);
  c.lineWidth = size;
  c.strokeStyle = "black";
  c.fillStyle = fill;
  c.lineCap = "round";
  c.lineJoin = "round";
  if (dash) c.setLineDash([7, 6]);
  c.beginPath();
  c.moveTo(x, y);
  if (k === "s") c.rect(x, y, w, h);
  else if (k === "o") {
    c.beginPath();
    c.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, 7);
  } else if (k === "y") {
    c.lineTo(x, v);
    c.lineTo(u, v);
    c.closePath();
  } else if (k === "c")
    c.quadraticCurveTo(x + w / 2 - h / 2, y + h / 2 + w / 2, u, v);
  else if (k === "a") {
    const t = Math.atan2(h, w);
    c.lineTo(u, v);
    for (const b of [-0.5, 0.5]) {
      c.moveTo(u, v);
      c.lineTo(u - 15 * Math.cos(t + b), v - 15 * Math.sin(t + b));
    }
  } else if (k === "T") {
    c.lineTo(u, v);
    c.lineTo(u + 24, v);
  } else if (!"tm".includes(k))
    for (const point of p.slice(1)) c.lineTo(...point);
  if ("soy".includes(k)) c.fill();
  if (!"tm".includes(k)) c.stroke();
  if ("tTm".includes(k)) {
    c.fillStyle = "black";
    c.font = font + "px sans-serif";
    c.textBaseline = "middle";
    c.fillText(text, ...(k === "T" ? [u + 28, v] : [x, y]));
  }
  c.restore();
}
export function annotator(app) {
  if (app.openGraph) {
    background(graphImage());
    app.openGraph = false;
  }
  app.work.innerHTML = `<div class="layout"><aside class="card"><div id="tools" class="grid">${Object.entries(
    tools,
  )
    .map(
      ([key, name]) =>
        `<button data-key="${key}">${name} · ${key === "T" ? "⇧T" : key.toUpperCase()}</button>`,
    )
    .join("")}</div>
${field("텍스트 / 지시선 내용", "caption", "(가)")}<div class="grid">${field("기호", "stamp", "A", stamps)}${field("글자 크기", "font", "22", "number")}${field("선 굵기", "size", "2", "number")}${field("선", "dash", "실선", ["실선", "점선"])}${field("채우기", "fill", "없음", ["없음", "흰색", "회색", "검정"])}${field("스냅", "snap", "끄기", ["끄기", "10px", "20px"])}</div></aside>
<div><div class="card row"><button id="blank">흰 배경</button><button id="fromGraph">그래프 배경</button><input type="file" aria-label="배경 이미지" accept="image/png,image/jpeg,image/webp" id="bg"></div>
<canvas width="1600" height="1200"></canvas><div class="row"><button id="undo">실행 취소</button><button id="redo">다시 실행</button><button id="front">맨 앞</button><button id="back">맨 뒤</button><button id="del">삭제</button><button id="png">PNG 저장</button><button class="primary" id="insert">문항에 삽입</button></div><p>끌어서 그리세요. 꺾은선은 누른 채 꼭짓점마다 잠깐 멈추세요. 선택 후 R은 15° 회전, Esc는 선택 해제, Delete는 삭제, Ctrl+Z / Y는 취소 / 재실행입니다.</p></div></div>`;
  const canvas = $("canvas"),
    c = canvas.getContext("2d"),
    image = new Image();
  c.scale(2, 2);
  function render(mark = true) {
    c.fillStyle = "white";
    c.fillRect(0, 0, 800, 600);
    if (bg && image.complete && image.naturalWidth) {
      const factor = Math.min(800 / image.width, 600 / image.height),
        w = image.width * factor,
        h = image.height * factor;
      c.drawImage(image, (800 - w) / 2, (600 - h) / 2, w, h);
    }
    objects.forEach((o) => paint(c, o));
    if (mark && objects[selected]) {
      const [x, y] = objects[selected].points[0];
      c.strokeStyle = "#188879";
      c.lineWidth = 2;
      c.strokeRect(x - 6, y - 6, 12, 12);
    }
    $("#undo").disabled = !undo.length;
    $("#redo").disabled = !redo.length;
  }
  function load() {
    if (bg && image.src === bg && image.complete) return render();
    if (bg) {
      image.onload = () => render();
      image.src = bg;
    } else render();
  }
  function history(a, b) {
    if (!a.length) return;
    endDrag();
    b.push(snapshot());
    ({ objects, bg } = a.pop());
    selected = -1;
    load();
  }
  $("#undo").onclick = () => history(undo, redo);
  $("#redo").onclick = () => history(redo, undo);
  $("#blank").onclick = () => {
    background("");
    load();
  };
  $("#fromGraph").onclick = () => {
    if (!graphImage()) return app.toast("그래프를 먼저 만드세요.");
    background(graphImage());
    load();
  };
  $("#bg").onchange = (e) =>
    readImage(e.target.files[0], (url) => {
      background(url);
      load();
    });
  function endDrag() {
    start = original = null;
    clearTimeout(pause);
  }
  function deselect() {
    selected = -1;
    choose("v");
    if (app.work.contains(document.activeElement))
      document.activeElement.blur();
    render();
  }
  function layer(action) {
    if (!objects[selected]) return;
    remember();
    const [o] = objects.splice(selected, 1);
    if (action === "del") return deselect();
    if (action === "front") selected = objects.push(o) - 1;
    if (action === "back") {
      objects.unshift(o);
      selected = 0;
    }
    render();
  }
  for (const id of ["del", "front", "back"])
    $("#" + id).onclick = () => layer(id);
  function choose(k) {
    if (k === "r") {
      if (objects[selected]) {
        remember();
        objects[selected].angle += Math.PI / 12;
        render();
      }
      return;
    }
    endDrag();
    tool = k;
    $("#tools")
      .querySelectorAll("button")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.key === tool));
  }
  $("#tools").onclick = (e) => {
    if (e.target.dataset.key) choose(e.target.dataset.key);
  };
  window.onkeydown = (e) => {
    if (e.key === "Escape") return deselect();
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (["z", "y"].includes(k)) {
        e.preventDefault();
        $(k === "z" ? "#undo" : "#redo").click();
      }
      return;
    }
    if (k === "delete") layer("del");
    else if (Object.hasOwn(tools, k)) choose(k === "t" && e.shiftKey ? "T" : k);
  };
  function style() {
    return {
      size: Math.max(1, +$("#size").value),
      font: Math.max(8, +$("#font").value),
      dash: $("#dash").selectedIndex,
      fill: ["transparent", "white", "#bbb", "black"][$("#fill").selectedIndex],
    };
  }
  app.work.querySelectorAll("aside input, aside select").forEach(
    (el) =>
      (el.onchange = () => {
        if (el.id === "snap" || !objects[selected] || tool !== "v") return;
        remember();
        const o = objects[selected];
        Object.assign(o, style());
        if (el.id === "caption" || el.id === "stamp") o.text = el.value;
        render();
      }),
  );
  function point(e) {
    const bounds = canvas.getBoundingClientRect(),
      step = parseInt($("#snap").value) || 1;
    return [
      ((e.clientX - bounds.left) * 800) / bounds.width,
      ((e.clientY - bounds.top) * 600) / bounds.height,
    ].map((v) => Math.round(v / step) * step);
  }
  const hit = document.createElement("canvas");
  hit.width = 800;
  hit.height = 600;
  const hc = hit.getContext("2d", { willReadFrequently: true });
  function find([x, y]) {
    return objects.findLastIndex((o) => {
      hc.clearRect(0, 0, 800, 600);
      paint(hc, { ...o, fill: "white", size: o.size + 8, dash: false });
      return hc
        .getImageData(x - 4, y - 4, 9, 9)
        .data.some((v, i) => i % 4 === 3 && v);
    });
  }
  let start, original, pause;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    start = point(e);
    if (tool === "v") {
      selected = find(start);
      render();
      if (selected < 0) return;
      remember();
      original = objects[selected].points;
      return;
    }
    remember();
    selected =
      objects.push({
        kind: tool,
        angle: 0,
        points: [start, start],
        ...style(),
        text: tool === "m" ? $("#stamp").value : $("#caption").value,
      }) - 1;
    render();
  };
  canvas.onpointermove = (e) => {
    if (!start || !e.isPrimary || selected < 0) return;
    const pt = point(e),
      o = objects[selected];
    if ("tm".includes(o.kind) && tool !== "v") o.points = [pt, pt];
    else if (tool === "v")
      o.points = original.map((p) => p.map((v, i) => v + pt[i] - start[i]));
    else if (tool === "d") o.points.push(pt);
    else {
      o.points[o.points.length - 1] = pt;
      if (tool === "p") {
        clearTimeout(pause);
        pause = setTimeout(() => o.points.push(pt), 220);
      }
    }
    render();
  };
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      endDrag;
  function png() {
    render(false);
    const url = canvas.toDataURL();
    render();
    return url;
  }
  $("#png").onclick = () => savePNG(png());
  $("#insert").onclick = () => app.insert({ image: png() });
  choose(tool);
  load();
}
