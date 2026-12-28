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
assert s.find('.//{*}colPr').get('colCount')=='2'
assert [n.get('numType') for n in s.findall('.//{*}autoNum')]==['PAGE','TOTAL_PAGE']
assert s.find('.//{*}tbl') is not None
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
    for (const mode of [0, 1, 2]) {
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
