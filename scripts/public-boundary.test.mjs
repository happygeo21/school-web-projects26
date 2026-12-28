import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
test('wedding planner source and login portals stay out of the public site',async()=>{
 const {files}=JSON.parse(await readFile(new URL('scripts/public-files.json',root),'utf8'));
 assert.deepEqual(files.filter(f=>f.startsWith('wedding-planner/')),[],'Planner pages cannot be listed for publishing');
 assert(!(await readdir(root)).includes('wedding-planner'),'Planner source belongs only in the private archive');
});

test('retired e-GIS source is removed and retained teacher tools stay out of Pages',async()=>{
 const {files}=JSON.parse(await readFile(new URL('scripts/public-files.json',root),'utf8'));
 const blocked=['kosis-egis-tool/legacy/','kosis-egis-tool/worker/','kosis-egis-tool/teacher-local.html','kosis-egis-tool/teacher-local.js','docs/kosis-egis/'];
 assert.deepEqual(files.filter(f=>blocked.some(p=>p.endsWith('/')?f.startsWith(p):f===p)),[]);
 assert(!(await readdir(new URL("kosis-egis-tool/",root))).includes("legacy"));
 for(const file of ["kosis-egis-tool/teacher-local.html","kosis-egis-tool/teacher-local.js","kosis-egis-tool/worker/index.js","docs/kosis-egis/aging-practice-teacher-20261030.html"]){
  assert((await readFile(new URL(file,root))).length>0,'Original must be preserved: '+file);
 }
 for(const file of ['egis-student-guide/10-lessons.html','egis-student-guide/index.html','egis-student-guide/beginner.html','egis-student-guide/assessment-2027.html','egis-student-guide/assessment-2027-urban-example.html','egis-student-guide/assessment-2027-urban-presentation.html','egis-student-guide/assessment-2027-report-example.html','egis-student-guide/assessment-2027-presentation-example.html','egis-student-guide/korea-v5.html','egis-student-guide/urban-v5.html','kosis-egis/index.html','kosis-egis-tool/index.html','kosis-egis-tool/app.js','kosis-egis-tool/conversion-worker.js','kosis-egis-tool/core.js','kosis-egis-tool/student-flow.js','kosis-egis/aging-practice.html']){
  assert(files.includes(file),'Current learning path must remain published: '+file);
 }
});
test('public executable pages do not link to archived e-GIS or teacher-only routes',async()=>{
 const {files}=JSON.parse(await readFile(new URL('scripts/public-files.json',root),'utf8'));
 for(const file of files.filter(f=>/\.(html|js|mjs|css|json)$/i.test(f))){
  const content=(await readFile(new URL(file,root),'utf8')).replace(/\\\//g,'/');
  assert(!/kosis-egis-tool\/(?:legacy\/|teacher-local\.(?:html|js)|worker\/)|docs\/kosis-egis\/aging-practice-teacher-20261030\.html/i.test(content),'Archived/teacher route reference in '+file);
  if(file.startsWith('kosis-egis-tool/')){
   assert(!/(?:legacy\/2026-10-12|teacher-local\.(?:html|js)|\/api\/kosis|workerUrl)/i.test(content),'Old API or archive reference in '+file);
  }
 }
});

test('hub links are complete and internal ones are published',async()=>{
 const {files}=JSON.parse(await readFile(new URL('scripts/public-files.json',root),'utf8'));
 const window={};
 new Function('window',await readFile(new URL('hub/links.js',root),'utf8'))(window);
 const items=window.HAPPYGEO['자료'],icons=await readFile(new URL('hub/icons.svg',root),'utf8');
 const ownElsewhere=/^https:\/\/claude\.ai\/artifact\//;
 const check=(url,name)=>{
  if(/^https:\/\//.test(url)) return new URL(url);
  const path=url.replace(/[?#].*$/,'');
  assert(files.includes(path.endsWith('/')?path+'index.html':path),`${name}: 공개 목록에 없는 주소 ${url}`);
 };
 for(const x of items){
  for(const key of ['탭','묶음','이름','설명','주소','그림']) assert(x[key],`${x['이름']}: ${key} 없음`);
  assert(['교과','담임','업무','AI','트렌드'].includes(x['탭']),`${x['이름']}: 탭 이름 확인`);
  check(x['주소'],x['이름']);
  if(/^https:/.test(x['주소'])&&!ownElsewhere.test(x['주소'])) assert(x['원작자'],`${x['이름']}: 원작자 없음`);
  for(const s of x['더보기']||[]) check(s['주소'],s['이름']);
  const id='i-'+[...x['그림']].map(c=>c.codePointAt(0).toString(16)).filter(c=>c!=='fe0f').join('-');
  if(!icons.includes(`id="${id}"`)) console.log(`${x['이름']}: 그림 모음에 없는 이모지, 기기 이모지로 표시`);
 }
 assert.equal(new Set(items.map(x=>x['주소'])).size,items.length,'같은 주소가 두 번 들어 있음');
});

test('every hub card has a production badge or an original author',async()=>{
 const window={};
 new Function('window',await readFile(new URL('hub/links.js',root),'utf8'))(window);
 const items=window.HAPPYGEO['자료'];
 for(const x of items){
  const hasOrigin=x['제작일']||x['제작도구'];
  if(hasOrigin){
   assert(x['제작일'],`${x['이름']}: 제작일 없음`);
   assert(x['제작도구'],`${x['이름']}: 제작도구 없음`);
   assert(x['제작일']==='미확인'||/^\d{4}-\d{2}-\d{2}$/.test(x['제작일']),`${x['이름']}: 제작일은 YYYY-MM-DD 또는 미확인`);
   assert(typeof x['제작도구']==='string'&&x['제작도구'].trim(),`${x['이름']}: 제작도구가 비어 있음`);
  }else{
   assert(x['원작자'],`${x['이름']}: 제작 정보도 원작자도 없음`);
  }
  if(!x['원작자']) assert(hasOrigin,`${x['이름']}: 직접 만든 카드에는 제작일·제작도구가 있어야 함`);
 }
});

test('hub groups keep own pages first and record update or check dates',async()=>{
 const window={};
 new Function('window',await readFile(new URL('hub/links.js',root),'utf8'))(window);
 const {자료:items,허브소식:news}=window.HAPPYGEO,date=/^\d{4}-\d{2}-\d{2}$/;
 const groups={AI:['AI 바로가기'],교과:['세계시민과 지리','통합사회','한국지리탐구(도시의 미래 탐구)','지리 관련'],담임:['학급경영','입시 관련','참고 도구'],업무:['문서 관련','협업 관련'],트렌드:['뉴스 읽기','흐름 살펴보기']};
 for(const [tab,names] of Object.entries(groups)){
  assert.deepEqual([...new Set(items.filter(x=>x['탭']===tab).map(x=>x['묶음']))],names,`${tab}: 묶음 이름과 순서`);
  for(const name of names){
   const outside=items.filter(x=>x['탭']===tab&&x['묶음']===name).map(x=>Boolean(x['원작자']));
   assert.deepEqual(outside,[...outside].sort((a,b)=>a-b),`${name}: 직접 만든 자료를 위에 둘 것`);
  }
 }
 for(const x of items){
  if(!x['원작자']) assert.match(x['업데이트']||'',date,`${x['이름']}: 업데이트 날짜 없음`);
  else if(/^https:/.test(x['주소'])) assert.match(x['확인일']||'',date,`${x['이름']}: 주소 확인일 없음`);
 }
 assert(news.length>0&&news.every(x=>date.test(x['날짜'])&&x['내용']),'허브소식 형식');
 assert.deepEqual(news.map(x=>x['날짜']),news.map(x=>x['날짜']).sort().reverse(),'허브소식은 최신순');
});
