import test from "node:test";
import assert from "node:assert/strict";
import { imports, parse, itemCSV, checks, summary } from "../modules/core.js";
import { normalize } from "../modules/grapher.js";
import { samples } from "../data/sample-items.js";
import { indicators } from "../data/source-catalog.js";
test("CSV / TSV", () => {
  assert.equal(parse('a,b\r\n"1,2","a""b\nc"')[1][1], 'a"b\nc');
  assert.equal(parse("가\t나")[0][1], "나");
  assert.throws(() => parse('a,b\n"x'), /2행/);
  assert.throws(() => imports("subject,prompt\na,b"), /2행/);
});
test("문항 왕복과 출처 수", () => {
  assert.deepEqual(imports(itemCSV(samples)), imports(JSON.stringify(samples)));
  assert.ok(indicators.length >= 40);
});
test("출제 점검", () => {
  assert.deepEqual(
    checks({ ...samples[0], choices: ["a", "a", "", "b", "c"] }),
    ["빈 선지", "중복 선지"],
  );
  const { total, bias } = summary(
    [1, 2, 3, 1, 5].map((answer) => ({ answer, points: 2 })),
  );
  assert.equal(total, 10);
  assert.deepEqual(bias, ["1"]);
});
test("삼각 좌표", () => {
  assert.deepEqual(normalize([2, 3, 5]), [20, 30, 50]);
  assert.throws(() => normalize([0, 0, 0]));
  assert.throws(() => normalize([-1, 0, 3]));
});
import { splitQuestion } from "../modules/quick.js";
import { projection, leader, place, wrap } from "../modules/map-core.js";
import { breaks, grade, intersect } from "../modules/map-studio.js";
import { symbol } from "../modules/blank-map-pin.js";
import { serialize } from "../modules/graph-grid.js";
import { standards } from "../data/standards.js";
import { world, korea, cities } from "../data/geography.js";
test("원문 분리, 정답과 해설의 원문자, 오류 행", () => {
  const result = splitQuestion(
    "12. 발문?\r\n<보기> ㄱ. 예시\n① a ② b ③ c ④ d ⑤ e\n[정답] ②\n해설: ① 오답",
  );
  assert.deepEqual(result.errors, []);
  assert.equal(result.draft.answer, "2");
  assert.equal(result.draft.c4, "e");
  assert.equal(result.draft.view, "ㄱ. 예시");
  assert.equal(result.draft.explanation, "① 오답");
  assert.match(splitQuestion("1. 발문\n② 누락").errors[0], /2행/);
});
test("자동 및 수동 등급과 임계값, 동일 값", () => {
  assert.deepEqual(breaks([0, 90], 3), [30, 60]);
  assert.equal(grade(30, [30, 60]), 1);
  assert.deepEqual(breaks([0, 1], 3, "-2,5"), [-2, 5]);
  assert.deepEqual(breaks([5, 5], 5), []);
  assert.throws(() => breaks([1, 2], 3, "3,3"));
  assert.deepEqual(
    intersect(
      [
        [0, 0, 0],
        [2, 0, 2],
        [0, 2, 2],
      ],
      1,
    ).cross,
    [
      [1, 0],
      [0, 1],
    ],
  );
});
test("날짜 변경선 및 좌표 왕복, 지시선과 겹침 방지", () => {
  for (const area of ["세계", "한국", "유럽", "동아시아"])
    for (const center of ["대서양", "태평양"]) {
      const { project, inverse } = projection({ area, center, zoom: 2 });
      for (const pt of [
        [-179, 23],
        [179, -25],
        [127, 37],
      ])
        assert.ok(
          inverse(project(pt)).every((v, i) => Math.abs(pt[i] - v) < 1e-7),
        );
    }
  assert.equal(wrap(181), -179);
  assert.equal(leader([0, 0], [40, 40], 20, true), "M0,0 H30 L30,29");
  const used = [];
  assert.notDeepEqual(place([200, 200], 40, used), place([200, 200], 40, used));
  assert.equal(symbol(26, "A, B, C"), "AA");
});
test("표 음수 보존, 기준 원문 및 지도 자료", () => {
  assert.equal(parse(serialize([["A, B", "-5"]]))[0][1], "-5");
  assert.equal(
    standards.filter((s) => s.code && s.reference && s.original).length,
    11,
  );
  assert.equal(korea.length, 17);
  assert.equal(world.length, 242);
  assert.equal(cities.length, 1251);
  assert.ok(
    [...world, ...korea].every(
      (r) => r.path.startsWith("M") && r.path.endsWith("Z"),
    ),
  );
});

test("발문 속 보기 참조와 실제 보기 구분", () => {
  const { draft } = splitQuestion(
    "4. <보기>에서 고른 것은?\n<보기>\nㄱ. 자료를 검토한다.\n정답: 예시",
  );
  assert.equal(draft.prompt, "<보기>에서 고른 것은?");
  assert.equal(draft.view, "ㄱ. 자료를 검토한다.");
});
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { hwpx } from "../modules/hwpx-export.js";
import { variants, edited } from "../modules/exam.js";
import { disperse } from "../modules/blank-map-pin.js";
import { projection as projectMap } from "../modules/map-core.js";
import { examples } from "../data/examples.js";
import { rtfTables } from "../modules/office.js";
const inspectZip = String.raw`
import sys,io,zipfile,xml.etree.ElementTree as E
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert not z.testzip()
assert z.infolist()[0].filename=='mimetype' and z.infolist()[0].compress_type==0
assert z.read('mimetype')==b'application/hwp+zip'
for name in z.namelist():
 if name.endswith(('.xml','.hpf')):E.fromstring(z.read(name))
s=E.fromstring(z.read('Contents/section0.xml'))
manifest=E.fromstring(z.read('Contents/content.hpf'))
ids={n.get('id'):n.get('href') for n in manifest.findall('.//{*}item')}
assert all(path in z.namelist() for path in ids.values())
page=s.find('.//{*}pagePr')
assert (page.get('width'),page.get('height'))==tuple(sys.argv[1:3])
assert s.find('.//{*}colPr').get('colCount')==('2' if int(sys.argv[3])<3 else '1')
assert [n.get('numType') for n in s.findall('.//{*}autoNum')]==['PAGE','TOTAL_PAGE']
assert s.find('.//{*}tbl') is not None
if sys.argv[3]=='2':
 assert s.find('.//{*}tbl').get('colCnt')=='10'
 assert '문항 코드' in ''.join(s.itertext())
if sys.argv[3]=='0':
 assert z.read(ids[s.find('.//{*}img').get('binaryItemIDRef')]).startswith(b'\x89PNG')
 text=''.join(s.itertext())
 assert '이미지 삽입 실패' in text and '객관식 1, 서술형 1' in text and '정답비밀' not in text
 assert '가 & 나 <학교>' in text and '9000' in [n.get('height') for n in s.findall('.//{*}cellSz')]
`;
for (const [paper, w, h] of [
  ["B4", 72852, 103180],
  ["A4", 59528, 84186],
])
  test("HWPX ZIP·XML·쪽·표·PNG " + paper, () => {
    const image =
      "data:image/png;base64," +
      readFileSync(new URL("./screenshots/pins.png", import.meta.url)).toString(
        "base64",
      );
    for (const mode of [0, 1, 2, 3]) {
      const input = hwpx(
        [
          { ...samples[0], image },
          {
            ...samples[1],
            answer: "정답비밀",
            image: "data:image/png;base64,AA==",
          },
        ],
        {
          school: "가 & 나 <학교>",
          subject: "지리",
          name: "연습",
          answerSize: 2,
          paper,
        },
        mode,
      );
      const r = spawnSync(
        "python3",
        ["-c", inspectZip, String(w), String(h), String(mode)],
        { input },
      );
      assert.equal(r.status, 0, String(r.stderr));
    }
  });
test("A/B 100회 선지 정답 매핑 및 세트 수정 분리", () => {
  const items = samples.map((q, i) =>
    edited(q, {
      points: 3,
      edits:
        i === 0
          ? { answer: "4", choices: ["동일", "가", "나", "정답", "동일"] }
          : undefined,
    }),
  );
  for (let i = 0; i < 100; i++) {
    const forms = variants(items, i);
    assert.deepEqual(forms, variants(items, i));
    assert.notDeepEqual(
      forms[0].rows.map((x) => x.id),
      forms[1].rows.map((x) => x.id),
    );
    for (const { rows } of forms)
      for (const q of rows) {
        const orig = items.find((o) => o.id === q.id);
        if (q.type === "서술형") assert.equal(q.answer, orig.answer);
        else
          assert.equal(
            q.choices[+q.answer - 1],
            orig.choices[+orig.answer - 1],
          );
      }
  }
  assert.equal(samples[0].answer, "1");
});
test("대한민국과 서울 마커 분산 및 원래 좌표 보존", () => {
  const { project } = projectMap({ area: "세계" });
  const points = [
    world.find((x) => x.code === "KOR"),
    cities.find((x) => x.name === "서울특별시"),
  ].map((x) => project(x.point));
  const [a, b] = disperse(points);
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 20);
  assert.deepEqual(a, points[0]);
  assert.notDeepEqual(b, points[1]);
});
test("시도 합계, 주요국 예시, RTF 표", () => {
  const data = parse(examples[0].data).slice(1);
  assert.equal(new Set(data.map((r) => r[0])).size, 17);
  assert.equal(
    data.reduce((n, r) => n + Number(r[1]), 0),
    51217221,
  );
  assert.ok(data.every((r) => korea.some((k) => k.name === r[0])));
  assert.equal(parse(examples[1].data).length, 11);
  assert.match(
    rtfTables([{ name: "A", data: [["{가}", "나"]] }]),
    /\\cellx4700.*\\u-?\d+\?.*\\row/,
  );
});

import {
  review,
  streaks,
  timing,
  assignCodes,
  scoreCheck,
  profile2028,
  explanation,
} from "../modules/review.js";
import { info } from "../modules/exam.js";
test("A-02 같은 정답 세 번 이상 연속 · 서술형은 연속 중단", () => {
  const rows = [1, 1, 1, 1, 2, 2, null, 2, 2, 2].map((answer) => ({
    ...samples[0],
    type: answer ? "5지선다" : "서술형",
    answer,
  }));
  assert.deepEqual(streaks(rows), [1, 8]);
  assert.equal(review(rows)[2][1], "경고");
});
test("A-01 총점이 같아도 8·9·8 배점 분포 검사", () => {
  const rows = Array.from({ length: 25 }, (_, i) => ({
    points: i < 8 ? 1.5 : i < 17 ? 2 : 2.5,
  }));
  assert.deepEqual(scoreCheck(rows, profile2028), {
    target: 50,
    total: 50,
    counts: [8, 9, 8],
    warn: false,
  });
  rows[0].points = rows[24].points = 2;
  assert.equal(scoreCheck(rows, profile2028).warn, true);
  assert.equal(scoreCheck(rows.slice(1), { targetPoints: "50" }).warn, true);
});
test("A-12 영역 전환과 답안 작성 · 초과 및 여유", () => {
  const rows = ["경제", "경제", "지리", "통합형"].map((domain) => ({
    domain,
    seconds: "555",
  }));
  assert.deepEqual(timing(rows), {
    solve: 2220,
    changes: 2,
    write: 180,
    limit: 2400,
    total: 2410,
    spare: -10,
  });
  assert.equal(timing(rows, { writingMinutes: "0" }).spare, 170);
  assert.equal(timing([{ domain: "경제" }, {}, { domain: "지리" }]).changes, 0);
});
test("문항 코드 중복·오류 보정과 안정성, 정보표 열 순서", () => {
  const items = Array.from({ length: 1000 }, (_, i) => ({
    itemCode: i % 2 ? "AA0001" : "!",
  }));
  assignCodes(items);
  const codes = items.map((q) => q.itemCode);
  assert.equal(new Set(codes).size, 1000);
  assert.ok(codes.every((c) => /^[0-9A-Z]{6}$/.test(c)));
  assert.equal(codes[1], "AA0001");
  assignCodes(items);
  assert.deepEqual(
    info(items)
      .slice(1)
      .map((r) => r[9]),
    codes,
  );
  assert.equal(
    info([])[0].join("|"),
    "번호|쪽|주영역|주 성취기준|행동 영역|형식|배점|정답|예상 시간(초)|문항 코드",
  );
});
test("보기 조합 순서·부정 발문 강조·시점 및 수동 대조", () => {
  const row = {
    ...samples[2],
    prompt: "옳지 않은 것은?",
    material: "인구 20%",
    year: "",
    source: "",
    choices: ["ㄱ", "ㄴ", "ㄷ", "ㄱ, ㄴ", "ㄴ ㄱ"],
  };
  const result = review([row]);
  assert.equal(result.length, 13);
  assert.deepEqual(
    result.slice(3, 6).map((r) => r[1]),
    ["경고", "경고", "경고"],
  );
  assert.equal(result[9][1], "수동 확인");
  assert.equal(
    review([{ ...row, prompt: "옳지 __않은__ 것은?" }])[4][1],
    "통과",
  );
  assert.equal(review([samples[2]])[3][1], "통과");
});
test("선지별 해설은 A/B 섞기 후 해당 선지와 함께 이동", () => {
  const q = {
    ...samples[0],
    basis: "근거 확인",
    recheck: "다시 확인",
    domain: "경제",
    seconds: "90",
  };
  q.choices.forEach((c, i) => (q["reason" + i] = "근거" + c));
  for (const {
    rows: [item],
  } of variants([q], 123)) {
    item.choices.forEach((c, i) =>
      assert.equal(item["reason" + i], "근거" + c),
    );
    assert.ok(
      !explanation(item).includes("근거" + item.choices[+item.answer - 1]),
    );
    assert.ok(explanation(item).includes(q.recheck));
  }
  assert.equal(imports(itemCSV([q]))[0].basis, q.basis);
});

import { koreaLabels } from "../modules/map-studio.js";
import { tickText } from "../modules/grapher.js";
test("객관식이 1~2개면 서술형 수와 무관하게 편중 경고 보류", () => {
  const rows = [samples[1], samples[1]];
  for (let i = 0; i < 2; i++) {
    rows.push(samples[0]);
    assert.deepEqual(summary(rows).bias, []);
    assert.equal(review(rows)[2][1], "통과");
  }
  rows.push(samples[0]);
  assert.equal(summary(rows).bias.length, 1);
  assert.equal(review(rows)[2][1], "경고");
});
test("소수 눈금의 서로 다른 값 유지와 부동 소수점 꼬리 제거", () => {
  assert.equal(tickText(0.1 + 0.2), "0.3");
  assert.equal(tickText(-0), "0");
  assert.equal(tickText(51764822), "51764822");
  assert.equal(
    new Set(Array.from({ length: 6 }, (_, i) => tickText(i * 0.00012))).size,
    6,
  );
});
test("한국 도형표현도 17개 라벨 분리와 제주 화살촉 여백", () => {
  const { project } = projection({ area: "한국" });
  const points = korea.map((r) => project(r.point));
  const offsets = koreaLabels(points);
  const centers = points.map(([x, y], i) => [
    x + offsets[i][0],
    y + offsets[i][1],
  ]);
  centers.forEach(([x, y], i) => {
    assert.ok(y >= 55 && y <= 545);
    for (const [u, v] of centers.slice(i + 1))
      assert.ok(Math.abs(x - u) > 250 || Math.abs(y - v) >= 27.99);
  });
  const [, y] = project(korea.find((r) => r.name.startsWith("제주")).point);
  assert.ok(y + 28 < 537);
});
