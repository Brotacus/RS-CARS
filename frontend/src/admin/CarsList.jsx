import {useState,useEffect} from 'react'
import {Link,useLocation,useSearchParams} from 'react-router-dom'
import {Plus,Search,ChevronDown,ChevronLeft,ChevronRight,Pencil,Trash2,ArrowRight,CarFront,Star,X} from 'lucide-react'
import {cars,nameOf,kmOf,priceOf,statuses} from '../api/cars'
import {api} from '../api/client'
import Modal from './Modal'

const demoTiles = ['BMW 320d','Audi A6','Volkswagen Passat','Mercedes-Benz C 220 d','Škoda Octavia','BMW X3']
function Thumbnail({car}) {
  const tile = demoTiles.indexOf(nameOf(car))
  if(car.main_photo) return <img className="thumb" src={car.main_photo.thumbnail_url} alt=""/>
  if(car.is_demo && tile>=0) return <span aria-hidden="true" className="thumb demo-tile"
    style={{backgroundPosition:(tile%2)*100+'% '+Math.floor(tile/2)*50+'%'}}/>
  return <span className="thumb"><CarFront/></span>
}

function Filters({params,change,clear,q}) {
  const [query,setQuery] = useState(q)
  const [options,setOptions] = useState({})
  useEffect(()=>{setQuery(q)},[q])
  useEffect(()=>{
    const timer=setTimeout(()=>{if(query.trim()!==q) change('q',query.trim())},300)
    return ()=>clearTimeout(timer)
  },[query,q,params])
  useEffect(()=>{api('/filters').then(setOptions).catch(()=>setOptions({}))},[])
  return <div className="filters">
    <div className="input-icon"><Search/><input aria-label="Caută autoturisme" type="search"
      maxLength={100} placeholder="Caută după marcă, model sau VIN" value={query} onChange={e=>setQuery(e.target.value)}/></div>
    <select aria-label="Marcă" value={params.get('make')||''} onChange={e=>change('make',e.target.value)}>
      <option value="">Toate mărcile</option>{options.make?.map(m=><option key={m}>{m}</option>)}
    </select>
    <select aria-label="Stare" value={params.get('status')||''} onChange={e=>change('status',e.target.value)}>
      <option value="">Toate stările</option>{Object.entries(statuses).map(([v,n])=><option key={v} value={v}>{n}</option>)}
    </select>
    <select aria-label="Ordonare" value={params.get('sort')||'newest'} onChange={e=>change('sort',e.target.value)}>
      <option value="newest">Cele mai noi</option><option value="price_asc">Preț crescător</option><option value="price_desc">Preț descrescător</option>
    </select>
    {(params.size>0||q) && <button className="btn" onClick={()=>{setQuery('');clear()}}><X/>Resetează</button>}
  </div>
}

export default function CarsList({compact=false,children,onUpdate}) {
  const [params,setParams] = useSearchParams()
  const location = useLocation()
  const term = compact ? '' : location.state?.searchTerm || ''
  const [data,setData] = useState(null)
  const [busy,setBusy] = useState(false)
  const [revision,reload] = useState(0)
  const [error,setError] = useState('')
  const [loading,setLoading] = useState(true)
  const [deleting,setDeleting] = useState(null)
  const [deleteError,setDeleteError] = useState('')
  const query = compact ? 'page_size=6' : params.toString()
  function change(key,value) {
    const next = new URLSearchParams(params)
    value ? next.set(key,value) : next.delete(key)
    if(key!=='page') next.delete('page')
    if(key==='q')next.delete('q')
    setParams(next,{replace:key==='q',state:{searchTerm:key==='q'?value:term}})
  }
  useEffect(()=>{
    const controller = new AbortController()
    setLoading(true)
    setError('')
    cars.list({...Object.fromEntries(new URLSearchParams(query)),q:term},controller.signal).then(result=>{
      if(controller.signal.aborted)return
      if(result.page>1 && result.items.length===0) change('page',Math.max(1,result.pages))
      else setData(result)
    }).catch(e=>{if(!controller.signal.aborted) {setError(e.message);setData(null)}})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return ()=>controller.abort()
  },[query,revision,term])
  async function mutate(fn,remove=false) {
    setBusy(true);setError('');setDeleteError('')
    try {
      await fn()
      setDeleting(null)
      reload(v=>v+1)
      onUpdate?.()
    } catch(e){(remove?setDeleteError:setError)(e.message)}
    finally{setBusy(false)}
  }
  const back = location.pathname + location.search
  return <>
    <div className="page-title row">
      <h1>{compact?'Panou general':'Autoturisme'}</h1>
      <Link to="/admin/masini/adauga" state={{back}} className="btn primary"><Plus/>Adaugă mașină</Link>
    </div>
    {children}
    {compact ? <div className="section-title row"><h2>Adăugate recent</h2>
      <Link className="text-link" to="/admin/masini">Vezi toate <ArrowRight/></Link></div> :
      <Filters params={params} change={change} q={term} clear={()=>setParams({})}/>}
    {error && <div className="error row" role="alert">{error}<button className="btn" onClick={()=>{setParams({});reload(v=>v+1)}}>Reîncarcă</button></div>}
    {!data && loading && <p role="status">Se încarcă autoturismele…</p>}
    {data && (data.items.length ? <section className="list" aria-label="Lista autoturismelor" aria-busy={loading}>
      <div className="car-row headings"><span>Autoturism</span><span>An / Kilometraj</span><span>Preț</span><span>Stare</span><span>Acțiuni</span></div>
      {data.items.map(c=>{
        const edit = '/admin/masini/'+c.id+'/editare'
        return <article className="car-row" key={c.id}>
          <Link className="car-name" to={edit} state={{back}}>
            <Thumbnail car={c}/>
            <div><strong>{nameOf(c)}{c.featured&&<Star className="star" aria-label="Promovat"/>}</strong>
            <small>{c.is_demo&&<i>DEMO</i>}{c.version || c.fuel}</small></div>
          </Link>
          <div className="distance">{c.year}<span>{kmOf(c)}</span></div>
          <strong className="price">{priceOf(c)}</strong>
          <label className={'status '+c.status}>
            <span/>{statuses[c.status]}<ChevronDown/>
            <select aria-label={'Stare '+nameOf(c)} value={c.status} disabled={busy||loading}
              onChange={e=>{const value=e.target.value;mutate(()=>cars.status(c.id,value))}}>
              {Object.entries(statuses).map(([v,n])=><option key={v} value={v}>{n}</option>)}
            </select>
          </label>
          <div className="list-actions">
            <Link aria-label={'Editează '+nameOf(c)} title="Editează" className="icon-btn" to={edit} state={{back}}><Pencil/></Link>
            <button type="button" aria-label={'Șterge '+nameOf(c)} title="Șterge" className="icon-btn remove" disabled={busy||loading} onClick={()=>{setDeleteError('');setDeleting(c)}}><Trash2/></button>
          </div>
        </article>})}
      {!compact&& <footer className="pager row"><span>{data.total} {data.total===1?'autoturism':'autoturisme'}</span>
        <div><button className="icon-btn" aria-label="Pagina anterioară" disabled={data.page<=1} onClick={()=>change('page',data.page-1)}><ChevronLeft/></button>
        {data.page} / {data.pages}
        <button className="icon-btn" aria-label="Pagina următoare" disabled={data.page>=data.pages} onClick={()=>change('page',data.page+1)}><ChevronRight/></button></div>
      </footer>}
    </section> : <div className="empty"><CarFront/><h2>{params.size||term?'Niciun rezultat':'Nu ai adăugat încă autoturisme'}</h2>
      {(params.size>0||term) && <button className="btn" onClick={()=>setParams({})}>Șterge filtrele</button>}</div>)}
    {deleting && <Modal title="Ștergi autoturismul?" cancel={()=>setDeleting(null)} busy={busy} action="Șterge definitiv"
       confirm={()=>mutate(()=>cars.remove(deleting.id),true)}>
        <p>Vei șterge definitiv anunțul <strong>{nameOf(deleting)} ({deleting.year})</strong> și toate fotografiile lui.</p>
        {deleteError&&<p className="error" role="alert">{deleteError}</p>}
      </Modal>}
  </>
}
