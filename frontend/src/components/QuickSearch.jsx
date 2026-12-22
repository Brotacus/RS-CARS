import {useState} from 'react'
import {CarFront,Layers3,Wallet,Fuel,Search,ChevronDown} from 'lucide-react'
import {useOptions} from '../api/public'
import {reveal} from './reveal'

export default function QuickSearch(){
  const [make,setMake]=useState('')
  const [fuel,setFuel]=useState('')
  const options=useOptions(make)
  const {data={}}=options
  const fields=[
    ['make','Marcă','Toate mărcile',CarFront,data.make],
    ['model','Model','Toate modelele',Layers3,data.model],
    ['price_max','Buget maxim','Orice buget',Wallet,[5000,7500,10000,12500,15000,17500,20000,25000,30000,35000,40000,50000,75000,100000]],
    ['fuel','Combustibil','Toate tipurile',Fuel,data.fuel]
  ]
  function submit(e){
    e.preventDefault()
    const params=new URLSearchParams()
    for(const [key,value] of new FormData(e.target))if(value)params.set(key,value)
    location.assign('/masini'+(params.size?'?'+params:''))
  }
  return <form className="shell finder" ref={reveal} onSubmit={submit} aria-label="Căutare rapidă">
    {fields.map(([key,label,any,Icon,items])=>
      <label key={key} className="quick-field">
        <span><Icon/>{label}</span>
        <select key={key==='model'?make:key} aria-label={label} name={key}
          {...(key==='make'?{value:make,onChange:e=>setMake(e.target.value)}:
            key==='fuel'?{value:fuel,onChange:e=>setFuel(e.target.value)}:{})}>
          <option value="">{any}</option>
          {(items||[{make,fuel}[key]].filter(Boolean)).map(v=><option key={v} value={v}>{typeof v==='number'?v.toLocaleString('ro-RO')+' €':v}</option>)}
        </select><ChevronDown/>
      </label>)}
    <button className="cta accent"><Search/>Caută mașini</button>
    {options.error&&<button type="button" className="reload-options" onClick={options.reload}>Reîncarcă opțiunile</button>}
  </form>
}
