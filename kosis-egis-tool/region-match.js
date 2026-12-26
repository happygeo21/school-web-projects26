/* KOSIS 표 → e-GIS 코드 자동 연결 (간편 변환기용).
   KOSIS 지역코드는 쓰지 않고, 지역 이름과 상위 시도 이름으로만 e-GIS 2025 기준표에 맞춥니다.
   - 코드 포함/미포함, 셀 병합 유지/해제, 머리글 1~3줄, XLSX·CSV·화면 복사(탭) 모두 같은 방식으로 읽습니다.
   - 전남광주통합특별시(2026.07~) 같은 묶음 단계는 건너뛰고 그 아래 전라남도·광주광역시로 맞춥니다.
   - 합계·소계·전국 행은 지도에 넣지 않습니다. 값은 복제·배분하지 않습니다.
   - 연령·성별·시점처럼 분류가 '행'으로 내려간 표는 widen()이 분류마다 열로 펼쳐 모두 담습니다.
   브라우저와 Node가 같은 코드를 씁니다. */
(function(root){
'use strict';
const clean=v=>String(v??'').replace(/<br\s*\/?>/gi,' ').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim().normalize('NFC');
const squeeze=v=>clean(v).replace(/\s+/g,'');
const hangul=/[가-힣]/;
const TOTAL=/^(전국|소계|합계|계|총계|전체|합|총합계|시도계|시군구계)$/;
const SIDO_ALIASES={'서울':'서울특별시','서울시':'서울특별시','부산':'부산광역시','부산시':'부산광역시','대구':'대구광역시','대구시':'대구광역시','인천':'인천광역시','인천시':'인천광역시','광주':'광주광역시','대전':'대전광역시','대전시':'대전광역시','울산':'울산광역시','울산시':'울산광역시','세종':'세종특별자치시','세종시':'세종특별자치시','경기':'경기도','강원':'강원특별자치도','강원도':'강원특별자치도','충북':'충청북도','충남':'충청남도','전북':'전북특별자치도','전라북도':'전북특별자치도','전남':'전라남도','경북':'경상북도','경남':'경상남도','제주':'제주특별자치도','제주도':'제주특별자치도'};
// '1236370 화순군', 'Y2024 2024', 'T10 고령인구비율' 처럼 앞에 붙은 코드 떼기
// '2) 세종특별자치시', '세종특별자치시 2)', '주1) 강원' 같은 주석 번호 떼기
// ('제조업(10~34)'·'청년(19~34)'처럼 여는 괄호와 짝인 숫자는 주석이 아니므로 남김)
const stripNote=s=>{const a=s.replace(/^(주\s*)?\(?\d{1,2}\)\s*/,''),b=a.replace(/\s*(주\s*)?\(?\d{1,2}\)$/,'');return ((b.match(/\(/g)||[]).length>(b.match(/\)/g)||[]).length?a:b).replace(/\s*\*+$/,'').trim();};
function stripCode(v){
 const s=stripNote(clean(v));const m=s.match(/^([A-Za-z]{0,6}[0-9][A-Za-z0-9_.\-]*)\s+(.+)$/);
 return m?stripNote(m[2]):s;
}
// '(14210.MT0001 %)' 같은 내부 코드 괄호 → '(%)'
function tidyLabel(v){return (/^(19|20)\d{2}([.\/-]\d{1,2})?\s+/.test(clean(v))?clean(v):stripCode(v)).replace(/\(\s*[A-Za-z0-9_.]*\d[A-Za-z0-9_.]*\s+([^)]*)\)/g,'($1)').replace(/\s+/g,' ').trim();}
const MISSING=/^(|-|–|—|\.|\.\.|\.\.\.|x|X|\*|n\/a|N\/A|NA|미상|해당없음)$/;
function toNumber(v){
 if(typeof v==='number')return Number.isFinite(v)?{value:v,kind:'number'}:{value:'',kind:'invalid'};
 const s=clean(v).replace(/^([0-9.,\-]+)\s*[ep]$/,'$1');
 if(MISSING.test(s))return {value:'',kind:'missing'};
 if(/^-?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/.test(s))return {value:Number(s.replace(/,/g,'')),kind:'number'};
 return {value:'',kind:'text'};
}
function buildIndex(ref,sidoRef){
 const sido=new Map(),sgg=new Map(),byName=new Map(),cities=new Map();
 for(const s of sidoRef){sido.set(squeeze(s.name),s);}
 for(const [a,full] of Object.entries(SIDO_ALIASES)){const s=sidoRef.find(x=>x.name===full);if(s&&!sido.has(squeeze(a)))sido.set(squeeze(a),s);}
 for(const r of ref){
  if(!sgg.has(r.sido_name))sgg.set(r.sido_name,new Map());sgg.get(r.sido_name).set(squeeze(r.name),r);
  const k=squeeze(r.name);if(!byName.has(k))byName.set(k,[]);byName.get(k).push(r);
  const m=r.name.match(/^(.+?시)(.+구)$/);
  if(m&&!ref.some(x=>x.sido===r.sido&&x.name===m[1])){const key=r.sido_name+'|'+m[1];if(!cities.has(key))cities.set(key,[]);cities.get(key).push(r);}
 }
 // 짧은 이름: '세종특별자치시'는 시군구 기준표에서 '세종시'
 return {sido,sgg,byName,cities,ref,sidoRef};
}
function tokenType(idx,t){
 const k=squeeze(t);if(!k)return 'empty';
 if(TOTAL.test(k))return 'total';
 if(idx.sido.has(k))return 'sido';
 if(/통합특별시$/.test(k))return 'wrapper';
 if(/^(시|군|구|읍|면|동|도)부$/.test(k))return 'other';
 if(idx.byName.has(k))return 'place';
 for(const key of idx.cities.keys())if(key.endsWith('|'+t)||key.split('|')[1]===k)return 'city';
 return hangul.test(k)?'text':'other';
}
// 한 행의 지역 칸들 → 시도/시군구 판정
function resolveRow(idx,cells,context,cityCtx){
 const tokens=[];
 for(const c of cells){const t=stripCode(c);if(!t)continue;
  // '전라남도 화순군'처럼 한 칸에 시도+시군구
  const sp=t.split(' ');if(sp.length>1&&idx.sido.has(squeeze(sp[0]))&&!idx.sido.has(squeeze(t))){tokens.push(sp[0]);tokens.push(sp.slice(1).join(''));}
  else tokens.push(t);}
 let sido=null;const places=[];let sawTotal=false,sawWrapper=false;
 for(const t of tokens){const ty=tokenType(idx,t);
  if(ty==='total'){sawTotal=true;continue;}
  if(ty==='wrapper'){sawWrapper=true;continue;}
  if(ty==='sido'&&!places.length){sido=idx.sido.get(squeeze(t));continue;}
  if(ty==='sido'&&(places.length||sido)){if(idx.byName.has(squeeze(t)))places.push(t);continue;}
  places.push(t);}
 if(!places.length){
  if(sido)return {kind:'sido',sido,tokens};
  return {kind:'aggregate',tokens,reason:sawWrapper?'통합특별시 합계':'전국·합계'};
 }
 const s=sido||context;const joined=squeeze(places.join('')),last=squeeze(places[places.length-1]);
 const tryIn=(name)=>{if(!name)return null;const m=idx.sgg.get(name.name);return m?(m.get(joined)||m.get(last)||(squeeze(name.name)==='세종특별자치시'&&/^세종/.test(joined)?m.get('세종시'):null)):null;};
 let hit=tryIn(s);
 if(hit)return {kind:'sgg',rec:hit,sido:s,tokens,usedContext:!sido};
 // 한 열짜리 표(예: 합계출산율): '수원시' 다음 줄의 '장안구'는 수원시장안구
 const cs=cityCtx&&(!s||cityCtx.sido===s.name)?idx.sido.get(squeeze(cityCtx.sido)):null;
 if(cs){const m=idx.sgg.get(cs.name);const g=m&&m.get(squeeze(cityCtx.city)+joined);if(g)return {kind:'sgg',rec:g,sido:cs,tokens,usedContext:true,viaCity:true};}
 if(s&&idx.cities.has(s.name+'|'+places.join(''))&&places.length===1)return {kind:'city',sido:s,city:places[0],children:idx.cities.get(s.name+'|'+places[0]),tokens};
 if(s&&places.length===1&&idx.cities.has(s.name+'|'+places[0]))return {kind:'city',sido:s,city:places[0],children:idx.cities.get(s.name+'|'+places[0]),tokens};
 // 구로 나뉜 시 이름만(예: 고용률 표의 '수원시'): 전국에 하나뿐이면 그 시로
 if(places.length===1){const ks=[...idx.cities.keys()].filter(k=>k.split('|')[1]===squeeze(places[0])||k.split('|')[1]===places[0]);
  if(ks.length===1){const sd=idx.sido.get(squeeze(ks[0].split('|')[0]));return {kind:'city',sido:sd,city:ks[0].split('|')[1],children:idx.cities.get(ks[0]),tokens};}}
 // 시도 없이 이름만: 전국에 하나뿐인 이름만 허용 (중구·고성군 등은 멈춤)
 const cand=idx.byName.get(joined)||idx.byName.get(last)||[];
 if(cand.length===1){
  const r=cand[0];const moved=s&&s.name!==r.sido_name;
  return {kind:'sgg',rec:r,sido:idx.sido.get(squeeze(r.sido_name)),tokens,usedContext:false,note:moved?`${s.name} 아래에 있던 ${r.name}을(를) 현재 소속(${r.sido_name})으로 맞춤`:''};
 }
 if(cand.length>1)return {kind:'ambiguous',tokens,candidates:cand,reason:'같은 이름이 여러 시도에 있어요'};
 return {kind:'unknown',tokens};
}
// 시도 이름이 없는 표에서 겹치는 이름(중구·동구·서구·남구·북구·강서구·고성군)의 소속 찾기.
// 소속이 확실한 앞뒤 지역 사이를 시도 순서대로 채워 봅니다(앞 시도 → 사이에 낀 시도 → 뒤 시도, 같은 구는 한 번만).
// 가능한 모든 방법에서 소속이 같은 곳만 붙이고, 둘 이상 가능하면 그대로 두어 build()가 멈추고 알립니다.
function settleNames(idx,rows){
 const groups=new Map(),order=idx.sidoRef.map(x=>x.name);
 for(const x of rows){const k=JSON.stringify(x.cls);if(!groups.has(k))groups.set(k,[[]]);const g=groups.get(k);
  if(!x.soft){if(g[g.length-1].length)g.push([]);continue;}
  if(x.res.kind==='ambiguous'||((x.res.kind==='sgg'||x.res.kind==='city')&&x.res.sido))g[g.length-1].push(x);}
 for(const seg of [...groups.values()].flat()){
  const used=new Set(seg.filter(x=>x.res.kind==='sgg').map(x=>x.res.rec.code));
  for(let again=true;again;){again=false;
   for(let i=0;i<seg.length;i++){if(seg[i].res.kind!=='ambiguous')continue;
    let j=i;while(j<seg.length&&seg[j].res.kind==='ambiguous')j++;
    const run=seg.slice(i,j),at=x=>x?order.indexOf(x.res.sido.name):-1,l=at(seg[i-1]),r=at(seg[j]);
    let path=l<0||r<0||l===r?[l<0?r:l]:l<r?order.map((_,n)=>n).slice(l,r+1):order.map((_,n)=>n).slice(r,l+1).reverse();path=path.filter(n=>n>=0).map(n=>order[n]);
    const seen=run.map(()=>new Set()),pick=[];let ways=0;
    const walk=(n,from)=>{if(ways>4000)return;if(n===run.length){ways++;pick.forEach((rec,q)=>seen[q].add(rec));return;}
     for(let q=from;q<path.length;q++){const rec=run[n].res.candidates.find(c=>c.sido_name===path[q]);if(!rec||used.has(rec.code)||pick.includes(rec))continue;pick.push(rec);walk(n+1,q);pick.pop();}};
    walk(0,0);
    if(ways<=4000)run.forEach((x,n)=>{if(seen[n].size!==1)return;const rec=[...seen[n]][0];
     x.res={kind:'sgg',rec,sido:idx.sido.get(squeeze(rec.sido_name)),tokens:x.res.tokens,usedContext:true,inferred:true};used.add(rec.code);again=true;});
    i=j;}}}
}
// 값 열의 성격: 비율·평균이면 시 값을 구에 칠해도 되고, 인원수·합계면 안 됨
const RATE=/(율(?=$|[\s(·)%,])|%|‰|지수|평균|밀도|비중|자립도|당(?=$|[\s(·)])|1인당|천명당|만명당)/;
const COUNT=/(\((명|가구|세대|개|건|원|천원|백만원|호|대|㎡|천㎡|ha|km²)\)|인구수|가구수|사업체수|종사자수|(^|\s)수(?=$|[\s(]))/;
const MONTH=/((19|20)\d{2})\s*[.\-/년]\s*(0?[1-9]|1[0-2])(\s*월)?(?!\d)/;
const HALF=/(19|20)\d{2}\s*[.\-]?\s*([12]\s*\/\s*2|상반기|하반기)/; // 반기 자료(2026.1/2)는 월별이 아님
const YEAR=/(^|\D)((19|20)\d{2})(\D|$)/;
function columnKind(label){const l=String(label||'');return {rate:RATE.test(l)&&!/\((명|가구|개|건)\)/.test(l),count:COUNT.test(l)&&!RATE.test(l),month:!HALF.test(l)&&MONTH.test(l),half:HALF.test(l),year:(l.match(YEAR)||[])[2]||''};}
// CSV·구글 시트에서 안전한 고유 통계 열 이름 (한글·공백·가운데점·괄호는 유지)
const RESERVED_FIELDS=/^(code|name|sido_name|value|item|__proto__|constructor|prototype)$/i;
function makeFieldName(label,index,used){
 const chars=clean(label).normalize('NFC').replace(/[\t\r\n]+/g,' ').replace(/[,."\[\]'`]/g,'_').replace(/_+/g,'_').replace(/^[_\s]+|[_\s]+$/g,'');
 let s=chars||('열'+(index+1));
 if(/^[=+\-@]/.test(s))s='값_'+s.replace(/^[=+\-@\s]+/,'');
 if(RESERVED_FIELDS.test(s))s+=' (통계)';
 if(Array.from(s).length>40)s=Array.from(s).slice(0,40).join('').trim();
 let name=s,n=2;
 while(used.has(name)){const suffix=' ('+(n++)+')';name=Array.from(s).slice(0,40-Array.from(suffix).length).join('').trim()+suffix;}
 used.add(name);return name;
}
// 연도는 정해 두지 않음: 표에 있는 가장 최근 연간 값을 먼저 고름(바꿀 수 있음)
function pickColumn(columns,prefer){
 if(!prefer){const ys=columns.map(c=>columnKind(c.label)).filter(k=>k.year&&!k.month).map(k=>k.year).sort();prefer=ys[ys.length-1]||'';}
 let best=null,bs=-1e9;columns.forEach((c,i)=>{const k=columnKind(c.label);let s=-i*0.01;if(k.year===prefer)s+=4;if(k.month)s-=3;if(k.rate)s+=2;if(k.count)s-=1;if(s>bs){bs=s;best=c;}});return best||columns[0];}
// KOSIS 엑셀 '메타정보' 시트 → 표 이름·출처·기간·단위
function readMeta(rows){const m={};for(const r of rows||[]){const k=clean(r[0]).replace(/^○\s*/,''),v=clean(r[1]);if(!v)continue;if(k==='통계표명')m.title=v;else if(k==='출처')m.source=v.replace(/\(.*?\)$/,'').trim();else if(k==='조회기간')m.period=v;else if(k==='단위')m.unit=v;else if(k==='통계표ID')m.id=v;}return m;}
function transpose(rows){const w=Math.max(0,...rows.map(r=>r.length));return Array.from({length:w},(_,c)=>rows.map(r=>r[c]??''));}
function fillMerges(rows,merges){
 const out=rows.map(r=>r.slice());
 for(const m of merges||[])for(let r=m.s.r;r<=m.e.r;r++)for(let c=m.s.c;c<=m.e.c;c++){if(!out[r])out[r]=[];if(r!==m.s.r||c!==m.s.c)out[r][c]=out[m.s.r][m.s.c];}
 return out;
}
// 행으로 내려간 연도 칸('시점')은 통계값이 아니라 분류입니다.
const PERIOD_HEAD=/^(시점|시기|기간|연도|년도|기준연도|기준년도|조사연도|조사년도)(\(\d\))?$/;
const isPeriodCol=(grid,c,end)=>grid.slice(0,end).some(r=>PERIOD_HEAD.test(squeeze(r[c])));
// KOSIS 엑셀은 같은 지역·분류가 이어지면 아래 칸을 비워 둡니다. 오른쪽 이름 칸에 글자가 있고 값이 있는 줄만 바로 위 이름으로 채웁니다.
function fillLabels(idx,grid,first){
 const width=Math.max(0,...grid.map(r=>r.length)),body=grid.slice(first);let V=0;
 for(;V<width;V++){if(isPeriodCol(grid,V,first))continue;let num=0,any=0;for(const r of body){const v=r[V];if(clean(v)==='')continue;any++;if(toNumber(v).kind!=='text')num++;}if(any&&num>=any*0.5)break;}
 if(!V||V===width)return;
 const prev=Array(V).fill('');
 for(let i=0;i<grid.length;i++){const r=grid[i];
  if(!r.slice(V).some(v=>toNumber(v).kind==='number'||clean(v)!==''&&MISSING.test(clean(v))))continue;
  if(i<first&&!r.slice(0,V).some(v=>{const ty=tokenType(idx,stripCode(v));return ty==='total'||ty==='sido'||ty==='wrapper';}))continue;
  for(let c=0;c<V;c++){
   if(clean(r[c])!==''){prev[c]=r[c];for(let k=c+1;k<V;k++)prev[k]='';}
   else if(prev[c]!==''&&r.slice(c+1,V).some(v=>clean(v)!==''))r[c]=prev[c];}}
}
function analyzeGrid(idx,rows){
 const width=Math.max(0,...rows.map(r=>r.length));
 const isRegionCell=v=>{const t=stripCode(v);if(!t)return false;const ty=tokenType(idx,t.split(' ')[0])==='sido'?'sido':tokenType(idx,t);return ty==='sido'||ty==='place'||ty==='wrapper'||ty==='city'||(ty==='total'&&false);};
 const regionRow=r=>r.some(isRegionCell);
 const dataRows=[];rows.forEach((r,i)=>{if(regionRow(r))dataRows.push(i);});
 return {width,dataRows,score:dataRows.length};
}
function parse(rows,ref,sidoRef,options={}){
 const idx=options.index||buildIndex(ref,sidoRef);
 let grid=fillMerges(rows,options.merges).map(r=>r.map(v=>typeof v==='number'?v:clean(v)));
 grid=grid.filter(r=>r.some(v=>v!==''));
 let a=analyzeGrid(idx,grid);const t=transpose(grid),b=analyzeGrid(idx,t);
 let transposed=false;if(b.score>a.score*1.5&&b.score>=2){grid=t;a=b;transposed=true;}
 if(!a.dataRows.length)return {ok:false,error:'표에서 시도나 시군구 이름을 찾지 못했어요. KOSIS에서 지역(행정구역)이 들어 있는 표인지 확인하세요.'};
 let first=a.dataRows[0];
 fillLabels(idx,grid,first);a=analyzeGrid(idx,grid);first=a.dataRows[0];
 const periodCols=new Set(Array.from({length:a.width},(_,c)=>c).filter(c=>isPeriodCol(grid,c,first)));
 // 지역 열: 데이터 행 절반 이상에서 지역 이름이 나오는 열
 const dataSet=a.dataRows.map(i=>grid[i]);const W=a.width;
 const colStats=Array.from({length:W},(_,c)=>{let region=0,num=0,text=0,total=0,empty=0;
  for(const r of dataSet){const v=r[c];const t=stripCode(v);if(v===''||v===undefined){empty++;continue;}
   const n=toNumber(v);if(n.kind==='number'||n.kind==='missing'&&typeof v!=='number'&&MISSING.test(clean(v))&&!hangul.test(clean(v)))num++;
   let ty=tokenType(idx,t);const sp=t.split(' ');if((ty==='text'||ty==='other')&&sp.length>1&&idx.sido.has(squeeze(sp[0])))ty='place'; // '서울 종로구'처럼 한 칸에 시도+이름
   if(ty==='sido'||ty==='place'||ty==='wrapper'||ty==='city')region++;else if(ty==='total')total++;else if(hangul.test(t))text++;}
  return {c,region,num,text,total,empty};});
 const n=dataSet.length;
 const regionCols=colStats.filter(s=>s.region>=Math.max(1,n*0.3)||(s.region>0&&s.region+s.total>=n*0.6)||(s.region>=2&&s.region>=s.text*2&&s.num===0&&s.region+s.total+s.empty>=n*0.8)).map(s=>s.c);
 const classCols=colStats.filter(s=>!regionCols.includes(s.c)&&(periodCols.has(s.c)||s.text+s.total>=n*0.6&&s.num<n*0.3)).map(s=>s.c);
 const valueCols=colStats.filter(s=>!regionCols.includes(s.c)&&!classCols.includes(s.c)&&(s.num>=Math.max(1,n*0.5)||(s.num>=1&&s.text===0))).map(s=>s.c);
 if(!valueCols.length)return {ok:false,error:'숫자가 들어 있는 열을 찾지 못했어요. 통계값이 있는 표를 넣어 주세요.'};
 // 첫 데이터 행: 지역 열에 지역·합계 이름이 있고 값 열에 숫자가 있는 첫 행 ('전국' 행도 데이터로 봄)
 const isNum=v=>toNumber(v).kind==='number';
 for(let i=0;i<=first;i++){const r=grid[i];if(regionCols.some(c=>{const ty=tokenType(idx,stripCode(r[c]).split(' ')[0]);return ty==='total'||ty==='sido'||ty==='place'||ty==='wrapper'||ty==='city';})&&valueCols.some(c=>isNum(r[c]))){first=i;break;}}
 // 머리글: 첫 데이터 행 위의 줄(최대 4줄)
 let headStart=first;while(headStart>0&&first-headStart<4&&grid[headStart-1].some((v,c)=>valueCols.includes(c)&&clean(v)!==''))headStart--;
 const headRows=grid.slice(headStart,first);
 const label=c=>{const parts=[];for(const r of headRows){const v=tidyLabel(r[c]);if(v&&!parts.includes(v)&&!/행정구역별|^지역$|시도별|시군구별/.test(v))parts.push(v);}return parts.join(' · ')||('값 '+(c+1));};
 const columns=valueCols.map(c=>({index:c,label:label(c)}));
 const classes=classCols.map(c=>{const values=[...new Set(dataSet.map(r=>stripCode(r[c])).filter(Boolean))];const period=periodCols.has(c),def=period?values.slice().sort().pop():values.find(v=>TOTAL.test(squeeze(v)))||values[0];return {index:c,label:label(c).replace(/^값 \d+$/,'분류'),values,default:def,period};});
 // 행 판정
 let context=null,cityCtx=null;const rowsOut=[];
 for(let i=first;i<grid.length;i++){
  const r=grid[i];const cells=regionCols.map(c=>r[c]);if(!cells.some(v=>clean(v)))continue;
  // context는 표에 적힌 시도 줄·시도 칸에서만 가져옵니다. 이름만 보고 알아낸 시도는 다음 줄로 이어 쓰지 않습니다(강동구 다음 중구 ≠ 서울 중구).
  const named=cells.map(c=>stripCode(c)).filter(Boolean),ownSido=named.find(t=>idx.sido.has(squeeze(t))),inCell=!ownSido&&named.some(t=>idx.sido.has(squeeze(t.split(' ')[0])));
  const res=resolveRow(idx,cells,context,cityCtx);
  const was=context,sejong=res.kind==='sido'&&squeeze(res.sido.name)==='세종특별자치시'; // 세종은 아래에 구·군이 없어 다음 줄로 이어 쓰지 않음
  if(res.kind==='sido')context=sejong?null:res.sido;
  else if(ownSido&&res.sido&&!res.note)context=res.sido; // 옛 소속에서 옮겨 맞춘 줄은 시도 흐름을 바꾸지 않음
  else if(inCell&&context&&res.sido&&res.sido.name!==context.name)context=null; // '서울 종로구'처럼 한 칸에 적힌 시도는 그 줄에만 씀
  const soft=sejong?!was:!context&&!ownSido;
  if(res.kind==='city')cityCtx={sido:res.sido.name,city:res.city};else if(!res.viaCity)cityCtx=null;
  rowsOut.push({soft,row:i+1+(options.rowOffset||0),source:cells.map(stripCode).filter(Boolean).join(' › '),res,cls:Object.fromEntries(classes.map(k=>[k.index,stripCode(r[k.index])])),values:Object.fromEntries(columns.map(k=>[k.index,r[k.index]]))});
 }
 settleNames(idx,rowsOut);
 const counts={same:rowsOut.filter(x=>x.res.kind==='ambiguous').length,sgg:rowsOut.filter(x=>x.res.kind==='sgg').length,city:rowsOut.filter(x=>x.res.kind==='city').length,sido:rowsOut.filter(x=>x.res.kind==='sido').length};
 const level=options.level||(counts.sgg+counts.city+counts.same>=Math.max(2,counts.sido)?'sgg':'sido');
 const {years,months,halves}=describeColumns(columns);
 const pick=pickColumn(columns,options.preferYear);
 return {ok:true,defaultColumn:pick.index,years,months,halves,index:idx,transposed,regionCols,classes,columns,rows:rowsOut,counts,level,headerRows:headRows.length};
}
// 열 이름·성격(연도·월별·반기) 정리
function describeColumns(columns){
 const used=new Set();columns.forEach((c,i)=>{c.kind=columnKind(c.label);c.name=makeFieldName(c.label,i,used);});
 return {years:[...new Set(columns.map(c=>c.kind.year).filter(Boolean))],months:columns.filter(c=>c.kind.month).length,halves:columns.filter(c=>c.kind.half).length};
}
// 행으로 내려간 분류(연령·성별·시점 등)를 열로 펼칩니다: '0~4세' 행 → '0~4세 · 2024 · 인구' 열.
// 펼친 열이 max개를 넘으면 그대로 두고 tooWide에 필요한 열 수를 남깁니다(화면에서 분류를 하나 고름).
function widen(parsed,options={}){
 if(!parsed||!parsed.ok||!parsed.classes.length)return parsed;
 const max=options.max||80,classes=parsed.classes,isUnit=k=>/^단위/.test(squeeze(k.label));
 const combos=[],byKey=new Map(),keyOf=cls=>classes.map(k=>cls[k.index]??'').join('\u0001');
 for(const x of parsed.rows){const key=keyOf(x.cls);if(byKey.has(key))continue;byKey.set(key,combos.length);combos.push(x.cls);}
 const total=combos.length*parsed.columns.length;
 if(total>max)return {...parsed,tooWide:total};
 const defKey=classes.map(k=>k.default).join('\u0001');let defCombo=byKey.has(defKey)?byKey.get(defKey):0;
 const columns=[];
 combos.forEach((cls,ci)=>{
  const parts=classes.filter(k=>!isUnit(k)&&!(k.values.length===1&&TOTAL.test(squeeze(k.values[0])))).map(k=>cls[k.index]).filter(Boolean);
  const unit=classes.filter(isUnit).map(k=>cls[k.index]).filter(Boolean)[0]||'';
  for(const c of parsed.columns){
   let ps=parts.slice(),own=/^값 \d+$/.test(c.label)?'':c.label;
   if(unit&&!`${ps.join(' ')} ${own}`.includes(`(${unit})`)){if(ps.length)ps[ps.length-1]+=` (${unit})`;else own=own?`${own} (${unit})`:unit;}
   columns.push({index:columns.length,label:[...ps,own].filter(Boolean).join(' · ')||c.label,from:{combo:ci,column:c.index}});}});
 const at=(ci,col)=>columns.find(k=>k.from.combo===ci&&k.from.column===col).index;
 // 같은 지역의 분류 행을 한 줄로 모음. 같은 분류가 또 나오면 새 줄로 남겨 build()의 중복 검사를 그대로 받음
 const keyRow=x=>{const r=x.res;return r.kind==='sgg'?'g'+r.rec.code:r.kind==='sido'?'s'+r.sido.code:r.kind==='city'?'c'+r.sido.name+r.city:r.kind+x.source;};
 const groups=new Map(),rows=[];
 for(const x of parsed.rows){const ci=byKey.get(keyOf(x.cls)),k=keyRow(x);if(!groups.has(k))groups.set(k,[]);
  let g=groups.get(k).find(o=>!o.seen.has(ci));
  if(!g){g={row:{row:x.row,source:x.source,res:x.res,cls:{},values:Object.fromEntries(columns.map(c=>[c.index,'']))},seen:new Set()};groups.get(k).push(g);rows.push(g.row);}
  g.seen.add(ci);for(const c of parsed.columns)g.row.values[at(ci,c.index)]=x.values[c.index];}
 const {years,months,halves}=describeColumns(columns);
 const pivoted=classes.filter(k=>k.values.length>1&&!isUnit(k)).map(k=>({label:k.label,count:k.values.length,period:!!k.period}));
 return {...parsed,classes:[],columns,rows,years,months,halves,defaultColumn:at(defCombo,parsed.defaultColumn),pivoted};
}
// 지도용 결과 만들기
// 구로 나뉜 시: 구 → 시 (시 코드는 앞 4자리 + 0, 행정표준코드)
function cityOf(idx,rec){const m=rec&&rec.name.match(/^(.+?시)(.+구)$/);if(!m||!idx.cities.has(rec.sido_name+'|'+m[1]))return null;return {code:rec.code.slice(0,4)+'0',name:m[1],sido_name:rec.sido_name,sido:rec.sido};}
function sigunList(idx){if(idx._sigun)return idx._sigun;const out=[],seen=new Set();for(const r of idx.ref){const c=cityOf(idx,r);const k=c||r;if(seen.has(k.code))continue;seen.add(k.code);out.push({code:k.code,name:k.name,sido_name:k.sido_name,sido:r.sido});}return idx._sigun=out;}
// 비밀보호 기호(X): 다른 값과 겹치면 임의로 합치지 않고 중단합니다.
function isSuppressedRaw(v){return /^[xX]$/.test(clean(v));}
function build(parsed,choice={}){
 const idx=parsed.index,level=choice.level||parsed.level,col=choice.column??parsed.defaultColumn;
 const filters=Object.assign(Object.fromEntries(parsed.classes.map(k=>[k.index,k.default])),choice.filters||{});
 const colInfo=parsed.columns.find(c=>c.index===col);
 const metrics=parsed.columns.map((c,i)=>({index:c.index,label:c.label,name:c.name||('열'+(i+1)),kind:c.kind}));
 const chosen=Math.max(0,metrics.findIndex(m=>m.index===col));
 const cellsOf=x=>metrics.map(m=>{const raw=clean(x.values[m.index]);const n=toNumber(x.values[m.index]);return {raw,kind:n.kind,value:n.kind==='number'?n.value:''};});
 const recOf=(rec,cells,extra)=>{const c=cells[chosen],values={},kinds={},raws={};metrics.forEach((m,i)=>{values[m.index]=cells[i].value;kinds[m.index]=cells[i].kind;raws[m.index]=cells[i].raw;});return {...rec,value:c.value,raw:c.raw,kind:c.kind,values,kinds,raws,...extra};};
 // 같은 지역이 두 번 나오면 열별로 비교: 한쪽만 결측이면 값이 있는 쪽 채택, 둘 다 값이 있는데 다르면 중단(dup).
 const mergeInto=(prev,cells)=>{let changed=false;
  for(let i=0;i<metrics.length;i++){const k=metrics[i].index,c=cells[i],pKind=prev.kinds[k],pRaw=prev.raws[k],pVal=prev.values[k];const pMiss=pKind==='missing',cMiss=c.kind==='missing';
   if(pMiss&&cMiss)continue;
   if(pMiss&&!cMiss){if(isSuppressedRaw(pRaw))return 'dupX';prev.values[k]=c.value;prev.kinds[k]=c.kind;prev.raws[k]=c.raw;changed=true;continue;}
   if(!pMiss&&cMiss){if(isSuppressedRaw(c.raw))return 'dupX';continue;}
   const same=(pKind==='number'&&c.kind==='number')?pVal===c.value:(pRaw===c.raw&&pKind===c.kind);
   if(!same)return 'dup';
  }
  if(!changed)return 'skip';
  prev.value=prev.values[col];prev.raw=prev.raws[col];prev.kind=prev.kinds[col];
  return 'merged';
 };
 const keep=parsed.rows.filter(x=>parsed.classes.every(k=>x.cls[k.index]===filters[k.index]));
 const out=new Map(),problems=[],dup=[],skipped=[],cityRows=[],notes=[],guSeen=new Set(),newGu=[];
 const sggSet=new Set(keep.filter(x=>x.res.kind==='sgg').map(x=>x.res.rec.code));
 for(const x of keep){const r=x.res;const cells=cellsOf(x);
  let rec=null;
  if(level==='sido'){
   if(r.kind==='sido')rec={code:r.sido.code,name:r.sido.name,sido_name:r.sido.name};
   else if(r.kind==='aggregate'){skipped.push(x);continue;}
   else continue; // 시군구 행은 시도 지도에서 쓰지 않음
  }else if(level==='sigun'){
   if(r.kind==='sgg'){const c=cityOf(idx,r.rec);if(c){guSeen.add(c.code);continue;}rec={code:r.rec.code,name:r.rec.name,sido_name:r.rec.sido_name};}
   else if(r.kind==='city'){const c=cityOf(idx,r.children[0]);rec={code:c.code,name:c.name,sido_name:c.sido_name};}
   else if(r.kind==='sido'&&squeeze(r.sido.name)==='세종특별자치시'){const s=idx.ref.find(z=>z.sido==='36');if(s&&!sggSet.has(s.code))rec={code:s.code,name:s.name,sido_name:s.sido_name};else{skipped.push(x);continue;}}
   else if(r.kind==='sido'||r.kind==='aggregate'){skipped.push(x);continue;}
  }else{
   if(r.kind==='sgg')rec={code:r.rec.code,name:r.rec.name,sido_name:r.rec.sido_name};
   else if(r.kind==='sido'&&squeeze(r.sido.name)==='세종특별자치시'){const s=idx.ref.find(z=>z.sido==='36');if(s&&!sggSet.has(s.code))rec={code:s.code,name:s.name,sido_name:s.sido_name};else{skipped.push(x);continue;}}
   else if(r.kind==='sido'||r.kind==='aggregate'){skipped.push(x);continue;}
   else if(r.kind==='city'){const hasGu=r.children.some(c=>sggSet.has(c.code));if(hasGu){skipped.push(x);continue;}
    if(choice.cityToGu){for(const ch of r.children){if(out.has(ch.code))continue;out.set(ch.code,recOf({code:ch.code,name:ch.name,sido_name:ch.sido_name},cells,{row:x.row,source:x.source+' (시 값)',fromCity:r.city}));}cityRows.push({row:x.row,city:r.city,sido:r.sido.name,children:r.children.map(c=>c.name),filled:true});continue;}
    cityRows.push({row:x.row,city:r.city,sido:r.sido.name,children:r.children.map(c=>c.name)});continue;}
  }
  if(!rec&&r.kind==='unknown'&&cells.every(c=>c.kind==='missing')){skipped.push(x);notes.push(`${x.source}: 값이 없는 옛 지역이라 뺐어요`);continue;}
  // 인천의 새 구(제물포구 등)는 2025년 지도에 없음 → 멈추지 않고 빼고 한 줄로 알림
  if(!rec&&r.kind==='unknown'&&/(제물포구|영종구|서해구|검단구)$/.test(x.source)){skipped.push(x);newGu.push(x.source);continue;}
  if(!rec){problems.push({row:x.row,source:x.source,why:r.kind==='ambiguous'?'같은 이름이 여러 시도에 있어 어느 곳인지 몰라요':'기준표에서 찾지 못했어요'});continue;}
  if(out.has(rec.code)){const prev=out.get(rec.code);
   // 같은 값이 두 번(세종특별자치시·세종시), 또는 한쪽이 빈 값(군위군: 옛 소속 경북 줄은 '-')이면 문제 아님
   const res=mergeInto(prev,cells);
   if(res==='dup'){dup.push({row:x.row,name:rec.name,why:'같은 지역의 통계값이 서로 달라요'});}
   else if(res==='dupX'){dup.push({row:x.row,name:rec.name,why:'비밀보호(X) 값과 다른 값이 겹쳐요'});}
   continue;}
  if(r.note)notes.push(r.note);
  out.set(rec.code,recOf(rec,cells,{row:x.row,source:x.source}));
 }
 // 시도 이름이 없어 앞뒤 지역으로 소속을 정한 곳은 학생이 확인하도록 한 줄로 알림
 const inferred=new Map();for(const x of keep)if(level!=='sido'&&x.res.inferred){const k=x.res.rec.sido_name;if(!inferred.has(k))inferred.set(k,new Set());inferred.get(k).add(x.res.rec.name);}
 if(inferred.size)notes.unshift(`표에 시도 이름이 없어서 이름이 겹치는 곳은 앞뒤 지역을 보고 소속을 정했어요: ${[...inferred].map(([k,v])=>`${k}(${[...v].join('·')})`).join(', ')}. 맞는지 확인하세요`);
 if(newGu.length)notes.push(`인천의 새 구(${[...new Set(newGu)].join('·')})는 2025년 지도에 없어서 뺐어요. 그 줄의 값은 지도에 칠해지지 않아요`);
 const records=[...out.values()];
 // 기대 지역 수
 const sidos=[...new Set(records.map(r=>r.sido_name))];
 let expected=[];
 const base=level==='sigun'?sigunList(idx):idx.ref;
 if(level==='sido')expected=idx.sidoRef.map(s=>({code:s.code,name:s.name,sido_name:s.name}));
 else if(sidos.length>=10)expected=base;
 else expected=base.filter(r=>sidos.includes(r.sido_name));
 // 시군 지도에서 구 값만 있고 시 값이 없는 시
 if(level==='sigun')for(const c of guSeen)if(!out.has(c)){const k=sigunList(idx).find(z=>z.code===c);problems.push({row:0,source:k?k.name:c,why:'구별 값만 있고 시 전체 값이 없어요. 시군구 252 지도를 쓰세요'});}
 const have=new Set(records.map(r=>r.code));
 const missing=expected.filter(e=>!have.has(e.code));
 const empty=records.filter(r=>r.value==='');
 const blankAny=records.filter(r=>metrics.some(m=>r.values[m.index]===''));
 const textValues=records.filter(r=>metrics.some(m=>r.kinds[m.index]==='text'));
 // 통계 열마다 값이 있는 지역(valid)·빈칸(blank)·X(비밀보호)·-(결측) 수를 따로 셉니다.
 const metricStats=metrics.map(m=>{let valid=0,blank=0,x=0,dash=0;for(const r of records){if(r.values[m.index]!==''){valid++;continue;}blank++;const raw=r.raws[m.index];if(isSuppressedRaw(raw))x++;else if(/^[-–—]$/.test(raw))dash++;}return {...m,valid,total:records.length,blank,x,dash};});
 const size={sido:17,sigun:229,sgg:252}[level],unit={sido:'시도',sigun:'시군',sgg:'시군구'}[level];
 const scopeName=records.length===size?(level==='sido'?'전국 17개 시도':'전국 '+unit+' '+size+'곳')
  :records.length===1?[...new Set([records[0].sido_name,records[0].name])].join(' ')
  :(sidos.length<=3?sidos.join('·')+' ':'선택한 ')+unit+' '+records.length+'곳';
 // 시도만 있는 표(KOSIS 기본 화면이 1레벨인 표): 시군구 지도를 원하면 조회설정에서 아래 레벨까지 펼쳐야 함
 const onlySido=level==='sido'&&!parsed.rows.some(x=>x.res.kind==='sgg'||x.res.kind==='city');
 const wrapperSeen=keep.some(x=>x.res.kind==='aggregate'&&x.res.reason==='통합특별시 합계');
 if(level==='sido'&&wrapperSeen&&missing.some(m=>m.name==='광주광역시'||m.name==='전라남도'))notes.unshift("표에 '전남광주통합특별시' 줄만 있고 광주광역시·전라남도 값이 없어요. KOSIS 조회설정 → 행정구역별에서 한 레벨 아래(광주광역시·전라남도)까지 체크하고 다시 넣으세요.");
 const ok=records.length>0&&!dup.length&&!problems.length&&!textValues.length;
 // 기존 호환: 상태 판정은 대표 열(choice.column ?? defaultColumn) 기준. 다른 통계 열의 빈칸은 metrics에 열별로 담고 화면에서 함께 안내합니다.
 const status=!records.length?'stop':!ok?'stop':(missing.length||empty.length||inferred.size||cityRows.some(c=>!c.filled))?'check':'good';
 return {level,onlySido,column:colInfo,filters,records,metrics:metricStats,expected:expected.length,missing,empty,blankAny,textValues:textValues.map(r=>({row:r.row,name:r.name,raw:metrics.filter(m=>r.kinds[m.index]==='text').map(m=>r.raws[m.index]).join(', ')})),dup,problems,skipped,cityRows,notes:[...new Set(notes)],scopeName,status,boundary:level==='sido'?'대한민국 시도(~2026.06.30.) 17개':level==='sigun'?'시군 229개(2025, 구를 시로 합친 경계)':'대한민국 시군구(2025) 252개'};
}
// 내보내기 표의 열 구성: 통계 열이 1개면 기존 5열 그대로, 2개 이상이면 통계 열 이름을 모두 살린 넓은 표.
function exportHeader(result){
 const multi=Array.isArray(result.metrics)&&result.metrics.length>1;
 return multi?['code','name','sido_name',...result.metrics.map(m=>m.name)]:['code','name','sido_name','value','item'];
}
function exportRow(result,r){
 const multi=Array.isArray(result.metrics)&&result.metrics.length>1;
 return multi?[r.code,r.name,r.sido_name,...result.metrics.map(m=>r.values?r.values[m.index]:'')]:[r.code,r.name,r.sido_name,r.value,result.column?result.column.label:''];
}
function toCSV(result){
 const q=v=>{const s=String(v??'');return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
 const lines=[exportHeader(result).map(q).join(','),...result.records.map(r=>exportRow(result,r).map(q).join(','))];
 return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
// 구글 스프레드시트에 붙여넣을 탭 구분(TSV) 표. BOM은 넣지 않습니다.
function toTSV(result){
 const cell=v=>String(v??'').replace(/[\t\r\n]+/g,' ');
 const lines=[exportHeader(result).map(cell).join('\t'),...result.records.map(r=>exportRow(result,r).map(cell).join('\t'))];
 return lines.join('\n')+'\n';
}
const api={sigunList,cityOf,columnKind,pickColumn,readMeta,clean,stripCode,tidyLabel,toNumber,buildIndex,resolveRow,parse,widen,build,toCSV,toTSV,exportHeader,exportRow,fillMerges};
if(typeof module!=='undefined')module.exports=api;else root.RegionMatch=api;
})(globalThis);
