import { world, korea } from "../data/geography.js";
import { $, field, esc, savePNG } from "./core.js";

export const areas = ["세계", "동아시아", "유럽", "한국"];
export const wrap = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// Equidistant cylindrical, standard parallel at the center of the view.
export function projection({ area, center, zoom = 1 }) {
  const [lon, lat, scale] = {
    한국: [127.8, 35.93, 77],
    동아시아: [121, 36.5, 12.4],
    유럽: [15, 53, 13.1],
  }[area] || [center === "태평양" ? 180 : 0, 0, 2.16];
  const sy = scale * zoom,
    sx = sy * Math.cos((lat * Math.PI) / 180);
  const project = ([x, y]) => [400 + wrap(x - lon) * sx, 300 - (y - lat) * sy];
  const inverse = ([x, y]) => [
    wrap((x - 400) / sx + lon),
    lat - (y - 300) / sy,
  ];
  return {
    project,
    inverse,
    lon,
    lat,
    sx,
    sy,
    transform: (shift) =>
      `translate(${400 + (shift - lon) * sx} ${300 + lat * sy}) scale(${sx} ${-sy})`,
  };
}
export function leader([x, y], [a, b], width, bent) {
  const u = clamp(x, a - width / 2, a + width / 2),
    v = clamp(y, b - 11, b + 11);
  return `M${x},${y}${bent ? " H" + u : ""} L${u},${v}`;
}
export function place(point, width, used) {
  let best,
    score = Infinity;
  for (let r = 24; r <= 320; r += 18)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        x = clamp(
          point[0] + (r + width / 2) * Math.cos(a),
          width / 2 + 6,
          794 - width / 2,
        ),
        y = clamp(point[1] + r * Math.sin(a), 58, 542);
      const collisions = used.filter(
        ([u, v, w, h]) =>
          Math.abs(x - u) < (width + w) / 2 + 3 && Math.abs(y - v) < 12 + h / 2,
      ).length;
      const cost = collisions * 1000 + Math.hypot(point[0] - x, point[1] - y);
      if (cost < score) {
        best = [x, y];
        score = cost;
      }
    }
  used.push([...best, width, 24]);
  return best;
}
export function label(text, point, used, line = "직선", index = -1, offset) {
  const width = Math.min(250, Math.max(32, Array.from(text).length * 14 + 12));
  let pos;
  if (offset) {
    pos = point.map((v, i) =>
      clamp(v + offset[i], i ? 56 : width / 2 + 3, i ? 545 : 797 - width / 2),
    );
    used.push([...pos, width, 24]);
  } else pos = place(point, width, used);
  const [x, y] = pos;
  return (
    (line === "없음"
      ? ""
      : `<path d="${leader(point, pos, width, line === "꺾은선")}" fill="none" stroke="#222"/>`) +
    `<g data-label="${index}" transform="translate(${x} ${y})"><rect x="${-width / 2}" y="-11" width="${width}" height="22" rx="3" fill="white" stroke="#555"/><text y="5" font-size="14">${esc(text)}</text></g>`
  );
}
export const patterns = ["단색", "사선", "점", "격자"];
export function pattern(id, bg, style) {
  const paths = { 사선: "M-1 1L1 -1M0 8L8 0M7 9L9 7", 격자: "M0 4H8M4 0V8" };
  return `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${bg}"/>${style === "점" ? '<circle cx="4" cy="4" r="1.6"/>' : style === "단색" ? "" : `<path d="${paths[style]}" stroke="#111"/>`}</pattern>`;
}
export function base(o, fill = () => "white", details = "") {
  const { transform, sx, sy, lon, lat } = projection(o);
  const records = o.area === "한국" ? korea : world;
  const border = o.dashed ? 'stroke-dasharray="3 2"' : "";
  const paths = records
    .filter((r) => o.ice || r.code !== "ATA")
    .map(
      (r) =>
        `<path data-code="${r.code}" fill="${fill(r)}" vector-effect="non-scaling-stroke" d="${r.path}"><title>${esc(r.name)}</title></path>`,
    )
    .join("");
  // Keep patterns in screen coordinates even as geographic paths scale.
  const copies = [0, 360, -360].filter(
    (n) => Math.abs(n - lon) < 180 + 400 / sx,
  );
  let art =
    `<defs><clipPath id="frame"><rect x="${Math.max(5, 400 - 180 * sx)}" y="42" width="${Math.min(790, 360 * sx)}" height="516"/></clipPath>${details}</defs><g clip-path="url(#frame)" stroke="#333" stroke-width=".72" ${border} fill-rule="evenodd">` +
    copies.map((n) => `<g transform="${transform(n)}">${paths}</g>`).join("") +
    "</g>";
  let grid = "";
  if (o.grid) {
    const step = sy > 30 ? 1 : sy > 5 ? 10 : 30;
    for (let i = -180; i <= 180; i += step) {
      const x = 400 + i * sx,
        y = 300 + (lat - i) * sy;
      grid += `<path d="M${x} ${300 - 90 * sy + lat * sy}v${180 * sy}"/>`;
      if (Math.abs(i) <= 90) grid += `<path d="M0 ${y}H800"/>`;
    }
  }
  art += `<g clip-path="url(#frame)" pointer-events="none"><g stroke="#888" stroke-width=".45" stroke-dasharray="3 3">${grid}</g>`;
  for (const y of [0, 23.44, -23.44])
    if (y ? o.tropics : o.equator)
      art += `<path stroke="#333" stroke-dasharray="${y ? "7 4" : "none"}" d="M0 ${300 + (lat - y) * sy}H800"/>`;
  if (o.oceans)
    for (const [p, name] of [
      [[-145, -8], "태평양"],
      [[-34, 15], "대서양"],
      [[80, -20], "인도양"],
      [[5, 83], "북극해"],
      [[66, -62], "남극해"],
    ]) {
      const [x, y] = projection(o).project(p);
      art += `<text x="${x}" y="${y}" fill="#555" font-size="13">${name}</text>`;
    }
  return art + "</g>";
}
export function frame(o, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" font-family="Noto Sans CJK KR, sans-serif" text-anchor="middle" role="img" aria-label="${esc(o.title)}"><rect width="800" height="600" fill="white"/>${content}<path fill="white" d="M0 0H800V41H0ZM0 559H800V600H0Z"/><text x="400" y="29" font-size="21" font-weight="bold">${esc(o.title)}</text><text x="400" y="584" font-size="12">${esc(o.source)} · Natural Earth · 등거리 원통 도법</text></svg>`;
}
export function pointer(svg, e) {
  const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    svg.getScreenCTM().inverse(),
  );
  return [pt.x, pt.y];
}
export function outputs(vector = false) {
  return `<div id="mapView"></div><p id="mapError" role="alert"></p><div class="row">${field("배율", "ratio", "2", ["1", "2", "3"])}<button id="mapPNG">PNG 저장</button>${vector ? '<button id="mapSVG">SVG 저장</button>' : ""}<button class="primary" id="mapInsert">문항에 삽입</button></div>`;
}
export function bindOutput(app, make) {
  const insertButton = $("#mapInsert");
  async function output(mode) {
    try {
      const scale = +$("#ratio").value;
      // Rasterize the vector geometry at the target resolution, including regional crops.
      const source = make(mode === "insert");
      const svg =
        mode === "svg"
          ? source
          : source.replace(
              'width="800" height="600"',
              `width="${800 * scale}" height="${600 * scale}"`,
            );
      const url = URL.createObjectURL(
        new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
      );
      try {
        if (mode === "svg") {
          const a = document.createElement("a");
          a.href = url;
          a.download = "map.svg";
          a.click();
          return;
        }
        const img = new Image();
        img.src = url;
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = 800 * scale;
        canvas.height = 600 * scale;
        canvas
          .getContext("2d")
          .drawImage(img, 0, 0, canvas.width, canvas.height);
        const image = canvas.toDataURL();
        if (mode === "insert") {
          if (insertButton.isConnected) app.insert({ media: "지도", image });
        } else savePNG(image);
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    } catch (err) {
      app.toast(err.message);
    }
  }
  $("#mapPNG").onclick = () => output("png");
  insertButton.onclick = async () => {
    insertButton.disabled = true;
    try {
      await output("insert");
    } finally {
      insertButton.disabled = false;
    }
  };
  if ($("#mapSVG")) $("#mapSVG").onclick = () => output("svg");
}
