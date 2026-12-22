import {useEffect,useRef} from 'react'
import {X} from 'lucide-react'

export default function Modal({title,children,cancel,confirm,action,busy=false}) {
  const ref = useRef()
  useEffect(()=>{
    const dialog = ref.current
    dialog.showModal()
    const close = ()=>{dialog.close();cancel()}
    window.addEventListener('session-expired',close)
    return ()=>{window.removeEventListener('session-expired',close);dialog.close()}
  },[])
  return <dialog ref={ref} aria-labelledby="modal-heading" onCancel={e=>{e.preventDefault();if(!busy)cancel()}}>
    <div className="row"><h2 id="modal-heading">{title}</h2><button className="icon-btn" type="button" disabled={busy} onClick={cancel} aria-label="Închide"><X/></button></div>
    {children}
    <div className="actions">
      <button type="button" disabled={busy} className="btn" onClick={cancel}>Anulează</button>
      <button type="button" disabled={busy} className="btn primary" onClick={confirm}>{busy?'Se procesează…':action}</button>
    </div>
  </dialog>
}
