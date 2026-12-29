(function(){
'use strict';
const C=window.CDCore,I=window.CD_ICONS,ART=window.CD_ART,$=id=>document.getElementById(id);
const BASE=[...window.CD_FILMS.map(t=>({kind:'film',...t})),...window.CD_ISSUES.map(t=>({kind:'issue',...t}))];

/* ---------- 화면 만들기 도구: 글은 모두 textContent로만 넣는다 ---------- */
function h(tag,attrs,...kids){
 const e=document.createElement(tag);
 for(const k in attrs||{}){const v=attrs[k];if(v==null||v===false)continue;if(k==='on')for(const ev in v)e.addEventListener(ev,v[ev]);else if(k==='cls')e.className=v;else e.setAttribute(k,v===true?'':v);}
 for(const k of kids.flat())if(k!=null&&k!==false)e.append(k);
 return e;}
function icon(name){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 256 256');s.setAttribute('fill','currentColor');s.setAttribute('aria-hidden','true');s.innerHTML=I[name];return s;}
function setBtn(b,ic,text){b.replaceChildren(icon('u-'+ic),h('span',null,text));}
function outLink(href,cls,...kids){return h('a',{href,cls,target:'_blank',rel:'noopener noreferrer'},...kids);}

/* ---------- 저장 ---------- */
let canSave=true,st;
function load(){try{st=C.parseState(localStorage.getItem(C.KEY));}catch(e){st=C.emptyState();canSave=false;}}
function save(){try{localStorage.setItem(C.KEY,JSON.stringify(st));}catch(e){canSave=false;$('nosave').hidden=false;}}
load();
const f={tab:'film',cat:'',time:'',fav:false,todo:false};
const topics=()=>[...st.custom,...BASE];
const byId=id=>topics().find(t=>t.id===id);
const today=C.dayKey(new Date());
let cur=(st.last&&st.last.day===today&&byId(st.last.id))||C.pickOfDay(BASE.filter(t=>t.time.includes('hr')),today);

/* ---------- 짧은 알림 ---------- */
let toastT;
function toast(msg,act,fn){const t=$('toast');t.replaceChildren(h('span',null,msg));
 if(act)t.append(h('button',{type:'button',on:{click(){t.hidden=true;fn();}}},act));
 /* 열린 창 위에도 보이도록 알림을 그 창 안으로 옮긴다. */
 (document.querySelector('dialog[open]')||document.body).append(t);t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true;},act?8000:3000);}

/* ---------- 카드 조각 ---------- */
const careful=t=>!!t.care||t.rating==='15세';
function badges(t){
 const b=h('p',{cls:'badges'});
 if(t.mine)b.append(h('span',{cls:'badge mine'},'우리 반 주제'));
 if(t.kind==='film'){b.append(h('span',{cls:'badge'},C.RATINGS[t.rating]));if(careful(t))b.append(h('span',{cls:'badge care'},'[장면 선별 권장]'));}
 else if(!t.mine)b.append(t.src?outLink(t.src.url,'badge src','근거: '+t.src.name):h('span',{cls:'badge'},'학급 생활 주제'));
 return b;}
function videoBtn(t){const v=C.videoLink(t);
 return outLink(v.href,'btn video'+(v.official?' official':''),h('span',null,h('span',{'aria-hidden':'true'},'🎬 '),'유튜브 관련 장면 보기'),h('small',null,v.note));}
function argsBox(t){
 const side=(cls,name,list)=>h('div',{cls:'side '+cls},h('h3',null,name),h('ul',null,list.map(x=>h('li',null,x))));
 return h('details',{cls:'fold args'},h('summary',null,'찬성·반대 논거',icon('u-caret-down')),
  h('div',{cls:'fold-in two'},t.pro.length?side('pro','찬성',t.pro):null,t.con.length?side('con','반대',t.con):null));}
function moreBox(t){return h('details',{cls:'fold more'},h('summary',null,'너라면? · 교사용 마무리',icon('u-caret-down')),
  h('div',{cls:'fold-in'},t.ask?h('p',null,h('b',null,'너라면? '),t.ask):null,t.close?h('p',null,h('b',null,'교사용 마무리 '),t.close):null));}
function favBtn(t){const b=h('button',{type:'button',cls:'icon-btn fav',on:{click(){st.fav=st.fav.includes(t.id)?st.fav.filter(x=>x!==t.id):[...st.fav,t.id];save();paint();counts();}}});
 function paint(){const on=st.fav.includes(t.id);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',t.title+' 즐겨찾기');b.title='즐겨찾기';b.replaceChildren(icon(on?'u-star-fill':'u-star'));}
 paint();return b;}
function doneBtn(t,after){const b=h('button',{type:'button',cls:'btn done',on:{click(){if(st.done[t.id])delete st.done[t.id];else st.done[t.id]=C.dayKey(new Date());save();paint();counts();if(after)after();}}});
 function paint(){const d=st.done[t.id];b.setAttribute('aria-pressed',!!d);setBtn(b,d?'check-circle-fill':'check-circle',d?'완료 '+Number(d.slice(5,7))+'/'+Number(d.slice(8)):'수업 완료');b.setAttribute('aria-label',t.title+' 수업 완료'+(d?', '+d:''));}
 paint();return b;}
function linkLine(t){return t.link?h('p',{cls:'link'},t.tags.map(x=>h('span',{cls:'tag'},C.TAGS[x])),h('span',{cls:'link-t'},t.link)):null;}

/* ---------- 그림: 일러스트를 먼저 깔고, 썸네일은 제대로 받아졌을 때만 그 위에 올린다 ---------- */
const broken=new Set();let pics=[],got=0,lost=0;
/* 하나도 못 받고 두 번 실패하면 유튜브가 막힌 망으로 보고 더 요청하지 않는다. 단추를 누르면 다시 시도한다. */
const blocked=()=>navigator.onLine===false||(!got&&lost>=2);
function drawing(t){
 if(t.kind==='film'&&ART[t.id]){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 320 180');s.setAttribute('preserveAspectRatio','xMidYMid slice');s.setAttribute('class','art');s.setAttribute('aria-hidden','true');s.innerHTML=ART[t.id];return[s];}
 const far=icon('t-'+t.icon);far.classList.add('far');return[far,icon('t-'+t.icon)];}
const wantsThumb=t=>!!C.thumbUrl(t)&&C.picMode(st,t.id)==='thumb'&&!broken.has(t.id)&&!blocked();
function picture(box,t,after){
 const base=drawing(t);box.prepend(...base);let img=null;
 function paint(){
  if(wantsThumb(t)!==!!img){
   if(img){img.remove();img=null;box.classList.remove('has-thumb');}
   else{const im=img=h('img',{cls:'thumb',alt:'',loading:'lazy',decoding:'async',referrerpolicy:'no-referrer',width:480,height:360});
    /* 없는 영상이면 유튜브가 오류 대신 120×90 회색 그림을 준다. 그것도 실패로 본다. */
    const fail=()=>{if(img!==im)return;broken.add(t.id);lost++;paintPics(blocked()?null:t.id);};
    im.addEventListener('error',fail);im.addEventListener('load',()=>{if(im.naturalWidth<=120)fail();else{got++;box.classList.add('has-thumb');}});
    base[base.length-1].after(im);im.src=C.thumbUrl(t);}}
  if(after)after();}
 paint();return{id:t.id,paint};}
function paintPics(id){for(const p of [heroPic,...pics])if(p&&(!id||p.id===id))p.paint();paintAll();}
function setPick(b,on,name,lead){b.replaceChildren(...(lead?[h('span',{cls:'pick-lead'},lead)]:[]),h('span',{cls:'pick-in'},h('span',{cls:on?'on':null},'썸네일'),h('span',{cls:on?null:'on'},'일러스트')));
 b.setAttribute('role','switch');b.setAttribute('aria-checked',on);b.setAttribute('aria-label',name);}
function paintAll(){setPick($('pics'),st.pic.all==='thumb','모든 카드를 썸네일로 보기','모든 그림');}
$('pics').addEventListener('click',()=>{broken.clear();lost=0;C.setPic(st,st.pic.all==='thumb'?'art':'thumb');save();paintPics();});
function credit(t){
 const src=h('span'),row=h('div',{cls:'credit'},src);let b=null;
 if(C.thumbUrl(t)){b=h('button',{type:'button',cls:'pick',on:{click(){const on=wantsThumb(t);broken.delete(t.id);lost=0;C.setPic(st,on?'art':'thumb',t.id);save();paintPics(t.id);}}});row.append(b);}
 return{row,paint(){src.textContent=C.thumbUrl(t)&&C.picMode(st,t.id)==='thumb'&&!wantsThumb(t)?'썸네일을 불러오지 못했습니다':'영상: '+(t.video?t.video.channel:'유튜브 검색');if(b)setPick(b,wantsThumb(t),t.title+' 썸네일로 보기');}};}

function filmHead(t){
 const c=credit(t),box=h('div',{cls:'pic'},h('div',{cls:'pic-top'},h('div',{cls:'card-name'},h('h2',null,t.title,t.year?h('span',{cls:'yr'},(t.drama?' 드라마 ':' ')+t.year):null),badges(t)),favBtn(t)),h('p',{cls:'motion'},t.motion));
 pics.push(picture(box,t,c.paint));return[box,c.row];}
function plainHead(t){return[h('div',{cls:'card-head'},h('div',{cls:'still'},icon('t-'+t.icon)),h('div',{cls:'card-name'},h('h2',null,t.title),badges(t)),favBtn(t)),h('p',{cls:'motion'},t.motion)];}

function card(t){
 const print=h('button',{type:'button',cls:'btn',on:{click(){choose(t);doPrint();}}});setBtn(print,'printer','활동지');print.setAttribute('aria-label',t.title+' 활동지 인쇄');
 const open=h('button',{type:'button',cls:'btn',on:{click(){choose(t);openRoom();}}});setBtn(open,'projector-screen','수업 화면');open.setAttribute('aria-label',t.title+' 수업 화면 열기');
 const el=h('article',{cls:'card','data-id':t.id,'data-cat':t.cats[0]},
  ...(t.kind==='film'?filmHead(t):plainHead(t)),
  t.scene?h('p',{cls:'scene'},t.scene):null,
  t.care?h('p',{cls:'caretext'},t.care):null,
  linkLine(t),
  t.pro.length||t.con.length?argsBox(t):null,t.ask||t.close?moreBox(t):null,
  videoBtn(t),
  h('div',{cls:'card-act'},open,print,doneBtn(t)),
  t.mine?h('button',{type:'button',cls:'del',on:{click(){removeCustom(t);}}},icon('u-trash'),'이 주제 삭제'):null);
 return el;}

/* ---------- 목록 ---------- */
const pool=()=>C.filterTopics(topics(),f,st);
function scopeText(){return [f.tab==='film'?'영화·드라마':'2026 일상·시사',f.cat&&C.CATS[f.cat],f.time&&C.TIMES[f.time],f.fav&&'즐겨찾기만',f.todo&&'수업 안 한 주제만'].filter(Boolean).join(' / ');}
function counts(){const n=pool().length,all=topics();
 $('count').textContent='토론 '+n+'개';$('scope').textContent='뽑는 범위: '+scopeText()+' ('+n+'개)';
 $('n-film').textContent=all.filter(t=>t.kind==='film').length;$('n-issue').textContent=all.filter(t=>t.kind==='issue').length;}
function render(){
 const list=pool();pics=[];$('pics').hidden=f.tab!=='film';$('grid').replaceChildren(...list.map(card));$('empty').hidden=!!list.length;
 for(const k of ['film','issue']){const b=$('tab-'+k),on=f.tab===k;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;}
 $('list').setAttribute('aria-labelledby','tab-'+f.tab);counts();}
function setTab(k,focus){f.tab=k;render();if(focus)$('tab-'+k).focus();
 const top=$('list').getBoundingClientRect().top;if(top<0)$('list').scrollIntoView();}
function chips(box,name,map){box.append(...[['','전체'],...Object.entries(map)].map(([v,l])=>h('label',{cls:'chip'},h('input',{type:'radio',name,value:v,checked:v===''}),h('span',null,l))));
 box.addEventListener('change',e=>{f[name]=e.target.value;render();});}

/* ---------- 지금 고른 토론 ---------- */
function choose(t){cur=t;st.last={id:t.id,day:today};save();paintHero();fillSheet();}
let heroPic=null;
function paintHero(){const t=cur;$('frame').dataset.cat=t.cats[0];
 $('h-title').textContent=t.title+(t.year?' ('+t.year+')':'');$('h-meta').textContent=t.kind==='film'?C.RATINGS[t.rating]+(careful(t)?' [장면 선별 권장]':''):C.CATS[t.cats[0]];
 $('h-shot').replaceChildren();$('h-shot').classList.remove('has-thumb');heroPic=picture($('h-shot'),t);$('h-motion').textContent=t.motion;}
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let shutT;
function draw(){
 const t=C.pickRandom(pool(),cur.id);
 if(!t){$('live').textContent='';toast('고른 조건에 맞는 토론이 없습니다.','조건 모두 풀기',resetFilters);return;}
 const r=$('frame').getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)$('hero').scrollIntoView({behavior:calm.matches?'auto':'smooth'});
 const show=()=>{choose(t);$('live').textContent='뽑은 토론: '+t.title+'. '+t.motion;};
 clearTimeout(shutT);const fr=$('frame');fr.classList.remove('cut');
 if(calm.matches){show();return;}
 void fr.offsetWidth;fr.classList.add('cut');shutT=setTimeout(()=>{show();shutT=setTimeout(()=>fr.classList.remove('cut'),320);},260);}
function resetFilters(){f.cat=f.time='';f.fav=f.todo=false;$('filters').reset();render();}

/* ---------- 수업 화면과 타이머 ---------- */
const T={mode:15,spent:0,from:0,run:false,tick:0,phase:-1,topic:null};
const spent=()=>T.spent+(T.run?Date.now()-T.from:0);
function paintTimer(){
 const p=C.phaseAt(T.mode,spent()),ps=C.MODES[T.mode],[name,min,tip]=ps[p.index];
 if(p.over&&T.run){T.spent=p.end;T.run=false;clearInterval(T.tick);}
 $('t-clock').textContent=C.clock(p.remain);
 $('timer').classList.toggle('over',p.over);$('timer').classList.toggle('running',T.run);
 $('t-now').textContent=p.over?'수업 시간이 끝났습니다':name+' '+min+'분';
 $('t-tip').textContent=p.over?'한 줄 성찰을 적고 마무리하세요.':tip;
 [...$('t-track').children].forEach((li,i)=>{li.className=p.over||i<p.index?'past':i===p.index?'now':'';if(!p.over&&i===p.index)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
  li.firstChild.style.width=(p.over||i<p.index?100:i===p.index?100*(1-p.remain/(p.end-p.start)):0)+'%';});
 setBtn($('t-run'),T.run?'pause':'play',T.run?'잠시 멈춤':spent()>0&&!p.over?'이어서 시작':'시작');
 $('t-run').disabled=p.over;$('t-next').disabled=p.over;
 for(const r of document.getElementsByName('tmode')){r.checked=+r.value===T.mode;r.disabled=T.run;}
 const key=p.over?99:p.index;if(T.phase!==key){if(T.phase!==-1)$('t-live').textContent=$('t-now').textContent;T.phase=key;}}
function runTimer(on){if(on===T.run)return;if(on){T.from=Date.now();T.run=true;T.tick=setInterval(paintTimer,200);}else{T.spent=spent();T.run=false;clearInterval(T.tick);}paintTimer();}
function resetTimer(mode){runTimer(false);if(mode)T.mode=mode;T.spent=0;T.phase=-1;$('t-live').textContent='';
 $('t-track').replaceChildren(...C.MODES[T.mode].map(([n,m])=>{const li=h('li',null,h('i'),h('span',null,n+' '+m+'분'));li.style.flexGrow=m;return li;}));paintTimer();}
function openRoom(){const t=cur;
 if(T.topic!==t.id){T.topic=t.id;resetTimer(f.time==='cls'||f.time==='club'||!t.time.includes('hr')?45:15);}
 $('room').dataset.cat=t.cats[0];$('r-title').textContent=t.title+(t.year?' ('+t.year+')':'');$('r-motion').textContent=t.motion;$('r-scene').textContent=t.scene;
 const v=C.videoLink(t);$('r-links').replaceChildren(videoBtn(t),...(v.official?[outLink(C.searchUrl(t.q),'btn',h('span',null,'다른 장면 검색 열기'))]:[]));
 $('r-folds').replaceChildren(...(t.pro.length||t.con.length?[argsBox(t)]:[]),...(t.ask||t.close?[moreBox(t)]:[]));
 const p=h('button',{type:'button',cls:'btn',on:{click:doPrint}});setBtn(p,'printer','활동지 인쇄');
 $('r-act').replaceChildren(p,doneBtn(t,render));
 if(!$('room').open)$('room').showModal();$('room').scrollTop=0;}

/* ---------- A4 활동지 ---------- */
function fillSheet(){const t=cur,line=n=>Array.from({length:n},()=>h('div',{cls:'ln'}));
 const sec=(n,name,hint,...b)=>h('section',null,h('h3',null,n+' '+name,hint?h('small',null,hint):null),...b);
 $('sheet').replaceChildren(
  h('header',null,h('p',{cls:'s-brand'},'오늘의 한 장면 · 토론 노트'),h('p',{cls:'s-who'},h('i'),'학년',h('i'),'반',h('i'),'번  이름',h('i',{cls:'w'}),'날짜',h('i'),'월',h('i'),'일')),
  h('div',{cls:'s-motion'},h('p',null,t.title+(t.year?' ('+t.year+')':'')),h('h2',null,t.motion)),
  sec('①','장면 핵심',null,t.scene?h('p',{cls:'s-scene'},t.scene):null,h('p',{cls:'s-q'},'가장 마음에 남은 장면이나 사실'),...line(t.scene?1:2)),
  sec('②','내 입장','하나에 표시하고 이유를 한 문장으로',h('p',{cls:'s-pick'},h('span',null,'□ 찬성'),h('span',null,'□ 반대'),h('span',null,'□ 조건부 (조건:                                          )')),...line(1)),
  sec('③','근거 2가지',null,h('div',{cls:'s-two'},h('div',null,h('b',null,'근거 1'),...line(3)),h('div',null,h('b',null,'근거 2'),...line(3)))),
  sec('④','상대 반론 예상',null,h('div',{cls:'s-two'},h('div',null,h('b',null,'상대는 이렇게 말할 것이다'),...line(2)),h('div',null,h('b',null,'나는 이렇게 답하겠다'),...line(2)))),
  sec('⑤','교과 개념 연결',t.terms.length?'알맞은 개념에 ○ 하고 논제와 이어 설명하기':'수업에서 배운 개념을 골라 논제와 이어 설명하기',t.terms.length?h('p',{cls:'s-terms'},t.terms.map(x=>h('span',null,x))):null,...line(2)),
  sec('⑥','한 줄 성찰',null,h('p',{cls:'s-q'},t.ask?'너라면? '+t.ask:'토론 뒤 내 생각은 어떻게 달라졌나요?'),...line(2)));}
function doPrint(){fillSheet();window.print();}

/* ---------- 직접 주제 ---------- */
const form=$('aform');
function kindUI(){$('a-rating').hidden=form.elements.kind.value!=='film';}
function openAdd(){form.reset();form.elements.kind.value=f.tab;if(f.cat)form.elements.cat.value=f.cat;else form.elements.cat.value='school';form.elements.time_.value=f.time||'hr';
 for(const e of form.querySelectorAll('.err'))e.textContent='';for(const n of ['title','motion'])form.elements[n].removeAttribute('aria-invalid');kindUI();$('addbox').showModal();form.elements.title.focus();}
form.addEventListener('change',kindUI);
form.addEventListener('input',e=>{const m=$('e-'+e.target.name);if(m&&e.target.value.trim()){m.textContent='';e.target.removeAttribute('aria-invalid');}});
form.addEventListener('submit',e=>{e.preventDefault();
 const g=n=>form.elements[n].value,r=C.makeCustom({kind:g('kind'),title:g('title'),motion:g('motion'),rating:g('rating'),cat:g('cat'),time_:g('time_'),scene:g('scene'),pro:[g('pro1'),g('pro2')],con:[g('con1'),g('con2')],ask:g('ask'),close:g('close')},'my-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6));
 const msg={title:'제목을 적어 주세요.',motion:'논제를 적어 주세요.'};
 for(const n in msg){const bad=r.errors.includes(n);$('e-'+n).textContent=bad?msg[n]:'';if(bad)form.elements[n].setAttribute('aria-invalid','true');else form.elements[n].removeAttribute('aria-invalid');}
 if(r.errors.length){form.elements[r.errors[0]].focus();return;}
 if(st.custom.length>=C.MAX_CUSTOM){toast('직접 주제는 '+C.MAX_CUSTOM+'개까지 넣을 수 있습니다. 쓰지 않는 주제를 먼저 삭제해 주세요.');return;}
 st.custom.unshift(r.topic);save();$('addbox').close();
 f.tab=r.topic.kind;resetFilters();choose(r.topic);toast("'"+r.topic.title+"' 주제를 추가했습니다.");
 const c=$('grid').firstElementChild;c.scrollIntoView({block:'center'});});
function removeCustom(t){const i=st.custom.findIndex(x=>x.id===t.id);if(i<0)return;const fav=st.fav.includes(t.id),done=st.done[t.id],was=cur.id===t.id;
 st.custom.splice(i,1);st.fav=st.fav.filter(x=>x!==t.id);delete st.done[t.id];
 if(was)choose(C.pickOfDay(BASE.filter(x=>x.time.includes('hr')),today));else save();
 render();$('list').focus({preventScroll:true});
 toast("'"+t.title+"' 주제를 삭제했습니다.",'되돌리기',()=>{st.custom.splice(i,0,t);if(fav)st.fav.push(t.id);if(done)st.done[t.id]=done;save();if(was)choose(t);render();});}

/* ---------- 밝기 ---------- */
function paintTheme(){const d=document.documentElement.dataset.theme==='dark',b=$('theme');b.replaceChildren(icon(d?'u-sun':'u-moon'));b.setAttribute('aria-label',d?'밝은 화면으로 바꾸기':'어두운 화면으로 바꾸기');b.title=b.getAttribute('aria-label');}
$('theme').addEventListener('click',()=>{const r=document.documentElement;r.dataset.theme=r.dataset.theme==='dark'?'light':'dark';st.theme=r.dataset.theme;save();paintTheme();});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',e=>{if(!st.theme){document.documentElement.dataset.theme=e.matches?'dark':'light';paintTheme();}});

/* ---------- 연결 ---------- */
chips($('f-cat'),'cat',C.CATS);chips($('f-time'),'time',C.TIMES);
$('f-fav').addEventListener('change',e=>{f.fav=e.target.checked;render();});$('f-todo').addEventListener('change',e=>{f.todo=e.target.checked;render();});
$('filters').addEventListener('submit',e=>e.preventDefault());$('reset').addEventListener('click',resetFilters);
for(const k of ['film','issue'])$('tab-'+k).addEventListener('click',()=>setTab(k));
document.querySelector('.tabs').addEventListener('keydown',e=>{const go={ArrowLeft:1,ArrowRight:1,Home:'film',End:'issue'}[e.key];if(!go)return;e.preventDefault();setTab(go===1?(f.tab==='film'?'issue':'film'):go,true);});
$('draw').addEventListener('click',draw);$('draw2').addEventListener('click',draw);
setBtn($('h-open'),'projector-screen','수업 화면 열기');$('h-open').addEventListener('click',openRoom);
setBtn($('h-print'),'printer','활동지 인쇄');$('h-print').addEventListener('click',doPrint);
setBtn($('add'),'plus','직접 주제 추가');$('add').addEventListener('click',openAdd);
$('a-close').addEventListener('click',()=>$('addbox').close());$('r-close').addEventListener('click',()=>$('room').close());
$('room').addEventListener('close',()=>{runTimer(false);document.body.append($('toast'));});$('addbox').addEventListener('close',()=>document.body.append($('toast')));
$('t-run').addEventListener('click',()=>runTimer(!T.run));
$('t-next').addEventListener('click',()=>{const p=C.phaseAt(T.mode,spent());T.spent=p.end;T.from=Date.now();paintTimer();});
$('t-reset').addEventListener('click',()=>resetTimer());
for(const r of document.getElementsByName('tmode'))r.addEventListener('change',()=>resetTimer(+r.value));
setBtn($('t-next'),'skip-forward','다음 단계');setBtn($('t-reset'),'arrow-counter-clockwise','처음부터');
const opts=(n,m)=>form.elements[n].append(...Object.entries(m).map(([v,l])=>h('option',{value:v},l)));
opts('cat',C.CATS);opts('time_',C.TIMES);opts('rating',C.RATINGS);
for(const [n,k] of Object.entries({title:'title',motion:'motion',scene:'scene',pro1:'arg',pro2:'arg',con1:'arg',con2:'arg',ask:'ask',close:'close'}))form.elements[n].maxLength=C.LIMITS[k];
window.addEventListener('storage',e=>{if(e.key!==C.KEY)return;load();if(!byId(cur.id))cur=C.pickOfDay(BASE,today);render();paintHero();fillSheet();});
window.addEventListener('beforeprint',fillSheet);

$('nosave').hidden=canSave;paintTheme();paintAll();paintHero();fillSheet();render();resetTimer(15);
})();
