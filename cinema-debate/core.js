/* 화면과 무관한 계산만 모은 파일. 브라우저에서는 window.CDCore, Node 테스트에서는 require로 쓴다. */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.CDCore=api;})(typeof self!=='undefined'?self:this,function(){
'use strict';
const CATS={geo:'지리·환경·에너지',ai:'AI·디지털·미디어',school:'학교·일상·담임',econ:'사회·복지·경제',life:'생명·윤리·철학',rights:'인권·공동체'};
const TIMES={hr:'담임 10~15분',cls:'교과 45분',club:'동아리·심화'};
const TAGS={soc:'통합사회',world:'세계시민과 지리',korea:'한국지리탐구',home:'담임(배려·규칙·마음)'};
const RATINGS={'전체':'전체 관람가','12세':'12세 이상 관람가','15세':'15세 이상 관람가'};
const MODES={
 15:[['영상·도입',3,'논제를 함께 읽고 장면을 봅니다.'],['혼자 생각',2,'찬성, 반대, 조건부 가운데 하나를 고르고 이유를 적습니다.'],['짝 토의',6,'3분씩 번갈아 말하고 상대의 이유를 되짚어 줍니다.'],['함께 나누기',4,'짝에게 들은 의견 가운데 인상 깊은 것을 소개합니다.']],
 45:[['도입',5,'논제를 읽고 첫 입장을 손으로 표시합니다.'],['영상 보기',5,'장면을 보며 근거가 될 부분을 적습니다.'],['모둠 토의',15,'찬반 근거를 두 가지씩 모으고 예상 반론을 준비합니다.'],['발표·반론',15,'모둠마다 발표하고 다른 모둠이 질문합니다.'],['성찰',5,'처음 입장과 달라진 점을 활동지에 적습니다.']]};
const LIMITS={title:40,motion:80,scene:160,arg:80,ask:80,close:80};
const KEY='cinema-debate:v1',MAX_CUSTOM=100;

function filterTopics(list,f,st){
 return list.filter(t=>t.kind===f.tab&&(!f.cat||t.cats.includes(f.cat))&&(!f.time||t.time.includes(f.time))
  &&(!f.fav||st.fav.includes(t.id))&&(!f.todo||!st.done[t.id]));}

/* 후보가 둘 이상이면 방금 본 주제는 다시 뽑지 않는다. */
function pickRandom(pool,currentId,rand){
 if(!pool.length)return null;
 const rest=pool.length>1?pool.filter(t=>t.id!==currentId):pool;
 return rest[Math.min(rest.length-1,Math.floor((rand||Math.random)()*rest.length))];}

function pickOfDay(list,day){let n=0;for(const c of day)n=(n*31+c.charCodeAt(0))>>>0;return list[n%list.length];}
function dayKey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}

function searchUrl(q){return 'https://www.youtube.com/results?search_query='+encodeURIComponent(q).replace(/%20/g,'+');}
function videoLink(t){
 return t.video?{official:true,href:'https://www.youtube.com/watch?v='+t.video.id,note:t.video.kind+' 열기'}
  :{official:false,href:searchUrl(t.q),note:'검색 열기'};}

/* 썸네일은 확인한 공식 영상 ID로만 만든다. 그림 파일은 저장소에 두지 않고 유튜브 주소만 가리킨다. */
function thumbUrl(t){return t.video&&/^[\w-]{11}$/.test(t.video.id)?'https://i.ytimg.com/vi/'+t.video.id+'/hqdefault.jpg':null;}
const PICS=['thumb','art'];
function picMode(st,id){return st.pic.own[id]||st.pic.all;}
/* 카드 하나만 바꾼 선택은 own에, 모두 바꾼 선택은 all에 둔다. 모두 바꾸면 카드별 선택은 지운다. */
function setPic(st,mode,id){if(!id)st.pic={all:mode,own:{}};else if(mode===st.pic.all)delete st.pic.own[id];else st.pic.own[id]=mode;}

/* 타이머는 '지난 시간' 하나로만 계산한다. 화면이 잠시 멈췄다 돌아와도 어긋나지 않는다. */
function phaseAt(mode,elapsedMs){
 const ps=MODES[mode];let start=0;
 for(let i=0;i<ps.length;i++){const len=ps[i][1]*60000;if(elapsedMs<start+len)return{index:i,remain:start+len-elapsedMs,start,end:start+len,over:false};start+=len;}
 return{index:ps.length-1,remain:0,start:start-ps[ps.length-1][1]*60000,end:start,over:true};}
function clock(ms){const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}

function clean(v,max){return String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,max);}
/* 직접 추가한 주제를 정해진 모양으로 바꾼다. 저장된 값을 다시 읽을 때도 같은 검사를 거친다. */
function makeCustom(v,id){
 const kind=v.kind==='film'?'film':'issue',title=clean(v.title,LIMITS.title),motion=clean(v.motion,LIMITS.motion),errors=[];
 if(!title)errors.push('title');if(!motion)errors.push('motion');
 if(errors.length)return{errors};
 const args=k=>(Array.isArray(v[k])?v[k]:[]).map(x=>clean(x,LIMITS.arg)).filter(Boolean).slice(0,2);
 return{errors,topic:{id,mine:true,kind,title,motion,rating:kind==='film'?(RATINGS[v.rating]?v.rating:'전체'):undefined,
  icon:kind==='film'?'film-slate':'chat-circle-text',cats:[CATS[v.cat]?v.cat:'school'],time:[TIMES[v.time_]?v.time_:'hr'],time_:TIMES[v.time_]?v.time_:'hr',cat:CATS[v.cat]?v.cat:'school',
  scene:clean(v.scene,LIMITS.scene),pro:args('pro'),con:args('con'),ask:clean(v.ask,LIMITS.ask),close:clean(v.close,LIMITS.close),tags:[],terms:[],video:null,
  q:title+(kind==='film'?' 장면':' 토론')}};}

function emptyState(){return{fav:[],done:{},custom:[],last:null,theme:null,pic:{all:'thumb',own:{}}};}
function parseState(raw){
 const s=emptyState();let v;
 try{v=JSON.parse(raw);}catch(e){return s;}
 if(!v||typeof v!=='object')return s;
 if(Array.isArray(v.fav))s.fav=[...new Set(v.fav.filter(x=>typeof x==='string'))];
 if(v.done&&typeof v.done==='object')for(const k of Object.keys(v.done))if(/^\d{4}-\d\d-\d\d$/.test(v.done[k]))s.done[k]=v.done[k];
 if(Array.isArray(v.custom))for(const c of v.custom.slice(0,MAX_CUSTOM))if(c&&/^my-[a-z0-9-]+$/.test(c.id)){const r=makeCustom(c,c.id);if(r.topic)s.custom.push(r.topic);}
 if(v.last&&typeof v.last.id==='string'&&typeof v.last.day==='string')s.last={id:v.last.id,day:v.last.day};
 if(v.pic&&typeof v.pic==='object'){if(PICS.includes(v.pic.all))s.pic.all=v.pic.all;const o=v.pic.own;if(o&&typeof o==='object')for(const k of Object.keys(o))if(PICS.includes(o[k])&&o[k]!==s.pic.all)s.pic.own[k]=o[k];}
 if(v.theme==='dark'||v.theme==='light')s.theme=v.theme;
 return s;}
return{CATS,TIMES,TAGS,RATINGS,MODES,LIMITS,KEY,MAX_CUSTOM,filterTopics,pickRandom,pickOfDay,dayKey,searchUrl,videoLink,thumbUrl,picMode,setPic,phaseAt,clock,makeCustom,emptyState,parseState};
});
