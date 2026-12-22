import {useEffect,useRef,useState} from 'react'
import {useSearchParams} from 'react-router-dom'
import {SlidersHorizontal,ChevronLeft,ChevronRight,X} from 'lucide-react'
import {useResource} from '../api/public'
import {statuses} from '../api/cars'
import {Grid,RequestState} from '../components/CarCard'
import CarFilters,{dropdowns,ranges} from '../components/CarFilters'

const allowed=new Set([...Object.keys(dropdowns),...Object.keys(ranges).flatMap(k=>[k+'_min',k+'_max']),'featured','sort','page'])
function tag(key,value){
  if(key==='status')return statuses[value]||value
  if(key==='featured')return 'Promovate'
  const [field,dir]=key.split('_')
  if(ranges[field])return ranges[field][0]+(dir==='min'?' ≥ ':' ≤ ')+Number(value).toLocaleString('ro-RO')
  return value
}
export default function Cars(){
  const [search,update]=useSearchParams()
  const params=new URLSearchParams([...search].filter(([key,v])=>allowed.has(key)&&v))
  const applied=[...params].filter(([k])=>k!=='sort'&&k!=='page')
  const result=useResource('/cars?page_size=9&'+params)
  const {data}=result
  const filterBox=useRef(null)
  const [open,setOpen]=useState(false)
  const trigger=useRef(null)
  const close=()=>{setOpen(false);trigger.current?.focus()}
  useEffect(()=>{
    if(!open)return
    const width=matchMedia('(min-width: 930px)')
    const resize=()=>{if(width.matches)setOpen(false)}
    const key=e=>{
      if(e.key==='Escape')close()
      if(e.key!=='Tab')return
      const inputs=filterBox.current.querySelectorAll('button,input,select')
      const a=inputs[0],b=inputs[inputs.length-1]
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}
      if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}
    }
    document.body.style.overflow='hidden'
    filterBox.current.querySelector('button').focus()
    window.addEventListener('keydown',key)
    width.addEventListener('change',resize)
    return ()=>{document.body.style.overflow='';window.removeEventListener('keydown',key);width.removeEventListener('change',resize)}
  },[open])
  function apply(next){
    if(open)close()
    update(next)
    window.scrollTo(0,0)
  }
  function adjust(k,value){
    const next=new URLSearchParams(params)
    if(k!=='page')next.delete('page')
    if(k==='make')next.delete('model')
    if(value)next.set(k,value)
    else next.delete(k)
    apply(next)
  }
  return <div className="shell catalog">
    <div className="breadcrumbs"><a href="/">Acasă</a><ChevronRight/>Mașini</div>
    <div className="catalog-head"><h1 className="slashes">Toate mașinile</h1>
      {data&&<span aria-live="polite">{data.total} {data.total===1?'anunț':'anunțuri'}</span>}</div>
    <div className="catalog-layout">
      {open&&<div className="filters-shade" onClick={close}/>}
      <aside className={'filter-box'+(open?' opened':'')} ref={filterBox} aria-label="Filtre de căutare"
        role={open?'dialog':undefined} aria-modal={open||undefined}>
        <CarFilters key={params.toString()} params={params} apply={apply} close={close}/>
      </aside>
      <div className="results">
        <div className="catalog-tools">
          <button ref={trigger} className="cta outline toggle-filter" onClick={()=>setOpen(true)}><SlidersHorizontal/>Filtre{applied.length?' ('+applied.length+')':''}</button>
          <label><span>Ordonează după</span><select aria-label="Ordonare" value={params.get('sort')||'newest'} onChange={e=>adjust('sort',e.target.value)}>
            <option value="newest">Cele mai noi</option>
            <option value="price_asc">Preț crescător</option>
            <option value="price_desc">Preț descrescător</option>
          </select></label>
        </div>
        {!!applied.length&&<div className="chips">{applied.map(([key,value],i)=>
          <button key={i} onClick={()=>adjust(key,null)}>{tag(key,value)}<X/></button>)}
          <button onClick={()=>apply({})}>Șterge toate filtrele</button></div>}
        {!data ? <RequestState result={result}/> : data.items.length?<Grid items={data.items}/>:
          <div className="site-message"><h2>Nicio mașină găsită</h2>
            <p>{applied.length?'Încearcă un interval mai larg sau elimină un filtru.':'Nu există anunțuri pe această pagină.'}</p>
            <button className="cta outline" onClick={()=>apply({})}>Resetează căutarea</button></div>}
        {result.error&&<button className="cta outline" onClick={()=>apply({})}>Resetează căutarea</button>}
        {data?.pages>1&&<div className="page-buttons">
          <button className="icon-btn" disabled={data.page<=1} onClick={()=>adjust('page',data.page-1)} aria-label="Pagina anterioară"><ChevronLeft/></button>
          <span>Pagina {data.page} din {data.pages}</span>
          <button className="icon-btn" disabled={data.page>=data.pages} onClick={()=>adjust('page',data.page+1)} aria-label="Pagina următoare"><ChevronRight/></button>
        </div>}
      </div>
    </div>
  </div>
}
