export const defaults = {
  school: "○○고등학교",
  year: "○○",
  term: "○",
  round: "○",
  grade: "(  )",
  date: "월   일   교시",
  count: "     명",
  code: "",
  copyright:
    "이 시험 문제의 저작권은 출제 학교에 있습니다. 무단 복제 및 배포를 금합니다.",
  paper: "B4",
};
export const heading = (e) =>
  `${e.year}학년도 ${e.term}학기 ${e.round}차 정기시험  ${e.grade}학년  ${e.subject}  ${e.school}`;
export function cover(e, rows) {
  const open = rows.filter((q) => q.type === "서술형").length;
  return [
    ["출제 원안", e.name],
    ["월 일 교시", e.date],
    ["응시인원", e.count],
    ["과목 코드", e.code],
    ["문항 구성", `객관식 ${rows.length - open}, 서술형 ${open}`],
    ["저작권", e.copyright],
  ];
}
export const info = (rows) => [
  ["번호", "성취기준", "주제", "난이도", "유형", "배점", "정답"],
  ...rows.map((q, i) => [
    i + 1,
    q.standard,
    q.topic,
    q.level,
    q.type,
    q.points,
    q.answer,
  ]),
];
export const answers = (rows) => [
  ["번호", "정답"],
  ...rows.map((q, i) => [i + 1, q.answer]),
];
export function variants(items, seed) {
  // Stable across preview, answer sheets and later exports. Indexes preserve duplicate choices.
  let x = seed >>> 0;
  function order(n, avoid) {
    const ids = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      x = (Math.imul(1664525, x) + 1013904223) >>> 0;
      const j = Math.floor((x / 4294967296) * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    if (n > 1 && ids.every((a, i) => a === avoid?.[i])) ids.push(ids.shift());
    return ids;
  }
  const first = order(
      items.length,
      items.map((_, i) => i),
    ),
    second = order(items.length, first);
  const previous = [];
  return [first, second].map((indices, k) => ({
    name: k ? "B형" : "A형",
    rows: indices.map((i) => {
      const q = items[i];
      if (q.type === "서술형") return { ...q };
      const ids = order(
        q.choices.length,
        previous[i] || q.choices.map((_, i) => i),
      );
      previous[i] = ids;
      return {
        ...q,
        choices: ids.map((j) => q.choices[j]),
        answer: String(ids.indexOf(+q.answer - 1) + 1),
      };
    }),
  }));
}
export function edited(q, r) {
  const result = { ...q, points: r.points };
  for (const key of ["title", "prompt", "answer", "choices"])
    if (r.edits?.[key] !== undefined) result[key] = r.edits[key];
  return result;
}
