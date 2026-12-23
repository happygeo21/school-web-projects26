/* data/*.json 세 개를 data/offline.js 하나로 묶는다(파일을 두 번 눌러 여는 경우에만 쓰인다).
   실행: node geo-games/tools/build-offline.mjs */
import { readFile, writeFile } from 'node:fs/promises';
const data = new URL('../data/', import.meta.url), out = {};
for (const name of ['speed-ox', 'map-error-10', 'cards-12']) out[name] = JSON.parse(await readFile(new URL(`${name}.json`, data), 'utf8'));
await writeFile(new URL('offline.js', data), `/* 자동으로 만든 파일. 고치지 말고 tools/build-offline.mjs를 실행한다. */\nwindow.GEO_GAMES_OFFLINE = ${JSON.stringify(out)};\n`);
console.log('data/offline.js를 새로 만들었습니다.');
