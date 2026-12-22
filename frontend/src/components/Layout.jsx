import {useState,useEffect} from 'react'
import {Menu,X,ArrowUpRight} from 'lucide-react'
import {Contacts,ContactButtons,SocialLinks} from './Contact'

const pages=[['/','Acasă'],['/masini','Mașini'],['/despre-noi','Despre noi'],['/contact','Contact']]

function Brand(){
  return <a className="site-brand" href="/" aria-label="RS CARS – Acasă"><img src="/images/logo.webp" alt="RS CARS" width="103" height="63"/></a>
}

export function Header(){
  const [open,setOpen]=useState(false)
  useEffect(()=>{
    const close=e=>{if(e.key==='Escape')setOpen(false)}
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[])
  return <header className="site-head">
    <div className="shell">
      <Brand/>
      <nav className={open?'site-nav shown':'site-nav'} id="navigation" aria-label="Meniu principal">
        {pages.map(([path,label])=>{
          const active=location.pathname===path || (path==='/masini'&&location.pathname.startsWith('/masini/'))
          return <a href={path} aria-current={active?'page':undefined} key={path}>{label}</a>
        })}
      </nav>
      <ContactButtons/>
      <button className="icon-btn menu-toggle" aria-label={open?'Închide meniul':'Deschide meniul'}
        aria-expanded={open} aria-controls="navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    </div>
    {open&&<button className="nav-shade" aria-label="Închide navigarea" onClick={()=>setOpen(false)}/>}
  </header>
}

export function Footer(){
  return <footer className="site-footer">
    <div className="shell">
      <div className="footer-main">
        <div><Brand/><SocialLinks/></div>
        <div><h3>RS CARS</h3>{pages.map(([path,label])=><a key={path} href={path}>{label}</a>)}</div>
        <div><h3>Contact și program</h3><Contacts/></div>
        <div><h3>Informații</h3><a href="/confidentialitate">Confidențialitate</a>
          <a href="/cookies">Politica de cookie-uri</a><a href="https://anpc.ro/" target="_blank" rel="noopener noreferrer">ANPC <ArrowUpRight/></a></div>
      </div>
      <div className="copyright">© {new Date().getFullYear()} RS CARS. Toate drepturile rezervate.</div>
    </div>
  </footer>
}
