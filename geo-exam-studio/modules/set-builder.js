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
let mode = 0;
export function builder(app) {
  const { work, state: s, save, rows } = app;
  work.innerHTML = `<div class="card noPrint"><div class="grid">${field("세트 이름", "name", s.name)}${field("과목", "subject", s.subject, subjects)}${field("목적", "purpose", s.purpose, ["방과후", "형성평가", "내신 참고", "수행 연계"])}</div>
<label>서술형 답안 칸 · <b id="sizeName"></b><input type="range" min="0" max="2" step="1" value="${s.answerSize ?? 1}" id="answerSize"></label><div id="order"></div><div id="stats"></div><div class="row" id="modes">${["학생용 문제지", "정답 및 해설지", "문항정보표"].map((t, i) => `<button aria-pressed="${mode === i}">${t}</button>`).join("")}<button id="print">인쇄 / PDF</button><button id="csv">정보표 CSV</button><button id="json">세트 JSON</button></div></div><div class="paper"></div>`;
  function resize() {
    const i = +$("#answerSize").value;
    $("#sizeName").textContent = ["작게", "보통", "크게"][i];
    $(".paper").style.setProperty("--response", [3, 5, 9][i] + "em");
  }
  $("#answerSize").oninput = () => {
    s.answerSize = +$("#answerSize").value;
    resize();
    app.later();
  };
  resize();
  const info = () => [
    ["번호", "성취기준", "주제", "난이도", "유형", "배점", "정답"],
    ...rows().map((q, i) => [
      i + 1,
      q.standard,
      q.topic,
      q.level,
      q.type,
      q.points,
      q.answer,
    ]),
  ];
  function render() {
    const list = rows(),
      { total, bias, counts } = summary(list);
    const distribution = (k) =>
      Object.entries(tally(list, k))
        .map(([name, v]) => esc(name) + " " + v)
        .join(" · ");
    $("#stats").innerHTML =
      `<h3>${list.length}문항　${total}점</h3><div class="row">${[...nums].map((n, i) => `<span>${n} <meter max="${list.length || 1}" value="${counts[i + 1] || 0}"></meter> ${counts[i + 1] || 0}</span>`).join("")}</div>${bias.length ? "정답 40% 이상 · " + bias.join(", ") + "번" : ""}<p>난이도　${distribution("level")}</p><p>성취기준　${distribution("standard")}</p>`;
    $(".paper").innerHTML =
      `<center>${esc(s.subject)} · ${esc(s.purpose)} · ${total}점</center><h2>${esc(s.name)}</h2>` +
      (!list.length
        ? "문항은행에서 문항을 담아 주세요."
        : mode === 0
          ? `<div class="columns">${list.map((q, i) => question(q, i + 1)).join("")}</div>`
          : mode === 1
            ? "<h3>정답 및 해설</h3>" +
              table([
                ["번호", "정답"],
                ...list.map((q, i) => [i + 1, q.answer]),
              ]) +
              list
                .map(
                  (q, i) =>
                    `<article><b>${i + 1}. ${esc(q.answer)}</b>　${esc(q.explanation)}\n${esc(q.rubric)} ${esc(q.trap)}</article>`,
                )
                .join("")
            : "<h3>문항정보표</h3>" + table(info()));
  }
  work.querySelectorAll(".grid [name]").forEach(
    (el) =>
      (el.oninput = () => {
        s[el.name] = el.value;
        app.later();
        render();
      }),
  );
  $("#order").innerHTML = rows()
    .map(
      (q, i) =>
        `<div class="row"><span>${i + 1}. ${esc(q.prompt)}</span><input aria-label="${i + 1}번 배점" type="number" min="0.01" step="any" value="${q.points}"><button>↑</button><button>↓</button><button>빼기</button></div>`,
    )
    .join("");
  $("#order")
    .querySelectorAll(".row")
    .forEach((el, i) => {
      el.querySelector("input").onchange = (e) => {
        if (+e.target.value > 0) s.set[i].points = +e.target.value;
        else e.target.value = s.set[i].points;
        save();
        render();
      };
      el.querySelectorAll("button").forEach(
        (b, k) =>
          (b.onclick = () => {
            const j = i + (k ? 1 : -1);
            if (k === 2) s.set.splice(i, 1);
            else if (s.set[j]) [s.set[i], s.set[j]] = [s.set[j], s.set[i]];
            save();
            builder(app);
          }),
      );
    });
  $("#modes")
    .querySelectorAll("button")
    .forEach((b, i) => {
      if (i < 3)
        b.onclick = () => {
          mode = i;
          builder(app);
        };
    });
  $("#csv").onclick = () => download("info.csv", csv(info()));
  $("#json").onclick = () =>
    download("set.json", {
      name: s.name,
      subject: s.subject,
      purpose: s.purpose,
      items: rows(),
    });
  $("#print").onclick = () => window.print();
  render();
}
