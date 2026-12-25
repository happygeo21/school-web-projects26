/* data/*.json으로 교사 검토표 REVIEW.md를 만든다. 휴대전화에서 읽기 쉽게 표 대신 목록으로 쓴다.
   실행: node geo-games/tools/build-review.mjs */
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { answer, read } = createRequire(import.meta.url)('../assets/schema.js'), root = new URL('../', import.meta.url);
const load = async name => read(name, JSON.parse(await readFile(new URL(`data/${name}.json`, root), 'utf8')));
const [ox, maps, cards] = [await load('speed-ox'), await load('map-error-10'), await load('cards-12')];
const safe = t => t.replace(/[~*_[\]<>]/g, '\\$&'), group = (list, key) => list.reduce((m, i) => m.set(key(i), [...(m.get(key(i)) || []), i]), new Map());
const lesson = q => `${q.subject === '한국지리 탐구' ? '한탐' : '세지'} ${q.lesson}차시`;
const line = q => `- [ ] **${q.id} ${answer(q.answer)}** ${safe(q.q)}\n  - ${q.virtual ? '\\[가상 자료\\] ' : ''}${safe(q.why)}\n  - ${q.standard}, ${lesson(q)}${q.source ? `, 근거: ${safe(q.source)}` : ''}${q.check ? `\n  - ⚠️ ${safe(q.check)}` : ''}`;
const first = ox.items.filter(q => q.check);
const text = `# 교사 검토표

자동으로 만든 문서다. 고칠 때는 \`data/\`의 JSON을 고치고 \`node geo-games/tools/build-review.mjs\`를 다시 실행한다.

**정답이 들어 있다. 학생에게 이 주소를 주지 않는다.** 고칠 문항의 번호와 고칠 말만 알려 주면 된다.

## 1. 먼저 볼 O/X ${first.length}문항

${first.length ? '교과서 표현이나 최신 자료와 다를 수 있어 표시해 둔 문항이다.' : '표시해 둔 O/X 문항이 없다. 교과서 실물 대조는 아직 하지 않았다.'}

${first.map(q => `- [ ] **${q.id} ${answer(q.answer)}** ${safe(q.q)}\n  - ⚠️ ${safe(q.check)}`).join('\n')}

⚠️ \\[교사 대조 필요\\] 용어의 띄어쓰기는 수업 슬라이드에 맞췄다. 교과서와 다르면 교과서를 따른다: 세계유산, 기후변화, 고령인구, 생활인구, 주민등록인구, 영구동토, 군사분계선, 멸종위기, 생물다양성, 자연현상, 계약재배, 상품사슬, 고속철도, 호출버스, 대한해협, 사회집단, 접속수역

## 2. 지도 오류 찾기 ${maps.items.length}판

${maps.items.map(m => `### ${m.id} ${safe(m.title)}\n\n${m.standard}\n\n${m.check ? `⚠️ \\[교사 대조 필요\\] ${safe(m.check)}\n\n` : ''}${m.spots.map((s, i) => s.error ? `- [ ] **틀린 곳 ${i + 1}번** ${safe(s.label)}\n  - ${safe(s.why)}\n` : '').join('')}${m.spots.map((s, i) => s.error ? '' : `- [ ] 맞는 곳 ${i + 1}번 ${safe(s.label)}\n  - ${safe(s.why)}\n`).join('')}- [ ] **덧붙임 ${answer(m.trap.answer)}** ${safe(m.trap.statement)}\n  - ${safe(m.trap.why)}`).join('\n\n')}

## 3. 개념 카드 ${cards.items.length}쌍

${cards.items.map(c => `- [ ] **${c.id} ${safe(c.term)}** ${safe(c.meaning)}\n  - ${safe(c.tip)}${c.lesson ? `\n  - ${lesson(c)}` : ''}${c.check ? `\n  - ⚠️ \\[교사 대조 필요\\] ${safe(c.check)}` : ''}`).join('\n')}

## 4. 스피드 O/X ${ox.items.length}문항

${[...group(ox.items, q => `${q.subject}: ${q.unit}`)].map(([k, list]) => `### ${k} (${list.length})\n\n${list.map(line).join('\n')}`).join('\n\n')}
`;
await writeFile(new URL('REVIEW.md', root), text);
console.log(`REVIEW.md를 새로 만들었습니다. O/X ${ox.items.length}, 지도 ${maps.items.length}, 카드 ${cards.items.length}`);
