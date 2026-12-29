import { assignCodes, explanation } from "./review.js";
import { quick } from "./quick.js";
import {
  standards,
  subjects,
  levels,
  types,
  media,
} from "../data/standards.js";
import { samples } from "../data/sample-items.js";
import {
  $,
  esc,
  uid,
  question,
  imports,
  itemCSV,
  download,
  opt,
} from "./core.js";
const filters = {};
let pasteText = "";
export function bank({ state: s, work, save, go, add, toast, restore }) {
  const unique = (k) => [...new Set(s.items.map((q) => q[k]).filter(Boolean))];
  const fields = {
    subject: ["과목", subjects],
    topic: ["주제", unique("topic")],
    standard: ["성취기준", unique("standard")],
    origin: ["출제 구분", ["창작 샘플", "가져온 기출", "내가 만든 문항"]],
    year: ["연도", unique("year")],
    level: ["난이도", levels],
    type: ["문항 유형", types],
    media: ["자료 유형", media],
  };
  work.innerHTML = `<details class="card"><summary>문항 파일 열기 · 저장 · 백업</summary>
<p>기출 JSON / CSV 파일을 고르거나 붙여넣으세요. <a href="./data/schema.md">규격 보기</a></p>
<input type="file" id="file" accept=".json,.csv,.txt"><textarea id="paste" aria-label="문항 붙여넣기"></textarea><p id="parsed"></p>
<div class="row"><button id="importBtn" disabled>가져오기</button><button id="tc">CSV 예시</button><button id="tj">JSON 예시</button><button id="ec">검색 결과 CSV</button><button id="ej">검색 결과 JSON</button><button id="back">전체 백업</button><label>백업 복원<input type="file" id="restore" accept=".json"></label></div></details>
<details class="card" id="quick"></details><div class="layout"><aside class="card"><details id="filterBox" ${matchMedia("(min-width:851px)").matches || Object.values(filters).some(Boolean) ? "open" : ""}><summary>과목·난이도로 찾기</summary><div class="row"><button id="reset">조건 지우기</button></div><div class="filters">${Object.entries(
    fields,
  )
    .map(
      ([k, [title, arr]]) =>
        `<label>${title}<select id="${k}"><option value="">전체</option>${opt(arr, filters[k])}</select></label>`,
    )
    .join("")}</div></details></aside>
<div><div class="row"><input id="search" type="search" placeholder="발문, 자료, 해설, 출처, 태그 검색" value="${esc(filters.search)}"><button class="primary" id="create">＋ 직접 만들기</button></div><p id="count"></p><div id="cards"></div></div></div>`;
  $("#paste").value = pasteText;
  let list = [],
    batch = [];
  const reset = () => {
    for (const k in filters) delete filters[k];
    go(0);
  };
  quick({ state: s, save, toast }, reset);
  const filterInputs = [...work.querySelectorAll("#filterBox select")];
  function edit(draft) {
    if (s.draft && !confirm("현재 편집 초안을 교체할까요?")) return;
    s.draft = draft;
    save();
    go(1);
  }
  $("#create").onclick = () => edit(null);
  $("#reset").onclick = reset;
  function render() {
    list = s.items.filter(
      (q) =>
        filterInputs.every((el) => !el.value || q[el.id] === el.value) &&
        Object.entries(q)
          .filter(([k]) => k !== "image")
          .map(([, v]) => v)
          .join(" ")
          .toLowerCase()
          .includes($("#search").value.trim().toLowerCase()),
    );
    $("#count").textContent =
      `검색 결과 ${list.length} / 전체 ${s.items.length}문항`;
    $("#cards").innerHTML =
      list
        .map(
          (
            q,
            i,
          ) => `<div class="card"><div class="meta"><b>${esc(q.subject)}</b>　${esc(q.topic)} · ${q.level} · ${q.type} · ${q.origin} ${esc(q.year)}</div>${question(q, i + 1)}<small>${esc(q.standard)} ${esc(standards.find((t) => t.standard === q.standard)?.reference)}</small>
<details><summary>정답 · 해설</summary><p>${esc(q.answer)}　${esc(explanation(q))}</p></details>
<div class="row"><button class="primary">세트에 담기</button><button>복제해서 변형</button><button>수정</button><button>삭제</button></div></div>`,
        )
        .join("") || "조건에 맞는 문항이 없습니다.";
    $("#cards")
      .querySelectorAll(".card")
      .forEach((el, i) => {
        const q = list[i],
          [put, copy, mod, del] = el.querySelectorAll("button");
        const markAdded = () => {
          put.textContent = "✓ 담음 · 시험지 보기";
          put.onclick = () => go(5);
          put.title = "담은 문항을 시험지에서 확인합니다";
        };
        if (s.set.some((r) => r.id === q.id)) markAdded();
        else
          put.onclick = () => {
            add(q);
            markAdded();
          };
        copy.onclick = () =>
          edit({ ...q, itemCode: "", id: "", origin: "내가 만든 문항" });
        mod.onclick = () => edit({ ...q });
        del.onclick = () => {
          if (confirm("문항은행과 세트에서 삭제할까요?")) {
            s.items = s.items.filter((x) => x !== q);
            s.set = s.set.filter((x) => x.id !== q.id);
            if (s.draft?.id === q.id) s.draft = null;
            save();
            go(0);
          }
        };
      });
  }
  [...filterInputs, $("#search")].forEach(
    (el) =>
      (el.oninput = () => {
        filters[el.id] = el.value;
        render();
      }),
  );
  function preview() {
    pasteText = $("#paste").value;
    batch = [];
    try {
      batch = imports(pasteText);
      $("#parsed").textContent =
        batch.length +
        "문항 · " +
        batch
          .slice(0, 3)
          .map((q) => q.prompt)
          .join(" / ");
    } catch (e) {
      $("#parsed").textContent = e.message;
    }
    $("#importBtn").disabled = !batch.length;
  }
  $("#paste").oninput = preview;
  $("#file").onchange = async (e) => {
    $("#paste").value = await e.target.files[0].text();
    preview();
  };
  $("#importBtn").onclick = () => {
    assignCodes([...s.items, ...batch]);
    s.items = batch
      .map((q) => ({ ...q, origin: "가져온 기출", id: uid() }))
      .concat(s.items);
    save();
    reset();
    toast(batch.length + "문항 가져옴");
  };
  $("#restore").onchange = async (e) => {
    try {
      restore(JSON.parse((await e.target.files[0].text()).trim()));
    } catch (err) {
      alert(err.message);
    }
  };
  for (const [id, rows] of [
    ["t", () => samples.slice(0, 2)],
    ["e", () => list],
  ]) {
    $("#" + id + "j").onclick = () => download("items.json", rows());
    $("#" + id + "c").onclick = () => download("items.csv", itemCSV(rows()));
  }
  $("#back").onclick = () => download("geo-backup.json", { ...s, version: 1 });
  if (pasteText) preview();
  render();
}
