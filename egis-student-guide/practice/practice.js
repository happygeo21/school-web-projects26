// 발표 연습 2쪽이 함께 쓰는 동작: 화면 넘기기, 5분·2분 시계, 그림 확대, 인쇄.
(()=>{
const $=id=>document.getElementById(id),pages=[...document.querySelectorAll('.pr-page')],tabs=[...document.querySelectorAll('[data-go]')];
const TALK=5,ASK=7,POSTER=7; // 0~4 발표 5단계, 5~6 질문, 7 포스터, 8~ 평가·제출
const steps=[['질문',40],['통계',60],['분석',90],['대안',80],['성찰',30]];
const total=()=>i===5||i===6?120:300,group=n=>n<TALK?0:n<ASK?n:n===POSTER?7:8;
let i=0,remain=300,until=0,said='';
function clock(){
 if(until){remain=Math.max(0,Math.ceil((until-performance.now())/1000));if(!remain)until=0;}
 const two=n=>String(n).padStart(2,'0'),gone=total()-remain;
 $('time').textContent=two(Math.floor(remain/60))+':'+two(remain%60);
 $('toggle').textContent=until?'멈춤':remain&&remain<total()?'이어서':'시작';
 $('walker').style.left=gone/total()*100+'%';
 let cue='';
 if(!remain)cue='시간 끝! 마지막 한 문장으로 마무리해요';
 else if(gone||until){
  if(i===5||i===6)cue=remain>30?'결론부터 말해요':'보완할 점을 덧붙여요';
  else{let t=0;const now=steps.find(s=>(t+=s[1])>gone);cue=`지금은 ‘${now[0]}’ 말할 시간`;}
 }
 if(cue!==said){said=cue;$('cue').textContent=cue;}
 $('cue').classList.toggle('left',gone/total()>.5);
}
function reset(){until=0;remain=total();clock();}
function show(n,move=true){
 if(n<0||n>=pages.length)return;
 const old=group(i);i=n;if(group(i)!==old)reset();
 pages.forEach((p,k)=>{p.hidden=k!==i;if(k!==i)p.querySelectorAll('details').forEach(d=>{d.open=false;});});
 $('pos').textContent=i<TALK?`${i+1} / 5단계`:i<ASK?`질문 ${i-4} / 2`:i===POSTER?'포스터':`안내 ${i-7} / ${pages.length-8}`;
 $('prev').disabled=i===0;$('next').disabled=i===pages.length-1;
 const tab=i<TALK?0:i<ASK?5:i===POSTER?7:8;
 tabs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.go===tab)));
 $('five').hidden=!(i<TALK||i===POSTER);$('one').hidden=!(i===5||i===6);
 document.querySelectorAll('.pr-clock,.pr-road').forEach(e=>{e.hidden=i>POSTER;});
 if(move)document.querySelector('.pr').scrollIntoView();
 clock();
}
$('toggle').onclick=()=>{clock();if(until)until=0;else{if(!remain)reset();until=performance.now()+remain*1000;}clock();};
$('reset').onclick=reset;setInterval(clock,200);
$('next').onclick=()=>show(i+1);$('prev').onclick=()=>show(i-1);
tabs.forEach(b=>{b.onclick=()=>show(+b.dataset.go);});
const root=document.documentElement;
if(root.requestFullscreen)$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():root.requestFullscreen();
else $('full').hidden=true;
document.addEventListener('keydown',e=>{
 if($('zoom').open||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(i+(e.key==='ArrowRight'?1:-1));}
});
document.querySelectorAll('.pr-zoom').forEach(b=>{b.onclick=()=>{const from=b.querySelector('img'),to=$('zoom').querySelector('img');to.src=from.src;to.alt=from.alt;$('zoom').showModal();};});
$('zoomClose').onclick=()=>$('zoom').close();
$('print').onclick=()=>window.print();
show({'#question':5,'#poster':7,'#check':8}[location.hash]||0,false);
})();
