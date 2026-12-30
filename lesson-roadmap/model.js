import {lessons} from './data/lessons.js'
import {subjects,dtLessons} from './data/tools.js'

export const allLessons = [...lessons,...dtLessons]

export function route(hash){
  const key = hash.slice(1)
  return Object.hasOwn(subjects,key) ? key : 'ts'
}
export function notion(value){
  try {
    const url = new URL(value)
    if(url.protocol==='https:' && !url.username && !url.password && !url.port &&
      /(^|\.)notion\.(so|site|com)$/.test(url.hostname) && url.pathname.length>1) return url.href
  } catch {}
  return ''
}
export function validate(data){
  const object = x=>x && typeof x==='object' && !Array.isArray(x)
  if(data?.version!==1 || !object(data.notes)) throw Error('파일 형식 오류')
  for(const [id,record] of Object.entries(data.notes)){
    if(!allLessons.some(l=>l.id===id) || !object(record)) throw Error('차시 오류')
    for(const [key,value] of Object.entries(record)){
      const ok = ['review','today','next'].includes(key) ? typeof value==='boolean' :
        ['title','ask','story','song','url'].includes(key) && typeof value==='string' &&
        (key!=='url' || !value || notion(value))
      if(!ok) throw Error('입력값 오류')
    }
  }
  return data
}
