import {useEffect,useState,useRef} from 'react'
import {useNavigate,useLocation,useParams,useBlocker} from 'react-router-dom'
import {ArrowLeft,CarFront,Settings2,Image,CheckSquare,FileText,LockKeyhole,Save} from 'lucide-react'
import {api} from '../api/client'
import {cars,nameOf,statuses} from '../api/cars'
import FeatureSelector from './FeatureSelector'
import PhotoManager from './PhotoManager'
import Modal from './Modal'

const groups = [
  ['Informații generale',CarFront,[
    ['make','Marcă'],['model','Model'],['version','Versiune',null,true],
    ['year','An fabricație',[1886,new Date().getFullYear()+1]],
    ['mileage','Kilometraj (km)',[0,10000000]],['price','Preț (€)'],
    ['status','Stare',statuses],['vat_deductible','TVA deductibil','check'],['featured','Anunț promovat','check']
  ]],
  ['Specificații tehnice',Settings2,[
    ['fuel','Combustibil',['Benzină','Diesel','Hibrid','Hibrid plug-in','Electric','Benzină + GPL','GPL','GNC','Hidrogen']],
    ['gearbox','Cutie de viteze',['Manuală','Automată','Semiautomată','CVT']],
    ['drivetrain','Tracțiune',['Față','Spate','4x4']],
    ['engine_capacity','Capacitate cilindrică (cm³)',[1,30000],true],
    ['power_hp','Putere (CP)',[1,5000]],['body_type','Caroserie',['Sedan','SUV','Break','Hatchback','Liftback','Coupé','Cabrio','Monovolum','Pick-up','Utilitară','Crossover','Altele']],
    ['color','Culoare'],['seats','Număr de locuri',[1,100]],
    ['emission_standard','Normă de poluare',['Euro 6e','Euro 6d','Euro 6','Euro 5','Euro 4','Euro 3','Euro 2','Euro 1','Non-Euro','Zero emisii']]
  ]],
  ['Descriere și videoclip',FileText,[
    ['description','Descriere','textarea',true],['tiktok_url','Link video TikTok',null,true]
  ]],
  ['Date interne',LockKeyhole,[['vin','Serie VIN',null,true]]]
]
const fields = groups.flatMap(g=>g[2])
const defaults = Object.fromEntries(fields.map(([key,,kind])=>[key,kind==='check'?false:'']))
function initialValues(car) {
  if(!car)return {...defaults,status:'available',seats:'5',feature_ids:[]}
  const picked = Object.fromEntries(fields.map(([key])=>[key,car[key]??'']))
  return {...picked,price:(car.price_cents/100).toString().replace('.',','),feature_ids:car.features.map(f=>f.id)}
}

function validate(values) {
  const errors = {}
  for(const [key,,kind,optional] of fields) {
    const s = String(values[key]).trim()
    if(!s) {if(!optional) errors[key]='Completează acest câmp.';continue}
    if(typeof kind?.[0]==='number' && (!/^\d+$/.test(s)||Number(s)<kind[0]||Number(s)>kind[1]))
      errors[key]='Introdu un număr întreg între '+kind[0]+' și '+kind[1]+'.'
    if(key==='price'&&(!/^\d+([.,]\d{1,2})?$/.test(s)||Number(s.replace(',','.'))>100000000))
      errors[key]='Introdu suma în euro, fără separator de mii, de exemplu 15900,50.'
    if(key==='vin'&&!/^[A-HJ-NPR-Z0-9]{17}$/i.test(s))errors[key]='Introdu 17 caractere, fără literele I, O sau Q.'
    if(key==='tiktok_url'&&!/^https:\/\/((www|vm|vt|m)\.)?tiktok\.com\//i.test(s))errors[key]='Introdu un link TikTok cu https.'
  }
  return errors
}

function payload(values) {
  const data = {...values,price_cents:Math.round(Number(values.price.replace(',','.'))*100)}
  delete data.price
  for(const [key,,kind] of fields)
    if(typeof kind?.[0]==='number')data[key]=String(data[key]).trim()?Number(data[key]):null
  return data
}

function Field({field,value,set,error}) {
  const [key,label,kind,optional] = field
  const attrs = {id:key,name:key,value,onChange:e=>set(e.target.value),'aria-invalid':!!error}
  if(kind==='check')return <label className="toggle"><input type="checkbox" checked={value} onChange={e=>set(e.target.checked)}/>{label}</label>
  const choice = Array.isArray(kind) && typeof kind[0]==='string'
  const number = typeof kind?.[0]==='number'
  return <div className={'field field-'+key}>
    <label htmlFor={key}>{label}{optional&&<small> · opțional</small>}</label>
    {choice||key==='status'?<select {...attrs}>
      {choice ? <><option value="">Selectează</option>
      {(value&&!kind.includes(value)?[value,...kind]:kind).map(v=><option key={v}>{v}</option>)}</> :
      Object.entries(statuses).map(([v,n])=><option key={v} value={v}>{n}</option>)}
    </select>:kind==='textarea'?<textarea {...attrs} rows="5" maxLength="12000" placeholder="Istoric, întreținere, detalii despre mașină…"/>:
    <input {...attrs} autoComplete="off" maxLength={({version:140,vin:17,tiktok_url:1024})[key]||80}
      placeholder={({price:'Ex. 15900',vin:'17 caractere',tiktok_url:'https://www.tiktok.com/…'})[key]}
      inputMode={number?'numeric':key==='price'?'decimal':key==='tiktok_url'?'url':'text'} />}
    {error&&<span className="invalid">{error}</span>}
  </div>
}

export default function CarForm(){
  const {id} = useParams()
  const navigate = useNavigate()
  const {state} = useLocation()
  const back = state?.back?.startsWith('/admin') ? state.back : '/admin/masini'
  const [values,setValues] = useState(null)
  const [car,setCar] = useState(null)
  const [features,setFeatures] = useState([])
  const [gallery,setGallery] = useState([])
  const [errors,setErrors] = useState({})
  const [error,setError] = useState('')
  const [dirty,setDirty] = useState(false)
  const [saving,setSaving] = useState(false)
  const saved = useRef(false)
  const blocker = useBlocker(()=>!saved.current && (dirty||saving))
  useEffect(()=>{
    const prevent = e=>{if(!saved.current){e.preventDefault();e.returnValue=''}}
    if(dirty||saving)window.addEventListener('beforeunload',prevent)
    return ()=>window.removeEventListener('beforeunload',prevent)
  },[dirty,saving])
  useEffect(()=>{
    const ctl = new AbortController()
    const get = path=>api('/admin/'+path,'GET',undefined,ctl.signal)
    Promise.all([get('features'),id?get('cars/'+id):null]).then(([options,record])=>{
      setFeatures(options);setCar(record);setValues(initialValues(record));setGallery(record?.photos||[])
    }).catch(e=>{if(!ctl.signal.aborted)setError(e.message)})
    return ()=>ctl.abort()
  },[id])

  function change(key,value) {
    setDirty(true)
    setValues(prev=>({...prev,[key]:value}))
    setErrors(prev=>({...prev,[key]:null}))
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if(saving)return
    const problems = validate(values)
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if(first) {
      setError('Verifică rubricile marcate.')
      document.getElementById(first).focus()
      return
    }
    setError('');setSaving(true)
    try {
      await cars.save(id,payload(values),car?.updated_at,gallery)
      saved.current=true
      navigate(back,{replace:true})
    } catch (e){setError(e.message);setSaving(false)}
  }
  const section = ([label,Icon,items])=><section className="panel">
    <h2><Icon/>{label}</h2>
    {items[0][0]==='vin'&&<p className="hint">Vizibilă doar în administrare. Nu include seria VIN în descriere sau în fotografii.</p>}
    <div className="fields">{items.map(field=>
      <Field key={field[0]} field={field} value={values[field[0]]} error={errors[field[0]]}
        set={v=>change(field[0],v)}/>)}</div>
  </section>
  return <>
    <button className="text-link back" onClick={()=>navigate(back)} disabled={saving}><ArrowLeft/>Înapoi</button>
    <div className="page-title"><h1>{id?'Editează autoturismul':'Adaugă mașină'}</h1>
      {car&&<p>{nameOf(car)} · {car.year} {car.is_demo?' · DEMO':''}</p>}</div>
    {!values ? <p role="status">{error||'Se încarcă formularul…'}</p> :
    <form className="editor" onSubmit={submit} noValidate data-dirty={dirty}>
      <fieldset disabled={saving}>
        {section(groups[0])}
        <section className="panel"><h2><Image/>Fotografii</h2>
          <PhotoManager gallery={gallery} change={list=>{setDirty(true);setGallery(list);setError('')}}/>
        </section>
        {section(groups[1])}
        <section className="panel"><h2><CheckSquare/>Dotări <small>{values.feature_ids.length} selectate</small></h2>
          <FeatureSelector options={features} value={values.feature_ids} change={v=>change('feature_ids',v)}/>
        </section>
        {section(groups[2])}
        {section(groups[3])}
      </fieldset>
      <div className="save-bar">
        {error&&<div role="alert" className="error">{error}</div>}
        <div className="actions">
          <button type="button" className="btn" disabled={saving} onClick={()=>navigate(back)}>Anulează</button>
          <button className="btn primary" disabled={saving}><Save/>{saving?'Se salvează…':'Salvează'}</button>
        </div>
      </div>
    </form>}
    {blocker.state==='blocked'&& !saving && <Modal title="Renunți la modificări?" action="Renunță" cancel={blocker.reset} confirm={blocker.proceed}>
      <p>Modificările și fotografiile selectate nu vor fi salvate.</p></Modal>}
  </>
}
