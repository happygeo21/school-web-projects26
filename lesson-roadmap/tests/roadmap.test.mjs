import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {lessons} from '../data/lessons.js'
import {tools,quickLinks} from '../data/tools.js'
import {route,validate,notion} from '../model.js'

const root = new URL('../../',import.meta.url)
const paths = [...Object.values(tools),...lessons.map(x=>x.slides).filter(Boolean)]
test(paths.length+' internal destinations exist and match hub',()=>{
  const hub = readFileSync(new URL('hub/links.js',root),'utf8')
  assert.equal(new Set(paths).size,67)
  for(const path of paths){
    const [base,hash] = path.split('#')
    assert.ok(hub.includes('주소: "'+base+'"'),path)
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
test('restore validates URLs, IDs and checkbox types',()=>{
  assert.equal(route('#constructor'),'ts')
  assert.equal(notion('javascript:alert(1)'),'')
  assert.equal(notion('https://notion.so.invalid/x'),'')
  for(const notes of [{'wc-01':{url:'data:text/html,x'}},{unknown:{}},{'wc-02':{next:1}}])
    assert.throws(()=>validate({version:1,notes}))
})
