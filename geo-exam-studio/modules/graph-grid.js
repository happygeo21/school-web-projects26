import { $, parse, esc } from "./core.js";
// Keep negative numbers intact. The spreadsheet export escape is inappropriate here.
export const serialize = (rows) =>
  rows
    .map((row) =>
      row
        .map((s) =>
          /[,"\r\n\t]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s,
        )
        .join(","),
    )
    .join("\n");
export function gridEditor() {
  const input = $("#data"),
    box = $("#gridEdit");
  let rows;
  function build() {
    box.innerHTML = `<div class="cells">${rows.map((row, i) => `<div class="row">${row.map((v, j) => `<input aria-label="${i + 1}행 ${j + 1}열" value="${esc(v)}" data-r="${i}" data-c="${j}">`).join("")}</div>`).join("")}</div><div class="row">${["행 추가", "마지막 행 삭제", "열 추가", "마지막 열 삭제"].map((t) => `<button type="button">${t}</button>`).join("")}</div>`;
    box.querySelectorAll("button").forEach(
      (b, i) =>
        (b.onclick = () => {
          if (i === 0) rows.push(rows[0].map(() => ""));
          if (i === 1 && rows.length > 1) rows.pop();
          if (i === 2 && rows[0].length < 9) rows.forEach((r) => r.push(""));
          if (i === 3 && rows[0].length > 1) rows.forEach((r) => r.pop());
          build();
          sync();
        }),
    );
  }
  function sync() {
    input.value = serialize(rows);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  box.oninput = (e) => {
    e.stopPropagation();
    const { r, c } = e.target.dataset;
    rows[r][c] = e.target.value;
    sync();
  };
  function switchMode(table) {
    if (table) {
      try {
        rows = parse(input.value);
        if (!rows.length)
          rows = [
            ["", ""],
            ["", ""],
          ];
        const cols = Math.max(...rows.map((r) => r.length));
        rows.forEach((r) => {
          while (r.length < cols) r.push("");
        });
        build();
      } catch (e) {
        $("#error").textContent = e.message;
        return;
      }
    }
    box.hidden = !table;
    input.parentElement.hidden = table;
    $("#gridTab").setAttribute("aria-pressed", table);
    $("#csvTab").setAttribute("aria-pressed", !table);
  }
  $("#gridTab").onclick = () => switchMode(true);
  $("#csvTab").onclick = () => switchMode(false);
}
