import { subjects, levels, types, media } from "../data/standards.js";
export const $ = (s) => document.querySelector(s),
  esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
export const opt = (values, v) =>
  values
    .map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`)
    .join("");
export function field(label, key, value = "", kind = "text") {
  const id = `id="${key}" name="${key}"`;
  return `<label>${label}${Array.isArray(kind) ? `<select ${id}>${opt(kind, value)}</select>` : kind === "area" ? `<textarea ${id}>${esc(value)}</textarea>` : `<input ${id} type="${kind}" value="${esc(value)}">`}</label>`;
}
export const values = (form) => Object.fromEntries(new FormData(form));
export const uid = () => crypto.getRandomValues(new Uint32Array(4)).join("-");
export function download(name, data) {
  const link = document.createElement("a");
  link.download = name;
  link.href = URL.createObjectURL(
    new Blob(
      [
        typeof data === "string"
          ? "\uFEFF" + data
          : JSON.stringify(data, null, 2),
      ],
      {
        type: name.endsWith(".csv")
          ? "text/csv;charset=utf-8"
          : "application/json",
      },
    ),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export function savePNG(url) {
  const a = document.createElement("a");
  a.download = "geo.png";
  a.href = url;
  a.click();
}
export function readImage(file, done) {
  if (!file) return;
  const img = new Image(),
    url = URL.createObjectURL(file);
  img.onload = () => {
    URL.revokeObjectURL(url);
    const c = document.createElement("canvas"),
      k = Math.min(1, 2400 / Math.max(img.width, img.height));
    c.width = img.width * k;
    c.height = img.height * k;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.filter = "grayscale(1)";
    ctx.drawImage(img, 0, 0, c.width, c.height);
    done(c.toDataURL());
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    alert("이미지를 읽을 수 없습니다.");
  };
  img.src = url;
}
export function parse(text) {
  const s = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"),
    sep = s.split("\n")[0].includes("\t") ? "\t" : ",";
  let row = [],
    out = [],
    cell = "",
    quoted = false,
    closed = false,
    line = 1,
    start = 1;
  for (let i = 0; i <= s.length; i++) {
    let ch = s[i] ?? "\n";
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else {
        cell += ch;
        if (ch === "\n") line++;
      }
    } else if (ch === sep || ch === "\n") {
      row.push(cell.trim());
      cell = "";
      closed = false;
      if (ch === "\n") {
        row.line = start;
        if (row.some(Boolean)) out.push(row);
        row = [];
        start = ++line;
      }
    } else if (ch === '"' && !cell && !closed) quoted = true;
    else if (closed || ch === '"') throw Error(line + "행 · 따옴표 오류");
    else cell += ch;
  }
  if (quoted) throw Error(start + "행 · 닫히지 않은 따옴표");
  return out;
}
export function csv(rows) {
  return rows
    .map((row) =>
      row
        .map((v) => {
          let s = String(v ?? "");
          if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
}
export const keys =
  "subject title topic standard type level points prompt material media view choices answer explanation source year tags intent rubric trap image itemCode page part domain behavior seconds basis reason0 reason1 reason2 reason3 reason4 recheck".split(
    " ",
  );
export function itemCSV(items) {
  return csv([
    keys,
    ...items.map((q) =>
      keys.map((k) => (k === "choices" ? JSON.stringify(q.choices) : q[k])),
    ),
  ]);
}
export function validate(obj, line) {
  try {
    const q = {
      type: types[0],
      media: media[0],
      level: "중",
      points: 2,
      choices: [],
      topic: "미분류",
      standard: "[확인 필요]",
    };
    for (const k of keys)
      if (obj[k] !== undefined && obj[k] !== "") {
        if (k === "choices") {
          q.choices = Array.isArray(obj[k]) ? obj[k] : JSON.parse(obj[k]);
          continue;
        }
        if (!["number", "string"].includes(typeof obj[k])) throw Error(k);
        q[k] = String(obj[k]).trim();
      }
    q.points = Number(q.points);
    for (const k of ["seconds", "page"])
      if (q[k] && (!Number.isSafeInteger(+q[k]) || +q[k] <= 0)) throw Error(k);
    if (
      !subjects.includes(q.subject) ||
      !types.includes(q.type) ||
      !levels.includes(q.level) ||
      !media.includes(q.media)
    )
      throw Error("과목·유형·난이도·자료 유형 확인");
    if (!q.prompt || !q.answer || !Number.isFinite(q.points) || q.points <= 0)
      throw Error("발문·정답·양수 배점 필요");
    if (
      !Array.isArray(q.choices) ||
      q.choices.some((v) => typeof v !== "string") ||
      (q.type !== "서술형" &&
        (!/^[1-5]$/.test(q.answer) ||
          q.choices.length !== 5 ||
          q.choices.some((v) => !v.trim())))
    )
      throw Error("선지 5개와 정답 번호 확인");
    if (q.image && !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(q.image))
      throw Error("PNG 형식 확인");
    return q;
  } catch (e) {
    throw Error(line + "행 · " + e.message);
  }
}
export function imports(raw) {
  const s = raw.trim();
  if (/^[\[{]/.test(s)) {
    let data;
    try {
      data = JSON.parse(s);
    } catch (e) {
      const pos = Number(e.message.match(/position (\d+)/)?.[1] ?? s.length);
      throw Error(s.slice(0, pos).split("\n").length + "행 · JSON 문법 확인");
    }
    const list = Array.isArray(data) ? data : data.items;
    if (!list?.length) throw Error("items 배열 필요");
    return list.map((q, i) => validate(q, i + 1));
  }
  const [header, ...rows] = parse(s);
  if (!rows.length || new Set(header).size !== header.length)
    throw Error("1행 · 헤더와 데이터 확인");
  return rows.map((r) => {
    if (r.length !== header.length) throw Error(r.line + "행 · 열 개수 확인");
    return validate(
      Object.fromEntries(header.map((k, i) => [k, r[i]])),
      r.line,
    );
  });
}
export const tally = (rows, k) =>
  rows.reduce((a, q) => {
    const key = q[k] || "미분류";
    a[key] = (a[key] || 0) + 1;
    return a;
  }, Object.create(null));
export function summary(rows) {
  const mc = rows.filter((q) => q.type !== "서술형"),
    counts = tally(mc, "answer");
  return {
    counts,
    total: +rows.reduce((a, q) => a + Number(q.points), 0).toFixed(3),
    bias: Object.keys(counts).filter(
      (n) => mc.length >= 3 && counts[n] / mc.length >= 0.4,
    ),
  };
}
export function checks(q) {
  const warnings = [];
  if (q.view && !q.material && !q.image) warnings.push("보기의 근거 자료 확인");
  if (q.type !== "서술형") {
    let arr = q.choices.map((s) => s.trim()).filter(Boolean);
    if (arr.length < 5) warnings.push("빈 선지");
    if (new Set(arr).size < arr.length) warnings.push("중복 선지");
  }
  if (/['"“‘]|밑줄/.test(q.prompt) && !/__.+__/.test(q.prompt))
    warnings.push("밑줄 표시 확인");
  return warnings;
}
export const table = (rows) =>
  `<table>${rows.map((r, i) => `<tr>${r.map((v) => (i ? `<td>${esc(v)}</td>` : `<th>${esc(v)}</th>`)).join("")}</tr>`).join("")}</table>`;
export const nums = "①②③④⑤";
export function question(q, n, edit = false) {
  const mark = (k) => (edit ? ` data-edit="${k}"` : "");

  let mat = esc(q.material);
  if (q.media === "표" && mat)
    try {
      mat = table(parse(q.material));
    } catch {}
  return `<article>${edit ? `<b data-edit="title" class="qtitle">${esc(q.title)}</b>` : ""}<strong>${n}. <span${mark("prompt")}>${esc(
    q.prompt,
  )
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(
      /__(.+?)__/g,
      "<u>$1</u>",
    )}</span></strong> [<span${mark("points")}>${esc(q.points)}</span>점]
${mat || q.image ? `<section>${mat}${q.image ? `<img alt="첨부 자료" src="${esc(q.image)}">` : ""}${q.source ? `<small>${esc(q.source)}</small>` : ""}</section>` : ""}
${q.view ? `<section><center>〈 보기 〉</center>${esc(q.view)}</section>` : ""}
${q.type === "서술형" ? '<div class="lines"></div>' : q.choices.map((c, i) => `<div>${nums[i]} <span${mark("c" + i)}>${esc(c)}</span></div>`).join("")}</article>`;
}
