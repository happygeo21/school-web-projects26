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
