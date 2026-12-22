import {useEffect,useState} from 'react'
import {Link,NavLink,Outlet,useLocation} from 'react-router-dom'
import {CarFront, LayoutGrid, LogOut} from 'lucide-react'
import {api} from '../api/client'

export default function AdminLayout({username,onLogout}) {
  const {pathname} = useLocation()
  const [error,setError] = useState('')
  useEffect(()=>{window.scrollTo(0,0)},[pathname])
  async function logout() {
    if(document.querySelector('[data-dirty="true"]') &&
       !window.confirm('Renunți la modificările nesalvate și te deconectezi?')) return
    try { await api('/auth/logout','POST'); onLogout() }
    catch(e){ if(e.status===401) onLogout(); else setError(e.message) }
  }
  return <>
    <header className="top"><div className="wrap">
      <Link to="/admin" className="brand"><img alt="RS CARS" src="/images/logo.webp"/></Link>
      <nav>
        <NavLink to="/admin/dashboard" className={({isActive})=>isActive||pathname==='/admin'||pathname==='/admin/'?'active':''}><LayoutGrid/>Panou general</NavLink>
        <NavLink to="/admin/masini"><CarFront/>Autoturisme</NavLink>
      </nav>
      <div className="account"><b>{username[0].toUpperCase()}</b><span>{username}</span>
        <button className="icon-btn" aria-label="Deconectare" title="Deconectare" onClick={logout}><LogOut/></button></div>
    </div></header>
    <main className="wrap content">
      {error && <div role="alert" className="error">{error}</div>}
      <Outlet/>
    </main>
  </>
}
