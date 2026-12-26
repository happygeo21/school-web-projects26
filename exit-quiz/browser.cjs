// 화면 검증: node exit-quiz/browser.cjs (Playwright와 Chromium 필요, CHROMIUM_PATH로 경로 지정 가능)
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const URL_=pathToFileURL(path.join(__dirname,'index.html')).href,own=pathToFileURL(__dirname).href;
const sizes=[['1440',1440,900],['390',390,844]];
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const sum={screens:0,overflow:0,errors:0,external:0,leaks:0,smallTargets:0,lowContrast:0,covered:0,scroll:{}};
  const bad=[];
  const runs=sizes.flatMap(z=>['light','dark'].map(c=>[...z,c]));
  await Promise.all(runs.map(async([name,width,height,colorScheme])=>{
    const ctx=await browser.newContext({viewport:{width,height},colorScheme,reducedMotion:'reduce'}),page=await ctx.newPage(),key=name+'-'+colorScheme;
    sum.scroll[key]=0;
    page.on('console',m=>{if(['error','warning'].includes(m.type())){sum.errors++;bad.push(key+' '+m.text())}});
    page.on('pageerror',e=>{sum.errors++;bad.push(key+' '+e)});
    page.on('request',r=>{if(!r.url().startsWith(own)&&!r.url().startsWith('data:')){sum.external++;bad.push(r.url())}});
    const check=async(label)=>{
      sum.screens++;
      const r=await page.evaluate(()=>{
        const lum=c=>{const v=c.map(x=>(x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
        const rgb=s=>s.match(/[\d.]+/g).map(Number);
        const bg=e=>{for(;e;e=e.parentElement){const c=rgb(getComputedStyle(e).backgroundColor);if(c.length<4||c[3]>0)return c.slice(0,3)}return[255,255,255]};
        const low=[...document.querySelectorAll('#app *')].filter(e=>!e.closest('svg,.sr,:disabled')&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())).filter(e=>{
          const a=lum(rgb(getComputedStyle(e).color).slice(0,3)),b=lum(bg(e));return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5}).map(e=>e.className+':'+e.textContent.slice(0,20));
        const small=[...document.querySelectorAll('button')].map(b=>b.getBoundingClientRect()).filter(b=>b.width<44||b.height<44).length;
        const d=document.documentElement;
        const over=d.scrollWidth>d.clientWidth||[...document.querySelectorAll('#app *')].some(e=>!e.closest('.sr')&&e.getBoundingClientRect().right>innerWidth+1);
        const nav=document.querySelector('.nav'),j=document.querySelector('.judge');
        return{low,small,over,tall:d.scrollHeight>innerHeight+1,covered:!!(nav&&j&&j.classList.contains('open')&&j.getBoundingClientRect().bottom>nav.getBoundingClientRect().top+1)};
      });
      if(r.over){sum.overflow++;bad.push(key+' overflow '+label)}
      if(r.small){sum.smallTargets+=r.small;bad.push(key+' target '+label)}
      if(r.low.length){sum.lowContrast+=r.low.length;bad.push(key+' contrast '+label+' '+r.low[0])}
      if(r.covered){sum.covered++;bad.push(key+' covered '+label)}
      return r;
    };
    await page.goto(URL_);
    const lessons=await page.evaluate(()=>window.EXIT_QUIZ.lessons);
    assert.equal(await page.getAttribute('html','data-theme'),colorScheme);
    for(const tab of ['wc','hj']){
      await page.click('#tab-'+tab);await check('home '+tab);
      assert.equal(await page.locator('.cell').count(),tab==='wc'?36:18);
      assert.equal(await page.locator('.cell .dot.check').count(),lessons.filter(l=>l.id.startsWith(tab)&&l.status!=='완료').length);
    }
    const open=async id=>{await page.evaluate(h=>{location.hash=''},0);await page.waitForSelector('.home');await page.evaluate(h=>{location.hash=h},id);await page.waitForSelector('.card')};
    for(const l of lessons){
      await open(l.id);
      assert.equal(await page.locator('.flag').count(),l.status==='완료'?0:1,l.id);
      for(let i=0;i<3;i++){
        const at=`${l.id} ${i+1}`;
        assert.equal(await page.textContent('.q'),l.items[i].q);
        const r=await check(at);let tall=r.tall;
        // 정답 노출 검사: 해설 글이 없고, 정답을 O↔X로 바꿔 다시 그려도 문서 전체가 한 글자도 다르지 않아야 한다
        const leak=await page.evaluate(({id,i,why})=>{
          const it=window.EXIT_QUIZ.lessons.find(l=>l.id===id).items[i],html=()=>document.documentElement.cloneNode(true),strip=d=>{d.querySelectorAll('script').forEach(s=>s.remove());return d.outerHTML};
          const press=k=>document.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
          const redraw=()=>{press('ArrowRight');press('ArrowLeft')};
          redraw();const before=strip(html()),a=it.answer,w=it.why;
          it.answer=a==='O'?'X':'O';it.why='바뀐 해설';redraw();const after=strip(html());
          it.answer=a;it.why=w;redraw();
          return before!==after||before.includes(why)||before.includes('정답은')||before.includes('출처:');
        },{id:l.id,i,why:l.items[i].why});
        if(leak){sum.leaks++;bad.push(key+' leak '+at)}
        await page.click('[data-do=toggle]');
        assert.equal(await page.textContent('.verdict'),'정답은 '+l.items[i].answer,at);
        assert.equal(await page.textContent('.why'),l.items[i].why,at);
        assert.equal(await page.locator('.mark.is-'+l.items[i].answer.toLowerCase()).count(),1,at);
        if((await check(at+' 정답')).tall||tall)sum.scroll[key]++;
        await page.click('[data-do=next]');
      }
      assert.equal(await page.textContent('.q'),l.exit.q,l.id);
      await check(l.id+' 출구');
    }
    // 키보드와 이동
    await open('wc-05');
    const step=()=>page.textContent('.step'),opened=()=>page.locator('.verdict').count();
    await page.keyboard.press('Enter');assert.equal(await opened(),1);
    await page.keyboard.press('Space');assert.equal(await opened(),0);
    await page.keyboard.press('Space');await page.keyboard.press('ArrowRight');assert.equal(await step(),'OX 문제 2/3');assert.equal(await opened(),0);
    await page.keyboard.press('ArrowLeft');assert.equal(await step(),'OX 문제 1/3');assert.equal(await opened(),0,'돌아오면 다시 가려진다');
    await page.keyboard.press('ArrowLeft');assert.equal(await step(),'OX 문제 1/3');
    await page.click('[data-do=toggle]');await page.keyboard.press('Space');assert.equal(await opened(),0,'단추에 초점이 있어도 한 번만 바뀐다');
    for(let i=0;i<5;i++)await page.keyboard.press('ArrowRight');assert.equal(await step(),'나가기 전 한 줄');
    await page.click('[data-do=prev]');assert.equal(await step(),'OX 문제 3/3');
    await page.keyboard.press('Escape');await page.waitForSelector('.home');
    await page.reload();assert.match(await page.textContent('.home-top'),/지난번 차시 열기: 세계시민과 지리 05/);
    await page.click('.cell.last');await page.waitForSelector('.card');await page.click('.card-top [data-do=home]');await page.waitForSelector('.home');
    await page.click('[data-do=theme]');assert.notEqual(await page.getAttribute('html','data-theme'),colorScheme);
    await page.reload();assert.notEqual(await page.getAttribute('html','data-theme'),colorScheme,'고른 밝기가 남는다');
    await ctx.close();
  }));
  await browser.close();
  console.log(JSON.stringify(sum,null,1));if(bad.length)console.log(bad.slice(0,20).join('\n'));
  for(const k of ['overflow','errors','external','leaks','smallTargets','lowContrast','covered'])assert.equal(sum[k],0,k);
  console.log('통과');
})().catch(e=>{console.error(e);process.exit(1)});
