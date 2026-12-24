// 간편 변환기(region-match.js) 회귀 테스트: 실제 KOSIS 원본·화면 표로 지역 이름 → e-GIS 코드 연결을 확인
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=path.resolve(__dirname,'../../kosis-egis-tool');
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(T,'vendor/xlsx-0.20.3.full.min.js'),'utf8'),ctx);const X=ctx.XLSX;
const M=require(path.join(T,'region-match.js')),C=require(path.join(T,'core.js'));
const ref=require(path.join(T,'reference.json')),sref=require(path.join(T,'sido-reference.json'));
const F=path.join(__dirname,'fixtures');
const xlsx=f=>{const wb=X.read(new Uint8Array(fs.readFileSync(f)),{type:'array'});const sh=wb.Sheets[wb.SheetNames[0]];return {rows:X.utils.sheet_to_json(sh,{header:1,defval:'',raw:true}),merges:sh['!merges']||[]};};
const run=(rows,merges,choice={})=>{const p=M.parse(rows,ref,sref,{merges});assert.ok(p.ok,p.error);return {p,b:M.build(p,choice)};};
const val=(b,name,sido)=>b.records.find(r=>r.name===name&&(!sido||r.sido_name===sido));
let n=0;const ok=(name,fn)=>{fn();n++;console.log('✓',name);};

const real=fs.readdirSync(path.join(F,'real-2024'));
ok('실제 KOSIS 원본 A(전남 22·코드포함·통합특별시 3단) → 22/22',()=>{const {rows,merges}=xlsx(path.join(F,'real-2024',real.find(n=>n.startsWith('A')&&n.endsWith('.xlsx'))));const {b}=run(rows,merges);
 assert.equal(b.status,'good');assert.equal(b.records.length,22);assert.equal(val(b,'화순군').code,'46790');assert.equal(val(b,'화순군').value,30.9);assert.match(b.column.label,/2024/);});
ok('실제 KOSIS 원본 B(시도 17) → 17/17, 광주·전남 따로',()=>{const {rows,merges}=xlsx(path.join(F,'real-2024',real.find(n=>n.startsWith('B')&&n.endsWith('.xlsx'))));const {b}=run(rows,merges);
 assert.equal(b.level,'sido');assert.equal(b.records.length,17);assert.equal(val(b,'광주광역시').code,'29');assert.equal(val(b,'전라남도').code,'46');});
ok('합계출산율 화면 복사(주석 번호 "2) 세종", 연도 3열) → 17/17, 기본은 가장 최근 연도, 2024열도 고를 수 있음',()=>{const rows=C.parseDelimited(fs.readFileSync(path.join(F,'real-kosis-screen/tfr_sido_default.tsv'),'utf8'));const p0=M.parse(rows,ref,sref);assert.equal(p0.columns.find(c=>c.index===p0.defaultColumn).label,'2025');const c24=p0.columns.find(c=>c.label==='2024').index;const {b}=run(rows,[],{column:c24});
 assert.equal(b.status,'good');assert.equal(b.records.length,17);assert.equal(b.column.label,'2024');assert.equal(val(b,'세종특별자치시').value,1.028);assert.equal(val(b,'서울특별시').value,0.581);});
ok('합계출산율 시군구(조회설정 2레벨, 한 열에 시도·시·구가 차례로) → 252/252, 구 값은 구에 그대로',()=>{const rows=C.parseDelimited(fs.readFileSync(path.join(F,'real-kosis-screen/tfr_sgg_level2.tsv'),'utf8'));const {b}=run(rows,[]);
 assert.equal(b.status,'good');assert.equal(b.records.length,252);assert.equal(b.dup.length,0);assert.equal(b.problems.length,0);
 assert.equal(val(b,'수원시장안구').value,0.713);assert.equal(val(b,'포항시남구').value,0.851);assert.equal(val(b,'창원시진해구').value,0.937);
 assert.equal(val(b,'중구','부산광역시').value,0.361);assert.equal(val(b,'중구','대구광역시').value,1.048);assert.equal(val(b,'군위군').code,'27720');
 const {b:s}=run(rows,[],{level:'sigun'});assert.equal(s.status,'good');assert.equal(s.records.length,229);assert.equal(val(s,'수원시').value,0.786);});
ok('인구증가율형(한 열·시 단위·광주전남 묶음·군위군 두 번·제주 제주시) → 멈추지 않고 시군 229/229',()=>{const rows=C.parseDelimited(fs.readFileSync(path.join(F,'synthetic-popgrowth-structure.tsv'),'utf8'));const {b}=run(rows,[]);
 assert.equal(b.dup.length,0);assert.equal(b.problems.length,0);assert.equal(b.records.length,217);assert.equal(b.cityRows.length,12);assert.ok(!b.notes.some(t=>/의성군/.test(t)));
 const {b:s}=run(rows,[],{level:'sigun'});assert.equal(s.status,'good');assert.equal(s.records.length,229);assert.equal(val(s,'군위군').code,'27720');assert.equal(val(s,'군위군').value,1);assert.equal(val(s,'제주시').code,'50110');});
ok('청년순이동률 기본 화면(1레벨: 시도+전남광주통합특별시만) → 15/17, 광주·전남 빠짐과 레벨 펼치기 안내',()=>{const rows=C.parseDelimited(fs.readFileSync(path.join(F,'real-kosis-screen/youth_default_level1.tsv'),'utf8'));const {b}=run(rows,[]);
 assert.equal(b.level,'sido');assert.equal(b.onlySido,true);assert.equal(b.records.length,15);assert.ok(b.missing.some(m=>m.name==='전라남도'));assert.ok(b.notes.some(t=>/한 레벨 아래/.test(t)));
 assert.match(b.column.label,/청년순이동률\(19~39세\)/);assert.equal(val(b,'서울특별시').value,0.8);});
ok('고용률(반기 2026.1/2, 성별 분류, "서울 종로구"·"수원시"처럼 한 칸) → 월별로 오해하지 않고 시군 코드 연결',()=>{const rows=C.parseDelimited(fs.readFileSync(path.join(F,'real-kosis-screen/employ_half_sample.tsv'),'utf8'));const p=M.parse(rows,ref,sref);
 assert.equal(p.months,0);assert.equal(p.halves,2);assert.equal(p.columns.find(c=>c.index===p.defaultColumn).label,'2026.1/2');assert.equal(p.classes[0].default,'계');
 const b=M.build(p,{level:'sigun'});assert.equal(b.problems.length,0);assert.equal(val(b,'종로구').code,'11110');assert.equal(val(b,'수원시').code,'41110');assert.equal(val(b,'수원시').value,62.4);});
ok('인천의 새 구(제물포구·영종구·서해구·검단구) 줄은 멈추지 않고 빼고 한 줄로 알림',()=>{const rows=[['행정구역별','2026'],['인천광역시','4'],['제물포구','3'],['영종구','2'],['서해구','2'],['검단구','2'],['연수구','3'],['남동구','3']];
 const {b}=run(rows,[],{level:'sgg'});assert.equal(b.problems.length,0);assert.equal(b.records.length,2);assert.equal(b.notes.filter(t=>/인천의 새 구/.test(t)).length,1);});
const op=fs.readFileSync(path.join(F,'real-kosis-screen/oneperson_2025_rows.txt'),'utf8').trim().split('\n').map(l=>l.split(' ').map(x=>x.replace('경남_진해시','경남 진해시')));
const head=[['행정구역별(1)','행정구역별(2)','행정구역별(3)','2025','2025','2025'],['','','','1인가구비율 (A÷B×100) (%)','1인가구 (A) (가구)','일반가구 (B) (가구)']];
ok('세 칸 표에 군위군이 두 줄(대구 값 + 옛 경북 줄은 \'-\') → 중복으로 멈추지 않음',()=>{const rows=[...head,...op];const i=rows.findIndex(r=>r[0]==='경상북도'&&r[1]==='경산시');rows.splice(i+1,0,['경상북도','군위군','소계','-','-','-']);
 const {b}=run(rows,[],{level:'sigun'});assert.equal(b.dup.length,0);assert.equal(b.status,'good');assert.equal(b.records.length,229);assert.equal(val(b,'군위군').value,37.2);});
ok('1인가구비율 전국(통합특별시·일반구 있는 시) → 217/252, 시 12곳 안내',()=>{const {b}=run([...head,...op],[]);
 assert.equal(b.status,'check');assert.equal(b.records.length,217);assert.equal(b.cityRows.length,12);assert.equal(b.problems.length,0);assert.equal(b.dup.length,0);
 assert.equal(val(b,'광주시','경기도').code,'41610');assert.equal(val(b,'세종시').code,'36110');assert.equal(val(b,'군위군').code,'27720');assert.equal(val(b,'화순군').value,38.2);
 assert.ok(b.notes.some(t=>/진해시/.test(t)));assert.equal(val(b,'중구','부산광역시').value,57.5);});
ok('같은 표, 시 값을 구에 칠하기 켜면 252/252',()=>{const {b}=run([...head,...op],[],{cityToGu:true});assert.equal(b.status,'good');assert.equal(b.records.length,252);assert.equal(val(b,'수원시장안구').value,val(b,'수원시영통구').value);});
ok('화면 복사처럼 위 칸이 빈칸이어도 같은 결과',()=>{let prev='';const blank=op.map(r=>{const o=r.slice();if(r[0]===prev)o[0]='';prev=r[0];return o;});const {b}=run([...head,...blank],[]);assert.equal(b.records.length,217);assert.equal(b.problems.length,0);});
ok('지역이 없는 표는 멈추고 이유를 알려줌',()=>{const p=M.parse([['이름','나이'],['가',17]],ref,sref);assert.equal(p.ok,false);});
ok('분류(성별) 열이 있으면 "계"가 기본',()=>{const {rows}=xlsx(path.join(F,'real-2024',real.find(n=>n.startsWith('A')&&n.endsWith('.xlsx'))));const g=[[...rows[0].slice(0,3),'성별(1)',rows[0][3]],[...rows[1].slice(0,3),'',rows[1][3]]];
 for(const r of rows.slice(2))for(const s of ['0 계','1 남자','2 여자'])g.push([...r.slice(0,3),s,s==='0 계'?r[3]:1]);const {p,b}=run(g,[]);assert.equal(p.classes[0].default,'계');assert.equal(val(b,'화순군').value,30.9);assert.equal(b.dup.length,0);});
ok('CSV는 code,name,sido_name,value,item 다섯 열',()=>{const {rows,merges}=xlsx(path.join(F,'real-2024',real.find(n=>n.startsWith('A')&&n.endsWith('.xlsx'))));const {b}=run(rows,merges);const csv=M.toCSV(b);assert.ok(csv.startsWith('\uFEFFcode,name,sido_name,value,item'));assert.equal(csv.trim().split('\r\n').length,23);});
ok('값 열 자동 고르기: 2024·비율 우선, 월별·인원수는 뒤로',()=>{
 const k=M.columnKind;assert.equal(k('2024 · 고령인구비율 (A÷B×100) (%)').rate,true);assert.equal(k('1인가구 (A) (가구)').count,true);assert.equal(k('2026.11').month,true);assert.equal(k('합계출산율').rate,true);
 const cols=['2025 · 1인가구 (A) (가구)','2025 · 1인가구비율 (A÷B×100) (%)','2025 · 일반가구 (B) (가구)'].map((label,i)=>({index:i,label,kind:k(label)}));assert.equal(M.pickColumn(cols).index,1);
 const yrs=['2023','2024','2025'].map((label,i)=>({index:i,label,kind:k(label)}));assert.equal(M.pickColumn(yrs).index,2);assert.equal(M.pickColumn(yrs,'2024').index,1);});
ok('메타정보 시트에서 제목·작성기관·단위 읽기',()=>{const m=M.readMeta([['○ 통계표ID','DT_1YL20631'],['○ 통계표명','고령인구비율(시도/시/군/구)'],['○ 조회기간','[년] 2024~2024  '],['○ 출처','행정안전부(주민과)'],['○ 단위','%']]);
 assert.equal(m.title,'고령인구비율(시도/시/군/구)');assert.equal(m.source,'행정안전부');assert.equal(m.unit,'%');assert.match(m.period,/2024/);});
ok('실제 원본 A의 메타정보 시트도 읽힘',()=>{const wb=X.read(new Uint8Array(fs.readFileSync(path.join(F,'real-2024',real.find(n=>n.startsWith('A')&&n.endsWith('.xlsx'))))),{type:'array'});const ms=wb.SheetNames.find(n=>/메타/.test(n));assert.ok(ms,'메타정보 시트');
 const m=M.readMeta(X.utils.sheet_to_json(wb.Sheets[ms],{header:1,defval:''}));assert.match(m.title,/고령인구비율/);assert.equal(m.source,'행정안전부');});
ok('월별 표는 months로 알려 줌',()=>{const rows=[['행정구역별','2026.07','2026.08'],['전라남도',27.1,27.2],['광주광역시',17.0,17.1]];const p=M.parse(rows,ref,sref);assert.ok(p.ok);assert.equal(p.months,2);});
ok('구로 나뉜 시가 시 값만 있으면 시군 229 지도로 229/229 (비율·인원수 모두)',()=>{const p=M.parse([...head,...op],ref,sref);const b=M.build(p,{level:'sigun'});
 assert.equal(b.status,'good');assert.equal(b.records.length,229);assert.equal(b.expected,229);assert.equal(val(b,'수원시').code,'41110');assert.equal(val(b,'창원시').code,'48120');assert.equal(val(b,'화순군').value,38.2);
 const cnt=M.build(p,{level:'sigun',column:p.columns.find(c=>/가구\)$/.test(c.label)&&/1인가구 \(A\)/.test(c.label)).index});assert.equal(cnt.records.length,229);assert.equal(cnt.status,'good');});
ok('시군 229 기준 코드 = 제공하는 경계 파일 코드',()=>{const idx=M.buildIndex(ref,sref);const L=M.sigunList(idx);const g=JSON.parse(fs.readFileSync(path.join(T,'sigun-2025.geojson'),'utf8'));
 assert.equal(L.length,229);assert.equal(g.features.length,229);const gc=new Set(g.features.map(f=>f.properties.code));assert.ok(L.every(x=>gc.has(x.code)));});
ok('구 값만 있는 표는 시군 229에서 멈추고 252를 권함',()=>{const {rows,merges}=xlsx(path.join(F,'real-2024',real.find(n=>n.startsWith('A')&&n.endsWith('.xlsx'))));const rr=[['시도','시군구','2024'],['경기도','수원시장안구',10],['경기도','수원시권선구',11]];const p=M.parse(rr,ref,sref);const b=M.build(p,{level:'sigun'});assert.equal(b.status,'stop');assert.match(b.problems[0].why,/252/);});
ok('실제 KOSIS 소비실적 원본(시도 17·통계 6열) → 총계·산업·건물·수송·발전·계(발전제외) 6개 열 전체 보존, X·-는 빈칸',()=>{
 const wb=X.read(new Uint8Array(fs.readFileSync(path.join(F,'real-kosis-screen/consumption-2024-sido17-multicol.xlsx'))),{type:'array'});
 const sh=wb.Sheets['데이터'];const rows=X.utils.sheet_to_json(sh,{header:1,defval:'',raw:true});
 const p=M.parse(rows,ref,sref,{merges:sh['!merges']||[]});assert.ok(p.ok,p.error);
 assert.deepEqual(p.columns.map(c=>c.name),['2024 · 총계','2024 · 산업','2024 · 건물','2024 · 수송','2024 · 발전','2024 · 계(발전제외)']);
 assert.equal(p.defaultColumn,p.columns[0].index);
 const b=M.build(p);
 assert.equal(b.status,'check'); // 대표 열(총계)에 X 6곳 → 받을 수 있지만 확인 필요
 assert.equal(b.records.length,17);assert.equal(b.expected,17);assert.equal(b.dup.length,0);assert.equal(b.problems.length,0);
 assert.deepEqual(b.metrics.map(m=>[m.name,m.valid,m.blank,m.x,m.dash]),[['2024 · 총계',11,6,6,0],['2024 · 산업',17,0,0,0],['2024 · 건물',17,0,0,0],['2024 · 수송',17,0,0,0],['2024 · 발전',8,9,6,3],['2024 · 계(발전제외)',17,0,0,0]]);
 const [cTot,cInd,cBld,cTra,cPow,cExc]=p.columns.map(c=>c.index);
 const seoul=val(b,'서울특별시'),daegu=val(b,'대구광역시'),chungnam=val(b,'충청남도');
 assert.equal(seoul.value,'');assert.equal(seoul.raws[cTot],'X');
 assert.deepEqual(seoul.values,{[cTot]:'',[cInd]:370535,[cBld]:1171587,[cTra]:925021,[cPow]:'',[cExc]:2467143});
 assert.equal(daegu.values[cPow],'');assert.equal(daegu.raws[cPow],'-');assert.equal(daegu.values[cTot],1234019);
 assert.equal(chungnam.value,43363291);assert.equal(chungnam.values[cPow],19787106);
 const csv=M.toCSV(b);
 assert.ok(csv.startsWith('\uFEFFcode,name,sido_name,2024 · 총계,2024 · 산업,2024 · 건물,2024 · 수송,2024 · 발전,2024 · 계(발전제외)\r\n'));
 const out=C.parseDelimited(csv.slice(1));assert.equal(out.length,18);assert.equal(out[0].length,9);
 assert.deepEqual(out.find(r=>r[1]==='서울특별시'),['11','서울특별시','서울특별시','','370535','1171587','925021','','2467143']);
 assert.deepEqual(out.find(r=>r[1]==='대구광역시').slice(3),['1234019','1062724','91553','79742','','1234019']);
 // 대표 열을 바꿔도 내보내는 표(모든 열)는 그대로, records[].value만 바뀜
 const b2=M.build(p,{column:cInd});assert.equal(b2.column.name,'2024 · 산업');assert.equal(M.toCSV(b2),M.toCSV(b));assert.equal(val(b2,'서울특별시').value,370535);
 // 구글 시트용 TSV: BOM 없음, CSV와 같은 표(탭 구분)
 const tsv=M.toTSV(b);assert.ok(!tsv.startsWith('\uFEFF'));const tl=tsv.trim().split('\n');assert.equal(tl.length,18);
 assert.equal(tl[0],'code\tname\tsido_name\t2024 · 총계\t2024 · 산업\t2024 · 건물\t2024 · 수송\t2024 · 발전\t2024 · 계(발전제외)');
 assert.deepEqual(tl.find(l=>l.startsWith('11\t')).split('\t'),['11','서울특별시','서울특별시','','370535','1171587','925021','','2467143']);
});
ok('1인가구 표(통계 3열) → CSV에 세 통계 열이 모두 담기고 대표 열을 바꿔도 표가 같음',()=>{
 const {p,b}=run([...head,...op],[],{level:'sigun'});
 assert.deepEqual(b.metrics.map(m=>m.name),['2025 · 1인가구비율 (A÷B×100) (%)','2025 · 1인가구 (A) (가구)','2025 · 일반가구 (B) (가구)']);
 const rows=C.parseDelimited(M.toCSV(b).slice(1));assert.deepEqual(rows[0],['code','name','sido_name','2025 · 1인가구비율 (A÷B×100) (%)','2025 · 1인가구 (A) (가구)','2025 · 일반가구 (B) (가구)']);
 assert.deepEqual(rows.find(r=>r[1]==='수원시'),['41110','수원시','경기도','36.5','186214','510479']);
 const other=M.build(p,{level:'sigun',column:p.columns[2].index});assert.equal(M.toCSV(other),M.toCSV(b));assert.equal(val(other,'수원시').value,510479);
});
ok('다중 열 중복 행: 한쪽만 빈 열은 값이 있는 쪽 채택, 같은 값은 한 줄로',()=>{
 const rows=[['지역별','2024','2024'],['','총계','산업'],['서울특별시','X','100'],['부산광역시',10,'-'],['부산광역시','-',20],['대구광역시',1,2],['대구광역시',1,2]];
 const p=M.parse(rows,ref,sref);assert.ok(p.ok,p.error);const b=M.build(p);
 assert.equal(b.dup.length,0);assert.equal(b.records.length,3);assert.equal(b.status,'check');
 const busan=b.records.find(r=>r.name==='부산광역시');assert.deepEqual([busan.values[p.columns[0].index],busan.values[p.columns[1].index]],[10,20]);
});
ok('다중 열 중복 행: 통계값이 서로 다르거나 비밀보호(X)와 숫자가 겹치면 중단(dup)',()=>{
 const rows=[['지역별','2024','2024'],['','총계','산업'],['서울특별시','X',100],['서울특별시',50,100],['부산광역시',10,20],['부산광역시',10,30]];
 const p=M.parse(rows,ref,sref);assert.ok(p.ok,p.error);const b=M.build(p);
 assert.equal(b.dup.length,2);assert.equal(b.status,'stop');
 assert.ok(b.dup.some(d=>/비밀보호/.test(d.why)));assert.ok(b.dup.some(d=>/서로 달라요/.test(d.why)));
});
ok('열 이름 안전 처리: 예약어·중복·수식 머리글·마침표·40자 초과',()=>{
 const long='가'.repeat(45);
 const rows=[['지역별','value','name','value','=HYPERLINK("x")','2025.2/2',long],['서울특별시',1,2,3,4,5,6],['부산광역시',2,3,4,5,6,7]];
 const p=M.parse(rows,ref,sref);assert.ok(p.ok,p.error);
 assert.deepEqual(p.columns.map(c=>c.name),['value (통계)','name (통계)','value (통계) (2)','값_HYPERLINK(_x_)','2025_2/2','가'.repeat(40)]);
 const b=M.build(p);const out=C.parseDelimited(M.toCSV(b).slice(1));assert.equal(out[0].length,9);assert.equal(out[0][3],'value (통계)');
});
ok('빈칸이 대부분인 통계 열도 숫자·결측 표시가 있으면 전체 표에 포함',()=>{
 const sido=['서울특별시','부산광역시','대구광역시','인천광역시','광주광역시','대전광역시','울산광역시','세종특별자치시','경기도','강원특별자치도','충청북도','충청남도','전북특별자치도','전라남도','경상북도','경상남도','제주특별자치도'];
 const rows=[['지역별','2024','2024'],['','총계','발전'],...sido.map((n,i)=>[n,10+i,i===4?5:''])];
 const p=M.parse(rows,ref,sref);assert.ok(p.ok,p.error);assert.equal(p.columns.length,2);assert.equal(p.columns[1].name,'2024 · 발전');
 const b=M.build(p);assert.equal(b.metrics.length,2);assert.equal(b.metrics[1].valid,1);assert.equal(b.metrics[1].blank,16);assert.equal(b.metrics[1].total,17);
});
ok('숫자도 결측 표시도 아닌 값: 중단하고 어느 지역·행·값 때문인지 돌려줌',()=>{
 const rows=[['시도명','지역명','2024'],['전라남도','목포시','21.2'],['전라남도','화순군','약 30'],['전라남도','나주시','-']];
 const p=M.parse(rows,ref,sref);assert.ok(p.ok,p.error);const b=M.build(p);
 assert.equal(b.status,'stop');assert.deepEqual(b.textValues,[{row:3,name:'화순군',raw:'약 30'}]);
});
// ── 분류가 '행'으로 내려가는 표(연령·성별·시점): 첫 분류만 남기고 나머지를 조용히 버리지 않는지 ──
// 값은 KOSIS 인구총조사 2022(연령 및 성별 인구) 내려받기 원본의 일부
const ageHead=[['행정구역별(읍면동)','연령별','2022','2022','2022'],['행정구역별(읍면동)','연령별','총인구(명)','총인구_남자(명)','총인구_성비']];
const ageRows=[['경상남도','합계',3280829,1664969,103],['','0~4세',88868,45568,105.2],['','5~9세',143430,73834,106.1],['　　　김해시','합계',547313,280568,105.2],['','0~4세',17000,8700,104.8],['','5~9세',27000,13900,106],['　　　산청군','합계',32811,16008,95.3],['','0~4세',500,260,108],['','5~9세',700,360,105]];
const wide=(rows,merges,choice={})=>{const p=M.widen(M.parse(rows,ref,sref,{merges}));assert.ok(p.ok,p.error);return {p,b:M.build(p,choice)};};
ok('지역 칸이 비어 있는 연령별 표(KOSIS 기본 내려받기) → 연령×통계 9열이 모두 CSV에 담김',()=>{
 const {p,b}=wide([...ageHead,...ageRows],[]);assert.equal(p.columns.length,9);assert.equal(b.records.length,2);assert.equal(b.dup.length,0);assert.equal(b.problems.length,0);
 assert.equal(p.columns.find(c=>c.index===p.defaultColumn).label.startsWith('합계 · 2022'),true);
 const out=C.parseDelimited(M.toCSV(b).slice(1));assert.equal(out[0].length,12);const col=out[0].indexOf('0~4세 · 2022 · 총인구(명)');assert.ok(col>2,out[0].join('|'));
 assert.equal(out.find(r=>r[1]==='김해시')[col],'17000');assert.equal(out.find(r=>r[1]==='산청군')[out[0].indexOf('5~9세 · 2022 · 총인구_남자(명)')],'360');});
ok('셀 병합·지역 반복·화면 복사 등 받은 방식이 달라도 연령별 결과가 같음',()=>{
 let q='';const rep=ageRows.map(r=>{const o=r.slice();if(o[0])q=o[0];else o[0]=q;return o;});const merges=[0,3,6].map(i=>({s:{r:i+2,c:0},e:{r:i+4,c:0}}));
 const a=M.toCSV(wide([...ageHead,...ageRows],[]).b);assert.equal(M.toCSV(wide([...ageHead,...rep],[]).b),a);assert.equal(M.toCSV(wide([...ageHead,...ageRows],merges).b),a);});
ok('분류가 지역보다 앞에 있고 아래 칸이 비어 있어도 중복으로 멈추지 않음',()=>{
 const rows=[['산업별','행정구역별','2020'],['산업별','행정구역별','종사자수 (명)'],['광업','경상남도',10],['','김해시',4],['','산청군',6],['제조업','경상남도',30],['','김해시',20],['','산청군',10]];
 const {p,b}=wide(rows,[]);assert.equal(b.dup.length,0);assert.deepEqual(p.columns.map(c=>c.name),['광업 · 2020 · 종사자수 (명)','제조업 · 2020 · 종사자수 (명)']);
 assert.deepEqual(Object.values(val(b,'김해시').values),[4,20]);});
ok('시점이 행으로 내려간 표 → 시점을 통계로 오해하지 않고 연도별 열로, 기본은 가장 최근 해',()=>{
 const rows=[['행정구역별','시점','인구 (명)','세대 (세대)'],['전라남도','2022',10,1],['','2023',11,2],['','2024',12,3],['목포시','2022',1,1],['','2023',2,1],['','2024',3,1],['화순군','2022',4,1],['','2023',5,1],['','2024',6,2]];
 const {p,b}=wide(rows,[]);assert.equal(p.columns.length,6);assert.equal(p.columns.find(c=>c.index===p.defaultColumn).label,'2024 · 인구 (명)');assert.equal(val(b,'화순군').value,6);assert.deepEqual(p.years,['2022','2023','2024']);
 const one=wide([['시점','행정구역별','인구 (명)'],['2024','전라남도',10],['','목포시',3],['','화순군',6]],[]);assert.deepEqual(one.p.columns.map(c=>c.label),['2024 · 인구 (명)']);assert.equal(val(one.b,'화순군').value,6);});
ok('성별×연령처럼 분류가 2개여도 모두 담고, 단위 칸은 이름에 괄호로 붙임',()=>{
 const rows=[['행정구역별','성별','연령별','2024'],...['서울특별시','부산광역시'].flatMap((s,i)=>['계','남자'].flatMap((g,j)=>['합계','0~4세'].map((a,k)=>[j||k?'':s,k?'':g,a,100*(i+1)+10*j+k])))];
 const {p,b}=wide(rows,[]);assert.equal(p.columns.length,4);assert.equal(val(b,'부산광역시').values[p.columns.find(c=>c.label==='남자 · 0~4세 · 2024').index],211);assert.equal(val(b,'서울특별시').value,100);
 const u=wide([['행정구역별','항목','단위','2024'],['서울특별시','인구','명',5],['','세대','세대',2],['부산광역시','인구','명',3],['','세대','세대',1]],[]);assert.deepEqual(u.p.columns.map(c=>c.label),['인구 (명) · 2024','세대 (세대) · 2024']);});
ok('분류가 너무 많으면(80열 초과) 펼치지 않고 분류 고르기로 남기며, 그 사실을 알림',()=>{
 const rows=[['행정구역별','연령별','2024'],...['서울특별시','부산광역시'].flatMap(s=>Array.from({length:101},(_,i)=>[i?'':s,i?i-1+'세':'계',i]))];
 const {p,b}=wide(rows,[]);assert.equal(p.classes.length,1);assert.equal(p.classes[0].values.length,101);assert.equal(p.tooWide,101);assert.equal(b.records.length,2);});
ok('분류를 펼쳐도 같은 지역·같은 분류의 값이 서로 다르면 여전히 중단',()=>{
 const {b}=wide([['행정구역별','성별','2024'],['서울특별시','계',1],['','남자',2],['서울특별시','계',9],['','남자',2],['부산광역시','계',3],['','남자',4]],[]);assert.equal(b.dup.length,1);assert.equal(b.status,'stop');});
ok('구로 나뉜 시(창원시)만 골라 받은 표도 시도 지도로 바뀌지 않음',()=>{
 const p=M.parse([['행정구역(시군구)','2020'],['경상남도',304997],['창원시',105772],['산청군',1094]],ref,sref);assert.equal(p.level,'sgg');const b=M.build(p,{level:'sigun'});assert.deepEqual(b.records.map(r=>r.name),['창원시','산청군']);});
ok('주석 번호는 떼지만 괄호 안 숫자 범위는 자르지 않음',()=>{assert.equal(M.stripCode('제조업(10~34)'),'제조업(10~34)');assert.equal(M.stripCode('청년(19~34)'),'청년(19~34)');assert.equal(M.stripCode('세종특별자치시 2)'),'세종특별자치시');assert.equal(M.stripCode('2) 세종특별자치시'),'세종특별자치시');assert.equal(M.stripCode('강원특별자치도 (1)'),'강원특별자치도');});
// ── 겹치는 이름(중구·동구·서구·남구·북구·강서구·고성군): 소속 시도에 맞게 나누기
const list=(names,cls)=>names.map((n,i)=>[...(Array.isArray(n)?n:[n]),...(cls?[cls]:[]),i+1]);
const byCode=ref.slice().sort((a,b)=>a.code<b.code?-1:1),DUP=/^(중구|동구|서구|남구|북구|강서구|고성군)$/;
ok('겹치는 이름: 시도 열·시도 줄·한 칸 표기 어느 모양이든 소속 시도로 나눔',()=>{
 const A=run([['행정구역(1)','행정구역(2)','2024'],['서울특별시','중구',1],['부산광역시','중구',2],['','서구',3],['대구광역시','중구',4],['','서구',5]],[]).b;
 const B=run([['행정구역','2024'],...list(['서울특별시','종로구','중구','부산광역시','중구','서구','강원특별자치도','고성군','경상남도','고성군'])],[]).b;
 const K=run([['행정구역','2024'],...list(['서울특별시 중구','부산 중구','대구 중구','경남 고성군','강원 고성군'])],[]).b;
 assert.deepEqual([val(A,'중구','서울특별시').value,val(A,'중구','부산광역시').value,val(A,'서구','대구광역시').value],[1,2,5]);
 assert.deepEqual([val(B,'중구','서울특별시').value,val(B,'중구','부산광역시').value,val(B,'고성군','강원특별자치도').value,val(B,'고성군','경상남도').value],[3,5,8,10]);
 assert.deepEqual([val(K,'중구','대구광역시').value,val(K,'고성군','경상남도').value,val(K,'고성군','강원특별자치도').value],[3,4,5]);
 for(const b of [A,B,K])assert.ok(!b.notes.some(t=>/시도 이름이 없/.test(t)));});
ok('겹치는 이름: 시도 이름이 전혀 없는 전국 252 표 → 앞뒤 지역으로 252/252, 확인 안내',()=>{const {b}=run([['시군구','2024'],...byCode.map((r,i)=>[r.name,i+1])],[]);
 assert.equal(b.problems.length,0);assert.equal(b.dup.length,0);assert.equal(b.records.length,252);
 byCode.forEach((r,i)=>assert.equal(b.records.find(x=>x.code===r.code).value,i+1,r.sido_name+' '+r.name));
 assert.equal(b.status,'check');assert.equal(b.notes.filter(t=>/시도 이름이 없/.test(t)).length,1);assert.ok(!b.notes.some(t=>/현재 소속/.test(t)));});
ok('겹치는 이름: 광역시 하나만 시도 없이 있어도 그 시의 구로',()=>{for(const sd of ['11','26','27','28','29','30','31']){const rs=byCode.filter(r=>r.sido===sd);const {b}=run([['시군구','2024'],...rs.map((r,i)=>[r.name,i+1])],[]);
 assert.equal(b.problems.length,0,sd);assert.equal(b.records.length,rs.length);assert.ok(b.records.every(r=>r.code.startsWith(sd)),sd);}});
ok('겹치는 이름: 성별처럼 분류가 줄로 되풀이되는 표도 분류마다 따로 맞춤',()=>{const rs=byCode.filter(r=>r.sido==='26'||r.sido==='27');
 const p=M.widen(M.parse([['시군구','성별','2024'],...rs.map((r,i)=>[r.name,'남자',i+1]),...rs.map((r,i)=>[r.name,'여자',100+i])],ref,sref)),b=M.build(p,{});
 assert.equal(b.problems.length,0);assert.equal(b.dup.length,0);assert.equal(b.records.length,rs.length);const k=rs.findIndex(r=>r.sido==='27'&&r.name==='중구'),v=val(b,'중구','대구광역시');assert.deepEqual(b.metrics.map(m=>v.values[m.index]),[k+1,100+k]);});
ok('겹치는 이름: 앞뒤로도 하나로 정해지지 않으면 짐작하지 않고 멈춤',()=>{
 const a=run([['시군구','2024'],...list(['강동구','중구','해운대구'])],[]).b;assert.equal(a.status,'stop');assert.equal(a.problems.length,1);assert.equal(a.problems[0].source,'중구');
 const c=run([['시군구','2024'],...list(['중구','서구'])],[]).b;assert.equal(c.status,'stop');assert.equal(c.problems.length,2);
 const d=run([['시군구','2024'],...list(['화순군','중구','담양군'])],[]).b;assert.equal(d.status,'stop');assert.equal(d.problems[0].source,'중구');});
console.log(`region-match: ${n} tests passed`);
