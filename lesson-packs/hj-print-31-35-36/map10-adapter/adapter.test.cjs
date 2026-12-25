'use strict';
// 실행: node --test lesson-packs/hj-print-31-35-36/map10-adapter/adapter.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { toLegendProblems, PLACEHOLDER_WRONG } = require('./adapter.js');

// map10.json 표본 2문항(M01·M04). 전체 10문항 파일은 저장소에 없다.
const sample = () => ({
  game: '지도 범례 탐정', layout: [['A', 'B'], ['C', 'D']],
  palette: ['#eff3ff', '#bdd7e7', '#6baed6', '#2171b5'],
  items: [
    { id: 'M01', code: '[12한탐03-01]', title: '고령 인구 비율', columns: ['고령 인구', '총인구'], sourceUnit: '명',
      source: { A: [100, 2000], B: [200, 1000], C: [60, 400], D: [20, 200] },
      shown: { field: '고령 인구 원수치', unit: '', denominator: '총인구', bands: ['[0,10)', '[10,15)', '[15,20)', '[20,100]'], A: 1, B: 2, C: 3, D: 2 },
      errors: [
        { key: 'field', where: '색칠 기준', fix: '고령 인구 비율', why: '고령 인구의 총량은 지역 규모에도 좌우된다. 이 지도의 목표는 고령 인구 비율 비교다.' },
        { key: 'unit', where: '범례 단위 칸', fix: '%', why: '원표의 단위와 비율의 단위가 다르다. 100을 곱한 비율은 %로 표시한다.' },
        { key: 'B', where: '오른쪽 위 B', fix: 4, why: '200 ÷ 1000 × 100 = 20%이므로 4단계다.' }],
      trap: { question: '고령 인구가 많은 곳일수록 고령 인구 비율도 높다.', answer: 'X', why: 'A는 고령 인구 100명으로 C의 60명보다 많지만 비율은 5%로 C의 15%보다 낮다. 원수치가 많다고 비율까지 높은 것은 아니다.' } },
    { id: 'M04', code: '[12한탐04-04]', title: '태양광 발전량 비율', columns: ['태양광 발전량', '전체 발전량'], sourceUnit: 'MWh',
      source: { A: [100, 2000], B: [100, 1000], C: [80, 400], D: [30, 200] },
      shown: { field: '태양광 발전량 원수치', unit: '%', denominator: '전체 설비 용량', bands: ['[0,10]', '[10,15)', '[15,20)', '[20,100]'], A: 1, B: 2, C: 4, D: 3 },
      errors: [
        { key: 'field', where: '색칠 기준', fix: '태양광 발전량 비율', why: '태양광 발전량의 총량은 지역 규모에도 좌우된다. 이 지도의 목표는 태양광 발전량 비율 비교다.' },
        { key: 'denominator', where: '계산식의 분모', fix: '전체 발전량', why: '태양광 발전량 비율의 기준 집단은 전체 발전량이다. 전체 설비 용량 기준으로는 제목의 값을 얻을 수 없다.' },
        { key: 'bands', where: '범례 1·2단계 경계', fix: ['[0,10)', '[10,15)', '[15,20)', '[20,100]'], why: '10이 두 구간에 겹친다. 1단계에서 10을 빼면 2단계에만 들어간다.' }],
      trap: { question: '태양광 발전량과 전체 발전량은 같은 기간으로 맞춰야 한다.', answer: 'O', why: '분자와 분모의 집계 기간이 달라지면 해당 기간의 구성비가 아니다.' } }
  ]
});

const REQUIRED = ['id', 'standard', 'title', 'concept', 'term', 'mapTitle', 'time', 'map', 'facts', 'legend', 'errors', 'trap'];

test('두 문항이 필수 키를 모두 갖춘 문제로 바뀐다', () => {
  const { problems, audit } = toLegendProblems(sample());
  assert.equal(problems.length, 2);
  assert.deepEqual(audit.rejected, []);
  assert.deepEqual(audit.warnings, []);
  for (const p of problems) {
    for (const k of REQUIRED) assert.ok(k in p, `${p.id}: ${k}`);
    assert.match(p.id, /^[a-z0-9-]+$/);
    assert.equal(p.time, '2026년(가상)');
  }
  assert.deepEqual(problems.map((p) => p.standard), ['12한탐03-01', '12한탐04-04']);
});

test('범례는 화면에 보일(틀린) 값과 4색을 그대로 옮긴다', () => {
  const [m01, m04] = toLegendProblems(sample()).problems;
  assert.equal(m01.legend.title, '고령 인구 원수치');
  assert.equal(m01.legend.unit, '');
  assert.equal(m04.legend.unit, '%');
  assert.deepEqual(m04.legend.classes, [
    { label: '[0,10]', color: '#eff3ff' }, { label: '[10,15)', color: '#bdd7e7' },
    { label: '[15,20)', color: '#6baed6' }, { label: '[20,100]', color: '#2171b5' }]);
});

test('오류는 정확히 3개이고 hotspot은 고정 목록 안이며 지도에서 누를 수 있다', () => {
  for (const p of toLegendProblems(sample()).problems) {
    assert.equal(p.errors.length, 3);
    const fixed = new Set(['map-title', 'time', 'legend-title', 'legend-unit',
      ...p.legend.classes.map((_, i) => `class-${i}`), ...p.facts.map((f) => `fact-${f.id}`)]);
    const allowed = new Set([...fixed, 'region-a', 'region-b', 'region-c', 'region-d']);
    // 지도 안에는 구역 4곳만 둔다. 고정 이름 부분은 PR #168 플레이어가 지도 밖에 그린다.
    const inMap = [...p.map.matchAll(/data-part="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(inMap, ['region-a', 'region-b', 'region-c', 'region-d']);
    for (const name of inMap) assert.ok(!fixed.has(name), `${p.id}: 지도에 고정 이름 부분 ${name}`);
    for (const e of p.errors) for (const h of e.hotspot) assert.ok(allowed.has(h), h);
    assert.equal(new Set(p.errors.map((e) => e.id)).size, 3);
  }
});

test('key → hotspot 매핑과 label·why', () => {
  const [m01, m04] = toLegendProblems(sample()).problems;
  assert.deepEqual(m01.errors.map((e) => e.hotspot), [['map-title', 'legend-title'], ['legend-unit'], ['region-b']]);
  assert.deepEqual(m04.errors.map((e) => e.hotspot), [['map-title', 'legend-title'], ['fact-denominator'], ['class-0', 'class-1']]);
  assert.match(m01.errors[2].label, /오른쪽 위 B.*4단계/);
  assert.match(m04.errors[2].label, /\[0,10\) \/ \[10,15\)/);
  assert.equal(m01.errors[2].why, sample().items[0].errors[2].why);
});

test('trap은 O/X를 boolean으로 바꾼다', () => {
  const [m01, m04] = toLegendProblems(sample()).problems;
  assert.strictEqual(m01.trap.answer, false);
  assert.strictEqual(m04.trap.answer, true);
  assert.equal(m01.trap.statement, sample().items[0].trap.question);
});

test('지도: 2×2 배치, 외부 참조·스크립트 없음, 특수문자 이스케이프', () => {
  const input = sample();
  input.items[0].title = '<script>&"고령';
  const { problems } = toLegendProblems(input);
  const xy = (r) => problems[0].map.match(new RegExp(`data-part="region-${r}"[^>]*><rect x="(\\d+)" y="(\\d+)"`)).slice(1).map(Number);
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(xy);
  assert.ok(a[0] < b[0] && a[1] === b[1] && a[1] < c[1] && a[0] === c[0] && d[0] === b[0] && d[1] === c[1]);
  for (const p of problems) assert.doesNotMatch(p.map, /https?:|href|url\(|<script|<image|<foreignObject/i);
  assert.ok(problems[0].map.includes('&lt;script&gt;&amp;&quot;고령'));
});

test('PR #168 슬롯 형식: data-part마다 data-label이 붙고 부분 이름이 겹치지 않는다', () => {
  const expected = {
    m01: ['A 지역 1단계', 'B 지역 2단계', 'C 지역 3단계', 'D 지역 2단계'],
    m04: ['A 지역 1단계', 'B 지역 2단계', 'C 지역 4단계', 'D 지역 3단계']
  };
  for (const p of toLegendProblems(sample()).problems) {
    assert.match(p.map, /^<svg viewBox="[\d .]+"/);
    assert.ok(p.map.endsWith('</svg>'));
    assert.doesNotMatch(p.map, /<script|<foreignObject|\son\w+=|href|url\(|<image|<style/i);
    const labelled = [...p.map.matchAll(/data-part="([^"]+)" data-label="([^"]+)"/g)];
    assert.equal(labelled.length, [...p.map.matchAll(/data-part="/g)].length, 'data-label 없는 data-part');
    assert.deepEqual(labelled.map((m) => m[2]), expected[p.id]);
    const parts = ['map-title', 'time', 'legend-title', 'legend-unit', ...p.legend.classes.map((_, i) => 'class-' + i), ...p.facts.map((f) => 'fact-' + f.id), ...labelled.map((m) => m[1])];
    assert.equal(new Set(parts).size, parts.length, '부분 이름 중복');
    assert.equal(parts.length, 4 + p.legend.classes.length + p.facts.length + 4);
    for (const e of p.errors) for (const h of e.hotspot) assert.ok(parts.includes(h), `${p.id}: 없는 부분 ${h}`);
  }
});

test('오답 보기는 지어내지 않고 자리표시와 audit로 알린다', () => {
  const { problems, audit } = toLegendProblems(sample());
  for (const p of problems) for (const e of p.errors) assert.deepEqual(e.wrong, PLACEHOLDER_WRONG);
  assert.equal(audit.needsTeacher.length, 6);
  assert.deepEqual(audit.needsTeacher[0], { item: 'M01', error: 'field', need: 'wrong[2]' });
});

test('교사 원고를 넣으면 해당 오류만 채워진다', () => {
  const { problems, audit } = toLegendProblems(sample(), { wrong: { M01: { unit: ['명', '가구'] } }, time: '2030년(가상)' });
  assert.deepEqual(problems[0].errors[1].wrong, ['명', '가구']);
  assert.equal(audit.needsTeacher.length, 5);
  assert.equal(problems[0].time, '2030년(가상)');
});

test('형식이 어긋난 문항은 빼고 사유를 남긴다', () => {
  const input = sample();
  input.items[0].errors.pop();
  input.items[1].trap.answer = 'maybe';
  const { problems, audit } = toLegendProblems(input);
  assert.equal(problems.length, 0);
  assert.match(audit.rejected[0].reason, /errors/);
  assert.match(audit.rejected[1].reason, /trap/);
});

test('원표 계산과 색 단계가 어긋나는데 오류 목록에 없으면 경고한다', () => {
  const input = sample();
  input.items[0].shown.A = 3;
  const { audit } = toLegendProblems(input);
  assert.deepEqual(audit.warnings.map((w) => [w.item, w.region]), [['M01', 'A']]);
});

test('입력을 바꾸지 않는다(순수 함수)', () => {
  const input = sample();
  toLegendProblems(input);
  assert.deepEqual(input, sample());
});
