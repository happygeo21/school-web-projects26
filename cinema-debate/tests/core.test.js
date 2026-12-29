/* 실행: node --test cinema-debate/tests/core.test.js */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window={};
const root=path.join(__dirname,'..');
require('../data/films.js');require('../data/issues.js');require('../assets/icons.js');require('../assets/art.js');
const C=require('../core.js'),F=window.CD_FILMS,I=window.CD_ISSUES;
const films=F.map(t=>({kind:'film',...t})),issues=I.map(t=>({kind:'issue',...t})),all=[...films,...issues];

test('주제 수: 영화·드라마 20편 이상, 일상·시사 20개 이상, 모두 40개 이상이며 id가 겹치지 않는다',()=>{
 assert.ok(F.length>=20);assert.ok(I.length>=20);assert.ok(all.length>=40);
 assert.equal(new Set(all.map(t=>t.id)).size,all.length);assert.equal(new Set(all.map(t=>t.title)).size,all.length);});
test('모든 카드에 필요한 내용이 있다',()=>{for(const t of all){
 for(const k of ['title','motion','scene','ask','close','link','q'])assert.ok(t[k]&&t[k].trim(),t.id+' '+k);
 assert.equal(t.pro.length,2,t.id);assert.equal(t.con.length,2,t.id);assert.equal(t.terms.length,3,t.id);
 assert.ok(t.cats.length&&t.cats.every(c=>C.CATS[c]),t.id);assert.ok(t.time.length&&t.time.every(c=>C.TIMES[c]),t.id);assert.ok(t.tags.length&&t.tags.every(c=>C.TAGS[c]),t.id);
 assert.ok(window.CD_ICONS['t-'+t.icon],t.id+' icon');}});
test('영화 등급은 전체·12세·15세뿐이고, 15세 작품에는 장면 선별 안내가 있다',()=>{for(const t of films){
 assert.ok(C.RATINGS[t.rating],t.id);assert.ok(t.year>=1930&&t.year<=2026,t.id);if(t.rating==='15세')assert.ok(t.care,t.id);}});
test('필터마다 뽑을 주제가 있다(탭 2 × 카테고리 6, 탭 2 × 시간 3)',()=>{const st=C.emptyState();
 for(const tab of ['film','issue']){for(const cat of Object.keys(C.CATS))assert.ok(C.filterTopics(all,{tab,cat},st).length,tab+cat);
 for(const time of Object.keys(C.TIMES))assert.ok(C.filterTopics(all,{tab,time},st).length,tab+time);}});
test('유튜브 링크: 공식 영상은 확인 목록과 같고, 나머지는 검색 주소다',()=>{
 const ok=JSON.parse(fs.readFileSync(path.join(root,'docs/youtube-check.json'),'utf8')).videos;
 for(const t of all){const v=C.videoLink(t);
  if(t.video){assert.match(v.href,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);assert.ok(ok.some(o=>o.topic===t.id&&o.id===t.video.id&&o.status==='확인'),t.id);assert.ok(!v.note.startsWith('검색'));}
  else{assert.match(v.href,/^https:\/\/www\.youtube\.com\/results\?search_query=\S+$/);assert.equal(v.note,'검색 열기');}}
 assert.equal(films.filter(t=>t.video).length,ok.length);});
test('뽑기: 같은 주제를 이어서 뽑지 않고, 비어 있으면 null, 하나뿐이면 그 주제',()=>{
 const p=[{id:'a'},{id:'b'},{id:'c'}];for(const r of [0,.5,.999999,1])assert.notEqual(C.pickRandom(p,'b',()=>r).id,'b');
 assert.equal(C.pickRandom([],'a'),null);assert.equal(C.pickRandom([{id:'a'}],'a').id,'a');});
test('타이머: 15분·45분 합계와 단계 경계',()=>{
 for(const m of [15,45])assert.equal(C.MODES[m].reduce((s,p)=>s+p[1],0),+m);
 assert.deepEqual(C.MODES[15].map(p=>p[1]),[3,2,6,4]);assert.deepEqual(C.MODES[45].map(p=>p[1]),[5,5,15,15,5]);
 assert.equal(C.phaseAt(15,0).index,0);assert.equal(C.phaseAt(15,180000-1).index,0);assert.equal(C.phaseAt(15,180000).index,1);
 assert.equal(C.phaseAt(45,25*60000).index,3);assert.ok(C.phaseAt(15,900000).over);assert.ok(!C.phaseAt(15,899999).over);
 assert.equal(C.clock(180000),'03:00');assert.equal(C.clock(179001),'03:00');assert.equal(C.clock(59000),'00:59');assert.equal(C.clock(0),'00:00');});
test('직접 추가: 제목과 논제가 없으면 거절하고, 길이를 자르며, 모르는 값은 기본값으로 바꾼다',()=>{
 assert.deepEqual(C.makeCustom({title:' ',motion:''},'my-1').errors,['title','motion']);
 const t=C.makeCustom({kind:'x',title:'가'.repeat(99),motion:'나',cat:'zzz',time_:'zzz',pro:['1',' ','3','4']},'my-1').topic;
 assert.equal(t.title.length,C.LIMITS.title);assert.equal(t.kind,'issue');assert.deepEqual(t.cats,['school']);assert.deepEqual(t.time,['hr']);assert.deepEqual(t.pro,['1','3']);
 assert.equal(C.makeCustom({kind:'film',title:'a',motion:'b',rating:'청불'},'my-2').topic.rating,'전체');});
test('저장값: 깨진 값이면 처음 상태, 올바른 값은 그대로 되살린다',()=>{
 for(const bad of [null,'','{','[]','3','"x"','{"fav":3,"done":[1],"custom":{},"last":1}'])assert.deepEqual(C.parseState(bad),C.emptyState());
 const c=C.makeCustom({kind:'film',title:'우리 반 영화',motion:'논제',rating:'12세',cat:'life',time_:'club',pro:['a','b'],con:['c']},'my-abc').topic;
 const s={fav:['wall-e'],done:{'wall-e':'2026-12-29'},custom:[c],last:{id:'wall-e',day:'2026-12-29'},theme:'dark',pic:{all:'art',own:{wonder:'thumb'}}};
 assert.deepEqual(C.parseState(JSON.stringify(s)),s);
 assert.equal(C.parseState(JSON.stringify({custom:[{...c,id:'"><img'}]})).custom.length,0);});
test('썸네일: 확인한 공식 영상 ID로만 만들고, 모두 바꾸면 카드별 선택을 지운다',()=>{
 for(const t of all)assert.equal(C.thumbUrl(t),t.video?'https://i.ytimg.com/vi/'+t.video.id+'/hqdefault.jpg':null,t.id);
 assert.equal(C.thumbUrl({video:{id:'../x'}}),null);assert.deepEqual(films.filter(t=>!C.thumbUrl(t)).map(t=>t.id),['truman','minari']);
 const s=C.emptyState();assert.equal(C.picMode(s,'wonder'),'thumb');C.setPic(s,'art','wonder');assert.equal(C.picMode(s,'wonder'),'art');assert.equal(C.picMode(s,'okja'),'thumb');
 C.setPic(s,'thumb','wonder');assert.deepEqual(s.pic.own,{});C.setPic(s,'art','wonder');C.setPic(s,'art');assert.deepEqual(s.pic,{all:'art',own:{}});
 assert.deepEqual(C.parseState('{"pic":{"all":"x","own":{"a":"y","b":"art"}}}').pic,{all:'thumb',own:{b:'art'}});});
test('일러스트: 영화·드라마마다 하나씩 서로 다르고, 도형만 쓴다',()=>{
 const art=window.CD_ART;assert.deepEqual(Object.keys(art).sort(),films.map(t=>t.id).sort());assert.equal(new Set(Object.values(art)).size,films.length);
 for(const [id,s] of Object.entries(art)){assert.doesNotMatch(s,/NaN|undefined|<(image|use|script|foreignObject|text|style)|href|url\(|\son\w+=/i,id);
  for(const m of s.matchAll(/<(\w+)/g))assert.ok(['circle','ellipse','rect','path','g'].includes(m[1]),id+' '+m[1]);}});
test('저장소에 그림 파일은 앱 화면 사진뿐이다',()=>{
 const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.relative(root,path.join(d,e.name)).split(path.sep).join('/')]);
 const pics=walk(root).filter(f=>/\.(png|jpe?g|gif|webp|avif|bmp|svg|ico|pdf|mp4|webm)$/i.test(f));
 assert.ok(pics.every(f=>/^docs\/screenshots\/(home|cards|class|dark|worksheet)-[\w]+\.png$/.test(f)),pics.join());});
test('외부 불러오기는 썸네일 주소 하나뿐이고, 만든 이 배지가 없다',()=>{
 const files=['index.html','style.css','app.js','core.js','assets/art.js','data/films.js','data/issues.js'].map(f=>[f,fs.readFileSync(path.join(root,f),'utf8')]);
 for(let [f,s] of files){if(f==='core.js'){assert.equal(s.split("'/hqdefault.jpg'").length,2);s=s.replace("'/hqdefault.jpg'",'');}assert.doesNotMatch(s,/<img|\.(png|jpe?g|gif|webp)\b|url\(\s*['"]?https?:/i,f);assert.doesNotMatch(s,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/,f);
  assert.doesNotMatch(s,/Made with|Generated (by|with)|AI (제작|생성) ?배지|Claude|ChatGPT|Gemini/i,f);}
 const html=files[0][1];assert.match(html,/content="connect-src 'none'; img-src 'self' data: https:\/\/i\.ytimg\.com;/);assert.equal(html.match(/<meta http-equiv="Content-Security-Policy"[^>]+>/)[0].match(/https?:/g).length,1);for(const m of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g))assert.doesNotMatch(m[1],/^(https?:)?\/\//);});
