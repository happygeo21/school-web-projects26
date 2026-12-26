// 데이터 근거 대조: node --test exit-quiz/data.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const window={};new Function('window',read('exit-quiz/data.js'))(window);
const {lessons}=window.EXIT_QUIZ;
const items=lessons.flatMap(l=>l.items.map(i=>({...i,lesson:l})));
const flat=s=>s.replace(/\s+/g,'');
const text=html=>flat(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g,'').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&'));
const slides=Object.fromEntries(lessons.map(l=>[l.id,read(l.slides)]));
const section=(html,id)=>html.split(/<section\b/).slice(1).find(p=>new RegExp(`^[^>]*\\bid="${id}"`).test(p))?.replace(/^[^>]*>/,'').split('</section>')[0];

test('54차시: 세계시민과 지리 01~36, 한국지리 탐구 01~09·28~36',()=>{
  const n=(a,b)=>Array.from({length:b-a+1},(_,i)=>String(a+i).padStart(2,'0'));
  assert.deepEqual(lessons.map(l=>l.id),[...n(1,36).map(x=>'wc-'+x),...n(1,9).map(x=>'hj-'+x),...n(28,36).map(x=>'hj-'+x)]);
});
test('차시마다 OX 3문제와 출구 질문 1개',()=>{
  for(const l of lessons){
    assert.equal(l.items.length,3,l.id);assert(l.exit.q&&!l.exit.q.includes('\n'),l.id);
    assert(['완료','교사 확인 필요'].includes(l.status),l.id);
    if(l.status!=='완료')assert(l.note,l.id+' 확인할 까닭');
    for(const i of l.items)assert(/^[OX]$/.test(i.answer)&&i.q&&i.why,l.id);
  }
  assert.equal(new Set(items.map(i=>i.q)).size,162,'겹치는 문항 없음');
});
test('speed-ox 문항은 원본과 글자까지 같고 차시도 맞는다',()=>{
  const bank=JSON.parse(read('geo-games/data/speed-ox.json'));
  const src=Object.values(bank).find(Array.isArray),used=items.filter(i=>i.source.type==='speed-ox');
  assert.equal(bank.status,'draft','원본이 초안이 아니게 되면 출처 라벨을 고친다');
  for(const i of used){
    const o=src.find(x=>x.id===i.source.id);
    assert.deepEqual([i.q,i.answer,i.why,i.lesson.subject,i.lesson.lesson],[o.q,o.answer,o.why,o.subject,o.lesson],i.source.id);
  }
  const extra=lessons.flatMap(l=>l.extraIds||[]);
  assert.deepEqual([...used.map(i=>i.source.id),...extra].sort(),src.map(x=>x.id).sort(),'100문항이 모두 쓰였거나 예비로 적혔다');
});
test('새 문항의 근거 문구가 실제 슬라이드의 그 장에 있다',()=>{
  for(const i of items.filter(i=>i.source.type==='slide')){
    const s=section(slides[i.lesson.id],i.source.slide);
    assert(s,`${i.lesson.id} #${i.source.slide}`);
    assert(text(s).includes(flat(i.source.quote)),`${i.lesson.id}: ${i.source.quote}`);
  }
});
test('제목·학습목표·오늘의 질문은 슬라이드 원문 그대로다',()=>{
  for(const l of lessons){
    const t=text(slides[l.id]);
    for(const x of [l.title,l.ask,...l.goals,...l.standards])assert(t.includes(flat(x)),`${l.id}: ${x}`);
  }
});
test('README 매핑 표가 데이터와 같다',()=>{
  const rows=read('exit-quiz/README.md').split('\n').filter(r=>/^\| \d\d \|/.test(r));
  assert.equal(rows.length,54);
  lessons.forEach((l,n)=>{
    for(const x of [l.lesson,l.subject,l.unit,...l.goals,l.exit.q,l.status,...l.items.map(i=>i.source.id||'#'+i.source.slide)])assert(rows[n].includes(x),`${l.id}: ${x}`);
  });
});
