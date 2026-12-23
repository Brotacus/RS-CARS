import {useId,useLayoutEffect,useRef,useState} from 'react'
import {
  Armchair,CalendarCheck,CalendarDays,Car,ChevronDown,CircleCheck,FileCheck2,
  Fuel,Gauge,Globe2,Leaf,Palette,Settings2,UsersRound,Zap
} from 'lucide-react'
import {kmOf} from '../api/cars'
import {groupedFeatures,registrationLabel} from '../api/vehicleDetails'
import {reveal} from './reveal'

function Engine(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
    <path d="M7 3h8m-4 0v4M2 9v8m0-4h3m0-5h3l2-2h4l2 2h2v3h2l1-2h1v9h-1l-1-2h-2v3H9l-3-3H5z"/>
  </svg>
}

function Drivetrain(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
    <path d="M7 5h10M7 19h10M12 5v5m0 4v5"/>
    <circle cx="12" cy="12" r="2"/>
    {[3,17].flatMap(x=>[2,16].map(y=><rect key={x+'-'+y} x={x} y={y} width="4" height="6" rx="1"/>))}
  </svg>
}

function Specifications({car}){
  const cards=[
    [CalendarDays,'Anul fabricației',car.year],
    [CalendarCheck,'Data primei înmatriculări',registrationLabel(car.first_registration)],
    [Engine,'Capacitate cilindrică',car.engine_capacity ? car.engine_capacity.toLocaleString('ro-RO')+' cm³' : null],
    [Settings2,'Transmisie',car.gearbox],
    [Gauge,'Kilometraj',car.mileage==null ? null : kmOf(car)],
    [Car,'Caroserie',car.body_type],
    [Fuel,'Combustibil',car.fuel],
    [Zap,'Putere',car.power_hp ? car.power_hp+' CP' : null],
    [Palette,'Culoare',car.color],
    [Armchair,'Număr de locuri',car.seats],
    [Drivetrain,'Tracțiune',car.drivetrain],
    [UsersRound,'Număr de proprietari',car.owner_count],
    [Globe2,'Țara de origine',car.country_of_origin],
    [Leaf,'Normă de poluare',car.emission_standard],
    [FileCheck2,'Înmatriculată',car.registered==null ? null : car.registered?'Da':'Nu']
  ].filter(([, ,value])=>value!=null && String(value).trim() && value!=='Neprecizată')

  if(!cards.length)return null
  return <section className="details-part specifications" ref={reveal}>
    <h2 className="slashes">Specificații tehnice</h2>
    <dl>{cards.map(([Icon,label,value])=><div key={label}>
      <dt><span aria-hidden="true"><Icon/></span>{label}</dt>
      <dd>{value}</dd>
    </div>)}</dl>
  </section>
}

function Description({text}){
  const id=useId()
  const paragraph=useRef(null)
  const [expanded,setExpanded]=useState(false)
  const [height,setHeight]=useState(0)
  useLayoutEffect(()=>{
    // Measure the unclipped paragraph, so wrapping and font changes work in both states.
    const element=paragraph.current
    function measure(){
      const full=element.getBoundingClientRect().height
      const limit=parseFloat(getComputedStyle(element).lineHeight)*4
      setHeight(full>limit+0.5 ? Math.ceil(full) : 0)
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(element)
    return ()=>observer.disconnect()
  },[text])

  function toggle(){
    const section=paragraph.current.closest('section')
    if(expanded && section.getBoundingClientRect().top<80)section.scrollIntoView({block:'start'})
    setExpanded(!expanded)
  }

  return <section className="details-part description" ref={reveal}>
    <h2 className="slashes">Descriere</h2>
    <div id={id} className="description-clip" style={expanded&&height?{maxHeight:height}:undefined}>
      <p className="car-description" ref={paragraph}>{text}</p>
    </div>
    {height>0&&<button type="button" className="read-more" aria-expanded={expanded} aria-controls={id} onClick={toggle}>
      {expanded?'Citește mai puțin':'Citește mai mult'} <ChevronDown aria-hidden="true"/>
    </button>}
  </section>
}

function Equipment({features}){
  return <section className="equipment" aria-label="Dotări" ref={reveal}>
    <div className="equipment-inner">
      {groupedFeatures(features).map(([category,items])=><div key={category}>
        <h2>{category}</h2>
        <ul>{items.map(feature=><li key={feature.id}>
          <CircleCheck aria-hidden="true"/>{feature.name}
        </li>)}</ul>
      </div>)}
    </div>
  </section>
}

export default function VehicleInfo({car}){
  return <>
    <Specifications car={car}/>
    {car.description?.trim()&&<Description text={car.description} key={car.id}/>}
    {car.features.length>0&&<Equipment features={car.features}/>}
  </>
}
