import {useState,useRef} from 'react'
import {ArrowRight,ChevronLeft,ChevronRight} from 'lucide-react'

export function useSwipe(change){
  const start = useRef()
  return {
    onTouchStart:e=>{
      const t=e.touches[0]
      start.current=e.touches.length===1?[t.clientX,t.clientY]:null
    },
    onTouchCancel:()=>{start.current=null},
    onTouchEnd:e=>{
      if(!start.current)return
      const t=e.changedTouches[0]
      const dx=t.clientX-start.current[0],dy=t.clientY-start.current[1]
      start.current=null
      if(Math.abs(dx)>45 && Math.abs(dx)>1.3*Math.abs(dy))change(dx<0?1:-1)
    }
  }
}

export default function Hero(){
  const [slide,setSlide]=useState(0)
  const move=delta=>setSlide(i=>(i+delta+3)%3)
  const touch=useSwipe(move)
  return <section className="showroom" aria-label="Prezentare RS CARS" {...touch}>
    <img key={slide} className="showroom-img" src={'/images/showroom-'+slide+'.webp'} fetchPriority="high" alt=""/>
    <div className="shell banner">
      <div className="banner-copy">
        <div className="kicker">Autoturisme rulate</div>
        <h1>Mașina ta.<br/><em>Drumul tău.</em></h1>
        <p>Alege după marcă, buget și kilometraj.</p>
        <a className="cta accent" href="/masini">Vezi mașinile <ArrowRight/></a>
      </div>
      <div className="show-controls">
        <button aria-label="Imaginea anterioară" onClick={()=>move(-1)}><ChevronLeft/></button>
        {[0,1,2].map(n=><button key={n} aria-label={'Imaginea '+(n+1)} className="marker" aria-pressed={slide===n} onClick={()=>setSlide(n)}/>)}
        <button aria-label="Imaginea următoare" onClick={()=>move(1)}><ChevronRight/></button>
      </div>
    </div>
  </section>
}
