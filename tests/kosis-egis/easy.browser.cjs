// 간편 변환기 브라우저 점검: 390·820·1365px에서 실제 KOSIS 원본 넣기 → 결과 → CSV 받기, 콘솔 오류·가로 넘침 없음
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),C=require('../../kosis-egis-tool/core.js');
const root=path.resolve(__dirname,'../..');
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){res.writeHead(404).end();return;}res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.json')?'application/json':'text/html');res.end(fs.readFileSync(f));});
const real=path.join(__dirname,'fixtures/real-2024'),pick=p=>path.join(real,fs.readdirSync(real).find(n=>n.startsWith(p)&&n.endsWith('.xlsx')));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true});let passed=0;
try{for(const width of [390,820,1365]){const page=await browser.newPage({acceptDownloads:true,viewport:{width,height:900},permissions:['clipboard-read','clipboard-write']});const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/kosis-egis/easy.html');
 for(const [p,count,boundary] of [['A',22,'시군구'],['B',17,'시도']]){
  await page.locator('#file').setInputFiles(pick(p));await page.waitForFunction(()=>!document.getElementById('s3').hidden&&!document.getElementById('dl').disabled);
  assert.match(await page.locator('#status').innerText(),/바로 쓸 수 있어요/);assert.match(await page.locator('#facts').innerText(),new RegExp(`${count} / ${count}곳`));assert.match(await page.locator('#bName').innerText(),new RegExp(boundary));
  const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#dl').click()]);const rows=C.parseDelimited(C.decode(fs.readFileSync(await d.path())));
  assert.deepEqual(rows[0],['code','name','sido_name','value','item']);assert.equal(rows.length,count+1);
  assert.equal(await page.locator('#levelBox').isHidden(),true,'지도 단위는 한 단위 자료에서 숨김');assert.equal(await page.locator('#sigunBox').isHidden(),true,'시군 229 안내는 필요할 때만');
  if(p==='A'){assert.deepEqual(rows.find(r=>r[1]==='화순군').slice(0,4),['46790','화순군','전라남도','30.9']);assert.match(await page.locator('#bSource').innerText(),/행정안전부/);assert.match(await page.locator('#bTitle').innerText(),/2024년 .*고령인구비율/);assert.match(d.suggestedFilename(),/고령인구비율.*시군구252\.csv$/);}
  const over=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);assert.ok(over<=1,`가로 넘침 ${over}px at ${width}`);passed++;}
 const op=fs.readFileSync(path.join(__dirname,'fixtures/real-kosis-screen/oneperson_2025_rows.txt'),'utf8').trim().split('\n').map(l=>l.split(' ').map(x=>x.replace('경남_진해시','경남 진해시')).join('\t'));
 await page.locator('#paste').fill(['행정구역별(1)\t행정구역별(2)\t행정구역별(3)\t2025\t2025\t2025','\t\t\t1인가구비율 (A÷B×100) (%)\t1인가구 (A) (가구)\t일반가구 (B) (가구)',...op].join('\n'));await page.locator('#readPaste').click();
 await page.waitForFunction(()=>/229 \/ 229곳/.test(document.getElementById('facts').innerText));assert.equal(await page.locator('#level').inputValue(),'sigun','시 값만 있으면 시군 229로 자동');assert.equal(await page.locator('#sigunBox').isVisible(),true);assert.match(await page.locator('#facts').innerText(),/1인가구비율/);
 {const [g]=await Promise.all([page.waitForEvent('download'),page.locator('#bFile').click()]);const gj=JSON.parse(fs.readFileSync(await g.path(),'utf8'));assert.equal(gj.features.length,229);assert.match(g.suggestedFilename(),/시군229/);}
 {const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#dl').click()]);const rows=C.parseDelimited(C.decode(fs.readFileSync(await d.path())));assert.equal(rows.length,230);assert.deepEqual(rows.find(r=>r[1]==='수원시').slice(0,4),['41110','수원시','경기도','36.5']);}
 await page.locator('#paste').fill('이름\t나이\n가\t17');await page.locator('#readPaste').click();
 assert.match(await page.locator('#msg').innerText(),/찾지 못했어요/);assert.equal(await page.locator('#s3').isHidden(),true);
 // 숫자가 아닌 값 때문에 막히면 화면에 지역·행·값을 보여 줌(HTML은 글자로만)
 await page.locator('#paste').fill('시도명\t지역명\t2024\n전라남도\t목포시\t21.2\n전라남도\t화순군\t약 30<b>\n전라남도\t나주시\t25');await page.locator('#readPaste').click();
 await page.waitForFunction(()=>/아직 받을 수 없어요/.test(document.getElementById('status').innerText));assert.equal(await page.locator('#dl').isDisabled(),true);assert.equal(await page.locator('#copyTsv').isDisabled(),true,'막히면 표 복사도 막음');assert.equal(await page.locator('#wayNote').isHidden(),true);
 assert.match(await page.locator('#issueBox').innerText(),/화순군 \(원본 3행\).*‘약 30<b>’/);
 // 다중 통계 열(소비실적 6열) 실제 원본: 모든 열 변환·원클릭 표 복사·새 구글 시트 링크
 await page.locator('#file').setInputFiles(path.join(__dirname,'fixtures/real-kosis-screen/consumption-2024-sido17-multicol.xlsx'));
 await page.waitForFunction(()=>!document.getElementById('s3').hidden&&!document.getElementById('dl').disabled);
 assert.match(await page.locator('#status').innerText(),/확인하세요/);assert.match(await page.locator('#facts').innerText(),/통계 열\s*6개/);
 assert.equal(await page.locator('#openSheets').getAttribute('href'),'https://sheets.new');
 const mh=await page.locator('#previewHead th').allTextContents();assert.equal(mh.length,9);assert.deepEqual(mh.slice(3),['2024 · 총계','2024 · 산업','2024 · 건물','2024 · 수송','2024 · 발전','2024 · 계(발전제외)']);
 const sc=await page.locator('#preview tr').first().locator('td').allTextContents();assert.deepEqual(sc.slice(0,3),['11','서울특별시','서울특별시']);assert.equal(sc[3],'X');assert.equal(sc[4],'370535');assert.equal(sc[8],'2467143');
 assert.equal(await page.locator('#copyTsv').isVisible(),true,'구글 시트 방법이 펼치지 않아도 보임');assert.ok((await page.locator('#sheetBox').boundingBox()).y<(await page.locator('#csvBox').boundingBox()).y,'구글 시트가 첫 방법');assert.equal(await page.locator('#joinSheet').isVisible(),true);await page.locator('#copyTsv').click();
 await page.waitForFunction(()=>/복사했어요/.test(document.getElementById('copyStatus').textContent));
 const clip=(await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n?/g,'\n');const cl=clip.trim().split('\n');assert.equal(cl.length,18);
 assert.equal(cl[0],'code\tname\tsido_name\t2024 · 총계\t2024 · 산업\t2024 · 건물\t2024 · 수송\t2024 · 발전\t2024 · 계(발전제외)');
 assert.deepEqual(cl.find(l=>l.startsWith('11\t')).split('\t'),['11','서울특별시','서울특별시','','370535','1171587','925021','','2467143']);
 {const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#dl').click()]);const rows=C.parseDelimited(C.decode(fs.readFileSync(await d.path())));assert.equal(rows.length,18);assert.equal(rows[0].length,9);assert.equal(rows.find(r=>r[1]==='서울특별시')[3],'');assert.equal(rows.find(r=>r[1]==='서울특별시')[4],'370535');}
 await page.locator('#more').evaluate(e=>e.open=true);await page.locator('#col').selectOption({label:'2024 · 산업'});
 await page.waitForFunction(()=>/바로 쓸 수 있어요/.test(document.getElementById('status').innerText));assert.match(await page.locator('#bTitle').innerText(),/— 산업/);
 // 연령이 행으로 내려간 표(지역 칸은 첫 줄만): 분류를 모두 열로 펼치고 화면에 알림
 await page.locator('#paste').fill('행정구역별\t연령별\t2022\n경상남도\t합계\t3280829\n\t0~4세\t88868\n김해시\t합계\t547313\n\t0~4세\t17000\n산청군\t합계\t32811\n\t0~4세\t500');await page.locator('#readPaste').click();
 await page.waitForFunction(()=>document.querySelectorAll('#previewHead th').length===5);
 assert.deepEqual((await page.locator('#previewHead th').allTextContents()).slice(3),['합계 · 2022','0~4세 · 2022']);assert.match(await page.locator('#issueBox').innerText(),/연령별 2가지가 아래로 길게 적힌 표예요/);
 {const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#dl').click()]);const rows=C.parseDelimited(C.decode(fs.readFileSync(await d.path())));assert.deepEqual(rows.find(r=>r[1]==='산청군'),['48860','산청군','경상남도','32811','500']);}
 const overMulti=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);assert.ok(overMulti<=1,`multi 가로 넘침 ${overMulti}px at ${width}`);
 assert.deepEqual(errors,[],'콘솔 오류 at '+width);await page.close();passed++;}
console.log(JSON.stringify({passed,scope:'Chromium viewport simulation; not a real phone'}));}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
