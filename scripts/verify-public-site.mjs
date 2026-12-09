import {readFile,readdir,lstat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'_site');
const {files}=JSON.parse(await readFile(path.join(root,'scripts/public-files.json'),'utf8'));
const allowed=new Set(files);
assert.deepEqual(files.filter(file=>file.startsWith('wedding-planner/')).sort(),[],'Wedding planner pages must not be published');
assert.deepEqual(files.filter(file=>file.startsWith('happygeo/')),['happygeo/index.html'],'Only the presentation case page can be published');
async function walk(dir,prefix=''){
 const result=[];
 for(const name of await readdir(dir)){
  const relative=path.posix.join(prefix,name),stat=await lstat(path.join(dir,name));
  assert(!stat.isSymbolicLink(),`Unexpected output symlink: ${relative}`);
  if(stat.isDirectory())result.push(...await walk(path.join(dir,name),relative));
  else result.push(relative);
 }
 return result;
}
assert.deepEqual((await walk(out)).sort(),[...allowed].sort(),'Output must exactly match the public manifest');
for(const file of files){
 const source=await readFile(path.join(root,file)),published=await readFile(path.join(out,file));
 assert(source.equals(published),`Output changed source bytes: ${file}`);
 // Check high-confidence secret formats across all published text, not just planner pages.
 if(/\.(?:html?|[cm]?js|json|md|css|txt|svg|csv|ps1)$/i.test(file)){
  const value=published.toString('utf8');
  const patterns=[
   /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/,
   /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})\b/,
   /\b(?:sk-proj-|sk-ant-api\d+-)[A-Za-z0-9_-]{30,}\b/,
   /\b(?:ntn_[A-Za-z0-9]{40,}|xox[baprs]-[A-Za-z0-9-]{20,})\b/,
   /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/
  ];
  assert(!patterns.some(pattern=>pattern.test(value)), 'Potential credential in public file: '+file);
 }
 if(!file.endsWith('.html'))continue;
 const html=published.toString('utf8');
 for(const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)){
  const link=match[1].split(/[?#]/)[0];
  if(!link||/^[a-z]+:|^\/\//i.test(link)||link.startsWith('/')||link.includes('${'))continue;
  let target=path.posix.normalize(path.posix.join(path.posix.dirname(file),link));
  if(link.endsWith('/'))target=path.posix.join(target,'index.html');
  // Check bundled references that exist in this repository. Pre-existing external
  // or absent links are not silently added to the public artifact.
  let exists=false;try{exists=(await lstat(path.join(root,target))).isFile();}catch(e){if(e.code!=='ENOENT')throw e;}
  if(exists)assert(allowed.has(target),`Local link omitted from artifact: ${file} -> ${target}`);
 }
}
for(const internal of ['.git','.github','docs','wedding-planner','kosis-egis-tool/legacy','kosis-egis-tool/worker','kosis-egis-tool/teacher-local.html','kosis-egis-tool/teacher-local.js']){
 assert(!files.some(file=>file===internal||file.startsWith(internal+'/')),`Internal path published: ${internal}`);
}
console.log(`Verified ${files.length} public files: exact manifest, byte equality and bundled HTML references.`);
