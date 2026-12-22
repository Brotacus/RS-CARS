import {Link} from 'react-router-dom'
import {useEffect,useState} from 'react'
import {CheckCircle2, Clock3, CircleDollarSign, Truck, ArrowUpRight} from 'lucide-react'
import {api} from '../api/client'
import CarsList from './CarsList'

const metrics = [
  ['available','Disponibile',CheckCircle2],['reserved','Rezervate',Clock3],
  ['sold','Vândute',CircleDollarSign],['coming_soon','În curând',Truck]
]
export default function Dashboard(){
  const [counts,setCounts] = useState(null)
  const [revision,setRevision] = useState(0)
  useEffect(()=>{
    const controller = new AbortController()
    api('/admin/dashboard','GET',undefined,controller.signal).then(setCounts)
      .catch(()=>{if(!controller.signal.aborted) setCounts(false)})
    return ()=>controller.abort()
  },[revision])
  return <CarsList compact onUpdate={()=>setRevision(v=>v+1)}>
    {counts===false ? <button className="btn" onClick={()=>setRevision(v=>v+1)}>Reîncarcă statisticile</button> :
      <div className="stats">
        {metrics.map(([value,title,Icon])=><Link className={'stat '+value} key={value} to={'/admin/masini?status='+value}>
          <div><Icon/>{title}<ArrowUpRight/></div><strong>{counts?.[value]??'–'}</strong>
        </Link>)}
      </div>}
  </CarsList>
}
