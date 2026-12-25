import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// 가짜 DOM: 화면 배치는 브라우저에서 따로 검증하고, 여기서는 자료·배정·출력 HTML 로직만 확인한다.
function stub(){
 const o={innerHTML:'',textContent:'',value:'',className:'',style:{},dataset:{},hidden:false,disabled:false,
  clientWidth:100,clientHeight:100,offsetWidth:100,offsetHeight:100,scrollWidth:100,scrollHeight:100,
  classList:{toggle(){},add(){},remove(){}},addEventListener(){},focus(){},append(){},remove(){},click(){}};
 o.querySelector=()=>stub();o.querySelectorAll=()=>[];
 Object.defineProperty(o,'firstChild',{get:()=>stub()});
 return o;
}
function load(store={}){
 const els={},el=s=>els[s]??=stub();
 const mem=k=>({getItem:x=>k[x]??null,setItem:(x,v)=>k[x]=String(v),removeItem:x=>delete k[x]});
 const downloads=[];
 const ctx=vm.createContext({document:{querySelector:el,createElement:()=>stub(),body:stub(),addEventListener(){},activeElement:null},
  localStorage:mem(store),sessionStorage:mem({}),window:{scrollTo(){},print(){},addEventListener(){}},
  confirm:()=>true,setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},console,Date,Math,JSON,Blob,URL,
  navigator:{},XMLSerializer:class{serializeToString(){return ''}}});
 const src=readFileSync(new URL('../../classroom/index.html',import.meta.url),'utf8').match(/<script>([\s\S]*)<\/script><\/body>/)[1];
 vm.runInContext(src,ctx);
 const run=s=>vm.runInContext(s,ctx);
 run('download=(b,n)=>{globalThis.lastBlob=b;globalThis.lastName=n}');
 return run;
}

test('22명 기본값·25명 확장·자리 배정', ()=>{
 const run=load();
 assert.equal(run('state.roster.length'),22);
 assert.equal(run('state.clean.areas.reduce((a,x)=>a+x.count,0)'),22);
 assert.equal(run('state.roles.items.reduce((a,x)=>a+x.count,0)'),22);
 for(const n of [20,22,25])assert.equal(run(`recRoles(${n}).reduce((a,x)=>a+x.count,0)`),n);
 assert.ok(run("recRoles(22).some(x=>x.title==='휴대폰 보관 보조')"));
 assert.equal(run("resolveId('1101')"),'1');assert.equal(run("resolveId('07')"),'7');
 run("state.roster=SAMPLE_NAMES.slice(0,25).map((name,i)=>({id:String(i+1),name}));state.seat.cells[0].id='25';state.seat.cells[0].lock=true;randomSeats()");
 assert.deepEqual([...run('[uniq(seatStats().ids).length,seatStats().dup.length,seatStats().mis.length,state.seat.cells[0].id]')],[25,0,0,'25']);
 run("let a=state.seat.cells[1].id,b=state.seat.cells[2].id;seatClick({},1);seatClick({},2);globalThis.sw=state.seat.cells[1].id===b&&state.seat.cells[2].id===a");
 assert.equal(run('sw'),true);
 run('seatClick({},0);seatClick({},3)');assert.equal(run('state.seat.cells[0].id'),'25');
});

test('칠판 순환: 등교일·제외일·연기·다음 달 이어서', ()=>{
 const run=load();
 run("assign('clean',false);let c=state.clean;c.rotationStartDate='2027-03-02';c.rotationEndDate='';c.rotationSkipDates='2027-03-01, 2027-03-03';c.rotationDelayDates='2027-03-04';c.rotationStart=0");
 const s=run('rotationSchedule()');
 assert.equal(s.days,21);assert.equal(s.rows[0].date,'2027-03-02');assert.deepEqual([...s.rows[0].ids],['1','2']);
 assert.ok(s.rows.every(r=>![0,6].includes(new Date(r.date+'T00:00:00Z').getUTCDay())));
 assert.ok(!s.rows.some(r=>r.date==='2027-03-03'));
 assert.equal(s.rows[1].delayed,true);assert.deepEqual([...s.rows[1].ids],[...s.rows[2].ids]);
 run("saveRecord('clean');rotateCleaning()");
 assert.equal(run('state.clean.month'),'2027-04');assert.equal(run('state.clean.rotationStart'),s.next);assert.equal(run('state.clean.rotationStartDate'),'2027-04-01');
 assert.match(run("sheetHTML(state.history[0])"),/3\/4\(목\)/);
});

test('담임 메모는 교실용 화면·파일에서 제외', async ()=>{
 const run=load();
 run("state.seat.memo='비밀메모예시';assign('clean',true);assign('roles',true);state.roles.showEvidence=true");
 assert.match(run("sheetHTML(current('seat'))"),/비밀메모예시/);
 assert.match(run("sheetHTML(current('seat'))"),/행복해지리/);
 for(const mode of ['number','mask','name']){
  const h=run(`sheetHTML(forRoom('seat'),{audience:'classroom',nameMode:'${mode}',view:'student',withTime:true})`);
  assert.doesNotMatch(h,/비밀메모예시|담임 메모/);
 }
 assert.doesNotMatch(run("sheetHTML(forRoom('seat'),{audience:'classroom',nameMode:'number'})"),/김하늘/);
 assert.match(run("sheetHTML(forRoom('seat'),{audience:'classroom',nameMode:'mask'})"),/김○늘/);
 assert.doesNotMatch(run("sheetHTML(forRoom('roles'),{audience:'classroom',nameMode:'name'})"),/관찰:/);
 run("roomPick={seat:true,clean:true,roles:true,time:true};roomOpt.nameMode='name';exportRoom()");
 const html=await run('lastBlob').text();
 assert.doesNotMatch(html,/비밀메모예시|담임 메모|관찰:/);
 assert.doesNotMatch(html,/localStorage|sessionStorage|fetch\(/);
 assert.equal((html.match(/class="pg"/g)||[]).length,4);
});

test('학기별 시간표·JSON 가져오기·기록 보존', ()=>{
 const run=load();
 run("timeEdit('class',0,0,'통합사회');changeSemester('2');timeEdit('class',0,0,'세계시민과 지리');changeSemester('1')");
 assert.equal(run('state.time.values[0][0]'),'통합사회');assert.equal(run("state.timeBank['2'].values[0][0]"),'세계시민과 지리');
 assert.equal(run("importTimetable({format:'happygeo-timetable-v1',year:2027,semester:'2',teacherValues:[['한국지리 2-1','','','','']]},false)"),true);
 assert.equal(run("state.timeBank['2'].values[0][0]"),'세계시민과 지리');
 assert.equal(run("importTimetable({format:'happygeo-timetable-v1',year:2026,semester:'1',classValues:[['a','','','','']]},false)"),false);
 run("changeSemester('1');go('seat');saveRecord('seat');state.roster[0].name='바뀐이름'");
 const h=run('sheetHTML(state.history[0])');assert.match(h,/김하늘/);assert.doesNotMatch(h,/바뀐이름/);
 run("let n=state.history.length;applyRec();globalThis.auto=state.history.length");
 assert.equal(run('valid(JSON.parse(JSON.stringify(state)))'),true);
});

test('공개 파일에 비공개 주소·로그인 코드·서버 전송이 없다', ()=>{
 const html=readFileSync(new URL('../../classroom/index.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/app\.notion\.com|notion\.site|canva\.link|workers\.dev|classroom-private|\/api\/|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
 assert.match(html,/name="robots" content="noindex/);
});

test('v0.8 자리 뽑기 조건·되돌리기·짝 배열', ()=>{
 const run=load();
 // 앞쪽 2명·떨어뜨리기 2쌍은 30번 뽑아도 항상 지킨다
 run("state.rules={front:['3','9'],apart:[['1','2'],['4','5']],fresh:true};globalThis.bad=0;for(let i=0;i<30;i++){randomSeats();let r=ruleReport();if(r.apart.length||r.front.length||seatStats().mis.length||seatStats().dup.length)bad++}");
 assert.equal(run('bad'),0);
 assert.ok(run("['3','9'].every(id=>rowOf(state.seat.cells.findIndex(c=>c.id===id))===0)"));
 // 지난달 확정 기록의 짝은 다시 붙이지 않는다
 run("state.seat.pair=true;saveRecord('seat');state.seat.month='2027-04';globalThis.old=neighbors(state.history[0].data).map(p=>pairKey(...p));randomSeats()");
 assert.ok(run('old.length')>5);assert.equal(run('neighbors(state.seat).filter(p=>old.includes(pairKey(...p))).length'),0);
 // 조건은 기록·출력·교실 파일에 들어가지 않는다
 assert.equal(run("'rules' in state.history[0]||'rules' in state.history[0].data"),false);
 // 되돌리기
 run("globalThis.before=JSON.stringify(state.seat.cells);clearSeats();undo('seat')");
 assert.equal(run('JSON.stringify(state.seat.cells)===before'),true);
 // 번호를 넣으면 겹치지 않고 서로 바뀐다
 run("seatId(0,state.seat.cells[7].id)");assert.equal(run('seatStats().dup.length'),0);
 // 짝 배열 통로: 5열이면 7칸, 학생 시점은 좌우가 뒤집힌다
 assert.equal(run("seatGrid(5,5,true,false,'A').cols"),'minmax(0,1fr) minmax(0,1fr) A minmax(0,1fr) minmax(0,1fr) A minmax(0,1fr)');
 assert.equal(run("seatGrid(5,5,true,true,'A').cols"),'minmax(0,1fr) A minmax(0,1fr) minmax(0,1fr) A minmax(0,1fr) minmax(0,1fr)');
 assert.equal(run("seatGrid(5,5,true,true,'A').pos(0)"),'grid-column:7;grid-row:5');
 // 줄을 줄여도 교탁 쪽 줄은 남는다
 run("state.seat.pair=false;orderedSeats();globalThis.frontRow=state.seat.cells.slice(-5).map(c=>c.id).join();resizeSeats(4,5)");
 assert.equal(run('state.seat.cells.slice(-5).map(c=>c.id).join()===frontRow'),true);
});

test('v0.8 배정은 한 사람이 한 곳에만', ()=>{
 const run=load();
 run("assign('clean',false);addIds('clean',2,'1, 2')");
 assert.equal(run("assignmentCheck(state.clean.areas).dups.length"),0);assert.ok(run("state.clean.areas[2].ids.includes('1')&&!state.clean.areas[0].ids.includes('1')"));
 run("undo('clean')");assert.ok(run("state.clean.areas[0].ids.includes('1')"));
});
