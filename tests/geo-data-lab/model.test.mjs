import test from "node:test";
import assert from "node:assert/strict";
import {
  climates,
  climate,
  flip,
  pyramid,
  indices,
  shapes,
  sum,
  transition,
  interval,
  elevation,
  distance,
  section,
  koppenZone,
} from "../../geo-data-lab/model.mjs";
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, `${x} ≠ ${y}`);
const repeat = (v) => Array(12).fill(v);
for (const [name, data] of Object.entries(climates))
  test(name + " / hemisphere", () => {
    const c = climate(data);
    assert.equal(
      c.code,
      { 서울형: "Dw", 제주형: "Cfa", 화순형: "Cfa" }[name] || name,
    );
    assert.deepEqual(climate(flip(data), true), c);
    assert.deepEqual(flip(flip(data)), data);
  });
test("seasonal rain and dry threshold in mm", () => {
  let p = repeat(0);
  p[0] = 30;
  p[3] = 70;
  const t = repeat(20);
  assert.equal(climate([t, p]).threshold, 680);
  assert.equal(climate([t, p], true).threshold, 400);
  p[0] = 31;
  assert.equal(climate([t, p]).threshold, 540);
  assert.equal(climate([t, repeat(22)]).code, "BWh");
  assert.equal(climate([t, repeat(22.5)]).code, "BSh");
  assert.equal(climate([t, repeat(45)]).code, "Aw");
});
test("temperature and moisture boundaries", () => {
  const model = (t, p = repeat(100)) => climate([t, p]).code;
  assert.equal(model(repeat(-1)), "EF");
  assert.equal(model(repeat(0)), "ET");
  assert.equal(model(repeat(10)), "Cfb");
  assert.equal(model(repeat(18), repeat(60)), "Af");
  const p = repeat(150);
  p[0] = 45;
  assert.equal(model(repeat(18), p), "Am");
  const t = repeat(15);
  t[0] = -3;
  t[7] = 22;
  assert.equal(model(t), "Cfa");
  t[0] = -4;
  assert.equal(model(t), "Df");
  p[0] = 15;
  assert.equal(model(t, p), "Df");
  p[0] = 14;
  assert.equal(model(t, p), "Dw");
  p[0] = 150;
  p[6] = 40;
  assert.equal(model(t, p), "Df");
  p[6] = 39;
  assert.equal(model(t, p), "Ds");
});
test("age shares, dependency ratios and aging index", () => {
  assert.deepEqual(indices(20, 50, 30), [20, 50, 30, 40, 60, 100, 150]);
  for (let i = 0; i < shapes.length; i++) {
    const { bars, stats } = pyramid(i, 15, 75);
    assert.equal(bars.length, 18);
    near(sum(bars.flat()), 100);
    near(sum(stats.slice(0, 3)), 100);
    near(stats[3] + stats[4], stats[5]);
    near(sum(bars.slice(0, 3).flat()), stats[0]);
    near(sum(bars.slice(13).flat()), stats[2]);
  }
  assert.ok(pyramid(1, 35, 70).stats[0] > pyramid(1, 10, 70).stats[0]);
  assert.ok(pyramid(1, 15, 85).stats[2] > pyramid(1, 15, 60).stats[2]);
});
test("annual per mille growth and plateau", () => {
  const d = transition();
  near(d[1].population, 100.2);
  near(d[50].g, 15.5);
  assert.equal(d[80].g, 0);
  near(d[80].population, d[81].population);
  assert.ok(d[100].population < d[81].population);
  assert.deepEqual(
    [10, 30, 50, 70, 90].map((i) => d[i].k),
    [0, 1, 2, 3, 4],
  );
});
test("terrain interval, valley floor, section distance and percent gradient", () => {
  assert.equal(interval, 50);
  assert.equal(elevation(0, 1000, 400), 500);
  near(distance([0, 0], [300, 400]), 500);
  near(elevation(2, 1000, 0), 194);
  const s = section(2, [0, 0], [500, 0]);
  near(s.length, 500);
  near(s.max, 37);
  near(s.points[200].slope, -37);
  assert.equal(section(0, [0, 0], [0, 0]).max, 0);
  assert.ok(elevation(1, 570, 400) > elevation(1, 1000, 400));
  assert.ok(section(4, [0, 400], [2000, 400]).max > 100);
});

test("판독 기호를 공용 Equal Earth 개략 분포 갈래로 잇는다", () => {
  assert.equal(koppenZone("Cfa"), "Cfa");
  assert.equal(koppenZone("Dw"), "Dfb");
  assert.equal(koppenZone("BWk"), "BWh");
  assert.equal(koppenZone("BSk"), "BS");
  assert.equal(koppenZone("ET"), "ET");
  assert.equal(koppenZone("EF"), "EF");
  assert.equal(koppenZone("없는기호"), null);
  for (const name of Object.keys(climates)) assert.ok(koppenZone(climate(climates[name]).code), name);
});
