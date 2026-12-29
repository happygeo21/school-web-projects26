export const domains = [
  "지리",
  "윤리",
  "사회문화",
  "정치와법",
  "경제",
  "역사",
  "통합형",
];
export const parts = ["통합사회1", "통합사회2"];
export const partOf = (q) =>
  q.part || parts[Number(q.standard?.match(/10통사([12])/)?.[1]) - 1] || "";
export const profile2028 = {
  profile: "2028",
  targetPoints: "50",
  limitMinutes: "40",
  writingMinutes: "3",
  paper: "B4",
};
export const recommended = [8, 9, 8];
export const scores = [1.5, 2, 2.5];

// Process existing records first so a re-import never changes a bank item's code.
export function assignCodes(items) {
  const used = new Set();
  for (const q of items) {
    let code = String(q.itemCode || "").toUpperCase();
    while (!/^[A-Z0-9]{6}$/.test(code) || used.has(code))
      code = (crypto.getRandomValues(new Uint32Array(1))[0] % 36 ** 6)
        .toString(36)
        .toUpperCase()
        .padStart(6, "0");
    used.add(code);
    q.itemCode = code;
  }
}
export function streaks(rows) {
  let last = "",
    run = 0;
  const starts = [];
  rows.forEach((q, i) => {
    const key = q.type === "서술형" ? "" : String(q.answer);
    run = key === last ? run + 1 : 1;
    if (key && run === 3) starts.push(i - 1);
    last = key;
  });
  return starts;
}
export const secondsOf = (q) =>
  Number.isSafeInteger(+q.seconds) && +q.seconds > 0 ? +q.seconds : 80;
const minutes = (v, fallback, min) =>
  v !== "" && Number.isFinite(+v) && +v >= min
    ? Math.round(+v * 60)
    : fallback * 60;
export function timing(rows, e = {}) {
  const solve = rows.reduce((n, q) => n + secondsOf(q), 0);
  const changes = rows.filter(
    (q, i) =>
      q.domain && rows[i - 1]?.domain && rows[i - 1].domain !== q.domain,
  ).length;
  const write = minutes(e.writingMinutes, 3, 0),
    limit = minutes(e.limitMinutes, 40, 1);
  const total = solve + 5 * changes + write;
  return { solve, changes, write, limit, total, spare: limit - total };
}
export function scoreCheck(rows, e) {
  const total = +rows.reduce((n, q) => n + Number(q.points), 0).toFixed(6);
  const counts = scores.map((v) => rows.filter((q) => +q.points === v).length);
  const preset = e.profile === "2028";
  const target = preset ? 50 : Number(e.targetPoints);
  return {
    total,
    counts,
    target,
    warn:
      (target > 0 && total !== target) ||
      (preset &&
        (rows.length !== 25 || counts.some((v, i) => v !== recommended[i]))),
  };
}
function combination(q) {
  if (q.type === "서술형" || (!q.view && q.type !== "합답형")) return false;
  const symbols = (s) => s.match(/[ㄱ-ㅎ]/g) || [];
  const marks = symbols(q.view || "");
  const duplicate = (a) => new Set(a).size !== a.length;
  if (
    (!marks.length && q.type === "합답형") ||
    duplicate(marks) ||
    q.choices.length !== 5
  )
    return true;
  const keys = [];
  for (const choice of q.choices) {
    const letters = symbols(choice);
    if (
      (q.type === "합답형" && !letters.length) ||
      !choice.trim() ||
      duplicate(letters) ||
      letters.some((x) => !marks.includes(x))
    )
      return true;
    keys.push(
      letters.length ? letters.sort().join("") : choice.replace(/\s/g, ""),
    );
  }
  return duplicate(keys);
}
export function duration(n) {
  return Math.floor(Math.abs(n) / 60) + "분 " + (Math.abs(n) % 60) + "초";
}
export function review(rows, e = {}) {
  const out = [["항목", "판정", "검수 결과 및 판단 근거"]];
  const add = (name, warn, reason, ok = "통과") =>
    out.push([
      "A-" + String(out.length).padStart(2, "0") + " " + name,
      warn ? "경고" : ok,
      reason,
    ]);
  const indices = (fn) => rows.flatMap((q, i) => (fn(q) ? [i + 1] : []));
  const locate = (a) => (a.length ? a.join(", ") + "번" : "없음");
  const { warn, total, target, counts } = scoreCheck(rows, e);
  add(
    "배점",
    warn,
    `${rows.length}문항 · ${total}점${target > 0 ? " / " + target + "점" : ""}` +
      (e.profile === "2028"
        ? " · 목표 25문항 · " +
          scores
            .map((v, i) => `${v}점 ${counts[i]}/${recommended[i]}`)
            .join(" · ")
        : ""),
    target > 0 ? "통과" : "목표 미설정",
  );
  const freq = Array.from(
    { length: 5 },
    (_, i) =>
      rows.filter((q) => q.type !== "서술형" && +q.answer === i + 1).length,
  );
  const runs = streaks(rows);
  add(
    "정답 분포",
    (freq.reduce((sum, n) => sum + n, 0) >= 3 &&
      Math.max(...freq) - Math.min(...freq) > 1) ||
      runs.length,
    freq.map((v, i) => "①②③④⑤"[i] + " " + v + "회").join(" · ") +
      " (최대 차이 1회 권장) · 3연속 시작 " +
      locate(runs),
  );
  const flag = (name, fn, reason) => {
    const hits = indices(fn);
    add(name, hits.length, reason + " · " + locate(hits));
  };
  flag(
    "합답형",
    combination,
    "보기 기호 누락·중복, 빈 선지 또는 잘못된 조합·중복 조합",
  );
  flag(
    "부정 발문",
    (q) =>
      /않은|아닌|틀린/.test(q.prompt.replace(/__(.+?)__|\*\*(.+?)\*\*/g, "")),
    "밑줄 또는 강조 누락",
  );
  const data = (q) => [q.prompt, q.material, q.view, ...q.choices].join(" ");
  const year = indices(
    (q) =>
      (q.image ||
        ["표", "그래프"].includes(q.media) ||
        /%|통계|그래프/.test(data(q))) &&
      !/(?:19|20)\d{2}/.test(
        data(q) + " " + (q.source || "") + " " + (q.year || ""),
      ),
  );
  const pct = indices((q) => /%|퍼센트/.test(data(q)));
  add(
    "단위·시점",
    year.length,
    "기준 연도 확인 " +
      locate(year) +
      " · 비율 변화(%)와 비율 차이(%p) 대조 " +
      locate(pct),
    pct.length ? "수동 확인" : "통과",
  );
  function manual(name, re, hint) {
    const hits = indices((q) => re.test(data(q) + " " + q.topic));
    add(
      name,
      false,
      hint + " · " + locate(hits),
      hits.length ? "수동 확인" : "키워드 없음",
    );
  }
  manual(
    "한정 표현",
    /반드시|언제나|항상|모든|절대|오직|예외 없이/,
    "윤리·법에서 예외 조건 대조",
  );
  const unknown = indices(
    (q) =>
      !q.standard ||
      q.standard.includes("확인 필요") ||
      (e.profile === "2028" && !/10통사[12]/.test(q.standard)),
  );
  add(
    "출제 범위",
    unknown.length,
    "기준 미확인 또는 범위 대조 필요 " +
      locate(unknown) +
      " · 실제 수업 범위와 대조",
    "수동 확인",
  );
  manual(
    "경제",
    /기회비용|비교\s*우위|교역\s*조건/,
    "기회비용과 교역 범위 재계산",
  );
  manual(
    "인구",
    /인구|출생|사망|전입|전출/,
    "원자료와 기준 시점·단위·분모 대조",
  );
  manual("기후", /기후|강수|기온/, "월별 평년값과 연간 통계 재계산");
  manual("근로", /근로|임금|수당/, "근로 시간과 가산 임금 재계산");
  const t = timing(rows, e),
    missing = rows.filter((q) => !q.seconds).length,
    unclassified = rows.filter((q) => !q.domain).length;
  add(
    "소요 시간",
    t.spare < 0,
    `풀이 ${t.solve}초 + 영역 전환 ${t.changes}회 × 5초 + 답안 작성 ${t.write}초 = ${duration(t.total)} / ${duration(t.limit)} · ${t.spare < 0 ? "초과" : "여유"} ${duration(t.spare)}` +
      (missing ? ` · 시간 미입력 ${missing}문항 각 80초 가정` : "") +
      (unclassified ? ` · 미분류 ${unclassified}문항 인접 전환 제외` : ""),
    missing || unclassified ? "추정" : "통과",
  );
  return out;
}
export function explanation(q) {
  const lines = [
    q.explanation,
    q.rubric,
    q.trap,
    q.basis && "정답 근거 · " + q.basis,
  ];
  if (q.type !== "서술형")
    Array.from("①②③④⑤").forEach((n, i) => {
      if (q["reason" + i] && i + 1 !== +q.answer)
        lines.push(n + " 오답 이유 · " + q["reason" + i]);
    });
  if (q.recheck) lines.push("재확인 질문 · " + q.recheck);
  return lines.filter(Boolean).join("\n");
}
