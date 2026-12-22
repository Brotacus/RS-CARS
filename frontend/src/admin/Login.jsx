import {useState} from 'react'
import {ArrowRight, UserRound, LockKeyhole, Eye, EyeOff, ShieldCheck} from 'lucide-react'
import {api} from '../api/client'

export default function Login({onLogin, expired=false}) {
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error,setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    const {username,password} = Object.fromEntries(new FormData(event.currentTarget))
    if (!username.trim() || !password) return setError('Completează numele de utilizator și parola.')
    setBusy(true)
    setError('')
    try { onLogin(await api('/auth/login','POST',{username:username.trim(),password})) }
    catch (e) { setError(e.message); setBusy(false) }
  }
  return <main className="login">
    <div className="hero"><img className="login-logo" src="/images/logo.webp" alt="RS CARS"/></div>
    <div className="login-pane">
      <form className="login-form" onSubmit={submit} noValidate>
        <div className="eyebrow">Panou de administrare</div>
        <h1>Autentificare</h1>
        <p>{expired ? 'Sesiunea a expirat. Autentifică-te din nou pentru a continua.' : 'Introdu datele de acces pentru a continua.'}</p>
        <label htmlFor="username">Nume de utilizator</label>
        <div className="input-icon"><UserRound/><input id="username" name="username" autoComplete="username"
          autoCapitalize="none" spellCheck="false" maxLength="80" placeholder="Numele de utilizator" required /></div>
        <label htmlFor="password">Parolă</label>
        <div className="input-icon"><LockKeyhole/><input id="password" name="password" type={visible?'text':'password'}
          autoComplete="current-password" maxLength="256" placeholder="Introdu parola" required/>
          <button type="button" className="icon-btn" onClick={()=>setVisible(!visible)}
            aria-label={visible?'Ascunde parola':'Afișează parola'}>{visible?<EyeOff/>:<Eye/>}</button></div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary login-submit" disabled={busy}>{busy?'Se verifică…':'Autentifică-te'}<ArrowRight/></button>
        <small><ShieldCheck/> Acces rezervat administratorilor</small>
      </form>
    </div>
  </main>
}
