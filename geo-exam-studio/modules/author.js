import { domains, parts } from "./review.js";
import {
  subjects,
  levels,
  types,
  media,
  standards,
} from "../data/standards.js";
import {
  $,
  uid,
  field,
  values,
  question,
  nums,
  readImage,
  validate,
  checks,
  summary,
} from "./core.js";
export function author(app) {
  const { work, state: s, save, go, toast } = app;
  const q = {
    ...standards[0],
    type: types[0],
    media: media[0],
    points: 2,
    level: "중",
    choices: [],
    ...s.draft,
  };
  const f = (title, k, t) => field(title, k, q[k], t);
  work.innerHTML = `<button class="mobile" id="toggle">편집 / 미리보기</button><div class="split">
<form class="card" id="editor"><div class="grid">${f("과목", "subject", subjects)}${f("주제", "topic")}${f("성취기준", "standard")}${f("출제 의도", "intent")}${f("난이도", "level", levels)}${f("배점", "points", "number")}${f("출처", "source")}${f("연도", "year")}${f("태그", "tags")}${f("유형", "type", types)}</div><datalist id="topics"></datalist>
<details id="metadata"><summary>문항정보표 · 영역과 풀이 시간</summary><div class="grid">${f("과정 · 공란이면 기준에서 추론", "part", ["", ...parts])}${f("주영역", "domain", ["", ...domains])}${f("행동 영역", "behavior")}${f("예상 풀이 시간(초)", "seconds", "number")}${f("원안 쪽", "page", "number")}</div></details>
${f("발문 · __밑줄__ / **강조**", "prompt", "area")}
${f("자료 유형", "media", media)}${f("자료 (가) / (나) · 표는 CSV/TSV", "material", "area")}
<label>이미지 첨부<input id="upload" type="file" accept="image/png,image/jpeg,image/webp"></label><div class="row"><button type="button" id="remove">그림 빼기</button><button type="button" id="graph">그래프 제작</button><button type="button" id="draw">도식 편집</button></div>
${f("〈보기〉 ㄱ · ㄴ · ㄷ · ㄹ", "view", "area")}
<div id="choices">${[...nums].map((n, i) => field(n, "c" + i, q.choices[i])).join("")}</div>${f("채점 기준 · 상 / 중 / 하", "rubric", "area")}
${f("정답 · 번호 1~5 또는 모범 답안", "answer")}${f("해설", "explanation", "area")}${f("오답 포인트", "trap")}
<details id="reasons"><summary>해설 보강 · 선택 입력</summary>${f("정답 근거", "basis", "area")}<div id="wrong">${[...nums].map((n, i) => f(n + " 오답 이유", "reason" + i)).join("")}</div>${f("재확인 질문", "recheck", "area")}</details>
<div class="row"><button class="primary">문항 저장</button><button id="put" type="button">저장 후 세트에 담기</button></div></form>
<div id="preview"><div class="card" id="check"></div><div class="paper"><h2>지리 탐구 영역</h2><div class="columns"></div></div></div></div>`;
  const form = $("#editor");
  $("#points").step = "any";
  $("#topic").setAttribute("list", "topics");
  function topics() {
    $("#topics").innerHTML = standards
      .filter((t) => t.subject === $("#subject").value)
      .map((t) => `<option>${t.topic}</option>`)
      .join("");
  }
  topics();
  function update(e) {
    if (e?.target?.id === "subject") {
      topics();
      $("#topic").value = $("#topics option").textContent;
    }
    if (["subject", "topic"].includes(e?.target?.id))
      $("#standard").value =
        standards.find(
          (t) =>
            t.subject === $("#subject").value && t.topic === $("#topic").value,
        )?.standard || "[확인 필요]";
    Object.assign(q, values(form));
    q.choices = [...nums].map((_, i) => q["c" + i]);
    const open = q.type === "서술형";
    $("#choices").hidden = open;
    $("#wrong").hidden = open;
    $("#rubric").parentElement.hidden = !open;
    $(".columns").innerHTML = question(q, 1);
    const rows = app.rows(),
      stats = summary(rows);
    $("#check").textContent = [
      "출제 점검",
      ...checks(q),
      "세트 " + stats.total + "점",
      stats.bias.length
        ? "40% 이상 편중 · " + stats.bias.join(", ") + "번"
        : "",
    ]
      .filter(Boolean)
      .join("　/　");
    if (e) {
      s.draft = q;
      app.later();
    }
  }
  form.oninput = update;
  update();
  $("#upload").onchange = (e) =>
    readImage(e.target.files[0], (image) => {
      q.image = image;
      update(true);
    });
  $("#remove").onclick = () => {
    q.image = "";
    update(true);
  };
  $("#graph").onclick = () => go(2);
  $("#draw").onclick = () => go(3);
  $("#toggle").onclick = () => $(".split").classList.toggle("show");
  function commit(put) {
    try {
      const item = {
        ...validate({ ...q, choices: q.type === "서술형" ? [] : q.choices }, 1),
        id: q.id || uid(),
        origin: "내가 만든 문항",
      };
      s.items = [item, ...s.items.filter((x) => x.id !== item.id)];
      s.draft = null;
      if (put && !s.set.some((r) => r.id === item.id)) app.add(item);
      save();
      go(put ? 5 : 0);
      toast("문항 저장 완료");
    } catch (e) {
      alert(e.message);
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    commit(false);
  };
  $("#put").onclick = () => commit(true);
}
