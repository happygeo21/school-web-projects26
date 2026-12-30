import {standards as baseStandards} from './data/lessons.js'
import {subjects,tools,quickLinks,tsSlides,dtGuide,dtStandards} from './data/tools.js'
import {allLessons,notion,route,validate} from './model.js'

const standards = {...baseStandards,...dtStandards}
const $ = selector=>document.querySelector(selector)
const dialog = $('dialog')
const storageKey = 'happygeo.roadmap.v1'
let data = {version:1,notes:{}}
let subject, rows, index, opener
function add(parent,tag,text,cls=''){
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  parent.append(el)
  return el
}
function link(parent,label,path){
  const el = add(parent,'a',label+' ↗')
  el.href = path
  el.target = '_blank'
  el.rel = 'noopener noreferrer'
}
function board(parent,links){
  parent.replaceChildren()
  for(const [name,path] of Object.entries(links)) link(parent,name,'../'+path)
}
function latestCaseLink(parent,lesson){
  link(parent,'최신 사례 바로 열기','../'+lesson.slides+'#nowdata')
}
function tsSlideLink(parent,lesson){
  link(parent,'통합사회 수업 슬라이드','../'+lesson.slides)
}
function tsSlideShelf(parent){
  const shelf = add(parent,'section','','slide-shelf')
  const head = add(shelf,'div','','row shelf-head')
  add(head,'h2','통합사회 수업 슬라이드')
  add(head,'span','통합사회1·2 · '+tsSlides.length+'차시','badge')
  const grid = add(shelf,'div','','grid slides')
  for(const slide of tsSlides){
    const card = add(grid,'a','','slide-card')
    card.href = '../'+slide.slides
    card.target = '_blank'
    card.rel = 'noopener noreferrer'
    card.dataset.slide = slide.id
    const top = add(card,'span','','row')
    add(top,'b',slide.id.slice(3)+'차시')
    add(top,'span',slide.standards.join(' · '),'badge')
    add(card,'strong',slide.title)
    add(card,'span',slide.unit,'code')
  }
  add(shelf,'p','9개 성취기준 밖 01차시(통합적 관점)·06차시(세계화와 평화)도 여기서 엽니다.','notice')
}
function dtShelf(parent){
  const shelf = add(parent,'section','','slide-shelf')
  const head = add(shelf,'div','','row shelf-head')
  add(head,'h2','도시의 미래 탐구 학습실')
  add(head,'span','12차시 초안','badge')
  const links = add(shelf,'div','','grid guide')
  for(const [name,hash] of [['도시 도감','#atlas'],['노래·영상','#music'],['수업 영화관','#cinema']]) link(links,name,'../'+dtGuide+hash)
}
function theme(dark){
  document.documentElement.classList.toggle('dark',dark)
  $('#dark').setAttribute('aria-pressed',dark)
}
try {
  theme(localStorage.getItem('roadmap.dark')==='true')
  const saved = localStorage.getItem(storageKey)
  if(saved) data = validate(JSON.parse(saved))
} catch { alert('저장 내용을 불러오지 못했습니다. 브라우저 저장 설정과 백업을 확인하세요.') }
$('#dark').onclick = ()=>{
  const dark = !document.documentElement.classList.contains('dark')
  theme(dark)
  try { localStorage.setItem('roadmap.dark',dark) } catch {}
}
function persist(){
  try {
    localStorage.setItem(storageKey,JSON.stringify(data))
    $('#status').textContent = '이 브라우저에 저장됨'
  } catch { $('#status').textContent = '저장 실패 · JSON 백업을 이용하세요.' }
}
$('#backup').onclick = ()=>{
  const a = document.createElement('a')
  a.download = 'lesson-roadmap.json'
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#restore').onclick = ()=>$('#file').click()
$('#file').onchange = async event=>{
  const file = event.target.files[0]
  if(!file) return
  event.target.value = ''
  try {
    const backup = validate(JSON.parse(await file.text()))
    if(!confirm('현재 수업 메모, 노션 주소, 체크를 백업 내용으로 교체할까요?')) return
    localStorage.setItem(storageKey,JSON.stringify(backup))
    data = backup
    render()
  } catch { alert('복원하지 못했습니다. JSON 형식과 브라우저 저장 공간을 확인하세요.') }
}

for(const [key,label] of Object.entries(subjects)) add($('nav'),'a',label).href = '#'+key
function navigate(){
  dialog.close()
  subject = route(location.hash)
  rows = allLessons.filter(l=>l.id.startsWith(subject+'-'))
  for(const a of $('nav').children) a.setAttribute('aria-current',a.hash==='#'+subject?'page':'false')
  $('#search').value = ''
  $('#slides').checked = $('#linked').checked = false
  render()
}
const pad = n=>String(n).padStart(2,'0')
function number(l,i){
  const n = pad(i+1)
  return subject==='ts' ? '기준 '+n : n+'차시'+(subject==='hj'?' · 원본 '+l.id:'')
}
function render(){
  const list = $('#list')
  list.replaceChildren()
  $('#filters').hidden = subject==='tools'
  if(subject==='tools'){
    board(add(list,'div','','grid tools'),tools)
    return
  }
  const q = $('#search').value.trim().toLowerCase()
  const num = q.match(/^(\d+)\s*(차시)?$/)
  if(subject==='ts' && !q && !$('#linked').checked) tsSlideShelf(list)
  if(subject==='dt') dtShelf(list)
  let group, unit, count = 0
  rows.forEach((l,i)=>{
    const note = data.notes[l.id] || {}
    if($('#slides').checked && !l.slides || $('#linked').checked && !note.url) return
    const keywords = [l.id,l.title,l.unit,l.ask,l.song,l.story,...l.standards,
      ...l.standards.map(c=>standards[c]),note.title,note.ask,note.song,note.story]
    const text = keywords.join(' ').toLowerCase().includes(q)
    const byNumber = !!num && (+num[1]===i+1 || !!(l.slides && +num[1]===+l.id.slice(3)))
    if(num ? !(byNumber || (!num[2] && text)) : !text) return
    if(unit!==l.unit){
      unit = l.unit
      add(list,'h2',unit)
      group = add(list,'div','','grid')
    }
    count++
    const cardGroup = l.latestCaseBadge ? add(group,'div','','case-card') : group
    const card = add(cardGroup,'button','','card')
    card.dataset.id = l.id
    const top = add(card,'span','','row')
    add(top,'b',number(l,i))
    add(top,'span','도구 '+Object.keys(quickLinks(l)).length,'badge')
    if(l.latestCaseBadge) add(top,'span',l.latestCaseBadge,'badge case-badge')
    if(subject==='dt' && !l.slides) add(top,'span','슬라이드 준비 중','badge case-badge')
    add(card,'strong',l.title)
    add(card,'span',(l.standards.join(' · ') || '발표 · 개별 기준 미지정')+(note.url?' · 노션':''),'code')
    card.onclick = ()=>{ opener=l.id; show(i) }
    if(l.latestCaseBadge) (subject==='ts' ? tsSlideLink : latestCaseLink)(cardGroup,l)
  })
  $('#count').textContent = count+' / '+rows.length+(subject==='ts'?'개 기준':'차시')
  if(!count) add(list,'p','일치하는 항목이 없습니다. 검색어나 필터를 바꿔 보세요.')
}
function show(i){
  index = i
  const l = rows[i]
  const note = data.notes[l.id] ??= {}
  $('#number').textContent = subjects[subject]+'   /   '+number(l,i)
  const badge = $('#case-badge')
  badge.textContent = l.latestCaseBadge || ''
  badge.hidden = !l.latestCaseBadge
  $('#heading').textContent = l.title
  $('#standard').textContent = l.standards.map(c=>'['+c+'] '+standards[c]).join(' · ') || '수행평가 발표 · 원본에 개별 성취기준 미지정'
  $('#flow').replaceChildren()
  for(const [key,label] of Object.entries({title:'주제 · 5분',ask:'질문 · 10분',story:'이야기 · 20분',song:'노래/영상 · 10분'})){
    const field = add(add($('#flow'),'label',label),'textarea','')
    field.rows = 2
    field.placeholder = '수업 메모 입력'
    field.value = note[key] ?? l[key] ?? ''
    field.oninput = ()=>{ note[key]=field.value; persist() }
  }
  board($('#links'),quickLinks(l))
  if(l.latestCaseBadge && subject!=='ts') latestCaseLink($('#links'),l)
  $('#status').textContent = '흐름과 체크는 자동 저장됩니다.'
  $('#url').value = note.url || ''
  function plan(){
    $('#plan').replaceChildren()
    if(note.url) link($('#plan'),'노션 지도안',notion(note.url))
  }
  plan()
  $('#save').onclick = ()=>{
    const url = notion($('#url').value)
    if(!url){ $('#status').textContent='HTTPS 노션 페이지 주소를 입력하세요.'; return }
    note.url = url
    plan()
    persist()
  }
  $('#remove').onclick = ()=>{
    delete note.url
    $('#url').value = ''
    plan()
    persist()
  }
  $('#checks').replaceChildren()
  for(const [key,text] of Object.entries({review:'전 시간 복습',today:'오늘 체크',next:'다음 차시 예고'})){
    const label = add($('#checks'),'label','')
    const box = add(label,'input','')
    box.type = 'checkbox'
    box.checked = !!note[key]
    label.append(' '+text)
    box.onchange = ()=>{ note[key]=box.checked; persist() }
  }
  $('#prev').disabled = i===0
  $('#next').disabled = i===rows.length-1
  dialog.showModal()
  dialog.scrollTop = 0
}
$('#prev').onclick = ()=>show(index-1)
$('#next').onclick = ()=>show(index+1)
$('#close').onclick = ()=>dialog.close()
dialog.onclose = ()=>{
  render()
  document.querySelector('[data-id="'+opener+'"]')?.focus({preventScroll:true})
}
$('#filters').oninput = render
window.onhashchange = navigate
navigate()
