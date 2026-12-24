// e-GIS 학생 페이지 15쪽에 공통 디자인과 상단 메뉴를 넣는다.
// 사용: node scripts/apply-egis-theme.mjs          → 페이지 갱신
//       node scripts/apply-egis-theme.mjs --check  → 어긋난 페이지가 있으면 실패
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dir=path.join(root,'egis-student-guide/egis-theme');
const [css,scene,pin]=await Promise.all(['theme.css','scene.svg','pin.svg'].map(n=>readFile(path.join(dir,n),'utf8')));
const G='egis-student-guide/';
const menu=[['main','10차시',G+'10-lessons.html'],['basic','지도 기초',G+'beginner.html'],['topic','통계 찾기·주제',G+'index.html'],['first','첫 지도 실습','kosis-egis/aging-practice.html'],['easy','간편 변환기','kosis-egis/easy.html'],['report','보고서·발표',G+'result-guide.html'],['exam','수행평가 기준',G+'assessment-2027.html']];
// [파일, 메뉴에서 켜질 칸, 머리글 요소를 찾는 식]
export const pages=[
 [G+'10-lessons.html','main',/<section class="hero[^"]*">/],
 [G+'beginner.html','basic',/<header(?: class="[^"]*")?>/],
 [G+'index.html','topic',/<div class="hero(?: eg-hero)?">/],
 [G+'result-guide.html','report',/<section class="hero(?: eg-hero)?">/],
 [G+'assessment-2027.html','exam',/<header class="hero[^"]*">/],
 [G+'assessment-2027-report-example.html','exam',null],
 [G+'assessment-2027-presentation-example.html','exam',null],
 [G+'assessment-2027-urban-example.html','exam',null],
 [G+'assessment-2027-urban-presentation.html','exam',null],
 [G+'korea-v5.html','exam',null],
 [G+'urban-v5.html','exam',null],
 ['kosis-egis/aging-practice.html','first',/<header(?: class="[^"]*")?>/],
 ['kosis-egis/easy.html','easy',/<header(?: class="[^"]*")?>/],
 ['kosis-egis/index.html','',/<header(?: class="[^"]*")?>/],
 ['kosis-egis-tool/index.html','',/<header(?: class="[^"]*")?>/]
];
const uri=`url("data:image/svg+xml,${encodeURIComponent(scene.trim()).replace(/%20/g,' ').replace(/%3D/g,'=').replace(/%3A/g,':').replace(/%2F/g,'/').replace(/'/g,'%27')}")`;
export function apply(html,[file,key,hero]){
 const eol=html.includes('\r\n')?'\r\n':'\n',from=path.posix.dirname(file),rel=to=>path.posix.relative(from,to);
 html=html.replace(/<!--egis-theme:start-->[\s\S]*?<!--egis-theme:end-->/g,'').replace(/<!--egis-bar:start-->[\s\S]*?<!--egis-bar:end-->/g,'');
 const style=`<!--egis-theme:start--><style id="egis-theme">${eol}${css.replaceAll('%FONT%',rel(G+'egis-theme/jua.woff2')).replaceAll('%SCENE%',uri).trim().replace(/\r?\n/g,eol)}${eol}</style><!--egis-theme:end-->`;
 const bar=`<!--egis-bar:start--><div class="eg-bar"><div class="eg-bar__in"><a class="eg-home" href="${rel(G+'10-lessons.html')}">${pin.trim()}<b>지도로 읽는 우리 사회</b></a><nav class="eg-bar__links" aria-label="e-GIS 자료 전체 메뉴">${menu.map(([k,t,to])=>`<a href="${rel(to)}"${k===key?' aria-current="page"':''}>${t}</a>`).join('')}</nav></div></div><script>(function(){var n=document.querySelector('.eg-bar__links'),a=n&&n.querySelector('[aria-current]');if(a)n.scrollLeft=a.offsetLeft-n.offsetLeft-24})()</script><!--egis-bar:end-->`;
 const once=(re,to)=>{if(!re.test(html))throw Error(`${file}: 넣을 자리를 찾지 못함 ${re}`);html=html.replace(re,to);};
 if(html.includes('</head>'))once(/<\/head>/,()=>style+'</head>');
 else{const i=html.lastIndexOf('</style>')+8;html=html.slice(0,i)+style+html.slice(i);}
 if(/<a class="skip"[^>]*>[^<]*<\/a>/.test(html))once(/<a class="skip"[^>]*>[^<]*<\/a>/,m=>m+bar);
 else if(/<body[^>]*>/.test(html))once(/<body[^>]*>/,m=>m+bar);
 else once(/<header/,()=>bar+'<header');
 if(hero)once(hero,m=>/eg-hero/.test(m)?m:/class="/.test(m)?m.replace(/class="([^"]*)"/,`class="$1 eg-hero${key==='main'?' eg-photo':''}"`):m.replace('>',' class="eg-hero">'));
 return html;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const check=process.argv.includes('--check'),bad=[];
 for(const page of pages){const f=path.join(root,page[0]),old=await readFile(f,'utf8'),now=apply(old,page);if(old!==now){bad.push(page[0]);if(!check)await writeFile(f,now);}}
 if(check&&bad.length){console.error('공통 디자인이 어긋난 페이지: '+bad.join(', ')+'\nnode scripts/apply-egis-theme.mjs 를 실행하세요.');process.exit(1);}
 console.log(check?`공통 디자인 일치: ${pages.length}쪽`:`갱신 ${bad.length}쪽 / 전체 ${pages.length}쪽`);
}
