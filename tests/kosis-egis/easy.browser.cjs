// 간편 변환기 브라우저 점검: 390·820·1365px에서 실제 KOSIS 원본 넣기 → 결과 → CSV 받기, 콘솔 오류·가로 넘침 없음
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),C=require('../../kosis-egis-tool/core.js');
const root=path.resolve(__dirname,'../..');
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){res.writeHead(404).end();return;}res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.json')?'application/json':'text/html');res.end(fs.readFileSync(f));});
const real=path.join(__dirname,'fixtures/real-2024'),pick=p=>path.join(real,fs.readdirSync(real).find(n=>n.startsWith(p)&&n.endsWith('.xlsx')));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true});let passed=0;
try{for(const width of [390,820,1365]){const page=await browser.newPage({acceptDownloads:true,viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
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
 assert.deepEqual(errors,[],'콘솔 오류 at '+width);await page.close();passed++;}
console.log(JSON.stringify({passed,scope:'Chromium viewport simulation; not a real phone'}));}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
