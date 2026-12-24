const assert=require('node:assert/strict');
// Live smoke test runs against the deployed Pages site. Submission wording (filename 학번_이름_E-GIS.pdf, 한국지리 탐구 4쪽 · 도시의 미래 탐구 4쪽 안팎) is checked against PR builds in student-flow.browser.cjs.
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base=new URL(process.env.PAGES_BASE_URL||'https://happygeo21.github.io/school-web-projects26/');
assert.equal(base.origin,'https://happygeo21.github.io');
assert.equal(base.pathname,'/school-web-projects26/');
const good=['egis-student-guide/10-lessons.html','egis-student-guide/index.html','egis-student-guide/beginner.html','egis-student-guide/assessment-2027.html','egis-student-guide/assessment-2027-urban-example.html','egis-student-guide/assessment-2027-urban-presentation.html','egis-student-guide/assessment-2027-report-example.html','egis-student-guide/assessment-2027-presentation-example.html','egis-student-guide/korea-v5.html','egis-student-guide/urban-v5.html','kosis-egis/','kosis-egis-tool/','kosis-egis/aging-practice.html','kosis-egis-tool/app.js','kosis-egis-tool/core.js','kosis-egis-tool/spatial.js','kosis-egis-tool/student-flow.js','kosis-egis-tool/conversion-worker.js'];
const blocked=['kosis-egis-tool/legacy/2026-10-12-api-first/index.html','kosis-egis-tool/legacy/2026-10-12-api-first/app.js','kosis-egis-tool/legacy/2026-10-12-uploaded-studio/index.html','kosis-egis-tool/teacher-local.html','kosis-egis-tool/teacher-local.js','kosis-egis-tool/worker/index.js','docs/kosis-egis/aging-practice-teacher-20261030.html'];
if(process.argv.includes('--deployed-hub')){
 good.push('archive/peacecraft-geography/','archive/peacecraft-geography/guide.html','archive/peacecraft-geography/quickstart.pdf','archive/','archive/budapest-phrasebook/','budapest-phrasebook/','archive/notion-print/','notion-print/','veteransgeo/public.html','happygeo/index.html');
 blocked.push('happygeo/student.html','happygeo/teacher.html');
}
const url=p=>new URL(p,base).href;
async function statuses(){
 const results=await Promise.all([...good.map(p=>[p,200]),...blocked.map(p=>[p,404])].map(async ([p,want])=>{
  try{const r=await fetch(url(p)+'?qa='+Date.now(),{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(15000)});await r.body?.cancel();return {p,want,got:r.status};}catch(e){return {p,want,got:String(e)};}
 }));
 for(const r of results)console.log(r.got===r.want?'PASS':'FAIL',r.got,r.want,r.p);
 return results.every(r=>r.got===r.want);
}
async function main(){
 let ok=false;
 for(let i=0;i<6;i++){if(await statuses()){ok=true;break;}if(i<5)await new Promise(r=>setTimeout(r,15000));}
 assert(ok,'Live HTTP statuses did not converge');
 const browser=await chromium.launch({headless:true});
 try{
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:1365,height:900}});
  await context.route('**/*',r=>{const u=new URL(r.request().url());return (u.origin===base.origin&&u.pathname.startsWith(base.pathname))||u.protocol==='blob:'||u.protocol==='data:'?r.continue():r.abort();});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  async function go(p){const r=await page.goto(url(p),{waitUntil:'domcontentloaded'});assert.equal(r.status(),200);}
  await go(good[0]);await page.locator('[data-lesson="1"]').check();assert.match(await page.locator('#progressText').textContent(),/1\s*\/\s*10/);await page.reload();assert(await page.locator('[data-lesson="1"]').isChecked());console.log('PASS lesson progress persistence');
  await go('egis-student-guide/assessment-2027.html?course=urban');
  for(const course of ['korea','urban']){const b=page.locator('[data-course-button="'+course+'"]');await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');}
  if(await page.locator('#score0').count()){
   // 이전 배포본(자기 채점·발표 메모가 있던 시기)에 대한 호환 점검
   const max=[15,20,30,35,25,15,30,15,15];
   for(let i=0;i<max.length;i++)await page.locator('#score'+i).selectOption(String(max[i]));
   assert.match(await page.locator('#scoreResult').textContent(),/200\/200/);
   await page.locator('#score8').selectOption('0');assert.match(await page.locator('#scoreResult').textContent(),/185\/200/);
   await page.locator('#memo1').fill('QA synthetic');await page.locator('#check1').check();
   const [backup]=await Promise.all([page.waitForEvent('download'),page.locator('button[onclick="backup()"]').click()]);
   const bytes=await fs.readFile(await backup.path());assert.equal(JSON.parse(bytes).fields.memo1,'QA synthetic');
   await page.reload();await page.locator('#restoreFile').setInputFiles({name:'qa.json',mimeType:'application/json',buffer:bytes});
   await page.waitForFunction(()=>document.getElementById('status').textContent==='복원 완료');assert.equal(await page.locator('#memo1').inputValue(),'QA synthetic');assert.match(await page.locator('#scoreResult').textContent(),/185\/200/);
   console.log('PASS course, scores, JSON (legacy deployed page)');
  }else{
   await page.locator('#check1').check();await page.locator('#check3').check();
   const [backup]=await Promise.all([page.waitForEvent('download'),page.locator('button[onclick="backup()"]').click()]);
   const bytes=await fs.readFile(await backup.path());assert.equal(JSON.parse(bytes).fields.check1,true);
   await page.reload();assert.equal(await page.locator('#check1').isChecked(),false);
   await page.locator('#restoreFile').setInputFiles({name:'qa.json',mimeType:'application/json',buffer:bytes});
   await page.waitForFunction(()=>document.getElementById('status').textContent==='복원 완료');assert.equal(await page.locator('#check1').isChecked(),true);assert.equal(await page.locator('#check3').isChecked(),true);
   assert.equal(await page.locator('#sim, #memo').count(),0);
   console.log('PASS course, checklist JSON (single-PDF page)');
  }
  const pdf=await page.pdf({format:'A4'});assert.equal(pdf.subarray(0,5).toString(),'%PDF-');console.log('PASS course, JSON and PDF');
  for(const [p,start,count] of [['kosis-egis/','startJeonnam',22],['kosis-egis-tool/','startSido',17]]){
   await go(p);await page.waitForFunction(()=>!document.getElementById('startJeonnam').disabled);
   await page.locator('#'+start).click();await page.locator('#flowNext').click();await page.locator('#flowNext').click();await page.locator('#confirmUnit').check();await page.locator('#flowNext').click();
   await page.waitForFunction(()=>!document.getElementById('report').disabled);
   assert.match(await page.locator('#readiness').textContent(),/결합 가능/);
   const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#csv').click()]);
   const csv=(await fs.readFile(await d.path(),'utf8')).trim().split(/\r?\n/);assert.equal(csv.length,count+1);
   await page.locator('#modeDetailed').click();assert.equal(await page.locator('#reference,#worker,#fetch,#downloadRef,script[src*="teacher-local.js"]').count(),0);
   await page.locator('#modeEasy').click();
   for(const width of [1365,834,390]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);}
   console.log('PASS synthetic conversion, CSV, teacher controls absent and responsive '+p);
  }
  assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
