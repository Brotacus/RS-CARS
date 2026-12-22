import {useEffect, useState} from 'react'
import {api,setCsrf} from '../api/client'
import Login from './Login'
import AdminLayout from './AdminLayout'

export default function ProtectedRoute() {
  const [user,setUser] = useState(undefined)
  const [expired,setExpired] = useState(false)
  const [error,setError] = useState('')
  function login(data) {
    setCsrf(data?.csrf_token || '')
    setUser(data?.username || null)
    setExpired(false)
  }
  useEffect(()=>{
    api('/auth/me').then(login).catch(e=>e.status===401 ? login(null) : setError(e.message))
    const expire = () => setExpired(true)
    window.addEventListener('session-expired',expire)
    return ()=>window.removeEventListener('session-expired',expire)
  },[])
  if(error) return <div className="centered"><p>{error}</p><button className="btn" onClick={()=>location.reload()}>Reîncearcă</button></div>
  if(user===undefined) return <div className="centered">Se verifică sesiunea…</div>
  if(!user) return <Login onLogin={login}/>
  return <>
    <div hidden={expired}><AdminLayout username={user} onLogout={()=>login(null)}/></div>
    {expired && <Login expired onLogin={data=>{
      if(data.username!==user) location.replace('/admin')
      else login(data)
    }}/>}
  </>
}
