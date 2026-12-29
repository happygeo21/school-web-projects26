import { assignCodes } from "./modules/review.js";
import { edited, defaults } from "./modules/exam.js";
import { samples } from "./data/sample-items.js";
import { $, validate, uid, keys } from "./modules/core.js";
import { bank } from "./modules/bank.js";
import { author } from "./modules/author.js";
import { grapher } from "./modules/grapher.js";
import { annotator } from "./modules/annotator.js";
import { catalog } from "./data/source-catalog.js";
import { builder } from "./modules/set-builder.js";
import { mapStudio } from "./modules/map-studio.js";
import { blankMap } from "./modules/blank-map-pin.js";
const tabs = [
  "문항은행",
  "문제 개발",
  "그래프",
  "도식 편집",
  "공식 통계",
  "시험지 세트",
  "통계 지도",
  "백지도·지도핀",
];
const work = $("#work");
let db,
  timer,
  current = -1,
  expert = false,
  forming = false;
function toast(s) {
  $("output").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("output").textContent = ""), 3500);
}
const initial = () => ({
  items: structuredClone(samples),
  exam: { ...defaults },
  presets: [],
  seed: null,
  set: [],
  name: "지리 정기시험",
  subject: "통합사회",
  purpose: "내신 참고",
  draft: null,
});
let state = initial();
try {
  db = await new Promise((ok, fail) => {
    const req = indexedDB.open("geo-exam-studio", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("docs");
    req.onsuccess = () => ok(req.result);
    req.onerror = fail;
  });
  state = await new Promise((ok, fail) => {
    const r = db.transaction("docs").objectStore("docs").get("current");
    r.onsuccess = () => ok(r.result || state);
    r.onerror = fail;
  });
} catch {
  alert("기기 저장소 접근 실패 · 새로고침 전 백업하세요.");
}
// Refresh only unchanged built-in records. Never rewrite imported or authored items.
for (const q of state.items) {
  const sample = samples.find((x) => x.id === q.id);
  if (
    sample &&
    q.origin === "창작 샘플" &&
    q.standard.startsWith("[확인 필요]")
  )
    Object.assign(q, {
      standard: sample.standard,
      reference: sample.reference,
    });
}
state.exam = { ...defaults, ...state.exam };
state.presets ??= [];
const isFormativeSet = () =>
  state.purpose === "형성평가" && state.exam.profile === "general";
let pending;
function save() {
  assignCodes(state.items);
  clearTimeout(pending);
  if (!db) return;
  const tx = db.transaction("docs", "readwrite");
  tx.onabort = () => alert("기기 저장 실패 · 용량을 확인하고 백업하세요.");
  tx.objectStore("docs").put(state, "current");
}
const app = {
  state,
  work,
  toast,
  go,
  nav,
  fillSample() {
    if (state.set.length) return;
    for (const sample of samples.slice(0, 5)) {
      let q = state.items.find(
        (item) => item.origin === "창작 샘플" && item.prompt === sample.prompt,
      );
      if (!q) {
        q = { ...structuredClone(sample), id: uid() };
        state.items.push(q);
      }
      state.set.push({ id: q.id, points: q.points });
    }
  },
  save,
  later() {
    clearTimeout(pending);
    pending = setTimeout(save, 400);
  },
  rows: () =>
    state.set.map((r) =>
      edited(
        state.items.find((q) => q.id === r.id),
        r,
      ),
    ),
  insert(patch) {
    state.draft = { ...state.draft, ...patch };
    save();
    go(1);
    toast("편집 중인 문항에 자료를 넣었습니다.");
  },
  add(q) {
    if (state.set.some((r) => r.id === q.id))
      return toast("이미 세트에 있습니다.");
    state.set.push({ id: q.id, points: q.points });
    save();
    nav();
    toast(
      forming && isFormativeSet() && state.set.length === 5
        ? "5문항을 담았어요. ③ 시험지 뽑기에서 확인하세요."
        : "시험지 세트에 담았습니다.",
    );
  },
  restore(data) {
    if (
      data.version !== 1 ||
      !Array.isArray(data.items) ||
      !Array.isArray(data.set)
    )
      throw Error("백업 형식 확인");
    const ids = new Map(),
      next = initial();
    next.items = data.items.map((q, i) => {
      const id = uid();
      if (ids.has(q.id)) throw Error("중복 ID");
      ids.set(q.id, id);
      return {
        ...validate(q, i + 1),
        origin: ["창작 샘플", "내가 만든 문항"].includes(q.origin)
          ? q.origin
          : "가져온 기출",
        id,
      };
    });
    next.set = data.set.map((r) => {
      if (!ids.has(r.id) || !Number.isFinite(r.points) || r.points <= 0)
        throw Error("세트 확인");
      const rec = { id: ids.get(r.id), points: r.points };
      if (r.edits) {
        const q = next.items.find((item) => item.id === rec.id);
        const result = validate(edited(q, r), 1);
        rec.edits = {
          ...Object.fromEntries(
            ["page", "seconds", "behavior", "domain", "part"]
              .filter((k) => k in r.edits)
              .map((k) => [k, result[k] || ""]),
          ),
          prompt: result.prompt,
          answer: result.answer,
          choices: result.choices,
          title: String(r.edits.title || ""),
        };
      }
      return rec;
    });
    for (const k of ["name", "subject", "purpose"])
      next[k] = String(data[k] ?? next[k]);
    next.answerSize = [0, 1, 2].includes(data.answerSize) ? data.answerSize : 1;
    const safeExam = (v) =>
      Object.fromEntries(
        Object.entries(defaults).map(([k, def]) => [
          k,
          k === "paper"
            ? v?.paper === "A4"
              ? "A4"
              : "B4"
            : String(v?.[k] ?? def),
        ]),
      );
    next.exam = safeExam(data.exam);
    next.presets = Array.isArray(data.presets)
      ? data.presets.map(safeExam)
      : [];
    next.seed = Number.isInteger(data.seed) ? data.seed : null;
    next.dark = !!data.dark;
    if (data.draft) {
      const d = data.draft;
      next.draft = Object.fromEntries(
        keys.filter((k) => typeof d[k] === "string").map((k) => [k, d[k]]),
      );
      if (d.image && !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(d.image))
        throw Error("초안 이미지 확인");
      if (
        Array.isArray(d.choices) &&
        d.choices.every((x) => typeof x === "string")
      )
        next.draft.choices = d.choices.slice(0, 5);
      next.draft.id = ids.get(d.id) || "";
    }
    if (confirm("기존 문항, 세트 및 편집 초안을 백업 파일로 교체할까요?")) {
      Object.assign(state, next);
      document.body.classList.toggle("dark", state.dark);
      save();
      go(0);
    }
  },
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && pending) save();
});
const pages = [
  bank,
  author,
  grapher,
  annotator,
  catalog,
  builder,
  mapStudio,
  blankMap,
];
const steps = [[0, 1], [2, 3, 4, 6, 7], [5]];
const stepNames = ["① 문항 고르기", "② 자료 붙이기", "③ 시험지 뽑기"];
function nav() {
  const bar = $("nav"),
    sub = $("#toolsRow");
  bar.replaceChildren();
  sub.replaceChildren();
  bar.classList.toggle("steps", !expert);
  bar.setAttribute("aria-label", expert ? "전체 도구" : "작업 순서");
  $("#expert").textContent = expert ? "기본 보기" : "전체 8탭";
  $("#expert").setAttribute("aria-pressed", expert);
  if (current < 0) return;
  const group = steps.findIndex((pages) => pages.includes(current));
  function link(target, page, title, active) {
    const btn = document.createElement("button");
    btn.textContent = title;
    btn.dataset.page = page;
    btn.setAttribute("aria-pressed", active);
    btn.onclick = () => {
      if (page !== current) go(page);
    };
    target.append(btn);
  }
  const count = " · " + state.set.length;
  if (expert)
    tabs.forEach((t, i) =>
      link(bar, i, t + (i === 5 ? count : ""), i === current),
    );
  else {
    steps.forEach(([page], i) =>
      link(
        bar,
        page,
        stepNames[i] + (i === 2 && state.set.length ? count : ""),
        i === group,
      ),
    );
    if (group !== 2)
      steps[group].forEach((i) =>
        link(sub, i, i === 1 ? "직접 문제 만들기" : tabs[i], i === current),
      );
  }
  if (!expert && forming && current === 0) {
    const strip = document.createElement("div");
    strip.id = "progress";
    strip.innerHTML = isFormativeSet()
      ? `<b>형성평가 · ${state.set.length} / 5문항</b><progress aria-label="담은 문항 수" max="5" value="${Math.min(5, state.set.length)}"></progress>`
      : `<b>기존 세트 설정 유지 · ${state.set.length}문항</b>`;
    link(strip, 5, "시험지 확인 →", false);
    sub.append(strip);
  }
}
function start() {
  work.replaceChildren($("#tasks").content.cloneNode(true));
  $("#fast").onclick = () => {
    forming = true;
    if (!state.set.length) {
      Object.assign(state.exam, {
        profile: "general",
        targetPoints: "",
        paper: "A4",
      });
      state.purpose = "형성평가";
      if (["지리 정기시험", "2028 통합사회 수능"].includes(state.name))
        state.name = "형성평가";
      save();
    }
    go(0);
    $("#filterBox").open = true;
  };
  $("#sat").onclick = () => {
    go(5);
    $("#csat").click();
  };
  $("#art").onclick = () => $("#pictures").showModal();
  $("#convert").onclick = () => {
    go(0);
    $("#quick").open = true;
    $("#rough").focus({ preventScroll: true });
  };
}
$("#dismiss").onclick = () => $("#pictures").close();
$("#pictures")
  .querySelectorAll("[data-page]")
  .forEach(
    (b) =>
      (b.onclick = () => {
        $("#pictures").close();
        go(+b.dataset.page);
      }),
  );
$("#home").onclick = () => {
  expert = false;
  forming = false;
  go(-1);
};
$("#expert").onclick = () => {
  expert = !expert;
  if (current < 0) go(0);
  else nav();
};
function go(i) {
  current = i;
  document.body.classList.toggle("landing", i < 0);
  $("output").textContent = "";
  nav();
  window.onkeydown = null;
  work.replaceChildren();
  if (i < 0) {
    $("h1").textContent = "오늘 뭐 하실 건가요?";
    start();
  } else {
    $("h1").textContent = tabs[i];
    pages[i](app);
  }
  window.scrollTo(0, 0);
}
document.body.classList.toggle("dark", !!state.dark);
$("#theme").onclick = () => {
  state.dark = document.body.classList.toggle("dark");
  save();
};
save();
go(-1);
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => toast("오프라인 캐시를 사용할 수 없습니다."));
