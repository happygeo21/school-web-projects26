import { $, field, values, validate, uid, nums } from "./core.js";
import { subjects, types } from "../data/standards.js";
const example = `1. 연중 강수량이 같은 두 도시를 비교한 설명으로 옳은 것은?
<자료> A는 여름에, B는 겨울에 강수가 집중된다.
<보기>
ㄱ. 두 도시는 강수의 계절 분포가 다르다.
ㄴ. A의 연 강수량이 더 많다.
① ㄱ ② ㄴ ③ ㄱ, ㄴ ④ 모두 틀림 ⑤ 판단 불가
정답: ①
해설: 강수가 집중되는 계절만 다르다.`;
export function splitQuestion(input) {
  const draft = {
      prompt: "",
      material: "",
      view: "",
      answer: "",
      explanation: "",
    },
    errors = [];
  const lines = input.replace(/\r\n?/g, "\n").split("\n");
  let key = "prompt",
    expected = 0,
    answerLine = 0;
  const marker =
    /(?:[<〈《【\[]\s*)?(보\s*기|자\s*료|정\s*답|해\s*설)(?:\s*[>〉》】\]]\s*[:：]?|\s*[:：]|\s*(?=[①②③④⑤1-5]|$))|[①②③④⑤]/g;
  function append(s) {
    if (s.trim())
      draft[key] = [draft[key], s.trim()].filter(Boolean).join("\n");
  }
  lines.forEach((line, i) => {
    let s = line.trim();
    const no = s.match(/^(?:문항?\s*)?(\d{1,3})\s*(?:[.)번]|．)\s*/);
    if (no && !draft.prompt) {
      draft.number = no[1];
      s = s.slice(no[0].length);
    } else if (no && draft.answer)
      errors.push(i + 1 + "행 · 한 문항씩 붙여넣으세요.");
    if (/^(정\s*답|해\s*설|보\s*기|자\s*료)\s+/.test(s))
      s = s.replace(/^(\S+)\s+/, "$1: ");
    if (key === "explanation") {
      append(s);
      return;
    }
    let cursor = 0;
    for (const m of s.matchAll(marker)) {
      if (key === "explanation" || (!m[1] && key === "answer")) continue;
      // A marker inside the stem can be a reference, e.g. “<보기>에서”.
      if (
        m[1] &&
        /^(보기|자료)$/.test(m[1].replace(/\s/g, "")) &&
        /^(에서|를|을|의|에|와|과|로|는|은|중)/.test(
          s.slice(m.index + m[0].length),
        )
      )
        continue;
      append(s.slice(cursor, m.index));
      cursor = m.index + m[0].length;
      if (m[1]) {
        key = {
          보기: "view",
          자료: "material",
          정답: "answer",
          해설: "explanation",
        }[m[1].replace(/\s/g, "")];
        if (key === "answer") answerLine = i + 1;
      } else {
        const j = nums.indexOf(m[0]);
        if (j !== expected)
          errors.push(
            i + 1 + "행 · " + (nums[expected] || "중복 선지") + " 확인",
          );
        key = "c" + j;
        expected = j + 1;
      }
    }
    append(s.slice(cursor));
  });
  draft.answer = draft.answer
    .replace(/^([①②③④⑤])/, (v) => String(nums.indexOf(v) + 1))
    .replace(/^([1-5])\s*번$/, "$1");
  draft.type = expected ? (draft.view ? "합답형" : "5지선다") : "서술형";
  if (!draft.prompt) errors.push("1행 · 발문 누락");
  if (expected)
    for (let i = 0; i < 5; i++)
      if (!draft["c" + i])
        errors.push(
          (answerLine || lines.length) + "행 앞 · " + nums[i] + " 누락",
        );
  if (!draft.answer || (expected && !/^[1-5]$/.test(draft.answer)))
    errors.push((answerLine || lines.length) + "행 · 정답 확인");
  return { draft, errors };
}
let roughText = "";
export function quick(app, reset) {
  $("#quick").innerHTML =
    `<summary>한글·PDF 붙여넣기 · 1분 간편 변환기</summary><p>학생 개인정보를 지운 뒤 한 문항씩 붙여넣고 분리된 내용을 확인하세요. 원문을 다시 바꾸면 아래 입력란도 갱신됩니다.</p><button id="sampleRaw">예시 넣기</button><textarea id="rough" aria-label="문제 원문"></textarea><p id="issues" role="status"></p><div id="review"></div>`;
  const rough = $("#rough");
  rough.value = roughText;
  function preview() {
    roughText = rough.value;
    const { draft: d, errors } = splitQuestion(rough.value);
    $("#issues").textContent =
      errors.join(" / ") || "자동 분리 완료 · 저장 전 원문과 대조하세요.";
    const f = (title, k, t) => field(title, k, d[k], t);
    $("#review").innerHTML =
      `<form class="grid">${f("번호", "number")}${f("과목", "subject", subjects)}${f("유형", "type", types)}${f("출처", "source")}${f("발문", "prompt", "area")}${f("자료", "material", "area")}${f("보기", "view", "area")}${[...nums].map((n, i) => f(n, "c" + i)).join("")}${f("정답", "answer")}${f("해설", "explanation", "area")}<button class="primary">확인 후 로컬 저장</button><span role="alert"></span></form>`;
    const form = $("#review form");
    form.onsubmit = (e) => {
      e.preventDefault();
      const q = values(form);
      q.choices =
        q.type === "서술형" ? [] : [...nums].map((_, i) => q["c" + i]);
      q.tags = q.number ? "원문 " + q.number + "번" : "";
      try {
        const item = validate(q, 1);
        app.state.items.unshift({ ...item, id: uid(), origin: "가져온 기출" });
        app.save();
        reset();
        app.toast("검토한 문항을 이 기기에 저장했습니다.");
      } catch (err) {
        form.querySelector("span").textContent = err.message;
      }
    };
  }
  rough.oninput = preview;
  $("#sampleRaw").onclick = () => {
    rough.value = example;
    preview();
  };
  if (roughText) preview();
}
