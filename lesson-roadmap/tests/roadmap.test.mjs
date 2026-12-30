import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {lessons} from '../data/lessons.js'
import {tools,quickLinks,tsSlides,dtGuide,dtLessons,dtSlidePacks,dtStandards} from '../data/tools.js'
import {route,validate,notion} from '../model.js'

const root = new URL('../../',import.meta.url)
const tsPaths = new Set(tsSlides.map(s=>s.slides))
const paths = [...Object.values(tools),...lessons.map(x=>x.slides).filter(Boolean)]
test(paths.length+' internal destinations exist and match hub',()=>{
  const hub = readFileSync(new URL('hub/links.js',root),'utf8')
  assert.equal(new Set(paths).size,74)
  for(const path of paths){
    const [base,hash] = path.split('#')
    // 통합사회 슬라이드는 허브 '통합사회' 묶음 카드가 아직 없어 공개 목록과 출발판에서만 잇습니다.
    if(!tsPaths.has(path)) assert.ok(hub.includes('주소: "'+base+'"'),path)
    const file = new URL(base+(base.endsWith('/')?'index.html':''),root)
    assert.ok(file.href.startsWith(root.href) && statSync(file).isFile(),path)
    if(hash) assert.ok(readFileSync(file,'utf8').includes(hash))
  }
  const quiz = readFileSync(new URL('exit-quiz/data.js',root),'utf8')
  const ids = JSON.parse(quiz.split('window.EXIT_QUIZ = ')[1].trim().replace(/;$/,'')).lessons.map(l=>l.id)
  for(const l of lessons){
    for(const path of Object.values(quickLinks(l))){
      if(paths.includes(path)) continue
      assert.equal(path,'exit-quiz/#'+l.id)
      assert.ok(ids.includes(l.id))
    }
  }
})
for(const [key,count,codes] of [['ts',9,9],['wc',36,13],['hj',18,15]]){
  test(key+' route, order and standards',()=>{
    assert.equal(route('#'+key),key)
    const rows = lessons.filter(l=>l.id.startsWith(key+'-'))
    assert.equal(rows.length,count)
    assert.equal(new Set(rows.flatMap(l=>l.standards)).size,codes)
    rows.forEach((l,i)=>{
      assert.ok(l.title && l.ask)
      if(key==='ts') return
      const number = String(i+1+(key==='hj' && i>=9 ? 18 : 0)).padStart(2,'0')
      assert.equal(l.id,key+'-'+number)
      assert.ok(l.slides.includes('/'+l.id+'/') || l.slides.includes('/'+l.id+'-'))
    })
  })
}
test('통합사회 수업 슬라이드 ts-01~08 are published and mapped by standard',()=>{
  const pub = JSON.parse(readFileSync(new URL('scripts/public-files.json',root),'utf8')).files
  assert.deepEqual(tsSlides.map(s=>s.id),['ts-01','ts-02','ts-03','ts-04','ts-05','ts-06','ts-07','ts-08'])
  const tsRows = lessons.filter(l=>l.id.startsWith('ts-'))
  for(const s of tsSlides){
    assert.ok(pub.includes(s.slides),s.slides)
    const html = readFileSync(new URL(s.slides,root),'utf8')
    assert.ok(html.includes('id="nowdata"'),s.id)
    for(const code of s.standards) assert.ok(html.includes(code),s.id+' '+code)
    const matched = tsRows.filter(l=>l.slides===s.slides)
    const byStandard = tsRows.filter(l=>l.standards.some(c=>s.standards.includes(c)))
    assert.deepEqual(matched.map(l=>l.id),byStandard.map(l=>l.id),s.id)
    if(s.standards.length===1 && byStandard.length===1){
      assert.equal(matched.length,1,s.id)
      assert.equal(matched[0].latestCaseBadge,'실제 사진·최신 자료')
      assert.equal(Object.keys(quickLinks(matched[0]))[0],'통합사회 수업 슬라이드')
      assert.equal(quickLinks(matched[0])['통합사회 수업 슬라이드'],s.slides)
    }else assert.equal(matched.length,0,s.id)
  }
  // 기준 대응이 없는 01·06차시는 출발판 행이 아닌 통합사회 수업 슬라이드 목록에서 엽니다.
  assert.deepEqual(tsSlides.filter(s=>!tsRows.some(l=>l.slides===s.slides)).map(s=>s.id),['ts-01','ts-06'])
})
test('도시의 미래 탐구 dt-01~12 match the guide and stay safe before slides merge',()=>{
  const pub = JSON.parse(readFileSync(new URL('scripts/public-files.json',root),'utf8')).files
  const guide = readFileSync(new URL(dtGuide+'index.html',root),'utf8')
  assert.equal(route('#dt'),'dt')
  assert.ok(pub.includes(dtGuide+'index.html'))
  assert.deepEqual(dtLessons.map(l=>l.id),Array.from({length:12},(_,i)=>'dt-'+String(i+1).padStart(2,'0')))
  assert.deepEqual(dtLessons.flatMap(l=>l.standards),Object.keys(dtStandards))
  assert.equal(Object.keys(dtStandards).length,12)
  dtLessons.forEach((l,i)=>{
    const [artist,song] = l.song.split(' · ')
    for(const text of ['id="'+l.id+'"','id="song-'+l.id.slice(3)+'"','['+l.standards[0]+']',l.title,l.ask,artist,song]) assert.ok(guide.includes(text),l.id+' '+text)
    const pack = Object.keys(dtSlidePacks)[i<6 ? 0 : 1]
    const links = quickLinks(l)
    assert.equal(links['도시의 미래 탐구 학습실'],dtGuide+'#'+l.id)
    assert.equal(links['마무리 퀴즈'],tools['마무리 퀴즈'])
    assert.equal(links['수업 슬라이드'],dtSlidePacks[pack] ? 'lesson-packs/'+pack+'/'+l.id+'/slides.html' : undefined)
    // 스위치를 켜면 슬라이드가 실제로 있고 공개 목록에도 있어야 합니다.
    if(l.slides) assert.ok(statSync(new URL(l.slides,root)).isFile() && pub.includes(l.slides),l.slides)
    assert.doesNotThrow(()=>validate({version:1,notes:{[l.id]:{ask:'메모',today:true}}}))
  })
  // 1~12차시 노래·영화/다큐 유튜브 ID, 카드↔영화관 칩 양방향 대조 (1~6 PR #337, 7~12 PR #338 기준)
  for(const [id,songId,filmId,filmYt] of [
    ['dt-01','RMvS0j2rNAM','film-2','2OP0GukZwUE'],
    ['dt-02','7_mNEE3Y96A','film-3','4lnkdzX5JwY'],
    ['dt-03','sWXGbkM0tBI','film-11','T6mOpHWpKPs'],
    ['dt-04','wCvUVhG45YU','film-12','BZGrJdQ89z4'],
    ['dt-05','K2MFPTekyMM','film-13','2fMsLV72Voc'],
    ['dt-06','NsY-9MCOIAQ','film-14','acHV_KwFpNg'],
    ['dt-07','sYBgwD6nzyk','film-15','__YUUIa8HHU'],
    ['dt-08','fBB4MaBybyg','film-6','li4jOV5j7SI'],
    ['dt-09','VpaUh_BGqE0','film-16','hfmC3N4z4HA'],
    ['dt-10','0-q1KafFCLU','film-9','E0yZEgWgAuM'],
    ['dt-11','s-TAMPOGjng','film-7','3qTI_dNK_cE'],
    ['dt-12','7vNf84RIQUU','film-17','ow55UmCsy0o']
  ]){
    const songRow = guide.match(new RegExp('<tr id="song-'+id.slice(3)+'"[\\s\\S]*?</tr>'))?.[0] || ''
    assert.ok(songRow.includes('https://youtu.be/'+songId),id+' song '+songId)
    assert.ok(guide.includes('href="#'+filmId+'"'),id+'->'+filmId)
    assert.ok(guide.includes('id="'+filmId+'"'),filmId)
    assert.ok(guide.includes('https://youtu.be/'+filmYt),filmId+' '+filmYt)
  }
  // 카드의 .more 영화 링크와 영화관의 .chip 차시 링크가 서로 맞는지
  const cardFilms = new Map([...guide.matchAll(/<article class="card" id="(dt-\d\d)">([\s\S]*?)<\/article>/g)].map(m=>[m[1],[...m[2].matchAll(/href="#(film-\d+)"/g)].map(x=>x[1])]))
  const filmCards = new Map([...guide.matchAll(/<article class="film" id="(film-\d+)">([\s\S]*?)<\/article>/g)].map(m=>[m[1],[...m[2].matchAll(/class="[^"]*chip"[^>]*href="#(dt-\d\d)"/g)].map(x=>x[1])]))
  assert.equal(cardFilms.size,12)
  assert.equal(filmCards.size,17)
  for(const [id,films] of cardFilms) for(const filmId of films)
    assert.ok((filmCards.get(filmId)||[]).includes(id),id+'->'+filmId+' chip 없음')
  for(const [filmId,ids] of filmCards) for(const id of ids)
    assert.ok((cardFilms.get(id)||[]).includes(filmId),filmId+'->'+id+' 카드 링크 없음')
  for(const [,target] of guide.matchAll(/href="#([a-z0-9-]+)"/g))
    assert.ok(guide.includes('id="'+target+'"'),'broken anchor #'+target)
})
test('restore validates URLs, IDs and checkbox types',()=>{
  assert.equal(route('#constructor'),'ts')
  assert.equal(notion('javascript:alert(1)'),'')
  assert.equal(notion('https://notion.so.invalid/x'),'')
  for(const notes of [{'wc-01':{url:'data:text/html,x'}},{unknown:{}},{'wc-02':{next:1}}])
    assert.throws(()=>validate({version:1,notes}))
})
