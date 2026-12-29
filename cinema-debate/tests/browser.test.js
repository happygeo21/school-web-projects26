/* 실행: node --test cinema-debate/tests/browser.test.js   (Playwright와 Chromium이 있어야 한다)
   SHOTS=폴더 를 주면 그 폴더에 화면 사진을 남긴다. */
const {test,describe,before,after}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2'};
const SIZES={'390x844':[390,844],'1280x800':[1280,800],'1920x1080':[1920,1080]};
let browser,server,base;
/* 검사에서는 유튜브에 접속하지 않는다. 썸네일 요청에는 가장 불리한 조건인 새하얀 그림을 돌려준다. */
const OFFICIAL=new Set(JSON.parse(fs.readFileSync(path.join(root,'docs/youtube-check.json'),'utf8')).videos.map(v=>'https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg'));
const white=(w,h)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/></svg>`;
const THUMB={ok:r=>r.fulfill({contentType:'image/svg+xml',body:white(480,360)}),gone:r=>r.fulfill({status:404,contentType:'image/svg+xml',body:white(120,90)}),block:r=>r.abort()};
before(async()=>{
 server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);
  if(p==='/favicon.ico'){r.writeHead(204).end();return;}
  if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404).end();return;}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));base='http://127.0.0.1:'+server.address().port+'/';browser=await chromium.launch();});
after(async()=>{await browser.close();server.close();});

async function open(size,{dark=false,init,url,thumb='ok',...opt}={}){
 const [width,height]=SIZES[size],ctx=await browser.newContext({viewport:{width,height},colorScheme:dark?'dark':'light',reducedMotion:'reduce',...opt}),page=await ctx.newPage(),bad=[];page.ext=[];await ctx.route('https://i.ytimg.com/**',THUMB[thumb]);
 page.on('pageerror',e=>bad.push('page: '+e.message));page.on('console',m=>{if(thumb!=='ok'&&/^Failed to load resource/.test(m.text())&&OFFICIAL.has(m.location().url))return;if(['error','warning'].includes(m.type()))bad.push('console: '+m.text());});
 page.on('request',r=>{if(OFFICIAL.has(r.url())&&r.resourceType()==='image'&&r.method()==='GET'&&!r.headers().referer){page.ext.push(r.url());return;}if(!/^(data|file):/.test(r.url())&&!r.url().startsWith(base))bad.push('external: '+r.url());});
 page.on('response',r=>{if(r.status()>=400&&!(thumb!=='ok'&&OFFICIAL.has(r.url())))bad.push(r.status()+' '+r.url());});
 await page.addInitScript(()=>{window.printed=0;window.print=()=>{window.printed++;};});if(init)await page.addInitScript(init);
 await page.goto(url||base);await page.evaluate(()=>document.fonts.ready);
 page.done=async()=>{assert.equal(await over(page),0);assert.deepEqual(bad,[]);await ctx.close();};return page;}
const over=p=>p.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth).then(n=>Math.max(0,n));
const cards=p=>p.locator('#grid .card').evaluateAll(a=>a.map(e=>e.dataset.id));
const curTitle=p=>p.locator('#h-title').textContent();
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('cinema-debate:v1')));

describe('오늘의 한 장면 토론 노트',{concurrency:4},()=>{
for(const size of Object.keys(SIZES)){
 test(size+' 탭·필터·뽑기·논거 펼침',async()=>{
  const p=await open(size);
  const want=(tab,cat,time)=>p.evaluate(([tab,cat,time])=>(tab==='film'?CD_FILMS:CD_ISSUES).filter(t=>(!cat||t.cats.includes(cat))&&(!time||t.time.includes(time))).map(t=>t.id),[tab,cat,time]);
  for(const tab of ['film','issue']){
   await p.click('#tab-'+tab);assert.equal(await p.getAttribute('#tab-'+tab,'aria-selected'),'true');assert.deepEqual(await cards(p),await want(tab));assert.equal(await over(p),0);
   for(const cat of ['geo','ai','school','econ','life','rights','']){await p.check(`#f-cat input[value="${cat}"]`);assert.deepEqual(await cards(p),await want(tab,cat));assert.equal(await over(p),0);}
   for(const time of ['hr','cls','club']){await p.check(`#f-time input[value="${time}"]`);assert.deepEqual(await cards(p),await want(tab,'',time));}
   await p.check('#f-cat input[value="ai"]');await p.check('#f-time input[value="hr"]');
   const pool=await p.evaluate(tab=>(tab==='film'?CD_FILMS:CD_ISSUES).filter(t=>t.cats.includes('ai')&&t.time.includes('hr')).map(t=>t.motion),tab);
   let prev='',seen=new Set();for(let i=0;i<25;i++){await p.click(i%2?'#draw':'#draw2');const m=await p.locator('#h-motion').textContent();assert.ok(pool.includes(m),m);assert.notEqual(m,prev);prev=m;seen.add(m);}
   assert.ok(seen.size>1);assert.match(await p.locator('#live').textContent(),/^뽑은 토론: /);
   await p.check('#f-cat input[value=""]');await p.check('#f-time input[value=""]');}
  await p.focus('#tab-issue');await p.keyboard.press('ArrowLeft');assert.equal(await p.getAttribute('#tab-film','aria-selected'),'true');assert.equal(await p.evaluate(()=>document.activeElement.id),'tab-film');
  assert.equal(await p.locator('#grid details[open]').count(),0);
  const c=p.locator('.card[data-id="wall-e"]');assert.equal(await c.locator('.side').first().isVisible(),false);await c.locator('.args summary').click();
  assert.equal(await c.locator('.side.pro li').count(),2);assert.equal(await c.locator('.side.con li').count(),2);assert.ok(await c.locator('.side.con').isVisible());
  await c.locator('.more summary').click();assert.match(await c.locator('.more .fold-in').textContent(),/너라면\?.*교사용 마무리/);
  await p.done();});

 test(size+' 타이머 시작·정지·단계·초기화',async()=>{
  const p=await open(size,{init:undefined});await p.clock.install();await p.reload();
  await p.locator('.card[data-id="wall-e"] .card-act .btn').first().click();
  const clk=()=>p.locator('#t-clock').textContent(),now=()=>p.locator('#t-now').textContent();
  assert.equal(await clk(),'03:00');await p.click('#t-run');await p.clock.runFor(5000);assert.equal(await clk(),'02:55');
  await p.click('#t-run');await p.clock.runFor(9000);assert.equal(await clk(),'02:55');assert.match(await p.locator('#t-run').textContent(),/이어서 시작/);
  await p.click('#t-run');assert.ok(await p.locator('input[name=tmode]').first().isDisabled());
  await p.clock.runFor(175000);assert.equal(await now(),'혼자 생각 2분');assert.equal(await clk(),'02:00');await p.click('#t-next');assert.equal(await now(),'짝 토의 6분');
  await p.clock.fastForward(6*60000);await p.clock.runFor(400);assert.equal(await now(),'함께 나누기 4분');
  await p.clock.fastForward(20*60000);await p.clock.runFor(400);assert.equal(await clk(),'00:00');assert.equal(await now(),'수업 시간이 끝났습니다');assert.ok(await p.locator('#t-run').isDisabled());
  await p.click('#t-reset');assert.equal(await clk(),'03:00');await p.check('input[name=tmode][value="45"]');assert.equal(await clk(),'05:00');
  const names=[];for(let i=0;i<5;i++){names.push(await now());await p.click('#t-next');}assert.deepEqual(names,['도입 5분','영상 보기 5분','모둠 토의 15분','발표·반론 15분','성찰 5분']);
  await p.click('#t-reset');await p.click('#t-run');await p.clock.runFor(3000);await p.click('#r-close');await p.clock.runFor(60000);await p.click('#h-open');assert.equal(await clk(),'04:57');
  assert.equal(await p.evaluate(()=>document.getElementById('room').scrollWidth-document.getElementById('room').clientWidth),0);await p.keyboard.press('Escape');assert.equal(await p.locator('#room').getAttribute('open'),null);
  await p.done();});

 test(size+' 직접 주제 추가·삭제·되돌리기, 즐겨찾기·수업 완료 저장',async()=>{
  const p=await open(size);const evil='<img src=x onerror=alert(1)>';
  await p.click('#add');await p.click('#aform button[type=submit]');assert.equal(await p.locator('#e-title').textContent(),'제목을 적어 주세요.');assert.equal(await p.evaluate(()=>document.activeElement.name),'title');
  await p.fill('#aform [name=title]','우리 반 영화 '+evil);assert.equal(await p.locator('#e-title').textContent(),'');await p.fill('#aform [name=motion]','청소 순서는 바꾸어야 한다. '+evil);await p.selectOption('#aform [name=cat]','school');await p.selectOption('#aform [name=rating]','15세');
  await p.fill('#aform [name=pro1]','찬성 '+evil);await p.fill('#aform [name=con1]','반대 하나');await p.fill('#aform [name=ask]','나라면?');
  if(process.env.SHOTS&&size==='390x844')await p.screenshot({path:path.join(process.env.SHOTS,'form-390.png')});
  await p.click('#aform button[type=submit]');
  const mine=p.locator('#grid .card').first();assert.match(await mine.locator('h2').textContent(),/^우리 반 영화 <img/);assert.ok((await mine.textContent()).includes('[장면 선별 권장]'));assert.equal(await p.locator('img:not(.thumb)').count(),0);assert.equal(await mine.locator('img').count(),0);assert.equal(await mine.locator('.pic > svg').count(),2);
  assert.match(await mine.locator('.video').getAttribute('href'),/^https:\/\/www\.youtube\.com\/results\?search_query=/);assert.match(await mine.locator('.video').textContent(),/검색 열기/);
  await mine.locator('.fav').click();await p.locator('.card[data-id="wonder"] .fav').click();await p.locator('.card[data-id="wonder"] .done').click();
  await p.reload();assert.equal((await saved(p)).custom.length,1);const n=await p.evaluate(()=>CD_FILMS.length);assert.equal(await p.locator('#n-film').textContent(),String(n+1));
  await p.check('#f-fav',{force:true});assert.equal((await cards(p)).length,2);await p.check('#f-todo',{force:true});assert.equal((await cards(p)).length,1);
  await p.locator('.card .del').click();assert.equal((await saved(p)).custom.length,0);assert.ok(await p.locator('#empty').isVisible());
  await p.locator('#toast button').click();assert.equal((await cards(p)).length,1);assert.equal((await saved(p)).fav.length,2);
  await p.locator('.card .del').click();await p.click('#draw');assert.match(await p.locator('#toast').textContent(),/맞는 토론이 없습니다/);await p.click('#reset');assert.equal((await cards(p)).length,n);
  await p.reload();assert.equal(await p.locator('#n-film').textContent(),String(n));assert.deepEqual((await saved(p)).fav,['wonder']);
  assert.match(await p.locator('.card[data-id="wonder"] .done').textContent(),/^완료 \d+\/\d+$/);await p.done();});

 test(size+' 어두운 화면: 기기 설정을 따르고, 바꾸면 기억한다',async()=>{
  const p=await open(size,{dark:true});const theme=()=>p.evaluate(()=>document.documentElement.dataset.theme);
  assert.equal(await theme(),'dark');await p.click('#theme');assert.equal(await theme(),'light');await p.reload();assert.equal(await theme(),'light');await p.done();});
}

for(const part of [0,1,2,3])test('활동지: 모든 주제와 가장 긴 직접 주제가 A4 1쪽에 들어가고 잘리지 않는다 ('+(part+1)+'/4)',async()=>{
 const p=await open('1280x800');const ids=await p.evaluate(part=>[...CD_FILMS,...CD_ISSUES].map(t=>t.id).filter((x,i)=>i%4===part),part);
 await p.evaluate(()=>{const g=(n)=>'가나다라마바사아자차 '.repeat(20).slice(0,n);const L=CDCore.LIMITS;const t=CDCore.makeCustom({kind:'film',title:g(L.title),motion:g(L.motion),scene:g(L.scene),pro:[g(80),g(80)],con:[g(80),g(80)],ask:g(L.ask),close:g(L.close),cat:'geo',time_:'cls'},'my-long').topic;localStorage.setItem('cinema-debate:v1',JSON.stringify({custom:[t]}));});await p.reload();
 const size={width:Math.round((210-28)*96/25.4),height:1000};let n=0;
 for(const id of ['my-long',...ids]){
  if(!(await p.locator(`.card[data-id="${id}"]`).count()))await p.click('#tab-issue');
  await p.locator(`.card[data-id="${id}"] .card-act .btn`).nth(1).click();
  await p.emulateMedia({media:'print'});await p.setViewportSize(size);
  const r=await p.evaluate(()=>{const s=document.getElementById('sheet'),b=s.getBoundingClientRect(),kids=[...s.querySelectorAll('.ln,h2,p')].map(e=>e.getBoundingClientRect());
   return{over:s.scrollHeight-s.clientHeight,low:Math.max(...kids.map(k=>k.bottom))-b.bottom,wide:Math.max(...kids.map(k=>k.right))-b.right,min:Math.min(...[...s.querySelectorAll('.ln')].map(e=>e.getBoundingClientRect().height)),heads:[...s.querySelectorAll('h3')].map(e=>e.firstChild.textContent),pics:[...document.images].filter(e=>e.offsetParent).length,shown:[...document.body.children].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.id)};});
  assert.deepEqual(r.shown,['sheet'],id);assert.equal(r.pics,0,id);assert.ok(r.over<=0&&r.low<=0.5&&r.wide<=0.5,id+JSON.stringify(r));assert.ok(r.min>=24,id+' 줄 간격 '+r.min);
  assert.deepEqual(r.heads,['① 장면 핵심','② 내 입장','③ 근거 2가지','④ 상대 반론 예상','⑤ 교과 개념 연결','⑥ 한 줄 성찰']);
  const pdf=await p.pdf({preferCSSPageSize:true});assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1,id);n++;
  if(process.env.SHOTS&&id==='wall-e')fs.writeFileSync(path.join(process.env.SHOTS,'sheet.pdf'),pdf);
  await p.emulateMedia({media:'screen'});await p.setViewportSize({width:1280,height:800});}
 assert.equal(n,ids.length+1);assert.equal(await p.evaluate(()=>printed),n);
 await p.click('#h-open');await p.locator('#r-act .btn').first().click();await p.emulateMedia({media:'print'});assert.equal(await p.locator('#room').isVisible(),false);assert.equal(await p.locator('#sheet').isVisible(),true);
 assert.equal(((await p.pdf({preferCSSPageSize:true})).toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1);await p.emulateMedia({media:'screen'});await p.done();});

test('저장이 막힌 브라우저와 파일로 바로 연 화면에서도 열린다',async()=>{
 const p=await open('390x844',{init:()=>{for(const k of ['getItem','setItem'])Storage.prototype[k]=()=>{throw new Error('blocked');};}});
 assert.ok(await p.locator('#nosave').isVisible());await p.locator('.card[data-id="wonder"] .fav').click();await p.check('#f-fav',{force:true});assert.equal((await cards(p)).length,1);await p.done();
 const q=await open('390x844',{url:'file://'+path.join(root,'index.html')});assert.equal((await cards(q)).length,await q.evaluate(()=>CD_FILMS.length));await q.click('#draw');await q.done();});

test('뽑기 화면 전환: 연달아 눌러도 마지막 결과로 끝난다',async()=>{
 const p=await open('390x844',{reducedMotion:'no-preference'});const a=await curTitle(p);for(let i=0;i<4;i++){await p.click('#draw');await p.waitForTimeout(90);}
 await p.waitForFunction(()=>document.getElementById('live').textContent&&!document.getElementById('frame').classList.contains('cut'));
 assert.notEqual(await curTitle(p),a);assert.ok((await p.locator('#live').textContent()).includes(await p.locator('#h-motion').textContent()));await p.done();});

test('화면 요소: 그림은 공식 썸네일뿐, 유튜브 링크는 새 창, 손가락으로 누를 크기 44px',async()=>{
 const p=await open('390x844');for(const tab of ['film','issue']){await p.click('#tab-'+tab);
  const r=await p.evaluate(()=>({other:document.querySelectorAll('picture,video,iframe,canvas,embed,object').length,img:[...document.querySelectorAll('#grid img')].map(e=>[e.getAttribute('src'),e.getAttribute('loading'),e.getAttribute('referrerpolicy'),e.alt].join('|')),bg:[...document.querySelectorAll('*')].filter(e=>getComputedStyle(e).backgroundImage!=='none').length,
   links:[...document.querySelectorAll('.video')].filter(a=>!(a.target==='_blank'&&/noopener/.test(a.rel)&&/^https:\/\/www\.youtube\.com\/(watch\?v=[\w-]{11}|results\?search_query=.+)$/.test(a.href))).length,
   small:[...document.querySelectorAll('button,summary,.chip span,.btn')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.textContent)}));
  assert.deepEqual(r,{other:0,img:tab==='film'?await p.evaluate(()=>CD_FILMS.filter(t=>t.video).map(t=>CDCore.thumbUrl(t)+'|lazy|no-referrer|')):[],bg:0,links:0,small:[]});}
 await p.done();});

const shown=p=>p.evaluate(()=>[...document.querySelectorAll('#grid .card')].filter(c=>c.querySelector('.has-thumb')).map(c=>c.dataset.id));
const loadAll=p=>p.evaluate(()=>document.querySelectorAll('img.thumb').forEach(i=>{i.loading='eager';}));
for(const size of Object.keys(SIZES))test(size+' 그림: 썸네일과 일러스트를 모두 또는 하나씩 바꾸고 기억한다',async()=>{
 const p=await open(size);const with_=await p.evaluate(()=>CD_FILMS.filter(t=>t.video).map(t=>t.id));await loadAll(p);
 await p.waitForFunction(n=>document.querySelectorAll('#grid .has-thumb').length===n,with_.length);assert.deepEqual(await shown(p),with_);
 assert.equal(await p.locator('#grid svg.art').count(),30);const box=await p.locator('.card[data-id="wall-e"] .pic').boundingBox();assert.ok(Math.abs(box.width/box.height-16/9)<.02,JSON.stringify(box));
 assert.equal(await p.locator('.card[data-id="wall-e"] .thumb').evaluate(e=>getComputedStyle(e).objectFit),'cover');assert.equal(await p.locator('.card[data-id="minari"] .pick,.card[data-id="truman"] .pick').count(),0);
 const one=p.locator('.card[data-id="wonder"] .pick');await one.click();assert.equal(await one.getAttribute('aria-checked'),'false');assert.ok(!(await shown(p)).includes('wonder'));assert.equal((await shown(p)).length,with_.length-1);
 await p.reload();assert.equal(await one.getAttribute('aria-checked'),'false');assert.equal(await p.locator('.card[data-id="wonder"] img').count(),0);
 await p.click('#pics');assert.equal(await p.getAttribute('#pics','aria-checked'),'false');assert.equal(await p.locator('img').count(),0);assert.deepEqual((await saved(p)).pic,{all:'art',own:{}});
 p.ext.length=0;await p.reload();for(let i=0;i<5;i++)await p.click('#draw');await p.click('#tab-issue');assert.equal(await p.locator('#pics').isVisible(),false);await p.click('#tab-film');await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));assert.deepEqual(p.ext,[]);assert.equal(await p.locator('img').count(),0);
 await p.click('#pics');assert.equal(await p.locator('#grid img').count(),with_.length);await p.done();});

for(const [thumb,why] of [['block','유튜브가 막힌 망'],['gone','영상이 사라져 작은 회색 그림이 올 때']])test('그림: '+why+'에는 일러스트로 바뀐다',async()=>{
 const p=await open('390x844',{thumb});const c=p.locator('.card[data-id="wall-e"]');await p.waitForFunction(()=>!document.images.length);
 assert.deepEqual(await shown(p),[]);assert.ok(await c.locator('svg.art').isVisible());assert.equal(await c.locator('.credit span').first().textContent(),'썸네일을 불러오지 못했습니다');assert.equal(await c.locator('.pick').getAttribute('aria-checked'),'false');
 const n=p.ext.length;assert.ok(n<=14,'요청 '+n);await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));await p.waitForTimeout(150);assert.equal(p.ext.length,n);
 await c.locator('.pick').click();await p.waitForTimeout(100);/* 회색 그림은 브라우저가 기억해 두므로 다시 요청하지 않을 수 있다 */if(thumb==='block')assert.ok(p.ext.length>n);await p.waitForFunction(()=>!document.images.length);assert.equal((await saved(p)).pic.all,'thumb');await p.done();});

test('글자 대비: 새하얀 썸네일과 30개 일러스트 위에서 제목·논제가 4.5:1 이상',async()=>{
 for(const size of ['390x844','1280x800'])for(const mode of ['thumb','art']){const p=await open(size);if(mode==='art')await p.click('#pics');else{await loadAll(p);await p.waitForFunction(()=>document.querySelectorAll('#grid .has-thumb').length===28);}
  await p.addStyleTag({content:'.card>*:not(.pic),.tabs{display:none!important}.thumb{transition:none!important}.pic h2,.pic .motion{color:transparent!important}'});await p.waitForTimeout(100);
  const spots=await p.evaluate(()=>[...document.querySelectorAll('.pic h2,.pic .motion')].flatMap(e=>{const r=document.createRange();r.selectNodeContents(e);return[...r.getClientRects()].map(b=>({id:e.closest('.card').dataset.id+' '+e.tagName,ink:e.tagName==='H2'?[255,249,234]:[245,215,122],x:b.x+scrollX,y:b.y+scrollY,w:b.width,h:b.height}));}));
  const shot='data:image/png;base64,'+(await p.screenshot({fullPage:true})).toString('base64');
  const low=await p.evaluate(async([shot,spots])=>{const im=new Image();im.src=shot;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
   const f=v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4,lum=(r,g,b)=>.2126*f(r)+.7152*f(g)+.0722*f(b);let min=99,at='';
   for(const s of spots){const L=lum(...s.ink),d=g.getImageData(s.x,s.y,Math.max(1,s.w),Math.max(1,s.h)).data;for(let i=0;i<d.length;i+=4){const k=(L+.05)/(lum(d[i],d[i+1],d[i+2])+.05);if(k<min){min=k;at=s.id;}}}
   return{min:+min.toFixed(2),at};},[shot,spots]);
  if(process.env.SHOTS)console.log(size,mode,JSON.stringify(low));assert.ok(spots.length>=60&&low.min>=4.5,size+mode+JSON.stringify(low));await p.done();}});

test('화면 사진',{skip:!process.env.SHOTS},async()=>{
 for(const size of Object.keys(SIZES)){const p=await open(size,{deviceScaleFactor:2});const s=n=>p.screenshot({path:path.join(process.env.SHOTS,n+'-'+size+'.png')});
  await p.evaluate(()=>{/* 저장소에 올리는 사진이므로 일러스트로 찍는다 */localStorage.setItem('cinema-debate:v1',JSON.stringify({pic:{all:'art'},last:{id:'wall-e',day:CDCore.dayKey(new Date())}}));});await p.reload();await p.evaluate(()=>document.fonts.ready);
  await s('home');await p.locator('.count').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-70));await s('cards');
  await p.click('#h-open');await s('class');await p.click('#r-close');await p.click('#tab-issue');await p.locator('.count').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-70));await p.locator('.args summary').first().click();await s('issue');
  await p.click('#tab-film');await p.evaluate(()=>scrollTo(0,0));await p.click('#theme');await s('dark');await p.done();}});
});
