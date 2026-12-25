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

${first.length ? '교과서 표현이나 최신 자료와 다를 수 있어 표시해 둔 문항이다.' : '표시해 둔 O/X 문항이 없다.'}

${first.map(q => `- [ ] **${q.id} ${answer(q.answer)}** ${safe(q.q)}\n  - ⚠️ ${safe(q.check)}`).join('\n')}

### 교과서와 대조한 범위

- 대조한 것은 ⚠️ 표시가 있던 문항과 주요 용어다. 모든 문항을 한 문장씩 대조한 것은 아니다.
- **한국지리 탐구** 1, 2, 5단원은 교과서 글을 읽었다. 3, 4단원은 출판사 수업 PPT로 보았다.
- **세계시민과 지리**는 관련 차시의 출판사 수업 PPT로 보았다. 교과서 본문은 직접 읽지 못했다.
- 그림은 한국지리 탐구 183쪽(영역)과 세계시민과 지리 72~73쪽(판의 경계)만 보았다. 다른 그림, 지도, 그래프 속 글자는 읽지 못했다.
- 한국지리 탐구 175쪽의 논밭 그래프도 보지 못했다. H44의 정답은 같은 쪽의 글(북한은 밭농사 중심)로 확인했다.
- 교과서에 맞춘 띄어쓰기: 고령 인구, 영구 동토, 군사 분계선, 멸종 위기, 생물 다양성, 자연 현상, 배타적 경제 수역, 고속 철도, 대한 해협, 세계 자연 유산, 세계유산, 기후변화

⚠️ \\[교사 대조 필요\\] 교과서에서 표기를 찾지 못해 수업 슬라이드에 맞춘 말: 생활인구, 주민등록인구, 계약재배, 호출버스, 사회집단, 단계구분도(교과서는 통계 지도라고만 쓴다). 한국지리 탐구 교과서는 온실가스를 “온실 기체”라고 쓴다.

## 2. 지도 오류 찾기 ${maps.items.length}판

${maps.items.map(m => `### ${m.id} ${safe(m.title)}\n\n${m.standard}\n\n${m.check ? `⚠️ \\[교사 대조 필요\\] ${safe(m.check)}\n\n` : ''}${m.spots.map((s, i) => s.error ? `- [ ] **틀린 곳 ${i + 1}번** ${safe(s.label)}\n  - ${safe(s.why)}\n` : '').join('')}${m.spots.map((s, i) => s.error ? '' : `- [ ] 맞는 곳 ${i + 1}번 ${safe(s.label)}\n  - ${safe(s.why)}\n`).join('')}- [ ] **덧붙임 ${answer(m.trap.answer)}** ${safe(m.trap.statement)}\n  - ${safe(m.trap.why)}`).join('\n\n')}

## 3. 개념 카드 ${cards.items.length}쌍

${cards.items.map(c => `- [ ] **${c.id} ${safe(c.term)}** ${safe(c.meaning)}\n  - ${safe(c.tip)}${c.lesson ? `\n  - ${lesson(c)}` : ''}${c.check ? `\n  - ⚠️ \\[교사 대조 필요\\] ${safe(c.check)}` : ''}`).join('\n')}

## 4. 스피드 O/X ${ox.items.length}문항

${[...group(ox.items, q => `${q.subject}: ${q.unit}`)].map(([k, list]) => `### ${k} (${list.length})\n\n${list.map(line).join('\n')}`).join('\n\n')}
`;
await writeFile(new URL('REVIEW.md', root), text);
console.log(`REVIEW.md를 새로 만들었습니다. O/X ${ox.items.length}, 지도 ${maps.items.length}, 카드 ${cards.items.length}`);
