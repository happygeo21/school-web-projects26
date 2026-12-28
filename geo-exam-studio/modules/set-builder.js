import { subjects } from "../data/standards.js";
import {
  $,
  esc,
  field,
  question,
  summary,
  tally,
  nums,
  table,
  csv,
  download,
} from "./core.js";
import { cover, heading, defaults, info, answers, variants } from "./exam.js";
import { officeUI, templateUI, connectOffice } from "./office.js";

let mode = 0;
const labels = {
  school: "학교명",
  year: "학년도",
  term: "학기",
  round: "차수",
  grade: "학년",
  count: "응시인원",
  code: "과목 코드",
  date: "월 일 교시",
  copyright: "저작권 고지",
};
const snapshotKeys = [
  "set",
  "name",
  "subject",
  "purpose",
  "exam",
  "answerSize",
  "seed",
  "presets",
];
export function builder(app, history = []) {
  const { work, state: s, save, rows, toast } = app;
  function remember() {
    history.push(
      structuredClone(Object.fromEntries(snapshotKeys.map((k) => [k, s[k]]))),
    );
    if (history.length > 40) history.shift();
    $("#undoSet").disabled = false;
  }
  function update() {
    save();
    builder(app, history);
    document.querySelector("nav button:nth-child(6)").textContent =
      "시험지 세트 · " + s.set.length;
  }
  const groups = () =>
    s.seed == null ? [{ name: "", rows: rows() }] : variants(rows(), s.seed);
  work.innerHTML = `<style id="pageRule"></style><div class="card noPrint"><div class="grid examFields">${field("세트 이름", "name", s.name)}${field("과목", "subject", s.subject, subjects)}${field("목적", "purpose", s.purpose, ["방과후", "형성평가", "내신 참고", "수행 연계"])}${field("용지 · 정기시험 B4 / 형성평가 A4", "paper", s.exam.paper, ["B4", "A4"])}</div>
 <details id="settings"><summary>시험 기본 정보 · 프리셋 · 내 양식</summary>
 <div class="grid examFields">${Object.entries(labels)
   .map(([k, t]) => field(t, k, s.exam[k], k === "copyright" ? "area" : "text"))
   .join("")}</div>
 <div class="row"><select id="presets" aria-label="시험 정보 프리셋"><option value="">기본 양식</option>${s.presets.map((v, i) => `<option value="${i}">${i + 1}. ${esc(heading({ ...v, subject: "" }))}</option>`).join("")}</select><button id="applyPreset">적용</button><button id="savePreset">현재 정보 저장</button></div>${templateUI}</details>
 <label>서술형 답안 칸 · <b id="sizeName"></b><input type="range" min="0" max="2" step="1" value="${s.answerSize ?? 1}" id="answerSize"></label>
 <div class="row"><button id="shuffle" class="primary">A/B형 ${s.seed == null ? "생성" : "다시 섞기"}</button><button id="original" ${s.seed == null ? "disabled" : ""}>원안 편집</button><button id="undoSet" ${history.length ? "" : "disabled"}>실행 취소 · Ctrl+Z</button></div>
 <p>${s.seed == null ? "⠿ 손잡이를 끌거나 화살표로 순서를 바꾸세요. 미리보기의 문항을 누르면 이 세트에서만 수정됩니다." : "A형과 B형을 함께 인쇄하거나 ZIP으로 받습니다. 수정은 원안 편집에서 하세요. 해설의 선지 번호와 순서 의존 문항을 확인하세요."}</p>
 <div id="order" ${s.seed == null ? "" : "hidden"}></div><div id="stats"></div>
 <div class="row" id="modes">${["학생용 문제지", "정답 및 해설지", "문항정보표"].map((t, i) => `<button aria-pressed="${mode === i}">${t}</button>`).join("")}</div>
 ${officeUI()}</div><div class="paper"></div>`;
  const undo = () => {
    if (history.length) {
      Object.assign(s, history.pop());
      update();
    }
  };
  $("#undoSet").onclick = undo;
  window.onkeydown = (e) => {
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "z" &&
      !e.target.matches("input,textarea,select")
    ) {
      e.preventDefault();
      undo();
    }
  };
  $("#savePreset").onclick = () => {
    remember();
    s.presets.push({ ...s.exam });
    update();
    $("#settings").open = true;
    $("#presets").value = s.presets.length - 1;
    toast("프리셋을 이 기기에 저장했습니다.");
  };
  $("#applyPreset").onclick = () => {
    remember();
    s.exam = {
      ...($("#presets").value === ""
        ? defaults
        : s.presets[+$("#presets").value]),
    };
    update();
    $("#settings").open = true;
  };
  $("#shuffle").onclick = () => {
    if (!s.set.length) return toast("문항을 먼저 담아 주세요.");
    remember();
    s.seed = crypto.getRandomValues(new Uint32Array(1))[0];
    mode = 0;
    update();
  };
  $("#original").onclick = () => {
    remember();
    s.seed = null;
    mode = 0;
    update();
  };
  function resize() {
    const i = +$("#answerSize").value;
    $("#sizeName").textContent = ["작게", "보통", "크게"][i];
    $(".paper").style.setProperty("--response", [3, 5, 9][i] + "em");
  }
  let sizing = false;
  $("#answerSize").oninput = () => {
    if (!sizing) remember();
    sizing = true;
    s.answerSize = +$("#answerSize").value;
    resize();
    app.later();
  };
  $("#answerSize").onchange = () => (sizing = false);
  resize();
  function report({ rows: list, name }) {
    const { total, bias, counts } = summary(list);
    const distribution = (k) =>
      Object.entries(tally(list, k))
        .map(([t, v]) => esc(t) + " " + v)
        .join(" · ");
    return `<h3>${name}　${list.length}문항　${total}점</h3><div class="row">${[...nums].map((n, i) => `<span>${n} <meter max="${list.length || 1}" value="${counts[i + 1] || 0}"></meter> ${counts[i + 1] || 0}</span>`).join("")}</div>${bias.length ? "정답 40% 이상 · " + bias.join(", ") + "번" : ""}<details><summary>난이도　${distribution("level")} · 성취기준 보기</summary>${distribution("standard")}</details>`;
  }
  function render() {
    const lists = groups();
    $("#stats").innerHTML = lists.map(report).join("");
    const paper = $(".paper");
    paper.dataset.size = s.exam.paper;
    $("#pageRule").textContent =
      `@page{size:${s.exam.paper === "A4" ? "210mm 297mm" : "257mm 364mm"};margin:14mm 13mm}`;
    paper.innerHTML = lists
      .map(({ name, rows: list }) => {
        const exam = { ...s.exam, name: s.name, subject: s.subject };
        const total = summary(list).total;
        return (
          `<div class="booklet"><center>${esc(heading(exam))}</center><h2>${esc(s.name)} ${name} · ${total}점</h2>` +
          (!list.length
            ? "문항은행에서 문항을 담아 주세요."
            : mode === 0
              ? `<div class="examCover">${table(cover(exam, list))}</div><div class="columns">${list.map((q, i) => question(q, i + 1, true)).join("")}</div>`
              : mode === 1
                ? "<h3>정답 및 해설</h3>" +
                  table(answers(list)) +
                  list
                    .map(
                      (q, i) =>
                        `<article><b data-edit="answer">${i + 1}. ${esc(q.answer)}</b>　${esc(q.explanation)}\n${esc(q.rubric)} ${esc(q.trap)}</article>`,
                    )
                    .join("")
                : "<h3>문항정보표</h3>" + table(info(list))) +
          "</div>"
        );
      })
      .join("");
    if (s.seed == null) {
      paper
        .querySelectorAll("article")
        .forEach((a, i) =>
          a
            .querySelectorAll("[data-edit]")
            .forEach((el) => editable(el, i, el.dataset.edit)),
        );
      paper
        .querySelectorAll("table:not(.examCover table) tr:not(:first-child)")
        .forEach((tr, i) => {
          if (mode !== 0) editable(tr.lastElementChild, i, "answer");
        });
    }
  }
  function editable(el, i, key) {
    const q = rows()[i],
      choice = key.startsWith("c"),
      index = +key.slice(1);
    el.tabIndex = 0;
    el.classList.add("editable");
    function start() {
      if (el.querySelector("textarea")) return;
      const old = choice ? q.choices[index] : (q[key] ?? "");
      const editor = document.createElement("textarea");
      editor.value = old;
      editor.setAttribute("aria-label", "빠른 수정");
      el.replaceChildren(editor);
      editor.focus();
      editor.select();
      editor.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === "Escape") {
          editor.value = old;
          editor.blur();
        }
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          editor.blur();
        }
      };
      editor.onblur = () => {
        const v = editor.value.trim(),
          r = s.set[i];
        if (
          (!v && key !== "title") ||
          (key === "points" && (!Number.isFinite(+v) || +v <= 0)) ||
          (key === "answer" && q.type !== "서술형" && !/^[1-5]$/.test(v))
        ) {
          toast("입력값을 확인하세요. 변경 전 값으로 복구했습니다.");
          render();
          return;
        }
        if (v !== String(old)) {
          remember();
          if (key === "points") r.points = +v;
          else {
            r.edits ??= {};
            if (choice) {
              r.edits.choices = [...q.choices];
              r.edits.choices[index] = v;
            } else r.edits[key] = v;
          }
          save();
          order();
        }
        render();
      };
    }
    el.onclick = start;
    el.onkeydown = (e) => {
      if (e.key === "Enter") start();
    };
  }
  work.querySelectorAll(".examFields [name]").forEach((el) => {
    let fresh = true;
    el.onblur = () => (fresh = true);
    el.oninput = () => {
      if (fresh) remember();
      fresh = false;
      if (Object.hasOwn(defaults, el.name)) s.exam[el.name] = el.value;
      else s[el.name] = el.value;
      if (el.name === "purpose") {
        s.exam.paper = ["방과후", "형성평가"].includes(s.purpose) ? "A4" : "B4";
        $("#paper").value = s.exam.paper;
      }
      app.later();
      render();
    };
  });
  function move(i, j) {
    if (!s.set[j] || i === j) return;
    remember();
    s.set.splice(j, 0, s.set.splice(i, 1)[0]);
    update();
  }
  function order() {
    $("#order").innerHTML = rows()
      .map(
        (q, i) =>
          `<div class="row" data-index="${i}"><button class="grip" aria-label="${i + 1}번 이동">⠿</button><span>${i + 1}. ${esc(q.title || q.prompt)}</span><input aria-label="${i + 1}번 배점" type="number" min="0.01" step="any" value="${q.points}"><button>↑</button><button>↓</button><button>빼기</button></div>`,
      )
      .join("");
    $("#order")
      .querySelectorAll(".row")
      .forEach((el, i) => {
        const [handle, up, down, remove] = el.querySelectorAll("button");
        el.querySelector("input").onchange = (e) => {
          if (+e.target.value > 0 && Number.isFinite(+e.target.value)) {
            remember();
            s.set[i].points = +e.target.value;
            save();
            render();
          } else e.target.value = s.set[i].points;
        };
        up.onclick = () => move(i, i - 1);
        down.onclick = () => move(i, i + 1);
        remove.onclick = () => {
          remember();
          s.set.splice(i, 1);
          update();
        };
        let target;
        handle.onpointerdown = (e) => {
          handle.setPointerCapture(e.pointerId);
          el.classList.add("moving");
        };
        handle.onpointermove = (e) => {
          if (!handle.hasPointerCapture(e.pointerId)) return;
          target?.classList.remove("drop");
          target = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest("#order [data-index]");
          target?.classList.add("drop");
          if (e.clientY < 55 || e.clientY > innerHeight - 55)
            window.scrollBy(0, e.clientY < 55 ? -35 : 35);
        };
        handle.onpointerup = handle.onpointercancel = (e) => {
          el.classList.remove("moving");
          target?.classList.remove("drop");
          if (target && e.type === "pointerup") move(i, +target.dataset.index);
          target = null;
        };
      });
  }
  $("#modes")
    .querySelectorAll("button")
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          mode = i;
          builder(app, history);
        }),
    );
  $("#csv").onclick = () =>
    download(
      "info.csv",
      csv(
        groups().flatMap((g) =>
          g.name ? [[g.name], ...info(g.rows)] : info(g.rows),
        ),
      ),
    );
  $("#json").onclick = () =>
    download("set.json", {
      name: s.name,
      subject: s.subject,
      purpose: s.purpose,
      items: rows(),
      variants: s.seed == null ? undefined : groups(),
    });
  connectOffice(app, groups, mode);
  order();
  render();
}
