/* Beginner workflow UI tests. XLSX files and statistics are synthetic, not official KOSIS originals. */
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),XLSX=require('xlsx'),C=require('../../kosis-egis-tool/core.js');
const root=path.resolve(__dirname,'../..'),out=process.env.KOSIS_REVIEW_OUTPUT||fs.mkdtempSync(path.join(os.tmpdir(),'egis-student-ui-'));fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}let f=p;if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){res.writeHead(404).end();return;}res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.json')?'application/json':'text/html');res.end(fs.readFileSync(f));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});const context=await browser.newContext({acceptDownloads:true,viewport:{width:1365,height:900}}),page=await context.newPage(),errors=[],results=[];page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());const origin='http://127.0.0.1:'+server.address().port;
async function test(name,fn){await fn();results.push({name,status:'PASS'});console.log('PASS',name);}
async function fresh(url='/kosis-egis/'){await page.goto(origin+url);await page.waitForFunction(()=>!document.getElementById('startJeonnam').disabled);}
async function step(n){assert.equal(await page.locator('body').getAttribute('data-flow-step'),String(n));if(n)assert.equal(await page.locator('#flowProgress').getAttribute('value'),String(n));}
async function next(){await page.locator('#flowNext').click();}
async function readyResult(){await page.waitForFunction(()=>!document.getElementById('report').disabled);}
async function readCSV(){const[d]=await Promise.all([page.waitForEvent('download'),page.locator('#csv').click()]);return C.parseDelimited(C.decode(fs.readFileSync(await d.path())));}
function workbook(rows){const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(rows),'자료');return XLSX.write(w,{type:'buffer',bookType:'xlsx'});}
async function upload(name,bytes){await page.locator('#file').setInputFiles({name,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:bytes});await page.waitForFunction(()=>!document.getElementById('convert').disabled);}
try{
 await fresh();
 await test('entry offers exactly three starts; remaining steps stay collapsed',async()=>{await step(0);assert.equal(await page.locator('#quickStart button').count(),3);assert(await page.locator('#startFile').isVisible());for(const id of ['intent','upload','check','result','map','flowWizard','teacher'])assert(!(await page.locator('#'+id).isVisible()),id);await page.screenshot({path:path.join(out,'easy-start.png'),fullPage:true});});
 await test('A Jeonnam22 follows four steps, requires confirmation, and downloads exact CSV',async()=>{await page.locator('#startJeonnam').click();await step(1);assert(await page.locator('#intent').isVisible());assert.equal(await page.locator('#scope').inputValue(),'46');assert(await page.locator('#scope').isDisabled());await next();await step(2);assert.match(await page.locator('#practiceReady').textContent(),/22/);assert(!(await page.locator('#check').isVisible()));await next();await step(3);assert.match(await page.locator('#easyDetected').textContent(),/시군구별/);assert.equal(await page.locator('#period').inputValue(),'2025');await next();assert.match(await page.locator('#flowHint').textContent(),/체크/);assert(await page.locator('#csv').isDisabled());await page.locator('#confirmUnit').check();await next();await readyResult();assert.match(await page.locator('#readiness').textContent(),/결합 가능/);const a=await readCSV();assert.equal(a.length,23);a.slice(1).forEach((r,i)=>{assert.equal(r[0].length,5);assert.equal(Number(r.at(-1)),i+1);});await page.screenshot({path:path.join(out,'easy-result.png'),fullPage:true});await next();await step(4);assert(await page.locator('#map').isVisible());assert(!(await page.locator('#result').isVisible()));await page.locator('#flowPrev').click();await step(3);assert(!(await page.locator('#csv').isDisabled()));await page.locator('#flowPrev').click();await page.locator('#flowPrev').click();await page.locator('#flowPrev').click();await step(0);await page.locator('#startFile').click();await next();await step(2);assert(await page.locator('#flowNext').isDisabled());assert.match(await page.locator('#flowHint').textContent(),/파일을 넣어/);});
 await test('B province17 practice yields distinct province keys and CSV values',async()=>{await fresh();await page.locator('#startSido').click();await step(1);assert.equal(await page.locator('#analysisMode').inputValue(),'sido');await next();await next();await page.locator('#confirmUnit').check();await next();await readyResult();const a=await readCSV();assert.equal(a.length,18);a.slice(1).forEach((r,i)=>{assert.equal(r[0].length,2);assert.equal(Number(r.at(-1)),i+1);});});
 await test('C real-format synthetic XLSX auto-detects region, year and metric; missing differs from zero',async()=>{await fresh();await page.locator('#startFile').click();await next();assert(await page.locator('#file').isVisible());assert(await page.locator('#flowNext').isDisabled());await upload('연습_엑셀.xlsx',fs.readFileSync(path.join(__dirname,'fixtures/synthetic-original.xlsx')));assert.equal(await page.locator('#scope').inputValue(),'46');await next();await step(3);assert.match(await page.locator('#easyDetected').textContent(),/지역명/);assert.match(await page.locator('#easyDetected').textContent(),/연습값/);assert.equal(await page.locator('#period').inputValue(),'2025');assert.equal(await page.locator('#metrics input:checked').count(),1);await page.locator('#confirmUnit').check();await next();await readyResult();assert.match(await page.locator('#readiness').textContent(),/확인 필요/);assert.match(await page.locator('#easyFeedback').textContent(),/빈칸/);const a=await readCSV();assert.equal(a[1].at(-1),'1234.5');assert.equal(a[2].at(-1),'');assert.equal(a[3].at(-1),'0');});
 await test('D mode switching preserves uploaded file, sheet, selections, result and CSV bytes',async()=>{const before=await readCSV(),period=await page.locator('#period').inputValue(),sheet=await page.locator('#sheet').inputValue();await page.locator('#modeDetailed').click();assert(!(await page.locator('#teacher').isVisible()));assert.equal(await page.locator('#reference,#worker,#fetch,#downloadRef').count(),0);assert(await page.locator('#raw').isVisible());assert(await page.locator('#xlsx').isVisible());assert.equal(await page.locator('#scope').isDisabled(),false);assert.equal(await page.locator('#file').evaluate(e=>e.files[0].name),'연습_엑셀.xlsx');assert.deepEqual(await readCSV(),before);await page.screenshot({path:path.join(out,'detailed.png'),fullPage:true});await page.locator('#modeEasy').click();await step(3);assert.equal(await page.locator('#period').inputValue(),period);assert.equal(await page.locator('#sheet').inputValue(),sheet);assert.equal(await page.locator('#metrics input:checked').count(),1);assert.deepEqual(await readCSV(),before);});
 await test('E invalid code/name blocks easy CSV; detailed correction reuses original data',async()=>{await fresh();await page.locator('#startFile').click();await page.locator('#analysisMode').selectOption('sgg');await page.locator('#scope').selectOption('sample');await next();await upload('코드확인.xlsx',workbook([['지역명','code','시도명','통계연도','인원수'],['종로구','11140','서울특별시','2025',3]]));await next();await page.locator('#confirmUnit').check();await next();await readyResult();assert.equal(await page.locator('#readiness').textContent(),'결합 중단');assert(await page.locator('#csv').isDisabled());assert.match(await page.locator('#easyFeedback').textContent(),/상세 모드/);await next();assert.equal(await page.locator('body').getAttribute('data-view'),'detailed');await page.locator('#issues select').selectOption('11110');await readyResult();await page.locator('#modeEasy').click();assert(!(await page.locator('#csv').isDisabled()));const a=await readCSV();assert.equal(a.length,2);assert.equal(a[1][0],'11110');assert.equal(a[1].at(-1),'3');});
 await test('missing year and uncertain region request required information instead of a silent conversion',async()=>{await fresh();await page.locator('#startFile').click();await next();await upload('연도없음.xlsx',workbook([['지역명','code','시도명','값'],['화순군','46790','전라남도',0]]));await next();await page.locator('#confirmUnit').check();await next();assert.match(await page.locator('#flowHint').textContent(),/네 자리/);assert(await page.locator('#csv').isDisabled());await page.locator('#period').fill('2025');await next();await readyResult();assert(!(await page.locator('#csv').isDisabled()));await page.locator('#modeDetailed').click();await upload('지역미상.xlsx',workbook([['지역명','값'],['정체모를지역',7]]));await page.locator('#modeEasy').click();await page.locator('#confirmUnit').check();await next();assert.match(await page.locator('#flowHint').textContent(),/확정하기 어려워요/);assert(await page.locator('#csv').isDisabled());});
 await test('G seven map steps and exact official/practice links work on the alternate URL',async()=>{await fresh('/kosis-egis-tool/');await page.locator('#startSido').click();await next();await next();await page.locator('#confirmUnit').check();await next();await readyResult();const[d]=await Promise.all([page.waitForEvent('download'),next()]);assert(d.suggestedFilename().endsWith('.csv'));await step(4);assert.equal(await page.locator('#mapGuideSteps button').count(),7);const titles=['e-GIS','경계','CSV','code','단계구분도','범례','내보내기'];for(let i=0;i<7;i++){await page.locator('#mapGuideSteps button').nth(i).click();assert((await page.locator('#mapGuideTitle').textContent()).includes(titles[i]));assert.equal(await page.locator('#mapGuideSteps button[aria-pressed=true]').count(),1);}assert(await page.locator('#mapGuideNext').isDisabled());await page.locator('#mapGuidePrev').click();assert.match(await page.locator('#mapGuideTitle').textContent(),/범례/);assert.equal(await page.locator('#simpleMapGuide a').first().getAttribute('href'),'https://www.e-gis.kr/');assert.equal(await page.locator('#simpleMapGuide a').nth(1).getAttribute('href'),'../kosis-egis/aging-practice.html');assert.equal(await page.locator('#simpleMapGuide a').nth(1).getAttribute('rel'),'noopener');assert.equal(await page.locator('#simpleMapGuide a').nth(1).evaluate(e=>new URL(e.href).pathname),'/kosis-egis/aging-practice.html');await page.screenshot({path:path.join(out,'map-guide.png'),fullPage:true});});
 await test('F PC tablet and mobile retain one active step, readable navigation and no page overflow',async()=>{for(const width of [1365,834,390,320]){await page.setViewportSize({width,height:900});for(const view of ['easy','detailed']){await page.locator(view==='easy'?'#modeEasy':'#modeDetailed').click();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),view+' '+width);if(view==='easy'){assert((await page.locator('#flowNext').boundingBox()).height>=44);assert(await page.locator('#mapGuidePanel').isVisible());}}}await page.setViewportSize({width:390,height:844});await page.locator('#modeEasy').click();await page.screenshot({path:path.join(out,'mobile-map.png'),fullPage:true});});
 await test('Teacher controls absent from both student URLs; preserved in local teacher page',async()=>{for(const url of ['/kosis-egis/','/kosis-egis-tool/']){await fresh(url);await page.locator('#modeDetailed').click();assert(!(await page.locator('#teacher').isVisible()));assert.equal(await page.locator('#reference,#worker,#fetch,#downloadRef').count(),0);assert.equal(await page.locator('script[src*="teacher-local.js"]').count(),0);}await fresh('/kosis-egis-tool/teacher-local.html');await page.locator('#modeDetailed').click();assert(await page.locator('#teacher').isVisible());await page.locator('#teacher summary').click();assert(await page.locator('#reference').isVisible());assert(await page.locator('#worker').isVisible());const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#downloadRef').click()]);assert.equal(d.suggestedFilename(),'egis_reference.csv');assert(C.parseDelimited(C.decode(fs.readFileSync(await d.path()))).length>1);});

 await test('Assessment checklist: JSON file round-trip, course memory and invalid JSON rejection',async()=>{
  await page.setViewportSize({width:1365,height:900});
  await page.goto(origin+'/egis-student-guide/assessment-2027.html?course=urban');
  await page.locator('#check1').waitFor({state:'attached'});
  await page.locator('[data-course-button="korea"]').click();
  assert.equal(await page.locator('[data-course-button="korea"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-course-button="urban"]').click();
  assert.equal(await page.locator('[data-course-button="urban"]').getAttribute('aria-pressed'),'true');
  await page.locator('#check1').check();await page.locator('#check3').check();
  const [downloaded]=await Promise.all([page.waitForEvent('download'),page.locator('button[onclick="backup()"]').click()]);
  const bytes=fs.readFileSync(await downloaded.path()),saved=JSON.parse(bytes.toString('utf8'));
  assert.equal(saved.version,'2027-v3');assert.equal(saved.fields.check1,true);assert.equal(saved.fields.check3,true);
  await page.reload();assert.equal(await page.locator('#check1').isChecked(),false);
  await page.locator('#restoreFile').setInputFiles({name:'round-trip.json',mimeType:'application/json',buffer:bytes});
  await page.waitForFunction(()=>document.getElementById('status').textContent==='복원 완료');
  assert.equal(await page.locator('#check1').isChecked(),true);assert.equal(await page.locator('#check3').isChecked(),true);
  await page.locator('#restoreFile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{broken')});
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('올바른'));
  assert.equal(await page.locator('#check1').isChecked(),true);
  await page.reload();
  await page.locator('#restoreFile').setInputFiles({name:'legacy-v2.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:'2027-v2',fields:{check1:true}}))});
  await page.waitForFunction(()=>document.getElementById('status').textContent==='복원 완료');
  assert.equal(await page.locator('#check1').isChecked(),true);
  assert.equal(await page.locator('#sim, #memo').count(),0);
 });
 await test('Assessment v5 course-aware examples and explanatory wording',async()=>{
  await page.goto(origin+'/egis-student-guide/assessment-2027.html?course=urban');
  await page.locator('#check1').waitFor({state:'attached'});
  assert.doesNotMatch(await page.locator('body').innerText(),/2028년 개설/);
  assert.match(await page.locator('#courseStatus').innerText(),/도시의 미래 탐구 · 해당 교과의 평가 관점을 표시합니다/);
  assert.match(await page.locator('#examples .exactions > a').first().getAttribute('href'),/urban-example\.html$/);
  assert.match(await page.locator('#examples .exactions > a').nth(1).getAttribute('href'),/urban-presentation\.html$/);
  const reqText=await page.locator('#requirements').evaluate(el=>el.closest('section').textContent);
  assert.match(reqText,/통합 PDF 파일 1개/);assert.match(reqText,/한국지리 탐구 4쪽 · 도시의 미래 탐구 4쪽 안팎/);assert.match(reqText,/학번_이름_E-GIS\.pdf/);assert.match(reqText,/번호만/);
  assert.match(reqText,/질문 2개에 각각 2분 이내로 답합니다\(총 4분 이내\)/);assert.match(reqText,/발표 5분·질의응답 4분\(문항별 2분\) 기준이며, 별도 시간 초과 감점은 없습니다/);assert.match(reqText,/계급 구분 근거/);assert.match(reqText,/현장 사진 2개 이상\(촬영 장소·시점·설명\)/);
  assert.doesNotMatch(reqText,/4~5쪽/);
  const [urbanDownload]=await Promise.all([page.waitForEvent('download'),page.locator('button[onclick="downloadExample(\'report\')"]').click()]);
  const urbanHtml=fs.readFileSync(await urbanDownload.path(),'utf8');assert.match(urbanHtml,/고령친화도시/);assert.match(urbanHtml,/data:image\//);
  const [popup]=await Promise.all([page.waitForEvent('popup'),page.locator('button[onclick="printExample(\'report\')"]').click()]);
  await popup.locator('h1').first().waitFor();assert.match(await popup.title(),/도시의 미래 탐구/);await popup.close();
  await page.locator('[data-course-button="korea"]').click();
  assert.match(await page.locator('#examples .exactions > a').first().getAttribute('href'),/assessment-2027-report-example\.html$/);
  assert.match(await page.locator('#six-cases').textContent(),/범례·수치의 의미 설명이 일부 부족/);
  await page.goto(origin+'/egis-student-guide/beginner.html');assert.match(await page.locator('#submit').textContent(),/제출 전 자기 점검/);assert.match(await page.locator('#submit').textContent(),/학번_이름_E-GIS\.pdf/);
  await page.goto(origin+'/egis-student-guide/');assert.match(await page.locator('#submit').textContent(),/2027 중간·최종 설문 안내/);assert.match(await page.locator('#submit').textContent(),/학번_이름_E-GIS\.pdf/);
  await page.goto(origin+'/egis-student-guide/result-guide.html');assert.match(await page.locator('#finalCheck').textContent(),/한국지리 탐구 4쪽 · 도시의 미래 탐구 4쪽 안팎/);assert.match(await page.locator('#finalCheck').textContent(),/학번_이름_E-GIS\.pdf/);assert.match(await page.locator('#finalCheck').textContent(),/게시용 파일에 학번·이름을 넣지 않았다/);assert.match(await page.locator('#finalCheck').textContent(),/계급 구분 근거/);assert.match(await page.locator('#formats').textContent(),/현장 사진 2개 이상/);
  await page.goto(origin+'/egis-student-guide/assessment-2027.html?course=urban');await page.locator('#check1').waitFor({state:'attached'});assert.match(await page.locator('#qa').textContent(),/질문 2개 각 2분\(총 4분 이내\)/);assert.match(await page.locator('#rubric2').evaluate(el=>el.closest('section').textContent),/별도 시간 초과 감점은 없습니다/);
 });
 await test('Assessment v5 rubrics: course terms, tags, totals and no overtime penalty on any guide page',async()=>{
  const penalty=/2점 감점|2점을 뺍니다|질의응답 점수에서 2점|2분을 30초|30초 이상 초과|5분을 30초|30초 이상 넘기면|시간을 크게 넘김/;
  for(const name of fs.readdirSync(path.join(root,'egis-student-guide')).filter(n=>n.endsWith('.html'))){const html=fs.readFileSync(path.join(root,'egis-student-guide',name),'utf8');assert.doesNotMatch(html,penalty,name);assert.doesNotMatch(html,/모둠|○학년 ○반/,name);assert.match(html,/별도 시간 초과 감점은 없습니다/,name);}
  const url=origin+'/egis-student-guide/assessment-2027.html';
  for(const [course,terms,absent] of [['urban',[/공간 분석 및 대안/,/소요 예산·기대 효과/,/도시의 변화·공간 정의·지속가능성/,/대안의 예산은 어떻게 확보/],/재원/],['korea',[/지역 분석 및 대안/,/재원·파급 효과/,/지역 구조·균형 발전·지속가능성/,/대안의 재원은 어떻게 마련/],/예산/]]){
   await page.goto(url+'?course='+course);await page.locator('#check1').waitFor({state:'attached'});
   const text=await page.locator('#main').evaluate(el=>el.innerText);
   for(const term of terms)assert.match(text,term);assert.doesNotMatch(text,absent);
   for(const [tag,count] of [['[모두 충족]',9],['[일부 미흡]',9],['[핵심 누락]',9],['[무응답]',2]])assert.equal(text.split(tag).length-1,count,course+tag);
   const tables=page.locator('.v5-course[data-course="'+course+'"] .v5-rubric');assert.equal(await tables.count(),2);
   for(let i=0;i<2;i++){assert(await tables.nth(i).isVisible());assert.equal(await tables.nth(i).evaluate(t=>[...t.querySelectorAll('td[rowspan]')].reduce((s,td)=>s+Number(td.parentElement.lastElementChild.textContent),0)),100);}
   assert.match(text,/표절률 40% 이상, 카피킬러 기준/);assert.match(text,/순서는 미리 추첨으로 정합니다/);assert.match(text,/글머리표 문장은 15자 이내/);
  }
  await page.goto(url+'?course=all');await page.locator('#check1').waitFor({state:'attached'});
  for(const course of ['urban','korea'])assert.equal(await page.locator('.v5-course[data-course="'+course+'"] .v5-rubric:visible').count(),2);
 });
 await test('Guide Notion links open public pages directly (no app.notion.com interstitial)',async()=>{
  const guideDir=path.join(root,'egis-student-guide');
  for(const name of fs.readdirSync(guideDir).filter(n=>n.endsWith('.html'))){const html=fs.readFileSync(path.join(guideDir,name),'utf8');assert.doesNotMatch(html,/https:\/\/app\.notion\.com\/p\//,name);}
  const lessons=fs.readFileSync(path.join(guideDir,'10-lessons.html'),'utf8');
  assert.equal((lessons.match(/https:\/\/happygeo\.notion\.site\/78af2e679fa24dd6a5c2b7afb22a9537/g)||[]).length,3);
  assert.equal((lessons.match(/https:\/\/happygeo\.notion\.site\/0001d81e676549878d680cdfeb703e9b/g)||[]).length,1);
  const index=fs.readFileSync(path.join(guideDir,'index.html'),'utf8');
  assert.match(index,/href="https:\/\/happygeo\.notion\.site\/78af2e679fa24dd6a5c2b7afb22a9537"/);
  await page.goto(origin+'/egis-student-guide/10-lessons.html');
  assert.doesNotMatch(await page.locator('body').innerText(),/2028년 개설/);
  const hrefs=await page.locator('a[href*="notion"]').evaluateAll(list=>list.map(a=>a.href));
  assert.equal(hrefs.length,8);
  for(const href of hrefs)assert.match(href,/^https:\/\/(happygeo|ksoundmin)\.notion\.site\//,href);
 });
 await test('Presentation practice: five steps add up to 5 minutes, clock runs, questions get 2 minutes, wording matches v5',async()=>{
  for(const [course,name] of [['korea','한국지리 탐구'],['urban','도시의 미래 탐구']]){
   await page.setViewportSize({width:1280,height:720});await page.goto(origin+'/egis-student-guide/'+course+'-v5.html');
   assert.match(await page.title(),new RegExp(name+' · 발표 연습'));assert.equal(await page.locator('#time').textContent(),'05:00');
   const steps=await page.locator('.pr-page[data-s] .pr-step').allTextContents();assert.equal(steps.length,5);
   assert.equal(steps.reduce((sum,t)=>sum+Number((t.match(/(\d+)분/)||[0,0])[1])*60+Number((t.match(/(\d+)초/)||[0,0])[1]),0),300);
   assert.equal(await page.locator('.pr-page:visible').count(),1);
   await page.locator('#toggle').click();await page.waitForFunction(()=>document.getElementById('time').textContent==='04:58');assert.match(await page.locator('#cue').textContent(),/질문/);
   await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#pos').textContent(),'2 / 5단계');assert.match(await page.locator('#time').textContent(),/^04:5/);
   await page.locator('[data-go="5"]').click();assert.equal(await page.locator('#time').textContent(),'02:00');assert.equal(await page.locator('#toggle').textContent(),'시작');
   const text=await page.locator('.pr').evaluate(el=>el.textContent);
   for(const need of [/2차시가 기본/,/최대 6차시/,/학번_이름_E-GIS\.pdf/,/번호만/,/발표 3분 전까지/,/15자 이내/])assert.match(text,need,course);
   assert.equal(/2027년 개설을 준비하며 만든 자료/.test(text),course==='urban');
   assert.doesNotMatch(text,/2028년 개설/);
   assert.match(text,course==='urban'?/제출할 통합 PDF는 4쪽 안팎입니다/:/제출할 통합 PDF는 4쪽입니다/);
   for(const [width,height] of [[1280,720],[390,844],[320,640]]){await page.setViewportSize({width,height});await page.locator('[data-go="0"]').click();
    for(let i=0;i<12;i++){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),course+' '+width+' '+i);if(i<11)await page.locator('#next').click();}
    assert(await page.locator('#next').isDisabled());}
   assert.equal(await page.locator('.pr img').evaluateAll(list=>list.filter(i=>i.getAttribute('src')&&i.complete&&!i.naturalWidth).length),0);
  }
  await page.setViewportSize({width:1365,height:900});
  await page.goto(origin+'/egis-student-guide/assessment-2027.html?course=korea');await page.locator('#check1').waitFor({state:'attached'});
  assert(await page.locator('#qa a[href="korea-v5.html"]').isVisible());assert(!(await page.locator('#qa a[href="urban-v5.html"]').isVisible()));
 });
 await test('Assessment JSON rejects malformed states atomically and preserves legacy files',async()=>{
  await page.goto(origin+'/egis-student-guide/assessment-2027.html?course=urban');await page.locator('#check1').waitFor({state:'attached'});
  await page.locator('#check1').check();await page.locator('#check2').check();
  const [d]=await Promise.all([page.waitForEvent('download'),page.locator('button[onclick="backup()"]') .click()]);const bytes=fs.readFileSync(await d.path());const saved=JSON.parse(bytes.toString('utf8'));assert.equal(saved.course,'urban');assert.equal(saved.fields.check2,true);
  await page.locator('[data-course-button="korea"]').click();await page.locator('#check1').uncheck();await page.locator('#restoreFile').setInputFiles({name:'v3.json',mimeType:'application/json',buffer:bytes});await page.waitForFunction(()=>document.getElementById('status').textContent==='복원 완료');assert.equal(await page.locator('#check1').isChecked(),true);assert.equal(await page.locator('[data-course-button="urban"]').getAttribute('aria-pressed'),'true');assert.match(page.url(),/course=urban/);
  const snapshotState=()=>page.evaluate(()=>({check1:document.querySelector('#check1').checked,check2:document.querySelector('#check2').checked,course:document.querySelector('[data-course-button="urban"]').getAttribute('aria-pressed'),url:location.search,storage:localStorage.getItem('happygeo-egis-subject-v1')}));const before=await snapshotState();
  const invalid=[{version:'2027-v3',fields:[]},{version:'2027-v3',fields:{check1:'문자열',check2:true},course:'korea'},{version:'2027-v3',fields:{check1:true},course:'wrong'}];
  for(let i=0;i<invalid.length;i++){await page.evaluate(()=>document.getElementById('status').textContent='검사 중');await page.locator('#restoreFile').setInputFiles({name:'invalid-'+i+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid[i]))});await page.waitForFunction(()=>document.getElementById('status').textContent.includes('올바른'));assert.deepEqual(await snapshotState(),before)}
  await page.locator('[data-course-button="korea"]').click();await page.locator('#restoreFile').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:'2027-v2',fields:{check1:true}}))});await page.waitForFunction(()=>document.getElementById('status').textContent==='복원 완료');assert.equal(await page.locator('#check1').isChecked(),true);assert.equal(await page.locator('[data-course-button="korea"]').getAttribute('aria-pressed'),'true');
 });
 await test('Assessment report download and Chromium PDF generation',async()=>{
  const [d]=await Promise.all([page.waitForEvent('download'),page.locator('button[onclick="downloadExample(\'report\')"]').click()]);
  const content=fs.readFileSync(await d.path(),'utf8');assert.match(content,/<!doctype html>/i);assert.match(content,/data:image\//);
  const pdf=await page.pdf({path:path.join(out,'assessment-check-print.pdf'),format:'A4',printBackground:true});
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');assert(pdf.length>1000);
 });
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:results.length,results,artifacts:out}));
}finally{fs.writeFileSync(path.join(out,'ui-results.json'),JSON.stringify({results,errors,scope:'local UI; synthetic workbook values; no official KOSIS or e-GIS map verification'},null,2));await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
