import {readFile,mkdir,copyFile,lstat,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'_site');
const {files}=JSON.parse(await readFile(path.join(root,'scripts/public-files.json'),'utf8'));
const paths=new Set(files);
if(paths.size!==files.length)throw Error('Duplicate public path');
const sha256=s=>createHash('sha256').update(s).digest('hex').slice(0,32);
// 결혼 서비스로 보내는 공개 페이지에는 개인 일정·장소 표현을 실을 수 없습니다.
// 차단 문구는 평문 대신 SHA-256(앞 32자리)만 보관합니다. 문구를 바꾸면 해시를 다시 계산해 넣으세요.
const privatePlanDigests=new Set(['2fd2bf34d2c5cbdbd223820d44cad7ed','84d7066db9a4a0be2bb343ab0f50f4b1','2df5909c5a5f6a933f1db98234894ed2','854d9d22cedb81841673557daf054bb6','f8b3ed7cb7daf0adaa8a6901c573f115']);
const weddingService='wedding-planner-private.ksoundmin.workers.dev';
const hasPrivatePlan=text=>{
 const token=text.toLowerCase().replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
 for(let size=1;size<=3;size++)for(let i=0;i+size<=token.length;i++)if(privatePlanDigests.has(sha256(token.slice(i,i+size).join(' '))))return true;
 return false;
};
// The staging directory must be new: do not silently keep files from a previous build.
try{await access(out);throw Error('_site already exists; use a fresh checkout or choose a fresh build directory');}catch(e){if(e.code!=='ENOENT')throw e;}
for(const file of files){
 if(!file||file.includes('\\')||path.posix.normalize(file)!==file||file.startsWith('/')||file.startsWith('../')||file.split('/').some(p=>p.startsWith('.')&&file!=='.nojekyll')||/(^|\/)(node_modules|worker|functions|test|tests|private-data|student-data|personal-records|backup-private)(\/|$)/.test(file)||/\.(rules|toml|ya?ml|pem|key|env|map|lock)$/.test(file))throw Error('Disallowed public file: '+file);
 const source=path.join(root,file);
 let current=root;for(const part of file.split('/')){current=path.join(current,part);if((await lstat(current)).isSymbolicLink())throw Error('Symlink not allowed: '+file);}
 if(!(await lstat(source)).isFile())throw Error('Not a file: '+file);
 if(/\.(html|js|mjs|cjs|css|json|txt|md)$/i.test(file)){
  const text=await readFile(source,'utf8');
  if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:ghp_|github_pat_|ntn_)[A-Za-z0-9_]{25,}/.test(text))throw Error('Credential pattern in public file: '+file);
  if(text.includes(weddingService)&&hasPrivatePlan(text))throw Error('Fixed personal plan in public wedding file: '+file);
 }
 await mkdir(path.dirname(path.join(out,file)),{recursive:true});await copyFile(source,path.join(out,file));
}
console.log(`Prepared ${files.length} explicitly allowed public files.`);
