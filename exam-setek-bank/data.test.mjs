// 문항·세특 데이터 대조: node exam-setek-bank/data.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const root=new URL('../',import.meta.url),dir=new URL('./',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const load=(p,k)=>{const window={};new Function('window',read(p))(window);return window[k]};
const {lessons}=load('exam-setek-bank/data.js','EXAM_SETEK_BANK'),quiz=load('exit-quiz/data.js','EXIT_QUIZ').lessons;
const items=lessons.flatMap(l=>[l.mc,l.essay]);
const flat=s=>s.replace(/\s+/g,'');
const text=html=>flat(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g,'').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&'));
const section=(html,id)=>html.split(/<section\b/).slice(1).find(p=>new RegExp(`^[^>]*\\bid="${id}"`).test(p))?.replace(/^[^>]*>/,'').split('</section>')[0];
const slides=Object.fromEntries(lessons.map(l=>[l.id,read(l.slides)]));
const REVIEW='교사 검토 필요',review=['wc-33','wc-34','wc-35','wc-36'];
const strings=o=>typeof o==='string'?[o]:o&&typeof o==='object'?Object.values(o).flatMap(strings):[];

test('차시 54개의 순서·제목·단원·성취기준이 exit-quiz/data.js와 같다',()=>{
  assert.equal(lessons.length,54);
  const pick=({id,subject,lesson,title,unit,standards,slides})=>({id,subject,lesson,title,unit,standards,slides});
  assert.deepEqual(lessons.map(pick),quiz.map(pick));
});
test('문항 108개: 차시마다 객관식 1개와 서술형 1개',()=>{
  assert.equal(items.length,108);
  assert.equal(new Set(items.map(i=>i.id)).size,108);
  assert.equal(new Set(items.map(i=>i.q)).size,108);
  for(const l of lessons){
    assert.deepEqual([l.mc.type,l.essay.type],['객관식','서술형'],l.id);
    for(const i of [l.mc,l.essay,l.setek])assert.deepEqual(i.standards,l.standards,l.id+' 성취기준');
    for(const i of [l.mc,l.essay])assert(i.q&&['하','중','상'].includes(i.level)&&i.basis.length,i.id);
  }
});
test('객관식: 선지 5개, 정답 1개, 해설, 오답마다 매력 포인트',()=>{
  for(const {mc:m} of lessons){
    assert.equal(m.choices.length,5,m.id);assert.equal(new Set(m.choices.map(c=>c.text)).size,5,m.id);
    assert(Number.isInteger(m.answer)&&m.answer>=1&&m.answer<=5,m.id);
    assert(m.why&&m.core&&m.trap,m.id);
    m.choices.forEach((c,n)=>assert.equal(!c.lure,n===m.answer-1,`${m.id} 선지 ${n+1}`));
  }
});
test('객관식: 정답 번호와 길이가 찍기 단서가 되지 않는다',()=>{
  const at=[1,2,3,4,5].map(n=>lessons.filter(l=>l.mc.answer===n).length);
  assert(Math.max(...at)-Math.min(...at)<=2,`정답 번호 분포 ${at}`);
  const rank=lessons.map(({mc:m})=>m.choices.filter(c=>c.text.length>m.choices[m.answer-1].text.length).length);
  for(const r of [0,4])assert(rank.filter(x=>x===r).length<=18,'정답이 가장 길거나 가장 짧은 문항이 너무 많음');
});
test('서술형: 필수 항목만으로 10점, 숨은 보조 배점 없음',()=>{
  const sum=a=>a.reduce((s,x)=>s+x.points,0);
  for(const {essay:{id,rubric:r,misconception}} of lessons){
    assert(r.required.length>=2&&r.required.length<=6,id);assert(r.support.length>=0&&r.support.length<=2,id);
    const all=[...r.required,...r.support];
    for(const x of all)assert(x.keyword&&x.criterion&&x.points>0,id);
    assert.equal(sum(r.required),10,id+' 필수 합계');assert.equal(sum(all),10,id);assert.equal(r.total,10,id);assert(misconception,id);
  }
});
test('근거 문구가 실제 슬라이드의 그 장에 있다',()=>{
  const bad=[];
  for(const l of lessons)for(const b of [...l.mc.basis,...l.essay.basis]){
    const s=section(slides[l.id],b.slide);
    if(!s||!b.quote||!text(s).includes(flat(b.quote)))bad.push(`${l.id} #${b.slide}: ${b.quote}`);
  }
  assert.deepEqual(bad,[]);
});
test('세특 54행: 키워드 3~5개, 질문 1~2개, 실제 장에 연결된 관찰 장면',()=>{
  for(const l of lessons){
    const s=l.setek;
    assert(s.keywords.length>=3&&s.keywords.length<=5,l.id);assert(s.questions.length>=1&&s.questions.length<=2,l.id);
    assert(s.scene.text&&section(slides[l.id],s.scene.slide),`${l.id} #${s.scene.slide}`);
  }
});
test('세특에는 평가형 완성 문장이나 점수가 없다',()=>{
  const bad=lessons.flatMap(l=>strings(l.setek).filter(t=>/잘함|뛰어|우수|탁월함|돋보|인상적|훌륭|역량을|능력이|보여 ?줌|(이해|설명|분석|파악|참여|제시|탐구)함\.?$|점수|등급|\d+점 만점/.test(t)).map(t=>`${l.id}: ${t}`));
  assert.deepEqual(bad,[]);
});
test('세계시민과 지리 33~36차시는 교사 검토 필요이다',()=>{
  assert.deepEqual(lessons.filter(l=>l.status===REVIEW).map(l=>l.id),review);
  for(const l of lessons){
    assert(['초안',REVIEW].includes(l.status),l.id);
    if(l.status===REVIEW)assert(l.note.includes('[교사 대조 필요]'),l.id);
  }
});
test('공개 경계: 화면과 데이터만 공개하고 외부 요청이 없다',()=>{
  assert.deepEqual(JSON.parse(read('scripts/public-files.json')).files.filter(f=>f.startsWith('exam-setek-bank')).sort(),['exam-setek-bank/data.js','exam-setek-bank/index.html']);
  for(const f of ['index.html','data.js','README.md']){
    const s=readFileSync(new URL(f,dir),'utf8');
    if(f!=='README.md')assert(!/<script[^>]+src=["']?(https?:)?\/\/|<link[^>]+href=["']?(https?:)?\/\/|fetch\(|XMLHttpRequest|@import|url\(["']?(https?:)?\/\//i.test(s),f+' 외부 요청');
    assert(!s.includes('지덕'+'체')&&!s.includes('주간'+' 기록'),f+' 금지 문구');
    assert(!/01[016789]-?\d{3,4}-?\d{4}|[\w.+-]+@[\w-]+\.\w{2,}|\d{6}-[1-4]\d{6}/.test(s),f+' 연락처·주민번호 꼴');
  }
  const html=read('exam-setek-bank/index.html'),banner='연습·참고용 초안 · 정답 포함 · 교사 검토 전 · 실제 평가에 쓰지 않음';
  assert(html.includes(banner)&&read('exam-setek-bank/README.md').includes(banner));
  assert.deepEqual(readdirSync(dir).sort(),['README.md','data.js','data.test.mjs','index.html']);
});
