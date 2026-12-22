import {useState} from 'react'
import {Search,SlidersHorizontal,X} from 'lucide-react'
import {useOptions} from '../api/public'
import {statuses} from '../api/cars'

export const dropdowns={make:'Marcă',model:'Model',fuel:'Combustibil',gearbox:'Cutie de viteze',body_type:'Caroserie',status:'Stare'}
export const ranges={price:['Preț (€)',0,100000000],year:['An fabricație',1886,new Date().getFullYear()+1],mileage:['Kilometraj (km)',0,10000000]}

export default function CarFilters({params,apply,close}){
  const [values,set]=useState(Object.fromEntries(params))
  const [error,setError]=useState('')
  const options=useOptions(values.make)
  function change(key,value){
    set({...values,[key]:value,...(key==='make'?{model:''}:{})})
    setError('')
  }
  function submit(e){
    e.preventDefault()
    for(const [key,[label,min,max]] of Object.entries(ranges)){
      const a=values[key+'_min'],b=values[key+'_max']
      if([a,b].some(v=>v&&(!/^\d+$/.test(v)||+v<min||+v>max)))
        return setError('Pentru „'+label+'”, introdu valori întregi între '+min+' și '+max+'.')
      if(a&&b&&+a>+b)return setError('Verifică intervalul pentru „'+label+'”. Minimul depășește maximul.')
    }
    const next=new URLSearchParams()
    for(const [key,value] of Object.entries(values)) if(key!=='page'&&value)next.set(key,value)
    apply(next)
  }
  function pick(key){
    const choices=options.data?.[key]
    return <label className="select-filter" key={key}>{dropdowns[key]}
      <select value={values[key]||''} onChange={e=>change(key,e.target.value)}>
        <option value="">Toate</option>
        {key==='status'?Object.entries(statuses).map(([v,n])=><option key={v} value={v}>{n}</option>):
          (choices||[values[key]].filter(Boolean)).map(v=><option key={v}>{v}</option>)}
      </select>
    </label>
  }
  return <form className="car-filters" aria-label="Filtre auto" onSubmit={submit}>
    <div className="row"><h2><SlidersHorizontal/>Filtre</h2>
      <button type="button" className="icon-btn close-filter" onClick={close} aria-label="Închide filtrele"><X/></button></div>
    {pick('make')}{pick('model')}
    {Object.entries(ranges).map(([key,[label]])=><fieldset key={key}>
      <legend>{label}</legend>
      <div>{['min','max'].map((suffix,i)=>{
        const id=key+'_'+suffix
        return <input key={id} aria-label={label+(i?' maxim':' minim')} value={values[id]||''}
          maxLength="9" inputMode="numeric" placeholder={i?'Până la':'De la'} onChange={e=>change(id,e.target.value)}/>
      })}</div>
    </fieldset>)}
    {pick('fuel')}{pick('gearbox')}{pick('body_type')}{pick('status')}
    <label className="promoted"><input type="checkbox" checked={values.featured==='true'}
      onChange={e=>change('featured',e.target.checked?'true':'')}/>Doar anunțuri promovate</label>
    {options.error&&<button type="button" className="reload-options" onClick={options.reload}>Reîncarcă opțiunile</button>}
    <div className="filter-submit">
      {error&&<p role="alert" className="error">{error}</p>}
      <button className="cta accent"><Search/>Aplică filtrele</button>
      <button type="button" onClick={()=>{set({});setError('');apply(new URLSearchParams())}}>Resetează</button>
    </div>
  </form>
}
