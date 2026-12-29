import { review } from "./review.js";
import { $, table, esc } from "./core.js";
import { hwpx, readForm } from "./hwpx-export.js";
import { answers, info } from "./exam.js";
import { zip } from "./archive.js";
const names = ["문제지", "정답해설", "문항정보표", "검수결과"];
let template = null;
export function officeUI() {
  return `<div class="row"><button id="hwpx" class="primary">HWPX 저장</button><button id="help">이음오피스에서 열기 안내</button><button id="bundle">3종 일괄 ZIP</button><button id="print">인쇄 / PDF</button><button id="csv">정보표 CSV</button><button id="json">세트 JSON</button></div>
<small id="activeForm"></small><dialog id="office"><h3>이음오피스에서 열기</h3><ol><li>HWPX를 내려받으세요. ZIP은 압축을 먼저 풀어 주세요.</li><li>이음오피스의 파일 열기에서 기기의 .hwpx 파일을 선택하세요.</li></ol>
<p>표 복사는 현재 유형의 정답표, 검수표 또는 문항정보표를 포함합니다. 학생용 문서에 붙여넣지 마세요.</p>
<div class="row"><button id="copyHTML">HTML 표 복사</button><button id="copyRTF">RTF 표 복사</button><button id="closeOffice">닫기</button></div><p id="clipStatus" role="status"></p></dialog>`;
}
export const templateUI = `<label>내 출제 양식 (.hwpx) · 현재 세션에서만 사용<input id="formUpload" type="file" accept=".hwpx"></label><div class="row"><button id="clearForm" type="button">표준 양식 사용</button><small id="formStatus" role="status"></small></div><div id="formSample"></div>`;
export function saveBinary(filename, bytes, type = "application/zip") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([bytes], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function rtfText(s) {
  return String(s)
    .replace(/\r?\n/g, " ")
    .replace(/[\\{}]|[^\x20-\x7e]/g, (c) =>
      c.charCodeAt(0) < 128
        ? "\\" + c
        : "\\u" + ((c.charCodeAt(0) << 16) >> 16) + "?",
    );
}
export function rtfTables(tables) {
  return (
    "{\\rtf1\\ansi\\uc1 " +
    tables
      .map(
        ({ name, data }) =>
          rtfText(name) +
          "\\par " +
          data
            .map(
              (r) =>
                "\\trowd " +
                r
                  .map(
                    (_, i) =>
                      "\\cellx" + Math.floor((9400 * (i + 1)) / r.length),
                  )
                  .join("") +
                " " +
                r.map((v) => "\\intbl " + rtfText(v) + "\\cell ").join("") +
                "\\row ",
            )
            .join("") +
          "\\pard\\par ",
      )
      .join("") +
    "}"
  );
}
export function connectOffice(app, groups, mode) {
  const { state: s, toast } = app;
  function status() {
    $("#activeForm").textContent = template
      ? "HWPX는 업로드한 양식의 용지·머리말을 우선합니다. 시험 기본 정보에서 반영 내용을 확인하세요."
      : "";
    $("#formSample").innerHTML = template
      ? `<b>가져온 머리말과 표 · 출력 전 확인</b><p>${esc(template.head || "기본 머리말 사용")}</p>${template.cells.length ? table(template.cells) : "표준 출제 원안 표 사용"}`
      : "";

    $("#formStatus").textContent = !template
      ? "표준 양식 · 학교명과 시험 정보는 이 기기에 저장됩니다."
      : (template.complex
          ? "복잡한 양식 · 용지, 여백, 머리말 글자만 반영하고 표준 2단 표를 생성합니다."
          : "단순 양식 · 용지, 여백, 단, 머리말 글자와 첫 일반 표를 재구성합니다.") +
        " 원본의 다른 본문·그림·서식은 제외됩니다. 인쇄 미리보기는 표준 양식입니다.";
  }
  status();
  $("#clearForm").onclick = () => {
    template = null;
    $("#formUpload").value = "";
    status();
  };
  $("#formUpload").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const input = e.target;
    template = null;
    status();
    $("#formStatus").textContent = "양식 확인 중…";
    try {
      const result = await readForm(file);
      if (!input.isConnected || input.files[0] !== file) return;
      template = result;
      status();
    } catch (err) {
      if (input.isConnected)
        $("#formStatus").textContent = "표준 양식 사용 · " + err.message;
    }
  };
  function write(all) {
    if ($("#formStatus").textContent === "양식 확인 중…")
      return toast("양식을 확인한 뒤 저장하세요.");
    if (!s.set.length) return toast("문항을 먼저 담아 주세요.");
    const entries = [];
    try {
      for (const group of groups()) {
        const name = group.name ? group.name + "-" : "";
        for (const i of all ? [0, 1, 2] : [mode]) {
          const options = {
            ...s.exam,
            name: s.name + (group.name ? " · " + group.name : ""),
            subject: s.subject,
            answerSize: s.answerSize,
          };
          entries.push([
            name + names[i] + ".hwpx",
            hwpx(
              group.rows,
              options,
              i,
              i === 0 ? template : template && { ...template, cells: [] },
            ),
          ]);
        }
      }
      if (entries.length === 1)
        saveBinary(...entries[0], "application/hwp+zip");
      else
        saveBinary(
          (groups().length > 1 ? "AB-" : "") +
            (all ? "시험지-정답-정보표" : names[mode]) +
            ".zip",
          zip(entries),
        );
    } catch (e) {
      toast("저장 실패 · " + e.message);
    }
  }
  $("#hwpx").onclick = () => write(false);
  $("#bundle").onclick = () => write(true);
  $("#print").onclick = () => window.print();
  $("#help").onclick = () => $("#office").showModal();
  $("#closeOffice").onclick = () => $("#office").close();
  async function copy(rtf) {
    const tables = groups().map(({ name, rows }) => ({
      name,
      data:
        mode === 3
          ? review(rows, s.exam)
          : mode === 2
            ? info(rows)
            : answers(rows),
    }));
    const html = tables
      .map(
        (t) => t.name + table(t.data).replace("<table>", '<table border="1">'),
      )
      .join("");
    const plain = tables
      .map((t) => t.name + "\n" + t.data.map((r) => r.join("\t")).join("\n"))
      .join("\n");
    const rich = rtfTables(tables),
      type = "text/rtf";
    const native = rtf && globalThis.ClipboardItem?.supports?.(type);
    const items = {
      "text/html": new Blob([html], { type: "text/html" }),
      "text/plain": new Blob([rtf && !native ? rich : plain], {
        type: "text/plain",
      }),
    };
    if (native) items[type] = new Blob([rich], { type });
    try {
      await navigator.clipboard.write([new ClipboardItem(items)]);
      $("#clipStatus").textContent =
        rtf && !native
          ? "이 브라우저는 RTF 형식 직접 복사를 지원하지 않아 RTF 원문과 HTML 표를 복사했습니다. RTF 파일도 저장합니다."
          : "표를 복사했습니다.";
      if (rtf && !native) saveBinary("표.rtf", rich, "application/rtf");
    } catch {
      $("#clipStatus").textContent =
        "클립보드 접근이 제한되어 표 파일을 대신 저장합니다.";
      saveBinary(
        rtf ? "표.rtf" : "표.html",
        rtf ? rich : '<meta charset="utf-8">' + html,
        rtf ? "application/rtf" : "text/html",
      );
    }
  }
  $("#copyHTML").onclick = () => copy(false);
  $("#copyRTF").onclick = () => copy(true);
}
