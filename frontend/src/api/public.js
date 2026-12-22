import {useEffect,useState} from 'react'
import {api} from './client'

export function useResource(path){
  const [result,setResult]=useState({})
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    if(!path) return
    const controller=new AbortController()
    api(path,'GET',undefined,controller.signal).then(data=>{
      if(!controller.signal.aborted)setResult({path,data})
    }).catch(error=>{
      if(!controller.signal.aborted)setResult({path,error})
    })
    return ()=>controller.abort()
  },[path,attempt])
  return {...(result.path===path ? result : {}),reload:()=>{setResult({});retry(n=>n+1)}}
}

export function useOptions(make){
  return useResource('/filters'+(make?'?make='+encodeURIComponent(make):''))
}

export const facebook='https://www.facebook.com/RSAutorulate/'
export const tiktok='https://www.tiktok.com/@rs.autoturisme.ru'
