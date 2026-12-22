import {useParams} from 'react-router-dom'
import {useState} from 'react'
import {ArrowUpRight,Check,ChevronRight,Copy} from 'lucide-react'
import {useResource} from '../api/public'
import {kmOf,priceOf,nameOf} from '../api/cars'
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
  const specs=[
    ['Marcă',car.make],['Model',car.model],['Versiune',car.version],['An fabricație',car.year],
    ['Kilometraj',kmOf(car)],['Combustibil',car.fuel],['Cutie de viteze',car.gearbox],
    ['Tracțiune',car.drivetrain],['Capacitate cilindrică',car.engine_capacity?car.engine_capacity.toLocaleString('ro-RO')+' cm³':''],
    ['Putere',car.power_hp+' CP'],['Caroserie',car.body_type],['Culoare',car.color],
    ['Locuri',car.seats],['Normă de poluare',car.emission_standard],['TVA deductibil',car.vat_deductible?'Da':'Nu']
  ].filter(([,v])=>v)
  return <div className="shell details">
    <div className="breadcrumbs"><a href="/">Acasă</a><ChevronRight/><a href="/masini">Mașini</a><ChevronRight/>{nameOf(car)}</div>
    <div className="detail-top">
      <CarGallery car={car}/>
      <section className="buy-panel">
        <Badges car={car}/><h1>{nameOf(car)}</h1>
        <p>{car.version}</p><strong className="car-price">{priceOf(car)}</strong>
        <Summary car={car}/>
        {car.is_demo&&<p className="demo-info">Anunț demonstrativ. Imaginile sunt ilustrative.</p>}
        <div className="buy-actions"><ContactButtons car={car}/></div>
        <div className="share-row"><CopyLink/>{car.tiktok_url&&<a href={car.tiktok_url} target="_blank" rel="noopener noreferrer">Vezi pe TikTok <ArrowUpRight/></a>}</div>
      </section>
    </div>
    <section className="details-part" ref={reveal}><h2 className="slashes">Specificații tehnice</h2>
      <dl>{specs.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
    {car.features.length>0&&<section className="details-part" ref={reveal}><h2 className="slashes">Dotări</h2>
      <div className="equipment">{[...new Set(car.features.map(f=>f.category))].map(group=><div key={group}><h3>{group}</h3>
        {car.features.filter(f=>f.category===group).map(f=><p key={f.id}><Check/>{f.name}</p>)}</div>)}</div>
    </section>}
    {car.description&&<section className="details-part" ref={reveal}><h2 className="slashes">Descriere</h2><p className="car-description">{car.description}</p></section>}
    {!similar.error&&(!similar.data||similar.data.length>0)&&<section className="details-part">
      <h2 className="slashes" ref={reveal}>Mașini similare</h2>
      {similar.data?<Grid items={similar.data.slice(0,3)}/>:<RequestState result={similar} count={3}/>}
    </section>}
    <FloatingContact car={car}/>
  </div>
}
