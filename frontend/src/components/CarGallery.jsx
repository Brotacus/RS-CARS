import {useState,useRef,useEffect} from 'react'
import {ChevronLeft,ChevronRight,Maximize2,X,Images} from 'lucide-react'
import {CarImage,pictures} from './CarCard'
import {useSwipe} from './Hero'
import {nameOf} from '../api/cars'

export default function CarGallery({car}){
  const photos=pictures(car)
  const [idx,select]=useState(0)
  const strip=useRef(null)
  const dialog=useRef(null)
  function move(delta){
    if(photos.length>1)select(i=>(i+delta+photos.length)%photos.length)
  }
  const swipe=useSwipe(move)
  useEffect(()=>{
    const rail=strip.current
    if(rail)rail.scrollLeft=rail.children[idx].offsetLeft-rail.offsetLeft-(rail.clientWidth-rail.children[idx].clientWidth)/2
  },[idx])
  function key(e){
    if(e.key==='ArrowRight')move(1)
    if(e.key==='ArrowLeft')move(-1)
  }
  const frame=(zoom=false)=><div className={'gallery-frame'+(zoom?' fullscreen':'')} {...swipe} onKeyDown={key}>
    <CarImage photo={photos[idx]} label={nameOf(car)+' – fotografia '+(idx+1)}/>
    {photos.length>0&&<>
      <span className="photo-count" aria-live="polite"><Images/>{idx+1} / {photos.length}</span>
      <button className="icon-btn expand" aria-label={zoom?'Închide galeria':'Mărește fotografia'}
        onClick={()=>zoom?dialog.current.close():dialog.current.showModal()}>{zoom?<X/>:<Maximize2/>}</button></>}
    {photos.length>1&&<>
      <button className="icon-btn left" aria-label="Fotografia anterioară" onClick={()=>move(-1)}><ChevronLeft/></button>
      <button className="icon-btn right" aria-label="Fotografia următoare" onClick={()=>move(1)}><ChevronRight/></button>
    </>}
  </div>
  return <div className="vehicle-gallery">
    {frame()}
    {photos.length>1&&<div className="thumb-strip" ref={strip}>
      {photos.map((p,i)=><button key={p.id||p.img} aria-pressed={i===idx} aria-label={'Fotografia '+(i+1)} onClick={()=>select(i)}>
        <CarImage photo={p} small label=""/>
      </button>)}
    </div>}
    <dialog ref={dialog} className="zoom" aria-label="Galerie foto">{frame(true)}</dialog>
  </div>
}
