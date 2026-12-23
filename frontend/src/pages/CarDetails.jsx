import {useParams} from 'react-router-dom'
import {useState} from 'react'
import {ArrowUpRight,ChevronRight,Copy} from 'lucide-react'
import {useResource} from '../api/public'
import {priceOf,nameOf} from '../api/cars'
import VehicleInfo from '../components/VehicleInfo'
import {Badges,Grid,RequestState,Summary} from '../components/CarCard'
import CarGallery from '../components/CarGallery'
import {ContactButtons,FloatingContact} from '../components/Contact'
import {reveal} from '../components/reveal'
import {NotFound} from './Information'

function CopyLink(){
  const [state,set]=useState('')
  async function copy(){
    try{
      await navigator.clipboard.writeText(location.origin+location.pathname)
      set('ok')
      setTimeout(()=>set(''),3000)
    }catch{set('manual')}
  }
  return state==='manual'?<label>Copiază adresa<input value={location.origin+location.pathname} readOnly onFocus={e=>e.target.select()}/></label>:
    <button className="share-link" onClick={copy} aria-live="polite">{state==='ok'?<><Check/>Link copiat</>:<><Copy/>Copiază linkul</>}</button>
}

export default function CarDetails(){
  const {slug}=useParams()
  const path='/cars/'+encodeURIComponent(slug)
  const result=useResource(path)
  const similar=useResource(result.data?path+'/similar':null)
  if(result.error?.status===404)return <NotFound/>
  if(!result.data)return <RequestState detail result={result}/>
  const car=result.data
  return <div className="shell details">
    <div className="breadcrumbs"><a href="/">Acasă</a><ChevronRight/><a href="/masini">Mașini</a><ChevronRight/>{nameOf(car)}</div>
    <div className="detail-top">
      <CarGallery car={car}/>
      <section className="buy-panel">
        <Badges car={car}/><h1>{nameOf(car)}</h1>
        <p>{car.version}</p><strong className="car-price">{priceOf(car)}</strong>
        {car.vat_deductible&&<p className="vat-note">TVA deductibil</p>}
        <Summary car={car}/>
        {car.is_demo&&<p className="demo-info">Anunț demonstrativ. Imaginile sunt ilustrative.</p>}
        <div className="buy-actions"><ContactButtons car={car}/></div>
        <div className="share-row"><CopyLink/>{car.tiktok_url&&<a href={car.tiktok_url} target="_blank" rel="noopener noreferrer">Vezi pe TikTok <ArrowUpRight/></a>}</div>
      </section>
    </div>
    <VehicleInfo car={car}/>
    {!similar.error&&(!similar.data||similar.data.length>0)&&<section className="details-part">
      <h2 className="slashes" ref={reveal}>Mașini similare</h2>
      {similar.data?<Grid items={similar.data.slice(0,3)}/>:<RequestState result={similar} count={3}/>}
    </section>}
    <FloatingContact car={car}/>
  </div>
}
