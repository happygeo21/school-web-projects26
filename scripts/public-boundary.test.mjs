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
