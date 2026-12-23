/* 검사 공용: 실험 정의를 브라우저 없이 읽고, 조작할 수 있는 상태를 훑는다 */
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '../..');
const SUBJECTS = ['hjgeo-intro', 'wcgeo-intro'], read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function subject(dir) {
  const box = { structuredClone }; box.window = box; const c = vm.createContext(box);
  for (const f of [`${dir}/js/version.js`, 'intro-common/kit.js', `${dir}/js/apps.js`, `${dir}/js/monsters.js`]) vm.runInContext(read(f), c);
  return { WG: box.WG, lab: code => { let d; box.WG.lab = x => { d = x; }; vm.runInContext(read(`${dir}/labs/${code}.js`), c); return d; } };
}
const subsets = (a, max = a.length) => a.reduce((r, x) => r.concat(r.filter(s => s.length < max).map(s => [...s, x])), [[]]);
/* 지도를 눌러 바꾸는 값은 조작 목록에 없으므로 따로 적는다 */
const TAPS = { 'hjgeo-intro/01-01': null, 'wcgeo-intro/01-03': { spot: ['', 'A', 'B', 'C', 'D', 'E'] }, 'wcgeo-intro/03-02': { shut: [false, true] } };
function* states(id, d, limit = 40000) {
  const base = d.lab.state, range = c => Array.from({ length: Math.floor((c.max - c.min) / (c.step || 1)) + 1 }, (_, i) => c.min + i * (c.step || 1));
  const axes = d.lab.controls.filter(c => c.type !== 'act').map(c => [c.k, c.type === 'one' ? c.options.map(o => o[0]) : c.type === 'many' ? subsets(c.options.map(o => o[0]), c.max) : range(c)]).concat(Object.entries(TAPS[id] || {}));
  const total = axes.reduce((n, a) => n * a[1].length, 1), jump = total <= limit ? 1 : [31, 101, 211, 401, 997].find(p => p > total / limit);
  for (let n = 0; n < total; n += jump) { const s = structuredClone(base); let i = n; for (const [k, v] of axes) { s[k] = structuredClone(v[i % v.length]); i = Math.floor(i / v.length); } if (d.lab.controls.every(c => c.type !== 'step' || !c.full || fits(c, s, d))) yield s; }
}
/* 한도가 있는 더하기 단추: 하나 덜 눌렀을 때 꽉 차 있었다면 갈 수 없는 상태 */
const fits = (c, s) => s[c.k] <= c.min || !c.full({ ...s, [c.k]: s[c.k] - 1 });
module.exports = { ROOT, SUBJECTS, TAPS, read, subject, states };
