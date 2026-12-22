import {CalendarDays,Gauge,Fuel,Settings2,Zap,ArrowRight,CarFront} from 'lucide-react'
import {kmOf,priceOf,nameOf,statuses} from '../api/cars'
import {reveal} from './reveal'

const tiles=['BMW 320d','Audi A6','Volkswagen Passat','Mercedes-Benz C 220 d','Škoda Octavia','BMW X3']
export function pictures(car){
  if(car.photos?.length) return [...car.photos].sort((a,b)=>Number(b.is_main)-Number(a.is_main))
  if(car.main_photo)return [car.main_photo]
  const tile=tiles.indexOf(nameOf(car))
  return car.is_demo&&tile>=0 ? ['demo','rear'].map(img=>({tile,img})) : []
}

export function CarImage({photo,label,small=false}){
  if(!photo) return <span className="no-picture"><CarFront/>Fotografii în curând</span>
  if(photo.tile!==undefined) return <span className="illustration" role="img" aria-label={label}
    style={{backgroundImage:'url(/images/'+photo.img+'.webp)',backgroundPosition:photo.tile%2*100+'% '+Math.floor(photo.tile/2)*50+'%'}}/>
  return <img loading={small?'lazy':'eager'} src={small?photo.thumbnail_url:photo.url} alt={label} draggable={false}/>
}

export function Badges({car}){
  return <div className="badges"><span className={'availability '+car.status}>{statuses[car.status]}</span>{car.is_demo&&<span className="demo-label">DEMO</span>}</div>
}

export function Summary({car}){
  return <ul className="car-summary">
    {[[CalendarDays,car.year],[Gauge,kmOf(car)],[Fuel,car.fuel],[Settings2,car.gearbox],[Zap,car.power_hp+' CP']].map(([Icon,value],i)=>
      <li key={i}><Icon/>{value}</li>)}
  </ul>
}

function CarCard({car}){
  return <article className="vehicle" ref={reveal}>
    <a className="vehicle-main" href={'/masini/'+car.slug}>
      <div className="vehicle-image">
        <CarImage small photo={pictures(car)[0]} label={nameOf(car)}/><Badges car={car}/>
      </div>
      <div className="vehicle-copy">
        <h3>{nameOf(car)}</h3>
        <div className="variant">{car.version||car.body_type}</div>
        <Summary car={car}/>
        <div className="vehicle-bottom"><strong>{priceOf(car)}</strong><span>Vezi detalii <ArrowRight/></span></div>
      </div>
    </a>
  </article>
}

export function Grid({items}){
  return <div className="vehicles">{items.map(car=><CarCard key={car.id} car={car}/>)}</div>
}

function LoadingCopy(){
  return <div className="loading-copy" aria-hidden="true"><i/><i/><i/><i/></div>
}

export function RequestState({result,count=9,detail=false}){
  const {error,reload}=result
  if(error)return <div className="site-message" role="alert"><p>{error.message}</p><button className="cta outline" onClick={reload}>Încearcă din nou</button></div>
  if(detail)return <div className="shell details" role="status" aria-label="Se încarcă anunțul">
    <div className="breadcrumbs"><span className="loading-crumb"/></div>
    <div className="detail-top">
      <div className="gallery-frame skeleton"/>
      <div className="buy-panel skeleton"><LoadingCopy/></div>
    </div>
  </div>
  return <div className="vehicles" role="status" aria-label="Se încarcă mașinile">
    {Array.from({length:count},(_,i)=><div className="skeleton loading-card" key={i}>
      <div className="vehicle-image"/><div className="vehicle-copy"><LoadingCopy/></div>
    </div>)}
  </div>
}
